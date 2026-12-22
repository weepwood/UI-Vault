import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {directoryGroups,directoryRows,THEME_GROUPS,compactThemeBrowse,consolidatedThemeOf,relatedThemeAssets} from '../assets/core/catalog-consolidation.js';
import {filterAssets} from '../assets/core/catalog.js';
const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
const byId=new Map(assets.map(a=>[a.id,a]));
test('只合并经过核对的同主题入口，保留各自真实预览、指南、许可和双向关系',()=>{
 const ids=THEME_GROUPS.flatMap(g=>[g.primary,...g.alternates]);
 assert.equal(ids.length,new Set(ids).size);
 for(const group of THEME_GROUPS){
  const members=[group.primary,...group.alternates].map(id=>byId.get(id));
  assert.equal(new Set(members.map(a=>a.preview)).size,members.length);
  for(const a of members){
   assert.ok(['style','design-style'].includes(a.type));
   assert.equal(a.source,'local');
   assert.ok(a.license&&a.designGuidePath&&existsSync(new URL('../'+a.designGuidePath,import.meta.url)),a.id);
   assert.equal(consolidatedThemeOf(a),group);
   assert.deepEqual(relatedThemeAssets(a,assets),members.filter(b=>b!==a));
   assert.deepEqual(relatedThemeAssets({...a,privateSnapshot:true},assets),[]);
  }
 }
});
test('默认精简不影响收藏、选中深链接、搜索或缺失代表的资产',()=>{
 const compact=compactThemeBrowse(assets);
 assert.equal(compact.length,assets.length-THEME_GROUPS.reduce((n,g)=>n+g.alternates.length,0));
 for(const g of THEME_GROUPS){
  const a=byId.get(g.primary);assert.ok(compact.includes(a));
  for(const id of g.alternates){
   const b=byId.get(id);
   assert.ok(!compact.includes(b));
   assert.ok(compactThemeBrowse(assets,{activeId:id}).includes(b));
   assert.ok(compactThemeBrowse(assets,{favorites:new Set([id])}).includes(b));
   assert.deepEqual(compactThemeBrowse([b]),[b]);
   assert.ok(filterAssets(assets,{query:b.title}).some(x=>x.id===id));
  }
 }
});
test('跨来源三项归组只隐藏未收藏且非当前的备选项，来源筛选仍显示独立资产',()=>{
 const g=THEME_GROUPS.find(g=>g.primary==='atlas-glass');
 const [a,b,c]=[g.primary,...g.alternates].map(id=>byId.get(id));
 assert.deepEqual(compactThemeBrowse([a,b,c]),[a]);
 assert.deepEqual(compactThemeBrowse([a,b,c],{activeId:c.id,favorites:new Set([b.id])}),[a,b,c]);
 assert.deepEqual(compactThemeBrowse([b,c]),[b,c]);
 assert.deepEqual(filterAssets([a,b,c],{projectId:c.projectId}),[c]);
 assert.deepEqual(relatedThemeAssets(a,[a,{...b,privateSnapshot:true},c]),[c]);
});

test('柔和渐变、Y2K、像素复古各自收拢入口，不把不同机制当作重复',()=>{
 const compact=compactThemeBrowse(assets);
 const expected=[
  ['atlas-soft-gradient','atlas-frame-gradient','website-style-soft-gradient'],
  ['atlas-y2k','website-style-y2k-futurism'],
  ['atlas-pixel','website-style-8-bit'],
 ];
 for(const [primary,...alternates] of expected){
  const a=byId.get(primary);
  assert.deepEqual(consolidatedThemeOf(a)?.alternates,alternates);
  assert.ok(compact.includes(a));
  for(const id of alternates){
   const b=byId.get(id);
   assert.ok(b.designGuidePath&&b.license&&b.preview);
   assert.ok(!compact.includes(b));
   assert.ok(compactThemeBrowse(assets,{activeId:id}).includes(b));
   assert.ok(compactThemeBrowse(assets,{favorites:new Set([id])}).includes(b));
   assert.ok(relatedThemeAssets(b,assets).includes(a));
  }
 }
 for(const id of ['atlas-frame-retro','website-style-brutalist-web-design','atlas-client-material','gradient-mesh-background']){
  const a=byId.get(id);
  assert.ok(a&&compact.includes(a),id);
 }
});

test('归并目录的组内相邻、完整展开、私有隔离和收藏可见性',()=>{
 const matches=filterAssets(assets);
 const index=directoryGroups(matches);
 const collapsed=directoryRows(matches,index);
 assert.equal(collapsed.length,matches.length-index.parents.size);
 const all=directoryRows(matches,index,{expanded:new Set(index.heads.keys())});
 assert.equal(all.length,matches.length);
 assert.deepEqual(new Set(all),new Set(matches));
 for(const [head,group] of index.heads){
   const start=all.findIndex(item=>item.id===head);
   assert.deepEqual(all.slice(start+1,start+group.count),group.others);
   const pinned=group.others[0];
   assert.ok(directoryRows(matches,index,{favorites:new Set([pinned.id])}).includes(pinned));
   assert.ok(directoryRows(matches,index,{activeId:pinned.id}).includes(pinned));
 }
 const pair=[byId.get('dither-background'),{...byId.get('interactive-grid-lab'),privateSnapshot:true}];
 assert.deepEqual(directoryRows(pair,directoryGroups(pair)),pair);
});
