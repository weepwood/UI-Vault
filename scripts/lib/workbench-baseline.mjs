// 当前公开工作台的本地测量。所有时间仅用于同口径比较，不设置性能门槛。
import {createHash} from 'node:crypto';
import {readFile,realpath} from 'node:fs/promises';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {ROOT,safeRelativePath,formatAssetDetailShards} from './catalog.mjs';
import {cssReferences,pageReferences} from './site-entries.mjs';
import {workbenchGraph} from './workbench-chunks.mjs';
import {moduleReferences} from './module-graph.mjs';
import {encodeAssetManifest,encodeAssetIndex,decodeAssetIndex,decodeAssetManifest,detailShardOf,detailShardPath} from '../../assets/core/catalog-manifest.js';
import {catalogFacetOptions,createCatalogFacetMatcher,filterAssets,validateRuntimeCatalog} from '../../assets/core/catalog.js';
import {buildSearchPinyinIndex} from './search-pinyin.mjs';
import {decodePinyinIndex} from '../../assets/core/search-pinyin.js';
import {searchCommandAssets} from '../../assets/core/global-search.js';
import {groupCatalogAssets} from '../../assets/core/projects.js';
import {aiContextPlan,loadAIContext} from '../../assets/core/ai-context.js';

export const origin='https://ui-vault.invalid/';
export const sampling={warmup:2,rounds:10};
export const pinyinPath='content/search-pinyin.json';
const manifests=['content/assets.index.json','content/categories.json','content/projects.json'];
const digest=data=>createHash('sha256').update(data).digest('hex');

export function distribution(samples){
  if(!samples.length)return null;
  const sorted=[...samples].sort((a,b)=>a-b);
  const quantile=q=>Number(sorted[Math.ceil(q*sorted.length)-1].toFixed(3));
  return {samples:sorted.length,p50Ms:quantile(.5),p95Ms:quantile(.95)};
}

// 和 visual-regression.py 的 verify_synthetic_grouped_directory 一致。沿用同一入口，
// 在内存中编码为 v2，避免对 v1 数组的透传被误报成驻留解码性能。
export function syntheticAssets(real){
  const sample=real.find(a=>a.id==='ui-foundation-kit');
  if(!sample)throw Error('缺少合成目录样本');
  return Array.from({length:5000},(_,i)=>({...sample,id:'stress-'+i,title:'Stress '+String(i).padStart(4,'0'),
    technologies:['Tech '+String(Math.floor(i/50)).padStart(3,'0')]}));
}

export async function localFile(root,path){
  if(!safeRelativePath(path,''))throw Error('测量路径不在公开范围');
  const file=join(root,path);
  if(await realpath(file)!==file)throw Error('测量路径包含符号链接');
  return readFile(file);
}

// 仅计入首屏外壳、阻塞样式、启动模块与 useWorkbench 并行请求的三份目录文件。
// 按响应分别 gzip，避免不同请求共享字典。缺少生成文件时显式返回已知小计。
export async function startupPayload(read){
  const groups={html:[],css:[],js:[],manifests:[]},seen=new Set(),missing=[];
  async function visit(path,group){
    if(seen.has(path))return;
    seen.add(path);
    let bytes;
    try{bytes=await read(path);}
    catch(error){
      if(error.code!=='ENOENT')throw error;
      missing.push(path);return;
    }
    groups[group].push({path,bytes:bytes.length,gzipBytes:gzipSync(bytes).length,sha256:digest(bytes)});
    if(group==='html'){
      for(const ref of pageReferences(path,bytes.toString())){
        if(ref.path)await visit(ref.path,ref.kind==='link'?'css':'js');
      }
    }else if(group==='css'){
      for(const ref of cssReferences(path,bytes.toString()))await visit(ref.path,'css');
    }else if(group==='js'){
      for(const ref of moduleReferences(path,bytes.toString())){
        const url=new URL(ref.specifier,new URL(path,origin));
        await visit(url.pathname.slice(1),'js');
      }
    }
  }
  await visit('index.html','html');
  for(const path of manifests)await visit(path,'manifests');
  const totals=files=>({bytes:files.reduce((n,f)=>n+f.bytes,0),gzipBytes:files.reduce((n,f)=>n+f.gzipBytes,0)});
  const files=Object.values(groups).flat();
  return {groups:Object.fromEntries(Object.entries(groups).map(([name,list])=>[name,totals(list)])),
    files,knownTotal:totals(files),missing,complete:!missing.length,fingerprint:digest(JSON.stringify(files))};
}

