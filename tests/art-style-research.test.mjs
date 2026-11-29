import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {palette,contrast,fresnel,ggx,escape,rng,nearest,reaction,grayScott,valueNoise,rotatePoint} from '../docs/art-style-research/lab/math.mjs';
test('研究档案79个唯一记录、方法链接、原有配方与证据状态',async()=>{
 const base=new URL('../docs/art-style-research/',import.meta.url);
 const j=JSON.parse(await readFile(new URL('index.json',base),'utf8'));
 const recipes=JSON.parse(await readFile(new URL('../catalog/design-recipes.json',import.meta.url),'utf8'));
 assert.equal(j.records.length,79);assert.equal(new Set(j.records.map(r=>r.id)).size,79);
 assert.equal(new Set(j.records.map(r=>r.experimentHypothesis)).size,79);
 const index=await readFile(new URL('README.md',base),'utf8');
 for(const r of j.records){assert.ok(index.includes('('+r.path+')'));const s=await readFile(new URL(r.path,base),'utf8');assert.ok(s.includes(r.experimentHypothesis));assert.equal(r.experimentStatus,'planned');assert.ok(recipes.recipes.some(x=>x.id===r.recipeCandidate));for(const m of r.researchMethods)assert.ok((await readFile(new URL('methods/'+m+'.md',base),'utf8')).length>400);assert.equal(r.referenceStatus==='object-entry-checked',Boolean(r.objectSource));}
});
test('量化实色对比、色域收敛与中性端点',()=>{assert.equal(contrast([0,0,0],[255,255,255]),21);assert.equal(palette(0,0,0).hex,'#000000');assert.equal(palette(1,0,0).hex,'#ffffff');for(const l of [.2,.5,.8])for(const h of [0,90,180,270]){const p=palette(l,.5,h);assert.ok(p.chroma>=0&&p.chroma<.5);assert.ok(p.rgb.every(v=>Number.isInteger(v)&&v>=0&&v<=255));assert.ok(Math.max(contrast(p.rgb,[0,0,0]),contrast(p.rgb,[255,255,255]))>=4.5)}});
test('Fresnel 正入射与掠射、粗糙度分布截面',()=>{assert.ok(Math.abs(fresnel(1)-.04)<1e-12);assert.equal(fresnel(0),1);assert.ok(ggx(1,.2)>ggx(1,.8));assert.ok(ggx(.5,.2)<ggx(.5,.8))});
test('确定性生成、有限迭代与周期扩散',()=>{assert.equal(escape(0,0),0);assert.equal(escape(2,0),2);assert.equal(nearest(.5,.5,[[0,0],[1,1]]),0);assert.equal(nearest(.9,.9,[[0,0],[1,1]]),1);const a=rng(7),b=rng(7);assert.deepEqual(Array.from({length:20},a),Array.from({length:20},b));const [u,v]=grayScott(new Float64Array(16).fill(1),new Float64Array(16),4);assert.ok(u.every(x=>x===1)&&v.every(x=>x===0));const first=reaction(96,300,7),second=reaction(96,300,7);assert.deepEqual(first,second);assert.ok(first.every(q=>q.every(x=>Number.isFinite(x)&&x>=0&&x<=1)));assert.ok(Math.max(...first[1])>0.1);assert.equal(valueNoise(0,0,[.2,.4,.6,.8],2),.2);const p=rotatePoint(3,4,.7);assert.ok(Math.abs(Math.hypot(...p)-5)<1e-12)});
