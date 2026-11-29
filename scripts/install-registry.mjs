#!/usr/bin/env node
// 从已经构建/下载并由用户信任的本地 Registry 安装；不执行源码、不覆盖目标、不联网。
import {readFile,realpath,lstat} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {inspectRegistryHost} from './lib/registry-host.mjs';
import {readRegistryIndex,assertRegistryModuleMatchesIndex} from '../assets/core/registry-browser.js';
import {installRegistrySnapshot,planRegistryInstall,verifyRegistrySnapshot,preflightRegistryUpdate,prepareRegistryUpdate,registryFingerprint} from './lib/registry-install.mjs';
async function readLocalRegistryEvidence(directory){
 const root=await realpath(directory);
 async function read(path){
  const target=resolve(root,path);
  if(!target.startsWith(root+sep))throw Error('Registry 路径越界');
  const stat=await lstat(target);
  if(!stat.isFile()||stat.size>5*1024*1024||(await realpath(target))!==target)throw Error('Registry 文件不安全');
  const bytes=await readFile(target);
  return {value:JSON.parse(bytes.toString('utf8')),sha256:createHash('sha256').update(bytes).digest('hex')};
 }
 const {value:index,sha256:indexSha256}=await read('index.json');
 readRegistryIndex(index);
 const items=[];
 for(const row of index.items){
  const {value:item}=await read(row.path);
  assertRegistryModuleMatchesIndex(index,row,item);
  items.push(item);
 }
 return {registry:{index,items},indexSha256};
}
export async function readLocalRegistry(directory){
 return (await readLocalRegistryEvidence(directory)).registry;
}
async function main(){
 const args=process.argv.slice(2);
 if(args[0]==='--fingerprint'){if(args.length!==2)throw Error('用法：--fingerprint <registry>');console.log(JSON.stringify(registryFingerprint(await readLocalRegistry(args[1])),null,2));return;}
 if(['--preflight-update','--prepare-update'].includes(args[0])){
  const mode=args.shift(),previous=args.shift(),next=args.shift(),parent=args.shift();
  const name=mode==='--prepare-update'?args.shift():undefined;
  if(!previous||!next||!parent||!args.length||(mode==='--prepare-update'&&!name))throw Error('用法：--preflight-update <old-registry> <new-registry> <host> <ids...> 或 --prepare-update <old-registry> <new-registry> <host> <candidate-name> <ids...>');
  const oldRegistry=await readLocalRegistry(previous),newRegistry=await readLocalRegistry(next);
  const result=mode==='--prepare-update'?await prepareRegistryUpdate(oldRegistry,newRegistry,args,parent,name):await preflightRegistryUpdate(oldRegistry,newRegistry,args,parent);
  console.log(JSON.stringify(result,null,2));
  if(mode==='--preflight-update'&&!result.readyForReview)process.exitCode=2;
  return;
 }
 const mode=['--plan','--verify','--host-check'].includes(args[0])?args.shift():'install';
 const [directory,parent,...ids]=args;
 if(!directory||!parent||!ids.length)throw Error('用法：node scripts/install-registry.mjs [--plan|--verify|--host-check] dist/registry /path/to/project foundation-react-input ...');
 const {registry,indexSha256}=await readLocalRegistryEvidence(directory);
 if(mode==='--host-check'){const report=await inspectRegistryHost(registry,ids,parent);console.log(JSON.stringify(report,null,2));if(!report.readyForReview)process.exitCode=2;return;}
 if(mode==='--verify'){const result=await verifyRegistrySnapshot(registry,ids,parent);console.log(JSON.stringify(result,null,2));if(!result.verified)process.exitCode=1;return;}
 if(mode==='--plan'){const plan=planRegistryInstall(registry,ids);console.log(JSON.stringify({...plan,target:resolve(parent,'ui-foundation'),files:plan.files.map(({path,sha256})=>({path,sha256}))},null,2));return;}
 const result=await installRegistrySnapshot(registry,ids,parent);
 console.log(JSON.stringify({target:result.target,files:result.files.length,modules:result.modules,runtime:result.runtime,indexSha256, snapshotSha256:createHash('sha256').update(JSON.stringify(registry)).digest('hex')},null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(error=>{console.error(error.message);process.exitCode=1;});
