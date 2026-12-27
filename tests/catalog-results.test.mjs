import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createElement} from 'react';
import {render,setupReactDom} from './helpers/react-harness.mjs';
import {datasets} from '../scripts/lib/workbench-baseline.mjs';
import {filterAssets,catalogFacetOptions} from '../assets/core/catalog.js';
import {directoryGroups,directoryRows} from '../assets/core/catalog-consolidation.js';
import {createWorkbenchState} from '../assets/core/workbench-state.js';
import {createCatalogSelector} from '../src/useCatalogResults.js';
import {workbenchReducer} from '../src/workbench-reducer.js';

// 只挂载真实协调 Hook，不渲染数千个 DOM 节点，也不访问宿主存储或网络。
async function mountResults(t,raw){
  setupReactDom();
  const {window}=globalThis;
  window.history.replaceState(null,'','/');
  for(const [key,value] of Object.entries({localStorage:new window.Storage(),matchMedia:window.matchMedia.bind(window)})){
    const original=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  }
  const files=new Map(['assets.index','categories','projects'].map((name,i)=>['/content/'+name+'.json',raw[i]]));
  files.set('/content/preview-health.json','{}');
  t.mock.method(globalThis,'fetch',async(input,{signal})=>{
    // 目录选择器必须能在详情仍未到达时给出完整、稳定的索引字段结果。
    if(/assets[.]detail-\d{2}[.]json$/.test(input)){
      return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
    }
    const url=new URL(input);
    assert.equal(url.origin,window.location.origin);
    assert.ok(files.has(url.pathname));
    return new Response(files.get(url.pathname));
  });
  const {useWorkbench}=await import('../src/useWorkbench.js');
  let app,tree;
  function Probe(){app=useWorkbench();return null;}
  await act(async()=>{tree=render(createElement(Probe));});
  t.after(()=>tree.unmount());
  assert.equal(app.state.error,null);
  assert.equal(app.state.loading,false);
  return action=>{
    if(action)act(()=>app.dispatch(action));
    return app;
  };
}

const ids=rows=>rows.map(item=>item.id);
const preset=filters=>({type:'preset',filters});
const facet=(key,value)=>({type:'facet',key,value});
const catalog=await datasets('source');

for(const {kind,assets,raw,queries,technology} of catalog){
  test('A07 '+kind+' 目录与直接筛选的有序 ID、预览选择及全部分面计数一致',async t=>{
    const run=await mountResults(t,raw);
    const initial=run().state;
    assert.equal(initial.assets.length,assets.length);
    let reference={...initial,...createWorkbenchState(),loading:true};
    function check(action,compact=false){
      // 保留原先按全部条件一次筛选的 reducer 作为对照，不能用新选择器计算期望值。
      reference=workbenchReducer(reference,action);
      const {state,filtered,facets,tags}=action.type==='catalog'?run():run(action);
      const message=kind+' '+(action.type==='catalog'?'catalog':JSON.stringify(action));
      assert.equal(state.active?.id,reference.active?.id,message);
      assert.equal(state.versionId,reference.versionId,message);
      assert.equal(state.missingAssetId,reference.missingAssetId,message);
      const {assets,favorites,tag,style,technology,source,projectId,...base}=reference;
      const selected={tag,style,technology,source,projectId};
      const ordered=filterAssets(assets,{...base,includeDetail:false},favorites);
      const visible=Object.values(selected).some(Boolean)?filterAssets(assets,{...reference,includeDetail:false},favorites):ordered;
      const rows=compact?directoryRows(visible,directoryGroups(visible),{activeId:reference.active?.id,favorites}):visible;
      assert.deepEqual(ids(filtered),ids(rows),message);
      assert.deepEqual(facets,catalogFacetOptions(ordered,selected),message);
      assert.deepEqual(tags,facets.tag.map(item=>item.value),message);
    }
    check({type:'catalog',assets,categories:initial.categories,projects:initial.projects},true);
    for(const query of queries)check(preset({query}));
    check({type:'query',value:kind==='real'?'玻璃 动效':'Stress 042'});
    check(preset({query:kind==='real'?'React':'Stress'}));
    check(facet('technology',technology));
    check(facet('technology',[technology,'missing']));
    check(facet('source','local'));
    check(facet('projectId','ui-vault'));
    check({type:'tag',value:'组件'});
    check(facet('style',['极简','missing']));
    check({type:'clearFacets'});
    check({type:'reset'},true);
    check(facet('technology',[technology,kind==='real'?'HTML':'Tech 010']));
    for(const value of ['az','newest','project'])check({type:'sort',value});
    check({type:'group',value:'technology'});
    check({type:'clearFacets'});
    check({type:'filter',kind:'category',value:kind==='real'?'component':'demo'});
    check({type:'filter',kind:'importedOnly'});
    check({type:'filter',kind:'curatedOnly'});
    check({type:'filter',kind:'category',value:'all'});
    check({type:'reuse',value:'singleFile'});
    check({type:'reset'},true);
    const [first,second]=assets;
    check({type:'favorite',id:first.id},true);
    check({type:'filter',kind:'favoritesOnly'});
    check({type:'syncFavorites',favorites:new Set([second.id])});
    check({type:'favorite',id:second.id});
    check({type:'navigate',view:'library',asset:'missing'});
    check({type:'reset'},true);
    check({type:'navigate',view:'library'},true);
  });
}

test('同一方案只评分一次，分面、普通收藏和分组复用有序范围，范围变化及时失效',async t=>{
  const run=await mountResults(t,[JSON.stringify({format:'ui-vault-assets-index/2',strings:[],assets:[]}), '[]','[]']);
  let reads=0;
  const assets=['a','b'].map((id,i)=>({id,title:id,type:'demo',source:'local',created:'2026-01-01',
    technologies:[i?'Vue':'React'],tags:[],description:'正文',get subtitle(){reads++;return '示例';}}));
  const load=label=>({type:'catalog',assets,categories:[{id:'demo',label}],projects:[]});
  run(load('演示'));
  const initial=run(preset({query:'演示'}));
  assert.equal(reads,assets.length);
  assert.deepEqual(ids(initial.filtered),['a','b']);
  assert.deepEqual(ids(run(facet('technology','Vue')).filtered),['b']);
  run({type:'clearFacets'});
  const grouped=run({type:'group',value:'technology'});
  const liked=run({type:'favorite',id:'a'});
  assert.equal(reads,assets.length);
  assert.strictEqual(liked.facets,grouped.facets);
  assert.deepEqual(ids(run({type:'filter',kind:'favoritesOnly'}).filtered),['a']);
  assert.deepEqual(ids(run({type:'syncFavorites',favorites:new Set(['b'])}).filtered),['b']);
  assert.deepEqual(run(load('新分类')).filtered,[]);
  assert.deepEqual(ids(run({type:'query',value:'新分类'}).filtered),['b']);
});

test('工作台之间不共享结果，替换资产或分类映射时即使 ID 相同也重新匹配',()=>{
  const first=createCatalogSelector(),second=createCatalogSelector();
  const item={id:'same',title:'A',type:'demo',tags:[],technologies:[],created:'2026-01-01'};
  const state={...createWorkbenchState(),favorites:new Set(),query:'样本',assets:[item],labels:{demo:'样本'}};
  const result=first(state);
  assert.equal(result.matches[0],item);
  assert.notStrictEqual(second(state).matches,result.matches);
  assert.deepEqual(second({...state,labels:{demo:'其他'}}).matches,[]);
  assert.strictEqual(first(state),result);
  const replacement={...item,title:'B'};
  assert.equal(first({...state,assets:[replacement]}).matches[0],replacement);
});
