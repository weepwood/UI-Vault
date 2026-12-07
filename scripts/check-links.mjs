import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {collectSiteUrls,collectProjectUrls,classifyHttpStatus,isPublicHttpsUrl} from './lib/link-health.mjs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

// The standalone link checker reads published manifests, not catalog schemas.
// Keep this entry point free of third-party dependencies for clean CI runners.
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const assets=decodeAssetManifest(JSON.parse(await readFile(join(ROOT,'content/assets.json'),'utf8')));
const projects=JSON.parse(await readFile(join(ROOT,'content/projects.json'),'utf8'));
const assetUrls=collectSiteUrls(assets).map(item=>({...item,scope:'asset-site'}));
const projectUrls=collectProjectUrls(projects).map(item=>({...item,scope:'project-repo'}));
const urls=[...assetUrls,...projectUrls];
const strict=process.argv.includes('--strict');
const limit=6;
const results=new Array(urls.length);
let index=0;

async function request(target,method='HEAD'){
  let current=target;
  for(let redirects=0;redirects<5;redirects++){
    if(!isPublicHttpsUrl(current))return {state:'unverified',status:null,note:'非公开 HTTPS 地址或不安全跳转'};
    const options={method,redirect:'manual',signal:AbortSignal.timeout(8500)};
    if(method==='GET')options.headers={Range:'bytes=0-0'};
    const response=await fetch(current,options);
    await response.body?.cancel();
    if([301,302,303,307,308].includes(response.status)){
      const location=response.headers.get('location');
      if(!location)return {state:'unverified',status:response.status,note:'跳转缺少 Location'};
      current=new URL(location,current).href;
      continue;
    }
    if(method==='HEAD'&&(response.status===405||response.status===501))
      return request(current,'GET');
    return {state:classifyHttpStatus(response.status),status:response.status,note:response.statusText};
  }
  return {state:'unverified',status:null,note:'跳转次数过多'};
}
async function worker(){
  while(index<urls.length){
    const i=index++;
    const item=urls[i];
    try{results[i]={...item,...await request(item.url)};}
    catch(error){results[i]={...item,state:'unverified',status:null,note:String(error?.message||error).slice(0,140)};}
  }
}
await Promise.all(Array.from({length:Math.min(limit,urls.length)},worker));
const counts={ok:0,broken:0,unverified:0};
for(const row of results)counts[row.state]++;
const scoped={};
for(const scope of ['asset-site','project-repo']){
  const rows=results.filter(row=>row.scope===scope);
  scoped[scope]={total:rows.length,ok:rows.filter(x=>x.state==='ok').length,
    broken:rows.filter(x=>x.state==='broken').length,
    unverified:rows.filter(x=>x.state==='unverified').length};
}
const report={checkedAt:new Date().toISOString(),total:results.length,counts,scoped,results};
const interesting=results.filter(row=>row.state!=='ok');
const markdown=[
  '# UI-Vault 外部演示链接巡检',
  '',
  `共检查 ${report.total} 个 URL：${scoped['project-repo'].total} 个来源仓库、${scoped['asset-site'].total} 个唯一预览站点。`,
  '',
  `- 正常：${counts.ok}`,
  `- 失效（HTTP 404/410）：${counts.broken}`,
  `- 无法确认：${counts.unverified}`,
  '',
  'HTTP 成功仅证明可访问；不保证该站支持 iframe、浏览器 API 或真实交互。',
  '超时、拒绝请求与权限限制统一标记为“无法确认”，不会自动删除资产。',
  '',
  '| 范围 | 状态 | HTTP | 关联 ID | URL |',
  '| --- | --- | --- | --- | --- |',
  ...interesting.map(row=>`| ${row.scope==='project-repo'?'来源项目':'资产预览'} | ${row.state} | ${row.status??'—'} | ${row.ids.join(', ')} | ${row.url} |`)
].join('\n')+'\n';
await writeFile(join(ROOT,'link-report.json'),JSON.stringify(report,null,2)+'\n','utf8');
await writeFile(join(ROOT,'link-report.md'),markdown,'utf8');
console.log(`链接巡检完成：${counts.ok} 正常，${counts.broken} 失效，${counts.unverified} 无法确认`);
if(strict&&counts.broken>0)process.exitCode=1;
