import test from 'node:test';
import assert from 'node:assert/strict';
import {workbenchReducer} from '../src/workbench-reducer.js';
import {createWorkbenchState,DEFAULT_FILTERS} from '../assets/core/workbench-state.js';

const first={id:'first',title:'A',created:'2026-11-01',source:'local',type:'demo',tags:[],technologies:[]};
const second={...first,id:'second',title:'B'};
const initial={...createWorkbenchState(),favorites:new Set(),loading:true,catalogRevision:0};
const catalog={type:'catalog',assets:[first,second],categories:[],projects:[]};

test('仅失败后允许原位重试；重复点击只启动一次，保留原目录与深链接上下文',()=>{
  const failed=workbenchReducer({...initial,query:'B',view:'settings'},{type:'error',message:'503'});
  assert.equal(workbenchReducer(initial,{type:'retryCatalog'}),initial);
  const retry=workbenchReducer(failed,{type:'retryCatalog'});
  assert.equal(retry.loading,true);
  assert.equal(retry.error,null);
  assert.equal(retry.catalogRevision,1);
  assert.equal(retry.query,'B');
  assert.equal(workbenchReducer(retry,{type:'retryCatalog'}),retry);
  const linked={...second,versions:[{id:'alternate'}]};
  const loaded=workbenchReducer(retry,{...catalog,assets:[first,linked],routeAsset:'second',routeVariant:'alternate'});
  assert.equal(loaded.active,linked);
  assert.equal(loaded.versionId,'alternate');
  assert.equal(loaded.view,'settings');
  assert.equal(loaded.query,'B');
  assert.equal(loaded.loading,false);
  assert.equal(workbenchReducer(loaded,{type:'retryCatalog'}),loaded);
});

test('同步外页收藏不重置正在预览的资产；仅在收藏视图删除当前项时重新选中',()=>{
  const all=workbenchReducer({...initial,favorites:new Set(['first','second'])},catalog);
  const updated=workbenchReducer(all,{type:'syncFavorites',favorites:new Set(['second'])});
  assert.equal(updated.active,first);
  assert.equal(updated.favorites.size,1);
  assert.equal(workbenchReducer(updated,{type:'syncFavorites',favorites:new Set(['second'])}),updated);
  const liked=workbenchReducer(all,{type:'filter',kind:'favoritesOnly'});
  const changed=workbenchReducer(liked,{type:'syncFavorites',favorites:new Set(['second'])});
  assert.equal(changed.active,second);
  const empty=workbenchReducer(changed,{type:'syncFavorites',favorites:new Set()});
  assert.equal(empty.active,null);
  assert.equal(workbenchReducer(empty,{type:'syncFavorites',favorites:new Set(['first'])}).active,first);
});

test('失效和空白项目 ID 保持原意，不误显示首项；可主动选择并后退到失效态',()=>{
  for(const id of ['retired','','   ']){
    const missing=workbenchReducer(initial,{...catalog,routeAsset:id});
    assert.equal(missing.active,null);
    assert.equal(missing.missingAssetId,id);
    assert.equal(missing.error,null);
    assert.equal(workbenchReducer(missing,{type:'retryCatalog'}),missing);
    const filtered=workbenchReducer(missing,{type:'filter',kind:'category',value:'demo'});
    assert.equal(filtered.active,null);
    const recovered=workbenchReducer(filtered,{type:'select',id:'second'});
    assert.equal(recovered.active,second);
    assert.equal(recovered.missingAssetId,null);
    const back=workbenchReducer(recovered,{type:'navigate',asset:id,view:'library'});
    assert.equal(back.active,null);
    assert.equal(back.missingAssetId,id);
    const forward=workbenchReducer(back,{type:'navigate',asset:'second',view:'library'});
    assert.equal(forward.active,second);
    assert.equal(forward.missingAssetId,null);
  }
  assert.equal(workbenchReducer(initial,{...catalog,routeAsset:null}).active,first);
  assert.equal(workbenchReducer(initial,{...catalog,routeAsset:'second',categories:[]}).active,second);
});

test('历史导航恢复目录筛选并在无深链接资产时重选可见项；失效分类回落全部',()=>{
 const categories=[{id:'demo',label:'演示'},{id:'effect',label:'动效'}];
 const loaded=workbenchReducer({...initial,favorites:new Set(['first'])},{...catalog,categories,routeAsset:'second'});
 assert.equal(loaded.active,second);
 assert.equal(loaded.category,'all');
 // 后退到只保留关键词的历史条目：筛选生效，没有资产深链接时重选第一个可见项。
 const back=workbenchReducer(loaded,{type:'navigate',asset:null,view:'library',filters:{...DEFAULT_FILTERS,query:'A'}});
 assert.equal(back.query,'A');
 assert.equal(back.active,first);
 // 前进回资产深链接同时恢复默认目录状态。
 const forward=workbenchReducer(back,{type:'navigate',asset:'second',view:'library',filters:{...DEFAULT_FILTERS}});
 assert.equal(forward.query,'');
 assert.equal(forward.active,second);
 // 分享链接里的失效分类不影响目录加载。
 const missing=workbenchReducer({...initial,category:'retired'},{...catalog,categories});
 assert.equal(missing.category,'all');
 assert.equal(missing.active,first);
 const valid=workbenchReducer({...initial,category:'effect'},{...catalog,categories});
 assert.equal(valid.category,'effect');
 // 不存在目录资产时保持深链接失效态，不因筛选变化被悄悄覆盖。
 const absent=workbenchReducer(loaded,{type:'navigate',asset:'gone',view:'library',filters:{...DEFAULT_FILTERS,sort:'az'}});
 assert.equal(absent.missingAssetId,'gone');
 assert.equal(absent.sort,'az');
});

test('目录就绪后历史导航到失效分类也会回落，同时保留资产和有效查询',()=>{
 const loaded=workbenchReducer(initial,{...catalog,categories:[{id:'demo',label:'演示'}]});
 const back=workbenchReducer(loaded,{type:'navigate',view:'library',asset:'second',filters:{category:'retired',query:'A'}});
 assert.equal(back.category,'all');
 assert.equal(back.query,'A');
 assert.equal(back.active,second);
});

test('同步相同收藏的不同顺序时更新导出顺序，同时保留当前预览',()=>{
 const loaded=workbenchReducer({...initial,favorites:new Set(['first','second'])},catalog);
 const next=workbenchReducer(loaded,{type:'syncFavorites',favorites:new Set(['second','first'])});
 assert.equal(next.active,loaded.active);
 assert.deepEqual([...next.favorites],['second','first']);
});
