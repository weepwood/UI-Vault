import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {INTERACTION_MECHANISMS,interactionMechanismsOf} from '../assets/core/interaction-mechanisms.js';
import {filterAssets,searchMatchDetail} from '../assets/core/catalog.js';
import {searchCommandAssets} from '../assets/core/global-search.js';

const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
const byId=new Map(assets.map(a=>[a.id,a]));
test('交互机制引用真实公开资产，关系不重复且支持多机制',()=>{
  assert.equal(new Set(INTERACTION_MECHANISMS.map(m=>m.name)).size,INTERACTION_MECHANISMS.length);
  for(const m of INTERACTION_MECHANISMS){
    assert.equal(new Set(m.ids).size,m.ids.length);
    for(const id of m.ids)assert.ok(byId.has(id),id);
  }
  assert.ok(interactionMechanismsOf(byId.get('spring-detent-slider')).length>=3);
  assert.deepEqual(interactionMechanismsOf({...byId.get('spring-detent-slider'),privateSnapshot:true}),[]);
});
test('中英文交互机制与组件家族可以组合检索，目录与命令搜索口径一致',()=>{
  for(const query of ['slider velocity continuity','滑杆 速度连续性']){
    const result=filterAssets(assets,{query});
    assert.ok(result.some(a=>a.id==='spring-detent-slider'),query);
    assert.ok(!result.some(a=>a.id==='slider-lab'),query);
    assert.deepEqual(searchCommandAssets(assets,query),result);
  }
  const edge=filterAssets(assets,{query:'edge fade'});
  assert.ok(edge.some(a=>a.id==='preview-rail'));
  assert.ok(!edge.some(a=>a.id==='data-table-sortable'));
  assert.equal(searchMatchDetail(byId.get('preview-rail'),'edge fade').label,'交互机制');
  assert.ok(filterAssets(assets,{query:'scroll anchoring'}).some(a=>a.id==='virtual-scroll-lab'));
  assert.ok(filterAssets(assets,{query:'scroll anchoring'}).some(a=>a.id==='message-motion-lab'));
});

test('明确登记的多词机制按完整短语检索，不将通用滑杆等同于滚动吸附',()=>{
  const hits=filterAssets(assets,{query:'scroll snap'}).map(a=>a.id);
  assert.ok(hits.includes('scroll-snap-lab'));
  assert.ok(!hits.includes('elastic-range-slider'));
  assert.ok(!hits.includes('spring-detent-slider'));
  assert.equal(searchMatchDetail(byId.get('spring-detent-slider'),'滑杆 速度连续性').label,'交互机制');
  const fake={id:'fake',title:'Edge layout',subtitle:'Fade animation',description:'',type:'component',created:'2026-12-08'};
  assert.deepEqual(filterAssets([fake],{query:'edge fade'}),[]);
});
