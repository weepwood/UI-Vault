import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COMPONENT_FAMILIES,componentFamilyOf,relatedComponentAssets} from '../assets/core/component-families.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {filterAssets,searchMatchDetail} from '../assets/core/catalog.js';

const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
const byId=new Map(assets.map(a=>[a.id,a]));
test('组件家族仅关联真实存在的资产，成员不重复且关系对称',()=>{
  const ids=COMPONENT_FAMILIES.flatMap(family=>family.ids);
  assert.equal(new Set(ids).size,ids.length);
  for(const id of ids){
    const asset=byId.get(id);
    assert.ok(asset,id);
    const family=componentFamilyOf(asset);
    const related=relatedComponentAssets(asset,assets);
    assert.deepEqual(related.map(item=>item.id),family.ids.filter(other=>other!==id));
    assert.ok(related.every(item=>relatedComponentAssets(item,assets).some(other=>other.id===id)));
  }
});
test('家族检索支持中英文和真实同义词，不跨越现有过滤边界',()=>{
  for(const query of ['pagination','分页器']){
    const result=filterAssets(assets,{query,category:'component'});
    assert.ok(result.some(a=>a.id==='pagination-lab'));
    assert.ok(result.some(a=>a.id==='animated-pagination'));
  }
  assert.equal(searchMatchDetail(byId.get('pagination-lab'),'分页器').label,'组件家族');
  assert.ok(!filterAssets(assets,{query:'分页器',category:'design-style'}).some(a=>a.id==='pagination-lab'));
});
test('家族关系不显示缺失资产、私有档案或当前自身',()=>{
  const a=byId.get('pagination-lab'), b=byId.get('animated-pagination');
  assert.deepEqual(relatedComponentAssets(a,[a]),[]);
  assert.deepEqual(relatedComponentAssets(a,[a,{...b,privateSnapshot:true}]),[]);
  assert.deepEqual(relatedComponentAssets({...a,privateSnapshot:true},assets),[]);
});

test('业务家族跨技术来源，仍保留精确分类和资产边界',()=>{
  for(const [query,ids] of [
    ['data grid',['data-table-sortable','sortable-table-lab','frozen-panes-lab']],
    ['层级导航',['file-tree','cascade-tree-lab','treegrid-lab']],
    ['file upload',['file-selection-queue','drop-upload-lab']],
    ['wizard',['multi-step-form-lab','adaptive-stepper']],
    ['command launcher',['command-palette','nexadesk-command-ui']]
  ]){
    const result=filterAssets(assets,{query});
    for(const id of ids)assert.ok(result.some(a=>a.id===id),query+' / '+id);
  }
  assert.equal(componentFamilyOf(byId.get('stepper-lab')),undefined,'数值步进器不属于分步流程');
});
