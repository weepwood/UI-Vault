// The browser displays trusted-build index metadata only. The CLI remains the
// authority for file hashes, dependency conflicts and actual installation.
const validId=id=>typeof id==='string'&&/^foundation-[a-z0-9-]{1,64}$/.test(id);
export const validRegistryRuntimeName=name=>typeof name==='string'&&/^(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(name);
export const validRegistryFilePath=value=>typeof value==='string'&&value.split('/').every(part=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)&&!part.endsWith('.')&&!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part));
const validVersion=value=>typeof value==='string'&&/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(value);
export function readRegistryIndex(index){
  if(index?.format!=='ui-vault-foundation-registry'||index.protocolVersion!==1||!validVersion(index.version)||
    !Array.isArray(index.items)||!index.items.length||index.items.length>100)throw Error('Registry 索引无效');
  const seen=new Set();
  const items=index.items.map(row=>{
    if(!validId(row?.id)||seen.has(row.id)||row.path!=='items/'+row.id+'.json')throw Error('Registry 索引路径或 ID 无效');
    if(
      typeof row.title!=='string'||!row.title.trim()||row.title.length>160||
      !['tokens','css','css-recipes','framework-source'].includes(row.kind)||
      !Array.isArray(row.dependencies)||row.dependencies.length>100||new Set(row.dependencies).size!==row.dependencies.length||!row.dependencies.every(validId)||
      !Number.isInteger(row.fileCount)||row.fileCount<1||row.fileCount>100)throw Error('Registry 模块无效');
    const framework=row.framework===undefined?'base':row.framework;
    if(!(row.framework===undefined||row.framework==='react'||row.framework==='vue')||(row.kind==='framework-source')!==(framework!=='base'))throw Error('Registry 框架无效');
    if(row.runtime!==undefined&&(!row.runtime||typeof row.runtime!=='object'||Array.isArray(row.runtime)))throw Error('Registry 运行时无效');
    const runtime=Object.entries(row.runtime??{});
    if(runtime.length>10||runtime.some(([name,value])=>!validRegistryRuntimeName(name)||typeof value!=='string'||!value.trim()||value.length>80))throw Error('Registry 运行时无效');
    const files=row.files;
    if(files!==undefined&&(!Array.isArray(files)||files.length!==row.fileCount||new Set(files.map(f=>typeof f?.path==='string'?f.path.toLowerCase():null)).size!==files.length||files.some(f=>!f||!validRegistryFilePath(f.path)||f.path.split('/')[0].toLowerCase()==='registry-lock.json'||typeof f.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(f.sha256))))throw Error('Registry 文件摘要无效');
    seen.add(row.id);
    return {id:row.id,title:row.title,kind:row.kind,framework,runtime,dependencies:[...row.dependencies],fileCount:row.fileCount,path:row.path,...(files?{files:files.map(({path,sha256})=>({path,sha256}))}:{})};
  });
  const result={version:index.version,items};
  for(const item of items)registryDependencyList(result,item.id);
  return result;
}
export function registryDependencyList(index,id){
  const map=new Map(index.items.map(item=>[item.id,item])),done=new Set(),active=new Set(),result=[];
  function visit(key){
    if(active.has(key))throw Error('Registry 循环依赖');
    if(done.has(key))return;
    const item=map.get(key);if(!item)throw Error('Registry 缺少依赖');
    active.add(key);for(const dependency of item.dependencies)visit(dependency);
    active.delete(key);done.add(key);result.push(item);
  }
  for(const key of Array.isArray(id)?id:[id])visit(key);return result;
}
export function registryCommands(id){
  const ids=Array.isArray(id)?id:[id];
  if(!ids.length||ids.length>100||!ids.every(validId))throw Error('Registry 模块 ID 无效');
  const args='dist/registry ./my-project '+ids.join(' ');
  return ['--plan','','--verify'].map(mode=>'node scripts/install-registry.mjs '+(mode?mode+' ':'')+args);
}

// Compare raw public v1 descriptors; optional file digests are absent in older indexes.
// This is metadata consistency, not file-content verification (the CLI hashes content).
export function assertRegistryModuleMatchesIndex(index,row,item){
 const runtimeEqual=()=>{
  if(row.runtime===undefined||item.runtime===undefined)return row.runtime===item.runtime;
  if(!item.runtime||typeof item.runtime!=='object'||Array.isArray(item.runtime))return false;
  const keys=Object.keys(row.runtime);
  return keys.length===Object.keys(item.runtime).length&&keys.every(key=>Object.hasOwn(item.runtime,key)&&item.runtime[key]===row.runtime[key]);
 };
 if(!item||item.id!==row.id||item.title!==row.title||item.kind!==row.kind||item.format!==index.format||
   item.protocolVersion!==index.protocolVersion||item.version!==index.version||item.license!=='MIT'||
   !Array.isArray(item.dependencies)||item.dependencies.length!==row.dependencies.length||item.dependencies.some((id,i)=>id!==row.dependencies[i])||
   !Array.isArray(item.files)||item.files.length!==row.fileCount||item.framework!==row.framework||!runtimeEqual())throw Error('Registry 索引与模块不一致：'+row.id);
 if(row.files!==undefined&&row.files.some((file,i)=>file.path!==item.files[i]?.path||file.sha256!==item.files[i]?.sha256))
   throw Error('Registry 索引文件摘要不一致：'+row.id);
}


// Index-only inspection, not a byte verification or installation claim.
export function registryClosureSummary(modules){
 const files=new Map(),runtime=new Map(),conflicts=[];
 let complete=true;
 for(const item of modules){
  if(!item.files)complete=false;
  for(const file of item.files??[]){
   const key=file.path.toLowerCase(),previous=files.get(key);
   if(previous&&(previous.path!==file.path||previous.sha256!==file.sha256))conflicts.push('文件：'+file.path);
   else if(!previous)files.set(key,file);
  }
  for(const [name,range] of item.runtime){
   if(runtime.has(name)&&runtime.get(name)!==range)conflicts.push('依赖：'+name);
   else runtime.set(name,range);
  }
 }
 return {complete,files:[...files.values()],runtime:[...runtime],conflicts};
}
