import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {decodeAssetIndex,decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {ELEMENT_CATEGORIES,elementCategoryOf,elementCounts} from '../assets/core/element-categories.js';
import {buildAuditQueue,syncAuditQueue} from '../scripts/design-audit-queue.mjs';

const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const assets=decodeAssetManifest(await read('content/assets.json'));
const index=decodeAssetIndex(await read('content/assets.index.json'));
const queue=await read('docs/design-audit-queue.json');
const ids=rows=>rows.map(row=>row.id);
const statuses=['pending','critiqued','implemented','verified','blocked'];
// 08A 基线按执行顺序锁定总数和本地数，独立于脚本的批次定义。
const batches=[
  ['button',9,9],['search',7,6],['input',25,25],['selection',35,34],
  ['navigation',21,21],['feedback',40,40],['cards',29,28],['data',25,24],
  ['pages',39,26],['text',25,25],['motion',69,65],['inspiration',237,174]
];

test('561 个 Catalog ID 各出现一次，字段与预览来源对应，状态合法',()=>{
  const byId=new Map(assets.map(asset=>[asset.id,asset]));
  assert.equal(assets.length,561);
  assert.equal(queue.length,561);
  assert.equal(new Set(ids(queue)).size,561);
  assert.deepEqual(new Set(ids(queue)),new Set(byId.keys()));
  for(const row of queue){
    const asset=byId.get(row.id);
    for(const key of ['title','source','type'])assert.equal(row[key],asset[key],row.id);
    assert.equal(row.previewKind,asset.source,row.id);
    if(row.previewKind==='local')assert.match(asset.preview,/^demos\/.+\.html$/,row.id);
    else assert.equal(asset.preview,undefined,row.id);
    assert.ok(statuses.includes(row.status),row.id);
  }
  assert.equal(queue.filter(row=>row.previewKind==='local').length,477);
  assert.equal(queue.filter(row=>row.previewKind==='external').length,84);
});

test('逐项对齐第 07 阶段分类，按 12 批连续排列，每批本地优先',()=>{
  assert.deepEqual(new Set(batches.map(([id])=>id)),new Set(ids(ELEMENT_CATEGORIES)));
  const counts=elementCounts(index);
  const categories=new Map(index.map(asset=>[asset.id,elementCategoryOf(asset)]));
  let offset=0;
  for(const [position,[category,total,local]] of batches.entries()){
    assert.equal(counts.get(category),total,category);
    const rows=queue.slice(offset,offset+total);
    assert.equal(rows.length,total,category);
    for(const [i,row] of rows.entries()){
      assert.equal(row.batch,position+1,row.id);
      assert.equal(row.elementCategory,category,row.id);
      assert.equal(row.elementCategory,categories.get(row.id),row.id);
      assert.equal(row.previewKind,i<local?'local':'external',row.id);
    }
    offset+=total;
  }
  assert.equal(offset,queue.length);
});

test('首次生成全部 pending，输入顺序不影响结果，刷新按 ID 保留各阶段进度',()=>{
  const initial=buildAuditQueue(assets);
  assert.ok(initial.every(row=>row.status==='pending'));
  assert.deepEqual(buildAuditQueue([...assets].reverse(),queue),queue);
  const progress=initial.slice(0,statuses.length).map((row,i)=>({...row,status:statuses[i]}));
  const refreshed=buildAuditQueue(assets,[...progress].reverse());
  assert.deepEqual(refreshed.slice(0,progress.length),progress);
  assert.deepEqual(refreshed.slice(progress.length),initial.slice(progress.length));
});

test('拒绝重复 ID、非法状态、无对应资产的记录和会丢失的手工字段',()=>{
  const [row]=queue;
  assert.throws(()=>buildAuditQueue([assets[0],assets[0]]),/Catalog ID 重复/);
  assert.throws(()=>buildAuditQueue(assets,[row,row]),/ID 缺失或重复/);
  for(const status of [undefined,null,'','done']){
    assert.throws(()=>buildAuditQueue(assets,[{...row,status}]),/状态无效/);
  }
  assert.throws(()=>buildAuditQueue([],[row]),/移出 Catalog/);
  assert.throws(()=>buildAuditQueue(assets,[{...row,note:'待整理'}]),/额外字段/);
});

test('只读校验拒绝过期队列，显式更新保留状态，损坏文件不被重置',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'ui-vault-design-audit-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=join(dir,'queue.json');
  const items=assets.slice(0,2);
  const [row]=await syncAuditQueue(items,file,{write:true});
  const outdated=JSON.stringify([{...row,title:'旧标题',status:'critiqued'}]);
  await writeFile(file,outdated);
  await assert.rejects(syncAuditQueue(items,file),/不一致/);
  assert.equal(await readFile(file,'utf8'),outdated);
  await syncAuditQueue(items,file,{write:true});
  const refreshed=await syncAuditQueue(items,file);
  assert.deepEqual(refreshed[0],{...row,status:'critiqued'});
  assert.equal(refreshed[1].status,'pending');
  await writeFile(file,'[');
  await assert.rejects(syncAuditQueue(items,file,{write:true}),SyntaxError);
  assert.equal(await readFile(file,'utf8'),'[');
});
