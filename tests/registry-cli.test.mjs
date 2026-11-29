import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {writeRegistry,REGISTRY_ROOT} from '../scripts/lib/reuse-registry.mjs';
import {readLocalRegistry} from '../scripts/install-registry.mjs';
test('实际 CLI 从本地 Registry 安装依赖并生成锁文件，拒绝不一致索引',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'ui-vault-cli-')),root=resolve(REGISTRY_ROOT),source=join(temp,'registry'),dest=join(temp,'target');
 try{
  await mkdir(dest);execFileSync(process.execPath,[join(root,'scripts/build-tokens.mjs')]);await writeRegistry(root,source);
  execFileSync(process.execPath,['scripts/install-registry.mjs',source,dest,'foundation-react-input','foundation-vue-switch']);
  const lock=JSON.parse(await readFile(join(dest,'ui-foundation/REGISTRY-LOCK.json'),'utf8'));
  assert.deepEqual(lock.requested,['foundation-react-input','foundation-vue-switch']);
  assert.ok(lock.files.some(x=>x.path==='LICENSE'));assert.ok(lock.files.some(x=>x.path.endsWith('UiSwitch.vue')));
  const args=['scripts/install-registry.mjs','--verify',source,dest,'foundation-react-input','foundation-vue-switch'];
  const clean=JSON.parse(execFileSync(process.execPath,args,{encoding:'utf8'}));
  assert.equal(clean.verified,true);assert.equal(clean.checked,clean.total);
  await writeFile(join(dest,'ui-foundation/LICENSE'),'tampered');
  const failed=spawnSync(process.execPath,args,{encoding:'utf8'});
  assert.equal(failed.status,1);assert.equal(JSON.parse(failed.stdout).verified,false);
  assert.equal(await readFile(join(dest,'ui-foundation/LICENSE'),'utf8'),'tampered');
  const runtimeIndex=JSON.parse(await readFile(join(source,'index.json'),'utf8'));
  runtimeIndex.items.find(item=>item.id==='foundation-react-input').runtime.react='18';
  await writeFile(join(source,'index.json'),JSON.stringify(runtimeIndex));
  await assert.rejects(readLocalRegistry(source),/不一致/);
  const index=JSON.parse(await readFile(join(source,'index.json'),'utf8'));index.items[0].path='../outside.json';await writeFile(join(source,'index.json'),JSON.stringify(index));
  await assert.rejects(readLocalRegistry(source),/路径/);
 }finally{await rm(temp,{recursive:true,force:true});}
});

test('实际 CLI 版本预检、隔离候选、冲突退出 2 与宿主核查',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'ui-vault-update-cli-')),source=join(temp,'registry'),next=join(temp,'next'),host=join(temp,'host');
 const cli='scripts/install-registry.mjs',ids=['foundation-react-input'];
 try{
  await mkdir(host);await writeFile(join(host,'package.json'),JSON.stringify({dependencies:{react:'^19.0.0'}}));
  await mkdir(join(host,'node_modules/react'),{recursive:true});
  await writeFile(join(host,'node_modules/react/package.json'),JSON.stringify({name:'react',version:'19.3.1'}));
  execFileSync(process.execPath,[join(resolve(REGISTRY_ROOT),'scripts/build-tokens.mjs')]);
  await writeRegistry(resolve(REGISTRY_ROOT),source);await writeRegistry(resolve(REGISTRY_ROOT),next);
  execFileSync(process.execPath,[cli,source,host,...ids]);
  const call=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  let run=call('--host-check',next,host,...ids);
  assert.equal(run.status,0,run.stderr);assert.equal(JSON.parse(run.stdout).readyForReview,true);
  run=call('--preflight-update',source,next,host,...ids);
  assert.equal(run.status,0,run.stderr);assert.equal(JSON.parse(run.stdout).readyForReview,true);
  run=call('--prepare-update',source,next,host,'candidate',...ids);
  assert.equal(run.status,0,run.stderr);assert.equal(JSON.parse(run.stdout).sourcePreserved,true);
  const original=join(host,'ui-foundation/LICENSE');await writeFile(original,'local customization');
  run=call('--preflight-update',source,next,host,...ids);
  assert.equal(run.status,2);assert.equal(JSON.parse(run.stdout).readyForReview,false);
  run=call('--prepare-update',source,next,host,'conflict',...ids);
  assert.equal(run.status,1);assert.equal(await readFile(original,'utf8'),'local customization');
 }finally{await rm(temp,{recursive:true,force:true});}
});

test('Registry 指纹绑定完整快照，拒绝索引内部符号链接',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'ui-vault-fingerprint-')),source=join(temp,'registry');
 try{
  execFileSync(process.execPath,[join(resolve(REGISTRY_ROOT),'scripts/build-tokens.mjs')]);await writeRegistry(resolve(REGISTRY_ROOT),source);
  const call=()=>JSON.parse(execFileSync(process.execPath,['scripts/install-registry.mjs','--fingerprint',source],{encoding:'utf8'}));
  const before=call();assert.match(before.sha256,/^[a-f0-9]{64}$/);assert.equal(before.modules,18);assert.deepEqual(call(),before);
  const file=join(source,'items/foundation-tokens.json'),item=JSON.parse(await readFile(file,'utf8'));
  item.notice+=' 说明变更';await writeFile(file,JSON.stringify(item));assert.notEqual(call().sha256,before.sha256);
  if(process.platform!=='win32'){
   const {rename,symlink}=await import('node:fs/promises');
   await rename(join(source,'items'),join(source,'real-items'));
   await symlink(join(source,'real-items'),join(source,'items'),'dir');
   await assert.rejects(readLocalRegistry(source),/不安全/);
  }
 }finally{await rm(temp,{recursive:true,force:true});}
});

test('CLI、完整指纹与浏览器共享索引约束，历史无文件摘要索引仍可用',async()=>{
 const {registryFingerprint}=await import('../scripts/lib/registry-install.mjs');
 const {createHash}=await import('node:crypto');
 const temp=await mkdtemp(join(tmpdir(),'ui-vault-registry-consistency-')),source=join(temp,'registry'),host=join(temp,'host');
 try{
  await mkdir(host);execFileSync(process.execPath,[join(resolve(REGISTRY_ROOT),'scripts/build-tokens.mjs')]);await writeRegistry(resolve(REGISTRY_ROOT),source);
  const path=join(source,'index.json'),bytes=await readFile(path),registry=await readLocalRegistry(source);
  const install=JSON.parse(execFileSync(process.execPath,['scripts/install-registry.mjs',source,host,'foundation-react-input'],{encoding:'utf8'}));
  assert.equal(install.indexSha256,createHash('sha256').update(bytes).digest('hex'));
  assert.equal(install.snapshotSha256,registryFingerprint(registry).sha256);
  const changed=structuredClone(registry);changed.index.items[0].title+=' 不一致';
  assert.throws(()=>registryFingerprint(changed),/不一致/);
  await writeFile(path,JSON.stringify(changed.index));await assert.rejects(readLocalRegistry(source),/不一致/);
  const historical=structuredClone(registry.index);for(const row of historical.items)delete row.files;
  await writeFile(path,JSON.stringify(historical));assert.equal((await readLocalRegistry(source)).items.length,registry.items.length);
  const malformed=structuredClone(registry.index);malformed.items[0].files[0].path='AUX.txt';
  await writeFile(path,JSON.stringify(malformed));await assert.rejects(readLocalRegistry(source),/摘要无效/);
 }finally{await rm(temp,{recursive:true,force:true});}
});
