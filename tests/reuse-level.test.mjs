import test from 'node:test';
import assert from 'node:assert/strict';
import {exampleAsset,mountLibrary} from './helpers/workbench-harness.mjs';
import {readFileSync} from 'node:fs';
import {filterAssets,reuseLevelOf,REUSE_LEVELS,REUSE_FILTERS} from '../assets/core/catalog.js';
import {groupCatalogAssets} from '../assets/core/projects.js';
import {createWorkbenchState,DEFAULT_FILTERS,setCatalogReuse,resetCatalogFilters,hasActiveCatalogFilters} from '../assets/core/workbench-state.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

const sample=(extra={})=>{
  const base={
    id:'x',title:'样本',type:'component',source:'local',description:'',
    technologies:['HTML'],featured:false,created:'2026-11-21',
    preview:'demos/components/x/index.html',code:'demos/components/x/index.html'
  };
  return Object.assign(base,extra);
};

test('复用主组从既有元数据派生，不引入新 schema 字段',()=>{
  assert.equal(reuseLevelOf(sample({curated:true,curationStage:'stable'})),'verified');
  assert.equal(reuseLevelOf(sample({curated:true,curationStage:'draft'})),'sample');
  assert.equal(reuseLevelOf(sample({bundleFiles:['a.html']})),'installable');
  assert.equal(reuseLevelOf(sample({copyable:true})),'copyable');
  assert.equal(reuseLevelOf(sample({copyable:false})),'sample');
  assert.equal(reuseLevelOf(sample({source:'external'})),'reference');
});

test('旧复用筛选仍精确匹配主组',()=>{
  const assets=[
    sample({id:'c',copyable:true}),
    sample({id:'s',copyable:false}),
    sample({id:'r',source:'external',type:'reference'})
  ];
  assert.deepEqual(filterAssets(assets,{reuse:'copyable'}).map(a=>a.id),['c']);
  assert.deepEqual(filterAssets(assets,{reuse:'sample'}).map(a=>a.id),['s']);
  assert.deepEqual(filterAssets(assets,{reuse:'reference'}).map(a=>a.id),['r']);
  assert.equal(filterAssets(assets,{}).length,3);
});

test('精选定稿只影响主组，单文件和 ZIP 能力可与收藏及其他条件组合',()=>{
  const both=sample({copyable:true,bundleFiles:['demos/components/x/index.html']});
  const stable={...both,id:'stable',curated:true,curationStage:'stable'};
  const items=[both,stable,sample({id:'other'})];
  const favorites=new Set([stable.id]);
  assert.deepEqual(filterAssets(items,{reuse:'verified'}),[stable]);
  assert.deepEqual(filterAssets(items,{reuse:'installable'}),[both]);
  assert.deepEqual(filterAssets(items,{reuse:'copyable'}),[]);
  for(const reuse of ['singleFile','standaloneBundle']){
    assert.deepEqual(new Set(filterAssets(items,{reuse})),new Set([both,stable]));
    assert.deepEqual(filterAssets(items,{reuse,favoritesOnly:true,technology:'HTML'},favorites),[stable]);
    assert.deepEqual(filterAssets(items,{reuse,source:'external'}),[]);
  }
});

test('状态协议：reuse 属于默认筛选，可设置、校验并随重置清除',()=>{
  const state=createWorkbenchState();
  assert.equal(state.reuse,'');
  assert.equal(DEFAULT_FILTERS.reuse,'');
  assert.equal(hasActiveCatalogFilters(state),false);
  for(const {id} of REUSE_FILTERS){
    setCatalogReuse(state,id);
    assert.equal(state.reuse,id);
  }
  assert.equal(hasActiveCatalogFilters(state),true);
  assert.throws(()=>setCatalogReuse(state,'bogus'),RangeError);
  resetCatalogFilters(state);
  assert.equal(state.reuse,'');
  assert.equal(hasActiveCatalogFilters(state),false);
});

test('主组保持历史 ID 并准确描述文件和评审阶段',()=>{
  const css=readFileSync(new URL('../assets/ui/directory-controls.css',import.meta.url),'utf8');
  assert.match(css,/\.directory-facet-field select \{width:100%/);
  assert.deepEqual(Object.fromEntries(REUSE_LEVELS.map(({id,label})=>[id,label])),{
    verified:'精选定稿',installable:'独立 ZIP',copyable:'单文件',sample:'本地实现',reference:'外部项目'
  });
  assert.equal(new Set(REUSE_FILTERS.map(filter=>filter.id)).size,REUSE_FILTERS.length);
  // 保持主组名称在四个全角字符以内，ZIP 和空格按半角计。
  for(const level of REUSE_LEVELS){
    const width=[...level.label].reduce((sum,char)=>sum+(/[A-Z ]/.test(char)?1:2),0);
    assert.ok(width<=8,'主组标签过长：'+level.label);
  }
});

test('公开清单按复用主组逐项分区，每个 ID 只出现一次且旧筛选命中原组',()=>{
  const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
  const groups=groupCatalogAssets(assets,'reuse');
  const ids=items=>items.map(asset=>asset.id).sort();
  assert.deepEqual(ids(groups.flatMap(group=>group.items)),ids(assets));
  for(const level of REUSE_LEVELS){
    const group=groups.find(item=>item.id===level.id);
    if(group)assert.equal(group.name,level.label);
    assert.deepEqual(ids(group?.items||[]),ids(filterAssets(assets,{reuse:level.id})));
  }
  const valid=new Set(REUSE_LEVELS.map(l=>l.id));
  const counts={};
  for(const asset of assets){
    const level=reuseLevelOf(asset);
    assert.ok(valid.has(level),asset.id+' 派生出未知复用程度');
    counts[level]=(counts[level]||0)+1;
  }
  // 仅核对主组的量级，允许同一资产命中不同能力筛选。
  // 2026-12-09 精选收拢删除 364 条 design-style 资产（全部属 sample 级），sample 由 464 降至 100。
  // 该分布一旦骤变需人工确认是否是元数据回归。
  assert.ok(counts.sample>50&&counts.sample<200,'本地实现条数异常：'+JSON.stringify(counts));
  assert.ok(counts.reference>20&&counts.reference<120,'外部项目条数异常：'+JSON.stringify(counts));
  assert.ok((counts.copyable||0)>0,'可复制条数异常');
});

test('W15 真实复用下拉只列当前可选项，组合收藏后仍按单文件能力筛选',async t=>{
  // beta 只满足收藏，gamma 只满足单文件，只有 alpha 同时满足。
  const items=['alpha','beta','gamma'].map(id=>exampleAsset(id,{copyable:id!=='beta'}));
  const {get,click,select,ids}=await mountLibrary(t,{items});
  assert.deepEqual(ids().sort(),['alpha','beta','gamma']);
  await click('#preview-favorite');
  await click('[data-open="beta"]');
  await click('#preview-favorite');
  await click('[data-favorites]');
  assert.deepEqual(ids().sort(),['alpha','beta']);
  await click('.directory-filter-toggle');
  const field=get('#reuse-filter');
  assert.equal(field.getAttribute('aria-label'),'按复用条件筛选');
  assert.deepEqual([...field.options].map(o=>[o.value,o.textContent]),
    [['','全部复用'],...REUSE_FILTERS.filter(f=>!f.legacy).map(f=>[f.id,f.label])]);
  select('#reuse-filter','singleFile');
  assert.deepEqual(ids(),['alpha']);
  assert.equal(get('#favorite-count').textContent,'2');
  select('#reuse-filter','');
  assert.deepEqual(ids().sort(),['alpha','beta']);
});
