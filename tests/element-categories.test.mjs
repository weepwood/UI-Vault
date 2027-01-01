import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act} from 'react';
import {decodeAssetIndex,decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {ELEMENT_CATEGORIES,elementCategoryOf,elementCounts} from '../assets/core/element-categories.js';
import {filterAssets} from '../assets/core/catalog.js';
import {searchCommandAssets} from '../assets/core/global-search.js';
import {snapshotFilters} from '../assets/core/filter-presets.js';
import {createWorkbenchState,setCatalogData} from '../assets/core/workbench-state.js';
import {exampleAsset,mountLibrary,mountCatalog} from './helpers/workbench-harness.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../content/'+name,import.meta.url),'utf8'));
const assets=decodeAssetManifest(read('assets.json'));
const index=decodeAssetIndex(read('assets.index.json'));
const types=read('categories.json');
const ids=items=>items.map(item=>item.id);
const buttons=['magnetic-button','magnet-button-lab','rainbow-button-lab','shimmer-button-lab',
  'hold-to-confirm-button','action-swap-button','like-particle-button','confetti-lab','menu-button-lab'];
test('公开索引和全文所属元素一致，每项只计一次，分类总数等于完整目录',()=>{
  const counts=elementCounts(index);
  assert.equal(ELEMENT_CATEGORIES.length,12);
  assert.equal(new Set(ids(ELEMENT_CATEGORIES)).size,12);
  assert.deepEqual(index.map(elementCategoryOf),assets.map(elementCategoryOf));
  const seen=new Set();
  for(const {id} of ELEMENT_CATEGORIES){
    assert.ok(!ids(types).includes(id),id);
    const matches=filterAssets(assets,{category:id});
    assert.ok(matches.length>0,id);
    assert.equal(counts.get(id),matches.length,id);
    for(const asset of matches){
      assert.equal(elementCategoryOf(asset),id);
      assert.ok(!seen.has(asset.id),asset.id);
      seen.add(asset.id);
    }
  }
  assert.deepEqual(seen,new Set(ids(assets)));
  assert.equal([...counts.values()].reduce((a,b)=>a+b),assets.length);
  assert.ok(assets.length-counts.get('inspiration')>=324);
});
test('按钮以主控件为准，跨磁吸和粒子家族，排除背景、次要按钮和整页风格',()=>{
  const results=ids(filterAssets(assets,{category:'button'}));
  for(const id of buttons)assert.ok(results.includes(id),id);
  for(const id of ['floating-action-menu','magnetic-view-switcher','magnetic-hover-lab','particle-burst-lab',
    'background-beams','animated-hero-section','mirror-google-homepage','atlas-glass'])assert.ok(!results.includes(id),id);
  assert.equal(elementCategoryOf(exampleAsset('demo',{type:'layout',title:'产品页',tags:['按钮']})),'pages');
  assert.equal(elementCategoryOf(exampleAsset('demo',{title:'渐变背景',subtitle:'通过按钮切换',tags:['按钮']})),'motion');
  assert.equal(elementCategoryOf(exampleAsset('demo',{type:'style',title:'复古按钮'})),'inspiration');
  assert.equal(elementCategoryOf(exampleAsset('demo',{title:'底部按钮'})),'button');
  assert.equal(elementCategoryOf(exampleAsset('demo',{tags:['卡片','动效']})),'cards');
  assert.equal(elementCategoryOf(exampleAsset('demo',{tags:['搜索']})),'search');
  assert.equal(elementCategoryOf(exampleAsset('demo',{tags:['菜单按钮说明']})),'inspiration');
});
test('元素、全文、收藏、次级筛选与标签取交集，保存方案与收藏搜索保持范围',()=>{
  const state=setCatalogData(createWorkbenchState(),assets,types);
  const favorites=new Set(['magnet-button-lab','magnetic-button','magnetic-view-switcher','spotlight-card']);
  const filters=snapshotFilters({category:'button',favoritesOnly:true,query:'磁吸',tag:'手工精选',importedOnly:true,curatedOnly:true});
  assert.deepEqual(ids(filterAssets(assets,filters,favorites)),['magnet-button-lab']);
  assert.deepEqual(ids(searchCommandAssets(assets,'fav:1 type:button',state.labels,{favorites})).sort(),
    ['magnet-button-lab','magnetic-button']);
  for(const type of types){
    assert.deepEqual(ids(filterAssets(assets,{category:type.id})).sort(),ids(assets.filter(item=>item.type===type.id)).sort());
  }
});
test('原类型链接冷启动仍使用旧类型，切换到元素和返回历史均恢复目录',async t=>{
  const items=[exampleAsset('first',{tags:['按钮']}),exampleAsset('second',{title:'提示框',type:'effect'})];
  const catalog={'assets.json':items,'categories.json':types,'projects.json':[{id:'demo',name:'组件库'}]};
  const {find}=await mountCatalog(t,'/UI-Vault/?category=component&keep=1',
    name=>Object.hasOwn(catalog,name)?Response.json(catalog[name]):new Response('',{status:404}));
  const {window}=globalThis;
  const {history,location}=window;
  assert.equal(find('.directory-title').textContent,'界面组件');
  assert.equal(find('#gallery [data-open]').dataset.open,'first');
  assert.equal(find('#category-nav [data-category=component]'),null);
  // 模拟 DOM 不加载子页面，仍提供 iframe 导航接口。
  t.mock.getter(window.HTMLIFrameElement.prototype,'contentWindow',()=>({location:{replace(){}},postMessage(){}}));
  await act(async()=>find('[data-category=feedback]').click());
  assert.equal(find('#gallery [data-open]').dataset.open,'second');
  assert.equal(new URL(location.href).searchParams.get('keep'),'1');
  act(()=>{
    history.pushState(null,'','/UI-Vault/?category=effect');
    window.dispatchEvent(new window.PopStateEvent('popstate'));
  });
  assert.equal(find('.directory-title').textContent,'动效实验');
  act(()=>history.back());
  assert.equal(find('.directory-title').textContent,'弹层与反馈');
});
test('工作台逐项列出同家族按钮，次级条件双向叠加，清除和排序沿用预览节点',async t=>{
  const items=[
    exampleAsset('magnet-button-lab',{curated:true,originRepo:'example-project',tags:['按钮','磁吸']}),
    exampleAsset('magnetic-button',{tags:['按钮','磁吸']}),
    exampleAsset('plain-button',{tags:['按钮'],originRepo:'example-project'}),
    exampleAsset('tilt-card',{tags:['卡片']})
  ];
  const {all,click,select,ids:rows,get,find,watchPreview,window}=await mountLibrary(t,{items});
  const check=watchPreview();
  assert.equal(all('#category-nav .nav-button').length,12);
  assert.equal(find('#sidebar [data-curated],#sidebar [data-imported]'),null);
  await click('[data-category=button]');
  assert.equal(get('.directory-title').textContent,'按钮');
  assert.equal(get('.result-count').textContent,'3 个样式');
  assert.equal(get('#results-status').textContent,'按钮 · 3 个样式');
  assert.equal(get('[data-category=button] .filter-count').textContent,'3');
  assert.equal(find('.directory-similar'),null);
  assert.deepEqual(rows().sort(),ids(items.slice(0,3)).sort());
  await click('#sort + button');
  await click('#sort-listbox [data-value=az]');
  await click('.directory-filter-toggle');
  assert.equal(get('#curated-count').textContent,'1');
  assert.equal(get('#imported-count').textContent,'2');
  await click('[data-imported]');
  assert.equal(rows().length,2);
  await click('[data-curated]');
  assert.deepEqual(rows(),['magnet-button-lab']);
  assert.equal(get('#imported-count').textContent,'1');
  assert.equal(get('.directory-filter-toggle').textContent,'筛选 · 2');
  select('#tag-filter','磁吸');
  await click('[aria-label="移除筛选：手工精调"]');
  assert.deepEqual(rows(),['magnet-button-lab']);
  await click('[data-imported]');
  assert.equal(rows().length,2);
  assert.equal(get('[data-category=button] .filter-count').textContent,'3');
  await click('[data-category=all]');
  assert.equal(rows().length,4);
  assert.equal(get('#sort').value,'az');
  assert.equal(new URL(window.location.href).searchParams.has('tag'),false);
  check();
});
