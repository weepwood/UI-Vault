import {PREVIEW_CAPABILITIES} from './preview-policy.js';

type Row=Record<string,unknown>;
const text=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0;
const record=(value:unknown):value is Row=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const strings=(value:unknown):value is string[]=>Array.isArray(value)&&value.every(text);
const optionalText=(row:Row,fields:string[])=>fields.every(key=>row[key]===undefined||typeof row[key]==='string');

export function isCatalogHttps(value:unknown):value is string{
 if(typeof value!=='string'||!/^https:\/\/[^/\\\s]/.test(value)||value.includes('\\'))return false;
 try{
   const url=new URL(value);
   return url.protocol==='https:'&&!!url.hostname&&!url.username&&!url.password;
 }catch{return false;}
}

export function isCatalogPath(value:unknown,prefix:'demos/'|'media/'):value is string{
 return text(value)&&value.startsWith(prefix)&&value.split('/').every(part=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part));
}

// 与构建端的 demos/ 规则一致。仅允许本地档案引用自己的私有路径。
export function isCatalogDemoPath(value:unknown,privateId?:unknown):value is string{
 if(!isCatalogPath(value,'demos/'))return false;
 const prefix='demos/private-registry/';
 return !value.toLowerCase().startsWith(prefix)||(text(privateId)&&privateId.startsWith('private-')&&value.startsWith(prefix+privateId+'/'));
}

function records(rows:unknown,valid:(row:Row)=>boolean):boolean{
 if(!Array.isArray(rows))return false;
 const ids=new Set<string>();
 for(const row of rows){
   if(!record(row)||!text(row.id)||ids.has(row.id)||!valid(row))return false;
   ids.add(row.id);
 }
 return true;
}

function validPreview(row:Row):boolean{
 const local=row.source==='local',privateId=row.privateSnapshot===true?row.id:undefined;
 if(local){
   if(!isCatalogDemoPath(row.preview,privateId)||!isCatalogDemoPath(row.code,privateId))return false;
 }else if(row.source!=='external'||!isCatalogHttps(row.url))return false;
 if(row.siteUrl!==undefined&&!isCatalogHttps(row.siteUrl))return false;
 if(row.coverImage!==undefined&&!isCatalogPath(row.coverImage,'media/'))return false;
 const caps=row.previewCapabilities;
 if(caps!==undefined&&(!strings(caps)||new Set(caps).size!==caps.length||
   !caps.every(cap=>PREVIEW_CAPABILITIES.some(allowed=>allowed===cap))||
   (!local&&(!row.siteUrl||caps.includes('fullscreen')||caps.includes('webgpu')))))return false;
 if(row.versions!==undefined&&(!local||!records(row.versions,v=>v.id!=='original'&&text(v.label)&&
    isCatalogDemoPath(v.preview)&&v.code===v.preview&&optionalText(v,['description','license','originRepo','sourceUrl','projectId']))))return false;
 return row.privateViews===undefined||(local&&text(privateId)&&records(row.privateViews,v=>
   text(v.id)&&/^[a-f0-9]{64}$/.test(v.id)&&isCatalogDemoPath(v.preview,privateId)&&
   v.preview==='demos/private-registry/'+privateId+'/live/'+v.id+'.html'&&(v.label===undefined||text(v.label))));
}

// 完整 Schema 和许可校验仍由构建端负责。可选来源链接在渲染处单独过滤，
// 避免旧清单中损坏的参考链接导致整份目录不可用。
export function validateRuntimeCatalog(assets:unknown,categories:unknown,projects:unknown,{index=false}={}):void{
 if(!records(categories,row=>text(row.label))||!records(projects,row=>text(row.name))||
    !records(assets,row=>text(row.title)&&text(row.created)&&(row.projectId===undefined||text(row.projectId))&&
      optionalText(row,['subtitle','license','originRepo','originDemoUrl','originName','sourceUrl','designGuidePath'])&&
      ['featured','copyable','curated','externalLinkBridge','privateSnapshot','privateLive'].every(key=>row[key]===undefined||typeof row[key]==='boolean')&&
      (index?['description','reuseNotes','tuningPoints'].every(key=>!Object.hasOwn(row,key)):text(row.description))&&
      text(row.type)&&strings(row.tags)&&strings(row.technologies)&&row.technologies.length>0&&validPreview(row)&&
      ['reuseNotes','tuningPoints','bundleFiles','publish'].every(key=>row[key]===undefined||strings(row[key]))&&
      (row.sourceFiles===undefined||(Array.isArray(row.sourceFiles)&&row.sourceFiles.every((f:unknown)=>
        record(f)&&text(f.path)&&(f.label===undefined||text(f.label)))))&&
      (row.relatedAssets===undefined||records(row.relatedAssets,r=>text(r.relationship)&&text(r.title)))))
   throw Error('资源清单格式不正确');
}
