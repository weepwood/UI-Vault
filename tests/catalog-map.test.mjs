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

test('全部本地资产都有登记的设计指南，外部链接不计入缺失',()=>{
  const missing=ids(items.filter(item=>item.source==='local'&&!item.designGuidePath));
  assert.deepEqual([...review.missingGuides].sort(),missing);
  assert.deepEqual(missing,[],'请为本地资产登记有效的 designGuidePath。');
  assert.equal(items.find(item=>item.id==='workbench-components').designGuidePath,
    'demos/components/workbench-system/REUSE.md');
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
