import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {buildRegistry,REGISTRY_ROOT} from '../scripts/lib/reuse-registry.mjs';
import {installRegistrySnapshot,verifyRegistrySnapshot,planRegistryInstall} from '../scripts/lib/registry-install.mjs';
test('连续开合模块单独安装，仅 React 和 Token 依赖，双 JSX 编译及减少动画规则',async()=>{
 execFileSync(process.execPath,[REGISTRY_ROOT+'/scripts/build-tokens.mjs']);
 const registry=await buildRegistry(resolve(REGISTRY_ROOT)),ids=['foundation-react-continuous-disclosure'];
 const plan=planRegistryInstall(registry,ids);
 assert.deepEqual(plan.modules.map(m=>m.id),['foundation-tokens',ids[0]]);
 assert.deepEqual(plan.runtime,{react:'>=19 <20'});
 assert.ok(plan.files.some(f=>f.path==='src/components/ContinuousDisclosure.d.ts'));
 assert.ok(plan.files.some(f=>f.path==='materials/LICENSE'));
 assert.ok(!plan.files.some(f=>f.path.endsWith('GradientStopEditor.jsx')));
 const dir=await mkdtemp(join(tmpdir(),'disclosure-registry-'));
 try{
  const {target}=await installRegistrySnapshot(registry,ids,dir);
  assert.equal((await verifyRegistrySnapshot(registry,ids,dir)).verified,true);
  for(const jsx of ['transform','automatic'])await build({entryPoints:[join(target,'src/components/ContinuousDisclosure.jsx')],bundle:true,write:false,jsx,external:['react','react/jsx-runtime']});
  const css=await readFile(join(target,'assets/ui/continuous-disclosure.css'),'utf8');
  assert.match(css,/grid-template-rows:0fr/);assert.match(css,/grid-template-rows:1fr/);
  assert.match(css,/340ms cubic-bezier\(\.2,\.7,\.2,1\)/);
  assert.match(css,/prefers-reduced-motion:reduce/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
