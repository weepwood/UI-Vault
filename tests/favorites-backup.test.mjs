import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FAVORITES_BACKUP_VERSION,MAX_FAVORITES_BACKUP_BYTES,serializeFavoritesBackup,parseFavoritesBackup,mergeFavorites
} from '../assets/core/favorites-backup.js';
import {createFavoritesStore,loadFavorites} from '../assets/core/favorites.js';

function memory(initial=[]){
  let value=JSON.stringify(initial),failSet=false;
  return {
    getItem(){return value;},
    setItem(_name,next){if(failSet)throw Error('quota');value=next;},
    failSet(on){failSet=on;},
    value(){return JSON.parse(value);}
  };
}

test('收藏导出带版本号，解析校验结构并跳过重复、非法与未登记条目',()=>{
  const exported=serializeFavoritesBackup(['glass-panel',' editor-shell ','glass-panel','','x'.repeat(201),42]);
  const data=JSON.parse(exported);
  assert.equal(data.version,FAVORITES_BACKUP_VERSION);
  assert.deepEqual(data.favorites,['glass-panel','editor-shell']);
  const known=new Set(['glass-panel','editor-shell','other']);
  const parsed=parseFavoritesBackup('{"version":1,"favorites":["glass-panel","glass-panel","unknown","",42,"editor-shell"]}',known);
  assert.deepEqual(parsed,{favorites:['glass-panel','editor-shell'],skipped:3,total:6});
  assert.deepEqual(parseFavoritesBackup(exported).favorites,['glass-panel','editor-shell']);
  // 无词表时未知 ID 仍保留（用于目录尚未加载的纯数据验证）。
  assert.deepEqual(parseFavoritesBackup('{"version":1,"favorites":["fresh-id"]}').favorites,['fresh-id']);
});

test('收藏备份拒绝坏 JSON、旧/未知版本、缺字段与超限文件',()=>{
  assert.throws(()=>parseFavoritesBackup('{'),/JSON/);
  assert.throws(()=>parseFavoritesBackup('[]'),/格式无效/);
  assert.throws(()=>parseFavoritesBackup('{"version":2,"favorites":[]}'),/版本/);
  assert.throws(()=>parseFavoritesBackup('{"version":1}'),/favorites/);
  assert.throws(()=>parseFavoritesBackup('{"version":1,"favorites":{}}'),/favorites/);
  assert.throws(()=>parseFavoritesBackup(42),/JSON 文本/);
  assert.throws(()=>parseFavoritesBackup('x'.repeat(MAX_FAVORITES_BACKUP_BYTES+1)),/256 KB/);
  const many=JSON.stringify({version:1,favorites:Array.from({length:5001},(_,i)=>'id-'+i)});
  assert.throws(()=>parseFavoritesBackup(many),/条目过多/);
});

test('导入口合并只追加已有收藏并统计真实新增',()=>{
  const first=mergeFavorites(['a','b'],['b','c','c','d','']);
  assert.deepEqual([...first.favorites],['a','b','c','d']);
  assert.equal(first.added,2);
  const second=mergeFavorites(first.favorites,['c','d']);
  assert.equal(second.added,0);
  assert.deepEqual([...second.favorites],['a','b','c','d']);
});

test('收藏批量替换持久化；写入失败时保留本页会话并在后续成功写入后清除覆盖',async()=>{
  const storage=memory(['old','keep']);
  const locks={request:(_name,fn)=>Promise.resolve().then(fn)};
  const store=createFavoritesStore({storage,locks});
  assert.equal(await store.setFavorites(['a','b']),true);
  assert.deepEqual(storage.value(),['a','b']);
  assert.deepEqual([...store.snapshot()],['a','b']);
  assert.equal(await store.setFavorites([]),true);
  assert.deepEqual(storage.value(),[]);
  assert.equal([...store.snapshot()].length,0);
  storage.failSet(true);
  assert.equal(await store.setFavorites(['session-only']),false);
  assert.deepEqual([...store.snapshot()],['session-only']);
  assert.deepEqual(storage.value(),[]);
  assert.equal(await store.saveFavoritesChange('next',true),false);
  assert.deepEqual([...store.snapshot()],['session-only','next']);
  storage.failSet(false);
  assert.equal(await store.saveFavoritesChange('next',true),true);
  assert.deepEqual(loadFavorites(storage).size>0,true);
  assert.deepEqual([...store.snapshot()].sort(),['next','session-only']);
});

