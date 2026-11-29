import test from 'node:test';
import assert from 'node:assert/strict';
import {workbenchReducer} from '../src/workbench-reducer.js';
import {createWorkbenchState} from '../assets/core/workbench-state.js';
import {DEFAULT_SETTINGS} from '../assets/core/settings.js';
const first={id:'first',title:'A',type:'demo',source:'local',featured:true,created:'2026-11-01',tags:[],technologies:['HTML']};
const second={...first,id:'second',title:'B',featured:false};
test('纯 reducer 无 DOM 可独立执行，查询、收藏与选择保持资产身份',()=>{
 const initial={...createWorkbenchState(),favorites:new Set(),preferences:{...DEFAULT_SETTINGS},loading:true,versionId:'original'};
 const loaded=workbenchReducer(initial,{type:'catalog',assets:[first,second],categories:[{id:'demo',label:'Demo'}],projects:[]});
 assert.equal(loaded.active,first);assert.equal(initial.active,null);
 const query=workbenchReducer(loaded,{type:'query',value:'no-match'});
 assert.equal(query.active,first);assert.equal(query.query,'no-match');assert.equal(loaded.query,'');
 const liked=workbenchReducer(query,{type:'favorite',id:'second'});
 assert.equal(liked.favorites.has('second'),true);assert.equal(query.favorites.size,0);
 const selected=workbenchReducer(liked,{type:'select',id:'second'});assert.equal(selected.active,second);
});