export async function datasets(mode){
  const root=await realpath(mode==='dist'?join(ROOT,'dist'):ROOT);
  const [source,categories,projects,full,pinyinFile]=await Promise.all(
    [...manifests,'content/assets.json',pinyinPath].map(path=>localFile(root,path)));
  const real=decodeAssetManifest(JSON.parse(full));
  if(real.some(item=>item.privateSnapshot||item.privateLive||item.id.startsWith('private-')))throw Error('拒绝测量私有目录');
  const synthetic=syntheticAssets(real);
  let graph;
  const lazyModules=()=>{graph??=workbenchGraph(root);return graph.lazy;};
  const make=(kind,manifest,queries,technology,aiIds,switchIds)=>{
    const raw=[manifest,categories,projects].map(data=>data.toString());
    const [encoded,cats,projectList]=raw.map(data=>JSON.parse(data));
    const assets=decodeAssetIndex(encoded);
    const complete=kind==='real'?real:synthetic;
    validateRuntimeCatalog(assets,cats,projectList,{index:true});
    validateRuntimeCatalog(complete,cats,projectList);
    if(assets.length!==complete.length||assets.some((item,i)=>item.id!==complete[i].id))throw Error('索引与完整目录不匹配');
    const detailPaths=new Set([detailShardPath(detailShardOf(switchIds[0]))]);
    const fullText=kind==='real'?full:Buffer.from(JSON.stringify(encodeAssetManifest(complete)));
    const shards=kind==='real'?[]:formatAssetDetailShards(complete);
    const fixtures=new Map(shards.map(row=>['content/'+row.name,Buffer.from(row.contents.trimEnd())]));
    const labels=Object.fromEntries(cats.map(c=>[c.id,c.label]));
    // 拼音只在打开搜索后请求，不计入首屏。压力目录不能借用真实目录的索引。
    const index=kind==='real'?pinyinFile:Buffer.from(JSON.stringify(buildSearchPinyinIndex(assets)));
    const pinyin=decodePinyinIndex(JSON.parse(index));
    if(!pinyin)throw Error('拼音测量索引无效');
    const probe=kind==='real'?'ytbl':pinyin.get('stress-0')[1].slice(0,19);
    const firstId=searchCommandAssets(complete,probe,labels,{pinyin})[0]?.id;
    if(!firstId||searchCommandAssets(complete,probe,labels).length)throw Error('预热词应仅通过拼音命中');
    fixtures.set(manifests[0],manifest);
    fixtures.set(pinyinPath,index);
    fixtures.set('content/assets.json',fullText);
    const read=path=>fixtures.get(path)??localFile(root,path);
    return {kind,raw,read,assets,complete,detailPaths,lazyModules,fullTextBytes:{bytes:fullText.length,gzipBytes:gzipSync(fullText).length},labels,queries,pinyin,pinyinProbe:{query:probe,firstId},technology,aiIds,switchIds,manifestFormat:encoded.format??'v1'};
  };
  return [
    make('real',source,['glass','液态','React','command palette','布局','unknown-zz'],'React',
      ['command-palette','interaction-examples','workbench-components','immersive-3d-forma','aurora-field'],
      ['ui-foundation-kit','command-palette','editor-shell','ui-foundation-kit']),
    make('synthetic',Buffer.from(JSON.stringify(encodeAssetIndex(synthetic))),
      ['Stress 0001','Stress 040','Tech 035','Stress 4250','Stress 499','unknown-zz'],'Tech 042',
      ['stress-0'],['stress-0','stress-1','stress-2','stress-3'])
  ];
}

