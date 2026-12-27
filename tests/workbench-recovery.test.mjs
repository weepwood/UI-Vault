import test from 'node:test';
import assert from 'node:assert/strict';
import {workbenchReducer} from '../src/workbench-reducer.js';
import {createWorkbenchState} from '../assets/core/workbench-state.js';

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
