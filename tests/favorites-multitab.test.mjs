import test from 'node:test';
import assert from 'node:assert/strict';
import * as favorites from '../assets/core/favorites.js';

const key='ui-vault-favorites-v1';
function memory(initial=[]){
  let value=JSON.stringify(initial);
  return {
    getItem(name){assert.equal(name,key);return value;},
    setItem(name,next){assert.equal(name,key);value=next;}
  };
}

test('等待跨页锁时仍显示本地意图；锁内重新读取并按 ID 合并增删',async()=>{
  const storage=memory(['old','keep']);
  const queue=[];
  const locks={request(name,fn){
    assert.equal(name,key);
    return new Promise(resolve=>queue.push(()=>resolve(fn())));
  }};
  const a=favorites.createFavoritesStore({storage,locks});
  const b=favorites.createFavoritesStore({storage,locks});
  const add=a.saveFavoritesChange('new',true),remove=b.saveFavoritesChange('old',false);
  assert.deepEqual([...a.snapshot()],['old','keep','new']);
  assert.deepEqual([...b.snapshot()],['keep']);
  assert.equal(queue.length,2);
  queue.shift()();
  assert.deepEqual([...b.snapshot()],['keep','new']);
  queue.shift()();
  assert.deepEqual(await Promise.all([add,remove]),[true,true]);
  assert.deepEqual([...favorites.loadFavorites(storage)],['keep','new']);
  assert.deepEqual(a.snapshot(),b.snapshot());
});

test('同一 ID 的两次添加不会反向取消，快速反选以最后一次意图为准',async()=>{
  const storage=memory();
  const locks={request:(_name,fn)=>Promise.resolve().then(fn)};
  const a=favorites.createFavoritesStore({storage,locks}),b=favorites.createFavoritesStore({storage,locks});
  await Promise.all([a.saveFavoritesChange('a',true),b.saveFavoritesChange('a',true)]);
  assert.deepEqual([...a.snapshot()],['a']);
  const first=a.saveFavoritesChange('a',false),last=a.saveFavoritesChange('a',true);
  assert.deepEqual([...a.snapshot()],['a']);
  await Promise.all([first,last]);
  assert.deepEqual([...b.snapshot()],['a']);
});

test('无锁或锁请求被拒时从最新 v1 数据合并；清空后不复活旧收藏',async()=>{
  for(const locks of [null,{request(){throw Error('blocked');}}]){
    const storage=memory(['old']);
    const tab=favorites.createFavoritesStore({storage,locks});
    assert.deepEqual([...tab.snapshot()],['old']);
    storage.setItem(key,'["another"]');
    assert.equal(await tab.saveFavoritesChange('new',true),true);
    assert.deepEqual([...tab.snapshot()],['another','new']);
    storage.setItem(key,null);
    assert.deepEqual([...tab.snapshot()],[]);
  }
});

test('无法读取时不覆盖原值，写入失败只保留本页意图，不污染其他页或后续无关写入',async()=>{
  const storage=memory(['known']);
  const tab=favorites.createFavoritesStore({storage,locks:null});
  assert.deepEqual([...tab.snapshot()],['known']);
  const {getItem,setItem}=storage;
  storage.getItem=()=>{throw Error('denied');};
  assert.equal(await tab.saveFavoritesChange('a',true),false);
  assert.deepEqual([...tab.snapshot()],['known','a']);
  storage.getItem=getItem;
  assert.equal(storage.getItem(key),'["known"]');
  storage.setItem=()=>{throw Error('quota');};
  assert.equal(await tab.saveFavoritesChange('known',false),false);
  storage.setItem=setItem;
  assert.equal(await tab.saveFavoritesChange('b',true),true);
  assert.deepEqual([...tab.snapshot()],['b','a']);
  assert.deepEqual([...favorites.loadFavorites(storage)],['known','b']);
  storage.setItem(key,'{');
  assert.equal(await tab.saveFavoritesChange('c',true),false);
  assert.equal(storage.getItem(key),'{');
});
