import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {installRegistrySnapshot,preflightRegistryUpdate,prepareRegistryUpdate,verifyRegistrySnapshot} from '../scripts/lib/registry-install.mjs';
import {checkInstalledRange,inspectRegistryHost} from '../scripts/lib/registry-host.mjs';
const file=(path,content)=>({path,content,sha256:createHash('sha256').update(content).digest('hex')});
const registry=(version,files,runtime={react:'>=19 <20'})=>{
 const format='ui-vault-foundation-registry';
 return {index:{format,protocolVersion:1,version},items:[{id:'component',format,protocolVersion:1,version,license:'MIT',dependencies:[],runtime,files:[file('LICENSE','MIT'),...files]}]};
};
const ids=['component'];
test('更新差异、独立候选与旧版本回退候选，不写原安装',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'registry-update-'));
 try{
  const old=registry('1.0.0',[file('a.txt','old'),file('removed.txt','x')]);
  const next=registry('1.1.0',[file('a.txt','new'),file('added.txt','y')],{react:'>=19 <20','radix-ui':'1.4.3'});
  await installRegistrySnapshot(old,ids,dir);
  const path=join(dir,'ui-foundation','REGISTRY-LOCK.json'),lock=await readFile(path);
  const plan=await preflightRegistryUpdate(old,next,ids,dir);
  assert.equal(plan.readyForReview,true);
  assert.deepEqual(plan.changes.map(x=>[x.path,x.status]),[['LICENSE','unchanged'],['a.txt','changed'],['added.txt','added'],['removed.txt','removed']]);
  assert.deepEqual(plan.runtimeChanges,[{package:'radix-ui',before:null,after:'1.4.3'}]);
  assert.equal(plan.writePerformed,false);
  const result=await prepareRegistryUpdate(old,next,ids,dir,'candidate');
  assert.equal(result.sourcePreserved,true);
  assert.equal(await readFile(join(dir,'candidate','a.txt'),'utf8'),'new');
  assert.deepEqual(await readFile(path),lock);
  assert.equal(await readFile(join(dir,'ui-foundation','a.txt'),'utf8'),'old');
  await assert.rejects(prepareRegistryUpdate(old,next,ids,dir,'CANDIDATE'),/冲突/);
  await assert.rejects(prepareRegistryUpdate(old,next,ids,dir,'CON'),/目录名/);
  const rollbackHost=join(dir,'rollback-host');await mkdir(rollbackHost);
  await installRegistrySnapshot(next,ids,rollbackHost);
  await prepareRegistryUpdate(next,old,ids,rollbackHost,'rollback');
  assert.equal((await verifyRegistrySnapshot(old,ids,rollbackHost,'rollback')).verified,true);
  assert.equal((await verifyRegistrySnapshot(next,ids,rollbackHost)).verified,true);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('拒绝额外文件、未知目录、修改文件、伪造锁以及符号链接',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'registry-conflict-'));
 try{
  const old=registry('1.0.0',[file('a.txt','original')]),next=registry('1.1.0',[file('a.txt','new')]);
  await installRegistrySnapshot(old,ids,dir);const root=join(dir,'ui-foundation');
  await mkdir(join(root,'unknown'));await writeFile(join(root,'extra'),'keep');
  let plan=await preflightRegistryUpdate(old,next,ids,dir);
  assert.deepEqual(plan.unexpected,['extra','unknown']);assert.equal(plan.readyForReview,false);
  await assert.rejects(prepareRegistryUpdate(old,next,ids,dir,'candidate'),/冲突/);
  assert.equal(await readFile(join(root,'extra'),'utf8'),'keep');
  await rm(join(root,'unknown'),{recursive:true});await rm(join(root,'extra'));
  await writeFile(join(root,'a.txt'),'local');
  plan=await preflightRegistryUpdate(old,next,ids,dir);assert.equal(plan.issues[0].reason,'modified');
  await writeFile(join(root,'a.txt'),'original');await writeFile(join(root,'REGISTRY-LOCK.json'),'{}');
  assert.equal((await preflightRegistryUpdate(old,next,ids,dir)).issues[0].reason,'lock-mismatch');
  if(process.platform!=='win32'){
   await rm(join(root,'a.txt'));await symlink(join(root,'LICENSE'),join(root,'a.txt'));
   assert.ok((await preflightRegistryUpdate(old,next,ids,dir)).issues.some(i=>i.reason==='unsafe'));
  }
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('宿主版本证据区分真实安装、缺失、未声明及不支持范围',async()=>{
 assert.equal(checkInstalledRange('19.3.1','>=19 <20'),'compatible');
 assert.equal(checkInstalledRange('3.4.99','>=3.5 <4'),'incompatible');
 assert.equal(checkInstalledRange('20.0.0','>=19 <20'),'incompatible');
 assert.equal(checkInstalledRange('19.0.0-rc.1','>=19 <20'),'unknown');
 assert.equal(checkInstalledRange('1.4.3','1.4.3'),'compatible');
 assert.equal(checkInstalledRange('1.4.4','1.4.3'),'incompatible');
 assert.equal(checkInstalledRange('1.4.3','^1.4.0'),'unknown');
 const dir=await mkdtemp(join(tmpdir(),'registry-host-'));
 try{
  const reg=registry('1.0.0',[],{react:'>=19 <20','radix-ui':'1.4.3'});
  await assert.rejects(inspectRegistryHost(registry('1.0.0',[],{'@scope/..':'1.0.0'}),ids,dir),/依赖无效/);
  await writeFile(join(dir,'package.json'),JSON.stringify({dependencies:{react:'^19.0.0'}}));
  await mkdir(join(dir,'node_modules','react'),{recursive:true});
  await writeFile(join(dir,'node_modules','react','package.json'),JSON.stringify({name:'react',version:'19.3.1'}));
  let report=await inspectRegistryHost(reg,ids,dir);
  assert.deepEqual(report.dependencies.map(d=>d.status),['compatible','missing']);
  await mkdir(join(dir,'node_modules','radix-ui'));
  await writeFile(join(dir,'node_modules','radix-ui','package.json'),JSON.stringify({name:'radix-ui',version:'1.4.3'}));
  report=await inspectRegistryHost(reg,ids,dir);
  assert.deepEqual(report.dependencies.map(d=>d.status),['compatible','undeclared']);assert.equal(report.readyForReview,false);
  await writeFile(join(dir,'package.json'),JSON.stringify({dependencies:{react:'^19.0.0','radix-ui':'1.4.3'}}));
  assert.equal((await inspectRegistryHost(reg,ids,dir)).readyForReview,true);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('运行依赖名称与对象原型重合时也按真实声明比较，安装名保持跨平台',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'registry-own-keys-'));
 try{
  const old=registry('1.0.0',[],{}),next=registry('1.1.0',[],{constructor:'1.0.0'});
  await installRegistrySnapshot(old,ids,dir);
  assert.deepEqual((await preflightRegistryUpdate(old,next,ids,dir)).runtimeChanges,[{package:'constructor',before:null,after:'1.0.0'}]);
  await assert.rejects(installRegistrySnapshot(next,ids,dir,'UI-FOUNDATION'),/冲突|EEXIST/);
  await assert.rejects(installRegistrySnapshot(next,ids,dir,'AUX'),/目录名/);
  await assert.rejects(verifyRegistrySnapshot(next,ids,dir,'CON'),/目录名/);
  await writeFile(join(dir,'package.json'),JSON.stringify({dependencies:{},devDependencies:{constructor:'1.0.0'}}));
  await mkdir(join(dir,'node_modules','constructor'),{recursive:true});
  await writeFile(join(dir,'node_modules','constructor','package.json'),JSON.stringify({name:'constructor',version:'1.0.0'}));
  const host=await inspectRegistryHost(next,ids,dir);assert.equal(host.dependencies[0].declared,'1.0.0');assert.equal(host.readyForReview,true);
 }finally{await rm(dir,{recursive:true,force:true});}
});
