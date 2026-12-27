import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {inspectCatalog} from '../scripts/lib/catalog.mjs';
import {searchCommandAssets} from '../assets/core/global-search.js';
import {canExportMotion,motionOptionsFor} from '../assets/core/motion-playground.js';

const {items}=await inspectCatalog();
const ids=rows=>rows.map(row=>row.id).sort();
const script=fileURLToPath(new URL('../scripts/catalog-map.mjs',import.meta.url));
const {summary,review,rows}=JSON.parse(execFileSync(process.execPath,[script,'--json'],{encoding:'utf8',maxBuffer:8*1024*1024}));

test('盘点与公开目录逐项对应，默认收拢只影响展示',()=>{
  assert.deepEqual(ids(rows),ids(items));
  assert.equal(summary.total,summary.local+summary.external);
  assert.equal(summary.defaultRows,rows.filter(row=>row.visible).length);
  assert.ok(rows.every(row=>row.project&&row.entry&&row.category&&row.delivery));
  assert.ok(rows.filter(row=>!row.visible).every(row=>rows.some(primary=>primary.id===row.primary&&primary.visible)));
  assert.deepEqual(ids(rows.filter(row=>row.custom)),ids(items.filter(canExportMotion)));
});

test('盘点列出所有未登记设计指南的本地资产，新增缺失须逐项复核',()=>{
  const missing=ids(items.filter(item=>item.source==='local'&&!item.designGuidePath));
  assert.deepEqual([...review.missingGuides].sort(),missing);
  assert.deepEqual(missing,[
    'browser-flags-guide', // 以下三项本身是资料页
    'design-skill-handbook',
    'design-vocabulary',
    'immersive-3d-forma', // 构建与源码定位见资产 reuseNotes
    'workbench-components' // 已登记 REUSE.md
  ],'请核对差异中的资产 ID，补登记 designGuidePath 或在此及 docs/ASSET-MAP.md 记录例外原因，已补齐的条目应移出例外');
});

test('导出检索与真实可下载集合一致，可按调参分组继续缩小范围',()=>{
  const expected=ids(items.filter(canExportMotion));
  for(const query of ['定制导出','自定义 HTML']){
    assert.deepEqual(ids(searchCommandAssets(items,query)),expected);
  }
  for(const [label,group] of motionOptionsFor(items)){
    assert.deepEqual(ids(searchCommandAssets(items,label+' 定制导出')),ids(group.filter(canExportMotion)));
  }
  const original=items.find(canExportMotion);
  for(const patch of [{privateSnapshot:true},{copyable:false},{source:'external'}]){
    assert.deepEqual(searchCommandAssets([{...original,...patch}],'定制导出'),[]);
  }
});
