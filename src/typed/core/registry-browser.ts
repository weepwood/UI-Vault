// The browser displays trusted-build index metadata only. The CLI remains the
// authority for file hashes, dependency conflicts and actual installation.
export type RegistryKind='tokens'|'css'|'css-recipes'|'framework-source';
export type RegistryFramework='base'|'react'|'vue';
/** 运行时依赖范围表，形如 [['react','^19.0.0']]。 */
export type RegistryRuntimeEntry=[string,string];
export interface RegistryFile {path:string;sha256:string}
/** 索引中通过校验的模块行。 */
export interface RegistryItem {
  id:string;title:string;kind:RegistryKind;framework:RegistryFramework;
  runtime:RegistryRuntimeEntry[];dependencies:string[];fileCount:number;path:string;
  /** 旧索引不含文件摘要。 */
  files?:RegistryFile[];
}
export interface RegistryIndex {version:string;items:RegistryItem[]}
/** 一致性比对所需的索引字段：原始索引带 format / protocolVersion，校验后的结果不含。 */
export type RegistryIndexHeader=Pick<RegistryIndex,'version'>&{format?:unknown;protocolVersion?:unknown}
/** 模块描述（item）；框架、运行时与文件摘要按原样参与比对。 */
export interface RegistryModuleDescriptor {
  id:string;title:string;kind:string;dependencies:string[];fileCount:number;
  framework?:unknown;runtime?:unknown;files?:{path:string;sha256:string}[];
}
export interface RegistryClosure {complete:boolean;files:RegistryFile[];runtime:RegistryRuntimeEntry[];conflicts:string[]}

const validId=(id:unknown):id is string=>typeof id==='string'&&/^foundation-[a-z0-9-]{1,64}$/.test(id);
export const validRegistryRuntimeName=(name:unknown):name is string=>typeof name==='string'&&/^(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(name);
export const validRegistryFilePath=(value:unknown):value is string=>typeof value==='string'&&value.split('/').every(part=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)&&!part.endsWith('.')&&!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part));
const validVersion=(value:unknown):value is string=>typeof value==='string'&&/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(value);
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const isList=(value:unknown):value is unknown[]=>Array.isArray(value);
const isKind=(value:unknown):value is RegistryKind=>value==='tokens'||value==='css'||value==='css-recipes'||value==='framework-source';
const isInteger=(value:unknown):value is number=>Number.isInteger(value);
const isIdList=(list:unknown[]):list is string[]=>list.every(validId);
const isRuntimeList=(list:[string,unknown][]):list is RegistryRuntimeEntry[]=>list.every(([name,value])=>validRegistryRuntimeName(name)&&typeof value==='string'&&!!value.trim()&&value.length<=80);
export function readRegistryIndex(index:unknown):RegistryIndex{
  const input=isRecord(index)?index:null;
  if(input?.format!=='ui-vault-foundation-registry'||input.protocolVersion!==1||!validVersion(input.version)||
    !isList(input.items)||!input.items.length||input.items.length>100)throw Error('Registry 索引无效');
  const seen=new Set<string>();
  const items:RegistryItem[]=input.items.map(raw=>{
    const row=isRecord(raw)?raw:null;
    if(!validId(row?.id)||seen.has(row.id)||row.path!=='items/'+row.id+'.json')throw Error('Registry 索引路径或 ID 无效');
    if(
      typeof row.title!=='string'||!row.title.trim()||row.title.length>160||
      !isKind(row.kind)||
      !isList(row.dependencies)||row.dependencies.length>100||new Set(row.dependencies).size!==row.dependencies.length||!isIdList(row.dependencies)||
      !isInteger(row.fileCount)||row.fileCount<1||row.fileCount>100)throw Error('Registry 模块无效');
    const framework=(row.framework===undefined?'base':row.framework) as RegistryFramework; // 下一行即校验取值只能是 undefined / 'react' / 'vue'
    if(!(row.framework===undefined||row.framework==='react'||row.framework==='vue')||(row.kind==='framework-source')!==(framework!=='base'))throw Error('Registry 框架无效');
    if(row.runtime!==undefined&&(!row.runtime||!isRecord(row.runtime)))throw Error('Registry 运行时无效');
    const runtime=Object.entries(row.runtime??{});
    if(runtime.length>10||!isRuntimeList(runtime))throw Error('Registry 运行时无效');
    const files=row.files;
    if(files!==undefined&&(!isList(files)||files.length!==row.fileCount||new Set(files.map(f=>isRecord(f)&&typeof f.path==='string'?f.path.toLowerCase():null)).size!==files.length||files.some(f=>!f||!isRecord(f)||!validRegistryFilePath(f.path)||f.path.split('/')[0]?.toLowerCase()==='registry-lock.json'||typeof f.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(f.sha256))))throw Error('Registry 文件摘要无效');
    seen.add(row.id);
    return {id:row.id,title:row.title,kind:row.kind,framework,runtime,dependencies:[...row.dependencies],fileCount:row.fileCount,path:row.path,...(files?{files:(files as RegistryFile[]).map(({path,sha256})=>({path,sha256}))}:{})}; // 文件项的 path / sha256 已在上一行逐个校验
  });
  const result:RegistryIndex={version:input.version,items};
  for(const item of items)registryDependencyList(result,item.id);
  return result;
}
export function registryDependencyList(index:RegistryIndex,id:string|string[]):RegistryItem[]{
  const map=new Map<string,RegistryItem>(index.items.map(item=>[item.id,item])),done=new Set<string>(),active=new Set<string>(),result:RegistryItem[]=[];
  function visit(key:string):void{
    if(active.has(key))throw Error('Registry 循环依赖');
    if(done.has(key))return;
    const item=map.get(key);if(!item)throw Error('Registry 缺少依赖');
    active.add(key);for(const dependency of item.dependencies)visit(dependency);
    active.delete(key);done.add(key);result.push(item);
  }
  for(const key of Array.isArray(id)?id:[id])visit(key);return result;
}
export function registryCommands(id:string|string[]):string[]{
  const ids=Array.isArray(id)?id:[id];
  if(!ids.length||ids.length>100||!ids.every(validId))throw Error('Registry 模块 ID 无效');
  const args='dist/registry ./my-project '+ids.join(' ');
  return ['--plan','','--verify'].map(mode=>'node scripts/install-registry.mjs '+(mode?mode+' ':'')+args);
}

