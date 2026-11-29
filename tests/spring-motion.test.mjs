import test from 'node:test';
import assert from 'node:assert/strict';
import {idleMotion,retargetMotion,advanceMotion,beginMotionDrag,moveMotionDrag,releaseMotionDrag} from '../src/components/spring-motion.js';
test('临界阻尼解析步进、反向继承速度、收敛及减少动画',()=>{
 const start=retargetMotion(idleMotion(0),200),mid=advanceMotion(start,.08);
 assert.ok(mid.position>0&&mid.position<200&&mid.velocity>0);
 const reversed=retargetMotion(mid,0);assert.equal(reversed.position,mid.position);assert.equal(reversed.velocity,mid.velocity);
 const direct=advanceMotion(start,.1),split=advanceMotion(advanceMotion(start,.05),.05);
 assert.ok(Math.abs(direct.position-split.position)<1e-9);assert.ok(Math.abs(direct.velocity-split.velocity)<1e-9);
 let state=reversed;for(let i=0;i<240&&state.status!=='idle';i++)state=advanceMotion(state,1/120);
 assert.deepEqual(state,idleMotion(0));assert.deepEqual(retargetMotion(mid,200,true),idleMotion(200));
 assert.throws(()=>advanceMotion(mid,-1),/无效/);assert.throws(()=>idleMotion(NaN),/非有限/);
});
test('拖拽只处理所属指针、范围限制、停顿抑制陈旧速度、释放目标',()=>{
 const start=beginMotionDrag(idleMotion(0),1,0);
 assert.equal(moveMotionDrag(start,2,60,20,100),start);
 const move=moveMotionDrag(start,1,30,20,100);
 assert.equal(releaseMotionDrag(move,1,25,100)?.open,true);
 assert.equal(releaseMotionDrag(move,1,200,100)?.open,false);
 assert.equal(releaseMotionDrag(move,2,25,100),null);
 const over=moveMotionDrag(move,1,999,40,100);
 assert.equal(over.position,100);assert.deepEqual(releaseMotionDrag(over,1,40,100,true)?.state,idleMotion(100));
});

test('弹簧模块独立安装、兼容 JS 路径、生成声明与两种 JSX 编译',async()=>{
 const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join,resolve}=await import('node:path');
 const {execFileSync}=await import('node:child_process'),{build}=await import('esbuild');
 const {buildRegistry,REGISTRY_ROOT}=await import('../scripts/lib/reuse-registry.mjs');
 const {planRegistryInstall,installRegistrySnapshot,verifyRegistrySnapshot}=await import('../scripts/lib/registry-install.mjs');
 execFileSync(process.execPath,[REGISTRY_ROOT+'/scripts/build-tokens.mjs']);
 const registry=await buildRegistry(resolve(REGISTRY_ROOT)),ids=['foundation-react-spring-disclosure'],plan=planRegistryInstall(registry,ids);
 assert.deepEqual(plan.modules.map(m=>m.id),['foundation-tokens',ids[0]]);
 assert.deepEqual(plan.runtime,{react:'>=19 <20'});
 assert.ok(plan.files.some(f=>f.path==='src/components/spring-motion.d.ts'));
 assert.ok(!plan.files.some(f=>f.path.endsWith('GradientStopEditor.jsx')));
 const dir=await mkdtemp(join(tmpdir(),'spring-registry-'));
 try{
  const {target}=await installRegistrySnapshot(registry,ids,dir);
  assert.equal((await verifyRegistrySnapshot(registry,ids,dir)).verified,true);
  for(const jsx of ['transform','automatic'])await build({entryPoints:[join(target,'src/components/SpringDisclosure.jsx')],bundle:true,write:false,jsx,external:['react','react/jsx-runtime']});
 }finally{await rm(dir,{recursive:true,force:true});}
});
