import {mergeFavorites,serializeFavoritesBackup} from './favorites-backup.js';
export const FAVORITES_KEY='ui-vault-favorites-v1';

/** 收藏存储接口；传入 null 表示没有可用存储。 */
export type FavoritesStorage=Storage|null|undefined;
export interface FavoritesStoreOptions {
  /** localStorage 替身；默认 globalThis.localStorage。 */
  storage?:FavoritesStorage;
  /** Web Locks 管理器；默认 navigator.locks。 */
  locks?:LockManager|null|undefined;
}
export interface FavoritesStore {
  /** 已落盘收藏与会话内未落盘意图的合并视图。 */
  snapshot:()=>Set<string>;
  saveFavoritesChange:(id:string,liked:boolean)=>Promise<boolean>;
  /** 只追加备份里的收藏，并发标签页可在等待锁时继续写入。 */
  importFavorites:(ids:Iterable<string>)=>Promise<{persisted:boolean;added:number;total:number}>;
  /** 清空前核对确认时的集合。失败的写入仅在本次会话生效。 */
  setFavorites:(favorites:Iterable<string>,confirmed?:ReadonlySet<string>)=>Promise<boolean>;
}

// “没有收藏”和“读不到收藏”必须分开，否则暂时读取失败会覆盖原有列表。
function readFavorites(storage:FavoritesStorage):Set<string>|null{
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    if(!target)return null;
    const parsed:unknown=JSON.parse(target.getItem(FAVORITES_KEY)??'[]');
    return Array.isArray(parsed)?new Set(parsed.filter((x:unknown):x is string=>typeof x==='string')):null;
  }catch{return null;}
}
export function loadFavorites(storage?:FavoritesStorage):Set<string>{
  return readFavorites(storage)??new Set<string>();
}
export function saveFavorites(favorites:Iterable<string>,storage?:FavoritesStorage):boolean{
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    if(!target)return false;
    target.setItem(FAVORITES_KEY,JSON.stringify([...favorites]));
    return true;
  }catch{return false;}
}

function setMembership(items:Set<string>,id:string,liked:boolean):void{
  if(liked)items.add(id);
  else items.delete(id);
}

// 失败的写入只叠加在本页。日后写入其它 ID 时，不能顺带把旧失败意图落盘。
export function createFavoritesStore({storage,locks}:FavoritesStoreOptions={}):FavoritesStore{
 let known=new Set<string>();
 const pending=new Map<string,{liked:boolean}>();
 function overlay(base:Set<string>){
  const items=new Set(base);
  for(const [id,{liked}] of pending)setMembership(items,id,liked);
  return items;
 }
 function snapshot():Set<string>{
  known=readFavorites(storage)??known;
  return overlay(known);
 }
 async function withLock<T>(commit:()=>T):Promise<T>{
  let entered=false;
  try{
   const manager=locks===undefined?globalThis.navigator?.locks:locks;
   if(manager?.request)return await manager.request(FAVORITES_KEY,()=>{entered=true;return commit();});
  }catch(error){
   // 仅在请求锁本身被拒时降级。业务回调失败不能再执行一次。
   if(entered)throw error;
  }
  return commit();
 }
 async function saveFavoritesChange(id:string,liked:boolean):Promise<boolean>{
  const intent={liked};
  pending.set(id,intent);
  return withLock(()=>{
   if(pending.get(id)!==intent)return true;
   const latest=readFavorites(storage);
   if(!latest)return false;
   // 即使后续写入失败，也要保留锁内读到的其它标签页变更。
   known=latest;
   const next=new Set(latest);
   setMembership(next,id,liked);
   if(!saveFavorites(next,storage))return false;
   known=next;
   pending.delete(id);
   return true;
  });
 }
 function batch(ids:Iterable<string>,append:boolean,confirmed?:ReadonlySet<string>){
  const incoming=new Set(ids),previous=new Map(pending);
  return withLock(()=>{
   // 先获锁再读，以免导入期间覆盖其它标签页新加入的收藏。
   const stored=readFavorites(storage);
   known=stored??known;
   const current=overlay(known);
   if(confirmed&&(confirmed.size!==current.size||[...confirmed].some(id=>!current.has(id)))){
    throw Error('收藏已变化，请核对后重新确认。');
   }
   const next=append?mergeFavorites(known,incoming).favorites:incoming;
   const visible=append?mergeFavorites(current,incoming):null;
   const added=visible?.added??0;
   // 旧备份和本地收藏分别合规，合并后仍可能超限。写入前用导出协议校验，
   // 同时保护跨页最新值和仅本页可见的待写入收藏。
   if(visible){
    if(next.size>known.size)serializeFavoritesBackup(next);
    if(added&&pending.size)serializeFavoritesBackup(visible.favorites);
   }
   const touched=append?incoming:new Set([...known,...current,...incoming]);
   // 读取失败绝不以旧快照覆盖存储；只保留此次明确涉及的键。
   const persisted=stored!==null&&((append&&stored.size===next.size)||saveFavorites(next,storage));
   if(persisted)known=next;
   for(const id of touched){
    const intent=pending.get(id);
    if(intent&&intent!==previous.get(id))continue; // 等待锁期间有更新的单项意图。
    // 失败的批次只覆盖实际差异。重复导入已落盘的 ID 不能遮住其它页后续的取消收藏。
    if(persisted||known.has(id)===next.has(id))pending.delete(id);
    else pending.set(id,{liked:next.has(id)});
   }
   return {persisted,added,total:overlay(known).size};
  });
 }
 return {snapshot,saveFavoritesChange,importFavorites:ids=>batch(ids,true),
  setFavorites:async(ids,confirmed)=>(await batch(ids,false,confirmed)).persisted};
}
