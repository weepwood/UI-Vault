import test from 'node:test';
import assert from 'node:assert/strict';
import {createMaterialHistory,reduceMaterialHistory} from '../src/components/material-history.js';
import {MATERIAL_DEFAULTS} from '../src/components/material-contract.js';
const apply=(state,...actions)=>actions.reduce(reduceMaterialHistory,state);
test('真实材质拖拽事务只产生一次撤销，重做及取消保留状态',()=>{
 const initial=createMaterialHistory(MATERIAL_DEFAULTS);
 const changed=apply(initial,{type:'begin'},{type:'patch',patch:{gradientMidPosition:60}},{type:'patch',patch:{gradientMidPosition:80}},{type:'end'});
 assert.equal(changed.past.length,1);assert.equal(changed.values.gradientMidPosition,80);
 const undone=apply(changed,{type:'undo'});assert.equal(undone.values.gradientMidPosition,50);
 assert.equal(apply(undone,{type:'redo'}).values.gradientMidPosition,80);
 const cancelled=apply(undone,{type:'begin'},{type:'patch',patch:{gradientMidPosition:10}},{type:'cancel'});
 assert.equal(cancelled.values.gradientMidPosition,50);assert.equal(cancelled.future.length,1);
 assert.equal(apply(cancelled,{type:'patch',patch:{gradientAngle:90}}).future.length,0);
 assert.throws(()=>apply(initial,{type:'patch',patch:{gradientAngle:400}}),/无效参数/);
});
test('历史不记录空操作，事务期间拒绝撤销，最多保留50项',()=>{
 let state=createMaterialHistory(MATERIAL_DEFAULTS);
 assert.deepEqual(apply(state,{type:'begin'},{type:'end'}),state);
 for(let i=0;i<70;i++)state=apply(state,{type:'patch',patch:{gradientAngle:i}});
 assert.equal(state.past.length,50);
 const active=apply(state,{type:'begin'});assert.equal(apply(active,{type:'undo'}),active);
});
