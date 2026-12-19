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
}

// “没有收藏”和“读不到收藏”必须分开，否则暂时读取失败会覆盖原有列表。
function readFavorites(storage:FavoritesStorage):Set<string>|null{
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    if(!target)return null;
    const parsed:unknown=JSON.parse(target.getItem(FAVORITES_KEY)??'[]');
    return Array.isArray(parsed)&&parsed.every((x:unknown):x is string=>typeof x==='string')?new Set(parsed):null;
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

// 每个工作台只保留本页未落盘的意图。失败项作为会话覆盖层，不随下一次无关修改写回。
export function createFavoritesStore({storage,locks}:FavoritesStoreOptions={}):FavoritesStore{
  let known=new Set<string>();
  const pending=new Map<string,{liked:boolean}>();
  function snapshot():Set<string>{
    known=readFavorites(storage)??known;
    const items=new Set(known);
    for(const [id,{liked}] of pending)setMembership(items,id,liked);
    return items;
  }
  async function saveFavoritesChange(id:string,liked:boolean):Promise<boolean>{
    const intent={liked};
    pending.set(id,intent);
    const commit=()=>{
      if(pending.get(id)!==intent)return true; // 更晚的点击已接管此 ID。
      const latest=readFavorites(storage);
      if(!latest)return false;
      setMembership(latest,id,liked);
      if(!saveFavorites(latest,storage))return false;
      known=latest;
      pending.delete(id);
      return true;
    };
    try{
      const manager=locks===undefined?globalThis.navigator?.locks:locks;
      if(manager?.request)return await manager.request(FAVORITES_KEY,commit);
    }catch{
      // 受限环境也可能拒绝锁请求，退回与无锁浏览器相同的路径。
    }
    // 无 Web Locks 时尽量缩短读改写窗口，但无法保证不同进程的同时写入互斥。
    return commit();
  }
  return {snapshot,saveFavoritesChange};
}