test('导入在锁内重新读取，保留外页新增与之后的单项反选，重复导入不改顺序',async()=>{
 const storage=memory(['a']);
 const queue=[];
 const locks={request:(_key,fn)=>new Promise(resolve=>queue.push(()=>resolve(fn())))};
 const store=createFavoritesStore({storage,locks});
 assert.deepEqual([...store.snapshot()],['a']);
 const importing=store.importFavorites(['b','a','c']);
 storage.setItem('',JSON.stringify(['a','b','outside']));
 const remove=store.saveFavoritesChange('c',false);
 queue.shift()();
 assert.deepEqual(storage.value(),['a','b','outside','c']);
 assert.deepEqual([...store.snapshot()],['a','b','outside']);
 queue.shift()();
 await Promise.all([importing,remove]);
 assert.deepEqual(storage.value(),['a','b','outside']);
 const duplicate=store.importFavorites(['b','a']);
 queue.shift()();
 assert.deepEqual(await duplicate,{added:0,total:3,persisted:true});
});

test('读失败禁止以旧快照覆盖，失败批次不随另一次写入落盘，清空只限已确认集合',async()=>{
 const storage=memory(['old']);
 const locks={request:(_key,fn)=>Promise.resolve().then(fn)};
 const store=createFavoritesStore({storage,locks});
 const confirmed=store.snapshot();
 storage.setItem('',JSON.stringify(['old','outside']));
 await assert.rejects(store.setFavorites([],confirmed),/收藏已变化/);
 assert.deepEqual(storage.value(),['old','outside']);
 const read=storage.getItem;
 storage.getItem=()=>{throw Error('denied');};
 assert.equal((await store.importFavorites(['pending'])).persisted,false);
 assert.deepEqual(storage.value(),['old','outside']);
 assert.deepEqual([...store.snapshot()],['old','outside','pending']);
 storage.getItem=read;
 await store.saveFavoritesChange('next',true);
 assert.deepEqual(storage.value(),['old','outside','next']);
 assert.deepEqual([...store.snapshot()],['old','outside','next','pending']);
 storage.failSet(true);
 assert.equal(await store.setFavorites([],store.snapshot()),false);
 storage.failSet(false);
 await store.saveFavoritesChange('after',true);
 assert.deepEqual(storage.value(),['old','outside','next','after']);
 assert.deepEqual([...store.snapshot()],['after']);
});

test('导出文件必须能通过同版本的条数和 UTF-8 字节限制',()=>{
 assert.throws(()=>serializeFavoritesBackup(Array.from({length:5001},(_,i)=>String(i))),/条目过多/);
 assert.throws(()=>serializeFavoritesBackup(Array.from({length:500},(_,i)=>'字'.repeat(190)+i)),/256 KB/);
});

test('旧个人备份仅取已登记收藏，不接收研究记录、设置和其他协议',()=>{
 const raw={format:'ui-vault-personal-backup',version:1,favorites:['a','b','a','missing'],
  personal:{version:1,research:{topics:['private']}},preferences:{theme:'dark'}};
 assert.deepEqual(parseFavoritesBackup(JSON.stringify(raw),new Set(['a','b'])),
  {favorites:['a','b'],skipped:1,total:4});
 assert.throws(()=>parseFavoritesBackup(JSON.stringify({...raw,format:'ui-vault-directory-presets'})),/格式/);
});

test('锁内重新核对收藏并集上限，拒绝时不部分写入，也不丢失外页新项',async()=>{
 const ids=Array.from({length:4999},(_,i)=>'id-'+i);
 const storage=memory(ids);
 const store=createFavoritesStore({storage,locks:{request:async(_key,commit)=>{
  storage.setItem('',JSON.stringify([...ids,'outside']));
  return commit();
 }}});
 assert.equal(store.snapshot().size,4999);
 await assert.rejects(store.importFavorites(['id-0','new']),/条目过多/);
 assert.deepEqual(storage.value(),[...ids,'outside']);
 assert.deepEqual([...store.snapshot()],storage.value());
 assert.deepEqual(await store.importFavorites(['outside']),{added:0,total:5000,persisted:true});
});

test('收藏并集按 UTF-8 与导出格式计量，包含仅在本页生效的待保存项',async()=>{
 const ids=Array.from({length:500},(_,i)=>'文'.repeat(190)+i);
 const first=ids.slice(0,250),last=ids.slice(250);
 for(const sessionOnly of [false,true]){
  const storage=memory([]);
  const store=createFavoritesStore({storage,locks:null});
  storage.failSet(sessionOnly);
  await store.importFavorites(first);
  storage.failSet(false);
  await assert.rejects(store.importFavorites(last),/256 KB/);
  assert.deepEqual([...store.snapshot()],first);
  assert.deepEqual(storage.value(),sessionOnly?[]:first);
 }
});