function timed(samples,fn,record){
  const start=performance.now(),result=fn();
  if(record)samples.push(performance.now()-start);
  return result;
}

export function computeMetrics({raw,assets,complete,labels,queries,technology,pinyin},options=sampling){
  const parse=[],decode=[],validate=[],match=[],counts=[],group=[];
  const search=queries.map(query=>({query,times:[]}));
  const ordered=filterAssets(assets,{labels});
  const selected={technology};
  let matches,facets,groups;
  for(let round=-options.warmup;round<options.rounds;round++){
    const record=round>=0;
    const [encoded,categories,projects]=timed(parse,()=>raw.map(text=>JSON.parse(text)),record);
    const decoded=timed(decode,()=>decodeAssetIndex(encoded),record);
    timed(validate,()=>validateRuntimeCatalog(decoded,categories,projects,{index:true}),record);
    for(const probe of search){
      probe.hits=timed(probe.times,()=>searchCommandAssets(complete,probe.query,labels,{pinyin}),record);
    }
    matches=timed(match,()=>ordered.filter(createCatalogFacetMatcher(selected)),record);
    facets=timed(counts,()=>catalogFacetOptions(ordered,selected),record);
    groups=timed(group,()=>groupCatalogAssets(ordered,'technology',{labels,projects}),record);
  }
  return {
    catalog:{parse:distribution(parse),decode:distribution(decode),validate:distribution(validate)},
    search:{compute:distribution(search.flatMap(p=>p.times)),queries:search.map(({query,times,hits})=>({
      query,count:hits.length,firstId:hits[0]?.id??null,resultDigest:digest(JSON.stringify(hits.map(a=>a.id))),...distribution(times)
    }))},
    directory:{selected,matches:matches.length,match:distribution(match),candidateCounts:distribution(counts),
      optionCounts:Object.fromEntries(Object.entries(facets).map(([key,values])=>[key,values.length])),
      groupBy:'technology',groups:groups.length,group:distribution(group)}
  };
}

// 使用 A05 原实现做完整计划、白名单读取和组装。只交付计数与原因，不输出提示词、文件内容或私有路径。
export async function aiMetrics(asset,read,options=sampling){
  const plan=aiContextPlan(asset);
  if(!plan)throw Error('AI 测量样本缺失或不公开');
  const allowed=new Set(plan.candidates.filter(c=>['approved','guide'].includes(c.eligibility)).map(c=>c.path));
  const times=[];
  let result,reads;
  async function fetcher(input,{signal}){
    const url=new URL(input);
    signal.throwIfAborted();
    const path=url.pathname.slice(1);
    if(url.origin+'/'!==origin||!allowed.has(path))throw Error('未登记的资料请求');
    const data=await read(path);
    signal.throwIfAborted();
    reads++;
    return new Response(data,{headers:{'content-length':String(data.length)}});
  }
  for(let round=-options.warmup;round<options.rounds;round++){
    reads=0;
    const start=performance.now();
    result=await loadAIContext(asset,'original',{base:origin,fetcher});
    if(round>=0)times.push(performance.now()-start);
  }
  const omissions={};
  for(const {code} of result.omitted)omissions[code]=(omissions[code]??0)+1;
  return {id:asset.id,candidates:plan.candidates.length,reads,included:result.included.length,
    omitted:result.omitted.length,omissions,total:distribution(times)};
}

export async function nodeBaseline(data){
  const transfer=await startupPayload(data.read);
  const metrics=computeMetrics(data);
  const ai=[];
  for(const id of data.aiIds)ai.push(await aiMetrics(data.complete.find(a=>a.id===id),data.read));
  return {kind:data.kind,assets:data.assets.length,manifestFormat:data.manifestFormat,transfer,...metrics,ai};
}
