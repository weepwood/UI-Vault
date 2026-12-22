import test from 'node:test';
import assert from 'node:assert/strict';
import {createNumberFieldModel} from '../src/components/number-field.js';
test('十进制精确步进、负值、范围和步进基点',()=>{
 const model=createNumberFieldModel({min:-0.3,max:0.9,step:0.1});
 assert.equal(model.stepBy(0.1,2),0.3);
 assert.equal(model.stepBy(-0.3,3),0);
 assert.equal(model.stepBy(0.9,1000000000),0.9);
 assert.equal(model.stepBy(0.9,-1000000000),-0.3);
 assert.equal(model.parse('+.3000'),0.3);
 assert.equal(model.parse('-0'),0);
 assert.equal(model.format(0.3),'0.3');
 for(const raw of ['','-','NaN','Infinity','0.35','1','-0.4','1e-1','0x1','1px','0.30000001'])assert.equal(model.parse(raw),null,raw);
 const offset=createNumberFieldModel({min:0.05,max:0.25,step:0.1});
 assert.equal(offset.parse('0.15'),0.15);
 assert.equal(offset.parse('0.2'),null);
});
test('无效域、非法步进和宿主非法值不能被静默修正',()=>{
 for(const domain of [{min:0,max:1,step:0},{min:0,max:1,step:0.3},{min:2,max:1,step:1},{min:0,max:Infinity,step:1},{min:0,max:1,step:1e-7}])assert.throws(()=>createNumberFieldModel(domain),RangeError);
 const model=createNumberFieldModel({min:0,max:1,step:0.1});
 assert.throws(()=>model.stepBy(0.15,1),RangeError);
 assert.throws(()=>model.stepBy(0.1,0.5),RangeError);
 assert.throws(()=>model.format(NaN),RangeError);
});
