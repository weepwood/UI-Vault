import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runPython} from '../scripts/lib/python.mjs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {REFERENCE_CHECK_IDS,referenceChecksOf} from '../assets/core/reference-checks.js';
const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
test('专项验收条目只关联存在的本地资产，不泄露私有或原型属性',()=>{
 for(const id of REFERENCE_CHECK_IDS){
  const asset=assets.find(a=>a.id===id);
  assert.equal(asset?.source,'local',id);
  assert.ok(asset.designGuidePath,id);
  const checks=referenceChecksOf(asset);
  assert.equal(checks.length,2,id);
  checks.pop();
  assert.equal(referenceChecksOf(asset).length,2,id);
  assert.deepEqual(referenceChecksOf({...asset,privateSnapshot:true}),[]);
 }
 assert.deepEqual(referenceChecksOf({id:'constructor'}),[]);
});

test('全部专项浏览器用例具有对应的 AI 行为约束，不把不存在的用例写进交付',()=>{
 const script=readFileSync(new URL('../scripts/audit-curated-browser.py',import.meta.url),'utf8');
 const cases=[...script.matchAll(/(?:if|elif) path\.parent\.name == "([^"]+)":/g)].map(match=>match[1]);
 assert.equal(new Set(cases).size,cases.length);
 assert.deepEqual([...REFERENCE_CHECK_IDS].sort(),cases.sort());
});

test('预览巡检的交互注册无重复、无孤立处理函数且目标都可在本地运行',()=>{
 const result=runPython(['tests/helpers/preview-targets.py'],{stdio:'pipe',encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 const ids=JSON.parse(result.stdout);
 const local=new Set(assets.filter(a=>a.source==='local')
  .flatMap(a=>[a.id,...(a.versions||[]).map(v=>a.id+'/'+v.id)]));
 assert.ok(ids.length);
 assert.deepEqual(ids.filter(id=>!local.has(id)),[]);
});
