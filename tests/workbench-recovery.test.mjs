import test from 'node:test';
import assert from 'node:assert/strict';
import {workbenchReducer} from '../src/workbench-reducer.js';
import {createWorkbenchState} from '../assets/core/workbench-state.js';

const first={id:'first',title:'A',source:'local',type:'demo',tags:[],technologies:[]};
const second={...first,id:'second',title:'B'};
const initial={...createWorkbenchState(),favorites:new Set(),loading:true,catalogRevision:0};
const catalog={type:'catalog',assets:[first,second],categories:[],projects:[]};

test('仅失败后允许原位重试；重复点击只启动一次，保留原目录与深链接上下文',()=>{
  const failed=workbenchReducer({...initial,query:'B'},{type:'error',message:'503'});
  assert.equal(workbenchReducer(initial,{type:'retryCatalog'}),initial);
  const retry=workbenchReducer(failed,{type:'retryCatalog'});
  assert.equal(retry.loading,true);
  assert.equal(retry.error,null);
  assert.equal(retry.catalogRevision,1);
  assert.equal(retry.query,'B');
  assert.equal(workbenchReducer(retry,{type:'retryCatalog'}),retry);
  const loaded=workbenchReducer(retry,{...catalog,routeAsset:'second'});
  assert.equal(loaded.active,second);
  assert.equal(loaded.loading,false);
  assert.equal(workbenchReducer(loaded,{type:'retryCatalog'}),loaded);
});
