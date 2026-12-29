import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {mime,staticFile} from './serve-static.mjs';
import {ROOT,formatAssetIndex,formatAssetDetailShards} from './lib/catalog.mjs';
import {privateDataRoot} from './product-registry.mjs';
import {readPrivateCatalog,renderPrivateRecord,PRIVATE_PREFIX} from './lib/product-registry/local-catalog.mjs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {relatedAssets,findUses,reuseTrialSummary,designProfiles,revisionChanges} from './lib/product-registry/research.mjs';
import {verifiedLivePreviews,readVisualDifferences} from './lib/product-registry/live-preview.mjs';
const dist=resolve(await realpath(ROOT),'dist'), dataRoot=privateDataRoot();
if(await realpath(dist)!==dist)throw Error('不安全的发布目录');
const readJSON=async p=>JSON.parse(await readFile(await staticFile(dist,p),'utf8'));
const catalog=readPrivateCatalog(dataRoot,decodeAssetManifest(await readJSON('content/assets.json')),await readJSON('content/projects.json'));
const candidateMode=process.env.UI_VAULT_TEST_CANDIDATES==='1';
const live=verifiedLivePreviews(dataRoot,catalog.records,{candidate:candidateMode});
const diffs=candidateMode?[]:readVisualDifferences(dataRoot,live);
for(const [key,entry] of live){
 const [id,snapshot]=key.split('/'),record=catalog.records.get(id);
 const view={id:snapshot,label:entry.row.commit.slice(0,8)+' · '+(entry.row.kind==='isolated-live-gallery'?'项目展厅':'组件预览')+(candidateMode?'（待验收）':''),preview:PRIVATE_PREFIX+id+'/live/'+snapshot+'.html'};
 (record.asset.privateViews??=[]).push(view);
 (record.liveRows??=[]).push(entry.row);
 if(entry.image)(record.historical??=[]).push({commit:entry.row.commit,image:entry.image,validation:entry.row.validation,kind:entry.row.kind});
}
const profiles=designProfiles(catalog);
for(const record of catalog.records.values()){
 record.asset.privateProfile=profiles.find(p=>p.project===record.versions.at(-1).project);
 record.asset.relatedAssets=relatedAssets(record,catalog.assets);
 record.asset.privateViews?.sort((a,b)=>record.versions.findIndex(v=>v.key===b.id)-record.versions.findIndex(v=>v.key===a.id));
 if(record.liveRows?.length){
  record.asset.subtitle=candidateMode?'真实项目 · 待验收隔离预览':'真实项目 · 已验收隔离预览';
  record.asset.description=candidateMode?'固定 Git 提交的候选预览，仅供本地验收。':'固定 Git 提交的真实项目资产，具有源码、历史和已验收运行证据；未自动晋升为公共资产。';
  record.asset.reuseNotes=['隔离预览使用合成数据及现有依赖','项目专属资产，交付须经宿主适配及验证'];
 }
 record.comparison=record.asset.relatedAssets.filter(a=>a.relationship==='同类项目资产').map(a=>{const related=catalog.records.get(a.id),v=related?.historical?.findLast(x=>x.commit===related.versions.at(-1).commit)||related?.historical?.at(-1);return v?{title:a.title,...v}:null;}).filter(Boolean);
 record.reuseTrials=reuseTrialSummary(dataRoot,record);
 if(record.historical?.length)record.visualDiffs=diffs.filter(d=>d.project===record.versions.at(-1).project);
 try{record.uses=findUses(record);}catch{record.uses=null;}
}
// 本地私有目录同样分层：首屏索引与详情分片都从合并后的 catalog 即时生成。
const localIndex=formatAssetIndex(catalog.assets);
const localDetailShards=new Map(formatAssetDetailShards(catalog.assets).map(shard=>['content/'+shard.name,shard.contents]));
const port=Number(process.env.PORT||4178);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('端口无效');
const host='127.0.0.1:'+port;
createServer(async(req,res)=>{
 const finish=(status,body,headers={})=>{res.writeHead(status,{'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer',...headers});res.end(req.method==='HEAD'?undefined:body);};
 if(req.headers.host!==host||!['GET','HEAD'].includes(req.method))return finish(403,'Forbidden');
 let path;
 try{path=decodeURIComponent(new URL(req.url,'http://'+host).pathname).replace(/^\//,'');}catch{return finish(400,'Bad request');}
 if(path.includes('\\')||path.includes('\0')||path.split('/').some(p=>p.startsWith('.')))return finish(400,'Bad path');
 const detailPath=/^content\/assets[.]detail-\d{2}[.]json$/.test(path);
 const privateRoute=path==='content/assets.json'||path==='content/assets.index.json'||path==='content/projects.json'||detailPath||path.startsWith(PRIVATE_PREFIX);
 if(privateRoute&&['cross-site','same-site'].includes(req.headers['sec-fetch-site']))return finish(403,'Forbidden');
 if(privateRoute){
  const headers={'cross-origin-resource-policy':'same-origin','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"};
  if(path==='content/projects.json')return finish(200,JSON.stringify(catalog.projects),{...headers,'content-type':mime['.json']});
  if(path==='content/assets.json')return finish(200,JSON.stringify(catalog.assets),{...headers,'content-type':mime['.json']});
  if(path==='content/assets.index.json')return finish(200,localIndex,{...headers,'content-type':mime['.json']});
  if(detailPath){
   const shard=localDetailShards.get(path);
   return shard?finish(200,shard,{...headers,'content-type':mime['.json']}):finish(404,'Not found',headers);
  }
  const liveMatch=/^demos\/private-registry\/([a-z0-9-]+)\/live\/([a-f0-9]{64})\.html$/.exec(path);
  if(liveMatch){
    const entry=live.get(liveMatch[1]+'/'+liveMatch[2]);
    return entry?finish(200,entry.bytes,{...headers,'content-type':mime['.html'],'content-security-policy':entry.csp}):finish(404,'Not found',headers);
  }
  const match=/^demos\/private-registry\/([a-z0-9-]+)\/index\.html$/.exec(path);
  const record=match&&catalog.records.get(match[1]);
  if(!record)return finish(404,'Not found',headers);
  try{return finish(200,renderPrivateRecord({...record,revisionChanges:revisionChanges(record)}),{...headers,'content-type':mime['.html']});}catch{return finish(500,'Snapshot verification failed',headers);}
 }
 try{
  const target=await staticFile(dist,path.endsWith('/')||!path?path+'index.html':path);
  const type=mime[extname(target).toLowerCase()]||'application/octet-stream';
  return finish(200,req.method==='HEAD'?undefined:await readFile(target),{'content-type':type,...(target===resolve(dist,'index.html')?{'content-security-policy':"frame-ancestors 'none'"}:{})});
 }catch{return finish(404,'Not found');}
}).listen(port,'127.0.0.1',()=>console.log('UI-Vault 本地资产参考 → http://'+host+' · '+catalog.records.size+' 私有档案'));