// Compare raw public v1 descriptors; optional file digests are absent in older indexes.
// This is metadata consistency, not file-content verification (the CLI hashes content).
export function assertRegistryModuleMatchesIndex(index:RegistryIndexHeader,row:RegistryModuleDescriptor,item:unknown):void{
 const record=isRecord(item)?item:null;
 const runtimeEqual=(record:Record<string,unknown>)=>{
  if(row.runtime===undefined||record.runtime===undefined)return row.runtime===record.runtime;
  const expected=row.runtime as Record<string,unknown>; // 索引行的运行时表：只读取自有键，非对象值时与 Object.keys 的原结果一致
  const actual=isRecord(record.runtime)?record.runtime:null;
  if(!actual)return false;
  const keys=Object.keys(expected);
  return keys.length===Object.keys(actual).length&&keys.every(key=>Object.hasOwn(actual,key)&&actual[key]===expected[key]);
 };
 if(!record||record.id!==row.id||record.title!==row.title||record.kind!==row.kind||record.format!==index.format||
   record.protocolVersion!==index.protocolVersion||record.version!==index.version||record.license!=='MIT'||
   !isList(record.dependencies)||record.dependencies.length!==row.dependencies.length||record.dependencies.some((id,i)=>id!==row.dependencies[i])||
   !isList(record.files)||record.files.length!==row.fileCount||record.framework!==row.framework||!runtimeEqual(record))throw Error('Registry 索引与模块不一致：'+row.id);
 const rowFiles=row.files;
 const itemFiles=record.files as (Record<string,unknown>|undefined)[]; // 上方条件已确认 record.files 为数组；只读取 path / sha256 与索引行比对
 if(rowFiles!==undefined&&rowFiles.some((file,i)=>file.path!==itemFiles[i]?.path||file.sha256!==itemFiles[i]?.sha256))
   throw Error('Registry 索引文件摘要不一致：'+row.id);
}


// 逐段比较，避免为深层路径反复分配所有父目录的完整字符串。
export function registryDirectoryConflicts(files:Iterable<RegistryFile>):string[]{
 type Entry={name:string;children:Map<string,Entry>|null};
 const root=new Map<string,Entry>(),conflicts=new Set<string>();
 for(const {path} of files){
  const parts=path.split('/');
  let directory:Map<string,Entry>=root;
  for(const [i,name] of parts.entries()){
   const key=name.toLowerCase(),leaf=i===parts.length-1;
   let entry:Entry|undefined=directory.get(key);
   if(!entry){
    entry={name,children:leaf?null:new Map<string,Entry>()};
    directory.set(key,entry);
   }else if(leaf!==(entry.children===null)){
    conflicts.add('文件与目录冲突：'+parts.slice(0,i+1).join('/'));
    break;
   }else if(entry.name!==name){
    conflicts.add('目录大小写冲突：'+parts.slice(0,i+1).join('/'));
    break;
   }
   if(entry.children)directory=entry.children;
  }
 }
 return [...conflicts];
}

// Index-only inspection, not a byte verification or installation claim.
export function registryClosureSummary(modules:readonly RegistryItem[]):RegistryClosure{
 const files=new Map<string,RegistryFile>(),runtime=new Map<string,string>(),conflicts:string[]=[];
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
 for(const issue of registryDirectoryConflicts(files.values()))conflicts.push(issue);
 if(complete&&modules.length&&!files.has('license'))conflicts.push('缺少许可文件');
 return {complete,files:[...files.values()],runtime:[...runtime],conflicts};
}
