// 项目级仓库健康快照是只读数据，绝不把它混入 Asset 的预览/授权状态。
export const PROJECT_HEALTH_VERSION=1;
export const HEALTH_MAX_AGE_MS=14*24*60*60*1000;
export type ProjectRepositoryStatus='unverified'|'verified'|'missing'|'error'|(string&{});
export type ProjectActionsStatus='success'|'failure'|'running'|'other'|'none'|'unknown';
export interface ProjectDeploymentHealth {
 state:string;provider:string|null;environment:string|null;url:string|null;evidenceUrl:string|null;updatedAt:string|null;
}
export interface ProjectHealthRow {
 repositoryStatus:ProjectRepositoryStatus;defaultBranch:string|null;pushedAt:string|null;
 archived:boolean|null;licenseSpdx:string|null;actionsStatus:ProjectActionsStatus;actionsUrl:string|null;
 deployment:ProjectDeploymentHealth;
}
export interface ProjectHealthSnapshot {
 version:number;source:string;checkedAt:string|null;projects:Record<string,ProjectHealthRow>;
}
export type ProjectHealthView=ProjectHealthRow&{checkedAt:string;stale:boolean};
export function emptyProjectHealth(projects:readonly {id:string}[]=[]):ProjectHealthSnapshot{
 return {
  version:PROJECT_HEALTH_VERSION,
  source:'github-public-repository-api',
  checkedAt:null,
  projects:Object.fromEntries(projects.map(p=>[p.id,{
   repositoryStatus:'unverified',defaultBranch:null,pushedAt:null,
   archived:null,licenseSpdx:null,actionsStatus:'unknown',actionsUrl:null,
   deployment:{state:'unknown',provider:null,environment:null,url:null,evidenceUrl:null,updatedAt:null}
  }]))
 };
}
export function getProjectHealth(snapshot:ProjectHealthSnapshot|null|undefined,id:string|null|undefined,now=Date.now()):ProjectHealthView|null{
 if(!id||snapshot?.version!==PROJECT_HEALTH_VERSION||!snapshot.projects||
  typeof snapshot.projects!=='object'||!Object.hasOwn(snapshot.projects,id)||
  typeof snapshot.checkedAt!=='string')return null;
 const checked=Date.parse(snapshot.checkedAt);
 if(!Number.isFinite(checked)||checked>now+300000)return null;
 const row=snapshot.projects[id];
 if(!row||typeof row!=='object')return null;
 return {...row,checkedAt:snapshot.checkedAt,stale:now-checked>HEALTH_MAX_AGE_MS};
}
const ACTIONS_STATUS_LABELS:Record<string,string>={
 success:'最近一次执行成功',failure:'最近一次执行失败',
 running:'最近一次执行中',other:'最近一次已结束',none:'未查询到执行记录',
 unknown:'尚无法核实'
};
export function actionsStatusLabel(status:string|null|undefined):string{
 return (status?ACTIONS_STATUS_LABELS[status]:undefined)||'尚无法核实';
}
export function dateUTC(value:unknown):string|null{
 if(typeof value!=='string'||!Number.isFinite(Date.parse(value)))return null;
 return new Date(value).toISOString().slice(0,16).replace('T',' ')+' UTC';
}
