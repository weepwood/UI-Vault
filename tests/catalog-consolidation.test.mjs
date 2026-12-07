import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {THEME_GROUPS,compactThemeBrowse,consolidatedThemeOf,relatedThemeAssets} from '../assets/core/catalog-consolidation.js';
import {filterAssets} from '../assets/core/catalog.js';
const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
const byId=new Map(assets.map(a=>[a.id,a]));
test('只合并经过核对的同主题入口，保留各自真实预览与双向关系',()=>{
 const ids=THEME_GROUPS.flatMap(g=>[g.primary,g.alternate]);
 assert.equal(ids.length,new Set(ids).size);
 for(const group of THEME_GROUPS){
  const a=byId.get(group.primary),b=byId.get(group.alternate);
  assert.ok(a&&b);assert.equal(a.type,'style');assert.equal(b.type,'style');
  assert.equal(a.projectId,b.projectId);assert.equal(a.subtitle,b.subtitle);
  assert.notEqual(a.preview,b.preview);
  assert.equal(consolidatedThemeOf(a),group);
  assert.deepEqual(relatedThemeAssets(a,assets),[b]);
  assert.deepEqual(relatedThemeAssets(b,assets),[a]);
  assert.deepEqual(relatedThemeAssets({...a,privateSnapshot:true},assets),[]);
 }
});
test('默认精简不影响收藏、选中深链接、明确过滤或缺失代表的资产',()=>{
 const compact=compactThemeBrowse(assets);
 assert.equal(compact.length,assets.length-THEME_GROUPS.length);
 for(const g of THEME_GROUPS){
  const a=byId.get(g.primary),b=byId.get(g.alternate);
  assert.ok(compact.includes(a));assert.ok(!compact.includes(b));
  assert.ok(compactThemeBrowse(assets,{activeId:b.id}).includes(b));
  assert.ok(compactThemeBrowse(assets,{favorites:new Set([b.id])}).includes(b));
  assert.deepEqual(compactThemeBrowse([b]),[b]);
  assert.ok(filterAssets(assets,{query:b.subtitle}).some(x=>x.id===b.id));
 }
});
