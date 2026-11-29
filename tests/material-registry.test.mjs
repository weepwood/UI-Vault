import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {buildRegistry,REGISTRY_ROOT} from '../scripts/lib/reuse-registry.mjs';
import {installRegistrySnapshot,verifyRegistrySnapshot,planRegistryInstall} from '../scripts/lib/registry-install.mjs';
import {MATERIAL_DEFAULTS,normalizeMaterial,materialStyle} from '../src/components/material-contract.js';
test('材质契约限制字段、范围与 CSS，拒绝工作台无关参数',()=>{
 assert.equal(Object.keys(MATERIAL_DEFAULTS).length,21);
 assert.throws(()=>normalizeMaterial({...MATERIAL_DEFAULTS,sidebar:180}),/无效参数/);
 assert.throws(()=>normalizeMaterial({...MATERIAL_DEFAULTS,gradientMidPosition:101}),/无效参数/);
 assert.throws(()=>normalizeMaterial({...MATERIAL_DEFAULTS,surface:'url(x)'}),/无效参数/);
 assert.throws(()=>normalizeMaterial({surface:'#fff000'}),/缺少参数/);
 const values={...MATERIAL_DEFAULTS,surface:'#ABCDEF',gradient:true,gradientMid:true,gradientMid2:true,gradientMidPosition:80,gradientMid2Position:20,shadowOpacity:20};
 const css=materialStyle(values);
 assert.equal(css.backgroundColor,'#abcdef');
 assert.match(css.backgroundImage,/#f7e6d5 20%, #e5c8ac 80%/);
 assert.match(css.boxShadow,/0\.2\)/);
});
test('三个材质 Registry 模块独立安装、闭包完整且不引入其他原语',async()=>{
 execFileSync(process.execPath,[REGISTRY_ROOT+'/scripts/build-tokens.mjs']);
 const registry=await buildRegistry(resolve(REGISTRY_ROOT));
 const base=await mkdtemp(join(tmpdir(),'material-registry-'));
 try{
  const cases=[['foundation-react-hex-color','MaterialColorInput.jsx'],['foundation-react-gradient-editor','GradientStopEditor.jsx'],['foundation-react-shadow-editor','ShadowLayerEditor.jsx']];
  for(const [id,file] of cases){
   const plan=planRegistryInstall(registry,[id]);
   assert.deepEqual(plan.runtime,{react:'>=19 <20'});
   assert.ok(plan.files.some(f=>f.path==='materials/LICENSE'));
   assert.ok(plan.files.some(f=>f.path==='src/components/MaterialColorInput.d.ts'));
   assert.ok(plan.files.some(f=>f.path==='materials/material.css'));
   assert.ok(!plan.files.some(f=>f.path.endsWith('UiPrimitives.jsx')));
   if(id.includes('gradient'))assert.ok(!plan.files.some(f=>f.path.endsWith('ShadowLayerEditor.jsx')));
   if(id.includes('shadow'))assert.ok(!plan.files.some(f=>f.path.endsWith('GradientStopEditor.jsx')));
   const result=await installRegistrySnapshot(registry,[id],base,id);
   assert.equal((await verifyRegistrySnapshot(registry,[id],base,id)).verified,true);
   for(const jsx of ['transform','automatic']){
    await build({entryPoints:[join(result.target,'src/components',file)],bundle:true,write:false,jsx,external:['react','react/jsx-runtime']});
   }
   assert.equal(await readFile(join(result.target,'src/components',file),'utf8'),await readFile(join('src/components',file),'utf8'));
  }
 }finally{await rm(base,{recursive:true,force:true});}
});
