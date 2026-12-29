import type {CatalogAsset,CatalogProject} from './catalog-types.js';

// Three distinct evidence axes; no proxy metric (HTTP/load/CI) is promoted to another axis.
export const PREVIEW_HEALTH_VERSION=1;
export const OPERATIONS_MAX_AGE_MS=14*86400000;
export interface PreviewHealthRow {
 kind:'local-static'|'external-site'|'no-site';http:'unverified'|'reachable'|'missing';httpStatus:number|null;
 framePolicy:'unverified'|'blocked';detail:string|null;deployment?:{state?:string};
}
export interface PreviewHealthSnapshot {
 version:number;checkedAt:string|null;source:string;assets:Record<string,PreviewHealthRow>;
}
export interface PreviewSnapshotRow extends PreviewHealthRow {stale:boolean;checkedAt:string|null|undefined}
export interface ProjectPreviewSummary {
 local:number;reachable:number;blocked:number;missing:number;unverified:number;none:number;total:number;
 status:'blocked'|'missing'|'reachable'|'unverified'|'local'|'none';
}
export interface ProjectHealthRow {
 repositoryStatus:string;actionsStatus:string;deployment:{state?:string};[key:string]:unknown;
}
export interface ProjectHealthSnapshot {version:number;checkedAt:string|null;projects:Record<string,ProjectHealthRow>}
export interface ProjectStatusRow {
 project:CatalogProject;assets:CatalogAsset[];health:ProjectHealthRow|null;code:string;deployment:string;
 preview:ProjectPreviewSummary;checkedAt:string|null;
}
export interface ProjectStatusFilters {query?:string;code?:string;deployment?:string;preview?:string}
export function createOfflinePreviewSnapshot(assets:readonly Pick<CatalogAsset,'id'|'source'|'siteUrl'>[]=[]):PreviewHealthSnapshot{
 return {version:PREVIEW_HEALTH_VERSION,checkedAt:null,source:'static-publication-and-http-headers',
   assets:Object.fromEntries(assets.map(a=>[a.id,{
     kind:a.source==='local'?'local-static':a.siteUrl?'external-site':'no-site',
     http:'unverified',httpStatus:null,framePolicy:'unverified',detail:null
   }]))};
}
export function snapshotRow(snapshot:unknown,id:string|number|null|undefined,now=Date.now()):PreviewSnapshotRow|null{
 // 外部 JSON（存储/网络）的信任边界：下面的运行时守卫逐项校验协议字段，之后才按快照结构读取。
 const source=snapshot as PreviewHealthSnapshot|null|undefined;
 if(!id||source?.version!==PREVIEW_HEALTH_VERSION||!source.assets||
   typeof source.assets!=='object'||!Object.hasOwn(source.assets,id))return null;
 const row=source.assets[id];
 if(!row||typeof row!=='object'||Array.isArray(row))return null;
 // 不允许把数组等 JSON 值隐式转换成日期，让损坏的快照阻止正常预览。
 const checkedAt=typeof source.checkedAt==='string'?source.checkedAt:null;
 const ts=Date.parse(checkedAt??'');
 const stale=!Number.isFinite(ts)||ts>now+300000||now-ts>OPERATIONS_MAX_AGE_MS;
 return {...row,stale,checkedAt};
}
export function summarizeProjectPreview(assets:readonly CatalogAsset[],projectId:unknown,snapshot:unknown,now=Date.now()):ProjectPreviewSummary{
 const selected=assets.filter(a=>a.projectId===projectId);
 const counts:Omit<ProjectPreviewSummary,'status'>={local:0,reachable:0,blocked:0,missing:0,unverified:0,none:0,total:selected.length};
 for(const asset of selected){
   const row=snapshotRow(snapshot,asset.id,now);
   if(asset.source==='local'){counts.local++;continue;}
   if(!asset.siteUrl){counts.none++;continue;}
   if(row?.kind!=='external-site'||row.stale){counts.unverified++;continue;}
   if(row.framePolicy==='blocked'){counts.blocked++;continue;}
   if(row.http==='missing'){counts.missing++;continue;}
   if(row.http==='reachable'){counts.reachable++;continue;}
   counts.unverified++;
 }
 const status=counts.blocked?'blocked':counts.missing?'missing':
   counts.reachable?'reachable':counts.unverified?'unverified':
   counts.local?'local': 'none';
 return {...counts,status};
}
export function deploymentLabel(row:{deployment?:{state?:string}}|null|undefined,stale=false):string{
 if(stale||!row)return '部署未核实';
 const state=row.deployment?.state;
 return ({success:'部署记录成功',failure:'部署记录失败',
   pending:'部署进行中',built:'Pages 构建完成',unknown:'部署未核实'})[state??'']||'部署未核实';
}
export function previewLabel(preview:{status?:string}|null|undefined):string{
 return ({blocked:'发现禁止嵌入响应头',missing:'预览地址返回 404/410',
   reachable:'站点有响应，iframe 未证实',local:'本地静态资源已发布',
   unverified:'预览未核实',none:'无在线预览入口'})[preview?.status??'']||'预览未核实';
}
export function projectStatusRows(projects:readonly CatalogProject[]=[],assets:readonly CatalogAsset[]=[],health:unknown=null,preview:unknown=null,now=Date.now()):ProjectStatusRow[]{
 // 外部 JSON（存储/网络）的信任边界：先校验时间戳，再按健康快照结构读取。
 const source=health as ProjectHealthSnapshot|null|undefined;
 const healthFresh=typeof source?.checkedAt==='string'&&
  Number.isFinite(Date.parse(source.checkedAt))&&Date.parse(source.checkedAt)<=now+300000&&
  now-Date.parse(source.checkedAt)<=OPERATIONS_MAX_AGE_MS;
 return projects.map(project=>{
   const healthRow=(healthFresh&&source?.version===1&&source.projects&&Object.hasOwn(source.projects,project.id)&&source.projects[project.id])||null;
   const code=healthRow?.repositoryStatus==='available'
     ?(['success','failure','running','other','none'].includes(healthRow.actionsStatus)?healthRow.actionsStatus:'unknown')
     :'unknown';
   const deployment=healthRow?.deployment?.state||'unknown';
   const assetsForProject=assets.filter(a=>a.projectId===project.id);
   return {project,assets:assetsForProject,health:healthRow||null,code,
     deployment,preview:summarizeProjectPreview(assets,project.id,preview,now),
     checkedAt:healthRow?source?.checkedAt??null:null};
 });
}
export function filterProjectStatusRows(rows:readonly ProjectStatusRow[],filters:ProjectStatusFilters={}):ProjectStatusRow[]{
 const q=(filters.query||'').trim().toLocaleLowerCase();
 return rows.filter(row=>{
   if(q&&!([row.project.name,row.project.id,row.project.repository,...row.assets.map(a=>a.title)]
      .join(' ').toLocaleLowerCase().includes(q)))return false;
   if(filters.code&&filters.code!=='all'&&row.code!==filters.code)return false;
   if(filters.deployment&&filters.deployment!=='all'&&row.deployment!==filters.deployment)return false;
   if(filters.preview&&filters.preview!=='all'&&row.preview.status!==filters.preview)return false;
   return true;
 });
}
