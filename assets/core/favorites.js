export const FAVORITES_KEY='ui-vault-favorites-v1';

// “没有收藏”和“读不到收藏”必须分开，否则暂时读取失败会覆盖原有列表。
function readFavorites(storage){
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    if(!target)return null;
    const parsed=JSON.parse(target.getItem(FAVORITES_KEY)??'[]');
    return Array.isArray(parsed)?new Set(parsed.filter(x=>typeof x==='string')):null;
  }catch{return null;}
}
export function loadFavorites(storage){
  return readFavorites(storage)??new Set();
}
export function saveFavorites(favorites,storage){
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    if(!target)return false;
    target.setItem(FAVORITES_KEY,JSON.stringify([...favorites]));
    return true;
  }catch{return false;}
}

function setMembership(items,id,liked){
  if(liked)items.add(id);
  else items.delete(id);
}

// 每个工作台只保留本页未落盘的意图。失败项作为会话覆盖层，不随下一次无关修改写回。
export function createFavoritesStore({storage,locks}={}){
  let known=new Set();
  const pending=new Map();
  function snapshot(){
    known=readFavorites(storage)??known;
    const items=new Set(known);
    for(const [id,{liked}] of pending)setMembership(items,id,liked);
    return items;
  }
  async function saveFavoritesChange(id,liked){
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
