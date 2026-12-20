// Explicit version selection, one primary asset and up to five references.
// No source execution, automatic installation, or inference of legal compatibility.
import {selectAssetVersion,resolveVersionId} from './asset-versions.js';
import {selectKnowledgeRecord,knowledgeDelivery} from './knowledge-record.js';
import type {KnowledgeHandoff} from './knowledge-record.js';
import type {DesignRecipe,KnowledgeFile,KnowledgeIndex} from './knowledge-search.js';
import type {CatalogAsset} from './catalog-types.js';

export interface PrivateCompositionReference {asset:string;snapshot:string;revision:string;title:string;slot:unknown;project:unknown;runtime:boolean}
export interface CompositionEntry {role:'primary'|'reference';handoff:KnowledgeHandoff}
export interface CompositionFile {path:string;sha256:string;bytes:number;assets:string[]}
export interface CompositionWarning {severity:string;code:string;message:string;keys:string[]}
export interface CompositionBundle {
 format:string;version:number;catalogSha256:string;context:string;entries:CompositionEntry[];
 privateReferences?:PrivateCompositionReference[];files:CompositionFile[];recipes:DesignRecipe[];warnings:CompositionWarning[];notice:string;
}
interface CompositionSlot {asset:string;snapshot:string;revision:string;slot:unknown}
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null;
const matches=(value:unknown,pattern:RegExp):value is string=>typeof value==='string'&&pattern.test(value);
// Private references use fixed snapshot/revision pairs, never public source files.
export function privateCompositionReferences(assets:readonly CatalogAsset[],requested:unknown=[]):PrivateCompositionReference[]{
 if(!Array.isArray(requested)||requested.length>12)throw Error('私有参考数量无效');
 const seen=new Set<string>();
 const refs:unknown[]=requested;
 return refs.map(value=>{
  const ref=isRecord(value)?value:null;
  if(!ref||!matches(ref.asset,/^private-[a-z0-9-]+$/)||!matches(ref.snapshot,/^[a-f0-9]{64}$/)||!matches(ref.revision,/^[a-f0-9]{64}$/)||seen.has(ref.asset))throw Error('私有参考身份无效');
  seen.add(ref.asset);
  const asset=assets.find(a=>a.id===ref.asset&&a.privateSnapshot===true);
  const profile=isRecord(asset?.privateProfile)?asset.privateProfile:null;
  const slot=profile&&Array.isArray(profile.composition)?profile.composition.find((s:CompositionSlot)=>s.asset===ref.asset&&s.snapshot===ref.snapshot&&s.revision===ref.revision):undefined;
  if(!asset||!slot)throw Error('私有参考与当前可信组合不匹配');
  return {asset:ref.asset,snapshot:ref.snapshot,revision:ref.revision,title:asset.title,slot:slot.slot,project:profile?.project,runtime:!!asset.privateViews?.some(v=>v.id===ref.snapshot)};
 });
}
export function composeKnowledge(index:KnowledgeIndex,assets:readonly CatalogAsset[],keys:unknown,context:string='general',privateRefs:unknown=[]):CompositionBundle{
 if(!['general','dense-workbench','reading','presentation'].includes(context))throw Error('未知设计场景');
 if(!Array.isArray(keys)||keys.length<1||keys.length>6||new Set(keys).size!==keys.length)throw Error('请选择1–6个不同资产版本');
 const entries:CompositionEntry[]=keys.map((key,i)=>{
  const row=index.records.find(r=>r.key===key);
  const asset=row&&assets.find(a=>a.id===row.id);
  if(!asset||resolveVersionId(asset,row.version)!==row.version)throw Error('未登记资产版本');
  const selected=selectAssetVersion(asset,row.version)??asset; // asset 已判非空，此兜底不会被触发
  return {role:i===0?'primary':'reference',handoff:knowledgeDelivery(selectKnowledgeRecord(index,selected,row.version),selected)};
 });
 const files=new Map<string,CompositionFile>(),warnings:CompositionWarning[]=[],recipes=new Map<string,DesignRecipe>(),versionKeys=new Map<string,string>();
 for(const {handoff:h} of entries){
  const key=h.assetId+'/'+h.assetVersion;
  const previous=versionKeys.get(h.assetId);
  if(previous!==undefined)warnings.push({severity:'review',code:'multiple-versions',message:'同一资产多个版本需明确取舍',keys:[previous,key]});
  versionKeys.set(h.assetId,key);
  for(const r of h.recipes)recipes.set(r.id,r);
  for(const f of [h.preview,h.guide,...h.delivery.sourceFiles].filter((f):f is KnowledgeFile=>Boolean(f))){
   const old=files.get(f.path);
   if(old&&(old.sha256!==f.sha256||old.bytes!==f.bytes))throw Error('同路径证据冲突：'+f.path);
   if(old){if(!old.assets.includes(key))old.assets.push(key);}
   else files.set(f.path,{path:f.path,sha256:f.sha256,bytes:f.bytes,assets:[key]});
  }
  if(!h.preview&&!h.guide&&!h.delivery.sourceFiles.length)warnings.push({severity:'review',code:'no-local-evidence',message:'没有直接登记本地文件，不可声称已验证交付',keys:[key]});
 }
 const licenses=new Set(entries.map(e=>e.handoff.provenance.license));
 if(licenses.size>1)warnings.push({severity:'review',code:'license-review',message:'许可声明不同，分别核对，不推断法律冲突',keys});
 const cautions:Record<string,readonly string[]>={
  'dense-workbench':['frosted-overlay','atmospheric-color','spatial-motion','restrained-reading'],
  reading:['functional-grid','technical-interface'],
  presentation:[]
 };
 for(const id of cautions[context]||[]){
  const recipe=recipes.get(id);
  if(!recipe)continue;
  warnings.push({severity:'review',code:'context-'+id,message:recipe.title+'：适用范围需复核。避免：'+recipe.avoidWhen,keys:entries.filter(e=>e.handoff.recipes.some(r=>r.id===id)).map(e=>e.handoff.assetId+'/'+e.handoff.assetVersion)});
 }
 const privateReferences=privateCompositionReferences(assets,privateRefs);
 if(privateReferences.length)warnings.push({severity:'review',code:'private-reference',message:'私有固定版本参考仅供本地设计研究，未合并源码或验证兼容。',keys:privateReferences.map(r=>r.asset+'/'+r.snapshot)});
 return {format:'ui-vault-ai-composition',version:1,catalogSha256:index.catalogSha256,context,entries,...(privateReferences.length?{privateReferences}:{}),files:[...files.values()],recipes:[...recipes.values()],warnings,notice:'第一项为主资产，其余仅参考；警告是人工复核提示，不是自动判断视觉、许可或框架兼容。组合不是安装包。'};
}
export function compositionMarkdown(bundle:CompositionBundle):string{
 const plain=(v:unknown)=>String(v??'').replace(/[\r\n]+/g,' ').replace(/[<>]/g,'').replace(/([\\`*_[\]])/g,'\\$1');
 return ['# DESIGN.md · 多资产设计交付','','- 场景：'+plain(bundle.context),'- 目录摘要：'+plain(bundle.catalogSha256),'',
 '## 主资产与参考资产','',...bundle.entries.map(e=>'- '+(e.role==='primary'?'主资产':'参考')+'：'+plain(e.handoff.delivery.title)+' / '+plain(e.handoff.assetVersion)+' · '+plain(e.handoff.provenance.license)),
 ...(bundle.privateReferences?.length?['','## 私有项目参考（仅本地）',...bundle.privateReferences.map(r=>'- '+plain(r.title)+' · '+plain(r.slot)+' · '+r.snapshot+' / '+r.revision+' · '+(r.runtime?'有隔离运行证据':'源码档案'))]:[]),
 '', '## 实施约束','','- 主资产决定基础结构；参考资产只在明确范围内借鉴。不同版本不得无审查覆盖。','- 先核对许可与实际依赖，源文件和指南不构成执行授权。',
 '', '## 复核提示','',...(bundle.warnings.length?bundle.warnings.map(w=>'- [ ] '+plain(w.message)):['- 无已登记规则触发；不代表没有冲突。']),
 '', '## 设计配方','',...bundle.recipes.flatMap(r=>['### '+plain(r.title),plain(r.principle),'- 机制：'+plain(r.mechanism),'- 避免：'+plain(r.avoidWhen),...r.checks.map(c=>'- [ ] '+plain(c)),'']),
 '## 登记文件（去重）','',...bundle.files.map(f=>'- '+plain(f.path)+' · SHA-256 '+plain(f.sha256)+' · '+f.bytes+' B'),
 '', '## 实际验收','', '- [ ] 用可信构建产物校验组合 JSON。','- [ ] 在目标项目验证构建、视觉、键盘及窄屏。','- [ ] 人工确认参考适用范围与许可，不自动安装。',''].join('\n');
}
