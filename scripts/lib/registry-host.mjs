// Read-only host evidence for the ranges currently used by Foundation.
// Unsupported ranges, prereleases, symlinks and workspace layouts remain unknown.
import {lstat,readFile,realpath} from 'node:fs/promises';
import {join} from 'node:path';
import {planRegistryInstall} from './registry-install.mjs';
const versionPattern=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
function tuple(value){
  if(typeof value!=='string'||!versionPattern.test(value))return null;
  const parts=value.split('.').map(Number);
  return parts.every(Number.isSafeInteger)?parts:null;
}
function compare(a,b){for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]<b[i]?-1:1;}return 0;}
export function checkInstalledRange(version,range){
  const installed=tuple(version);if(!installed)return 'unknown';
  const exact=tuple(range);if(exact)return compare(installed,exact)===0?'compatible':'incompatible';
  const match=/^>=(\d+(?:\.\d+){0,2}) <(\d+(?:\.\d+){0,2})$/.exec(range);
  if(!match)return 'unknown';
  const bound=s=>tuple(s+('.0'.repeat(3-s.split('.').length)));
  const lower=bound(match[1]),upper=bound(match[2]);
  if(!lower||!upper||compare(lower,upper)>=0)return 'unknown';
  return compare(installed,lower)>=0&&compare(installed,upper)<0?'compatible':'incompatible';
}
async function readJson(root,parts){
  let path=root;
  for(let i=0;i<parts.length;i++){
    path=join(path,parts[i]);
    const st=await lstat(path);
    if(st.isSymbolicLink())throw Error('symbolic-link');
    if(i<parts.length-1&&!st.isDirectory())throw Error('not-directory');
    if(i===parts.length-1&&(!st.isFile()||st.size>1024*1024))throw Error('invalid-manifest');
  }
  return JSON.parse(await readFile(path,'utf8'));
}
export async function inspectRegistryHost(registry,requested,parent){
  const {runtime}=planRegistryInstall(registry,requested),root=await realpath(parent);
  const manifest=await readJson(root,['package.json']);
  const dependencies=[];
  for(const [name,required] of Object.entries(runtime)){
    const declared=['dependencies','devDependencies','peerDependencies','optionalDependencies'].map(key=>manifest?.[key]).filter(value=>value&&typeof value==='object'&&!Array.isArray(value)).find(value=>Object.hasOwn(value,name))?.[name]??null;
    let installed=null,status,reason=null;
    try{
      const pkg=await readJson(root,['node_modules',...name.split('/'),'package.json']);
      if(pkg.name!==name)throw Error('package-name-mismatch');
      installed=typeof pkg.version==='string'?pkg.version:null;
      status=checkInstalledRange(installed,required);
      if(status==='unknown')reason='unsupported-version-or-range';
    }catch(e){status=e.code==='ENOENT'?'missing':'unknown';reason=e.code??e.message;}
    if(status==='compatible'&&typeof declared!=='string'){status='undeclared';reason='not-declared-in-host';}
    dependencies.push({package:name,required,declared,installed,status,reason});
  }
  return {dependencies,readyForReview:dependencies.every(d=>d.status==='compatible'),writePerformed:false,notice:'仅本地直接依赖版本证据；不解析宿主声明范围、peer 闭包、workspace 或构建兼容性。'};
}
