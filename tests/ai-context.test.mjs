import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {aiContextPlan,loadAIContext,AI_CONTEXT_MAX_BYTES} from '../assets/core/ai-context.js';
import {selectAssetVersion} from '../assets/core/asset-versions.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

const assets=decodeAssetManifest(JSON.parse(await readFile(new URL('../content/assets.json',import.meta.url),'utf8')));
const base='https://example.test/UI-Vault/';
const asset={id:'sample',title:'示例',source:'local',copyable:true,code:'demos/example/index.html',preview:'demos/example/index.html',designGuidePath:'demos/example/Design.md',technologies:['HTML'],description:'视觉参考',license:'MIT'};
test('全部公共资产与各版本生成独立 AI 提示词',()=>{
 let count=0;
 for(const a of assets){
  for(const id of ['original',...(a.versions||[]).map(v=>v.id)]){
   const effective=selectAssetVersion(a,id),plan=aiContextPlan(effective,id);
   assert.ok(plan, a.id);assert.ok(plan.prompt.includes('- ID：'+a.id));assert.ok(plan.prompt.includes('- 版本：'+id));assert.ok(plan.prompt.includes('https://weepwood.github.io/UI-Vault/?asset='+a.id));
   if(id!=='original'){assert.equal(plan.files[0].path,effective.code);assert.ok(plan.prompt.includes(effective.preview));}
   count++;
  }
 }
 assert.ok(count>=assets.length);assert.equal(count,assets.length+assets.reduce((n,a)=>n+(a.versions?.length||0),0));
});
test('指南原文与源码使用当前路径和安全围栏，提示词不含源码',async()=>{
 const guide='### 设计\n'+String.fromCharCode(96).repeat(3)+'css\nbody{}\n'+String.fromCharCode(96).repeat(3);
 const code='<button>实际组件</button>',calls=[];
 const r=await loadAIContext(asset,'original',{base,fetcher:async(url,opts)=>{calls.push(url);assert.equal(opts.redirect,'error');return new Response(url.endsWith('.md')?guide:code);}});
 assert.deepEqual(calls,[base+asset.designGuidePath,base+asset.code]);
 assert.ok(r.prompt.includes(guide));assert.ok(!r.prompt.includes(code));assert.ok(r.text.includes(code));assert.ok(r.prompt.includes(String.fromCharCode(96).repeat(4)+'markdown'));
 assert.deepEqual(r.included,[asset.designGuidePath,asset.code]);assert.deepEqual(r.omitted,[]);
});
test('外部、私有、未授权本地源码不自动读取',async()=>{
 const fetcher=()=>{throw Error('禁止读取')};
 const ext=await loadAIContext({...asset,source:'external',url:'https://example.org/'},'original',{base,fetcher});
 assert.equal(ext.included.length,0);assert.ok(ext.text.includes('https://example.org/'));
 assert.equal(aiContextPlan({...asset,id:'private-test'}),null);assert.equal(aiContextPlan({...asset,privateSnapshot:true}),null);
 const local=await loadAIContext({...asset,copyable:false,designGuidePath:undefined,sourceFiles:[{path:asset.code},{path:'demos/private-registry/a.js'},{path:'demos/../secret.js'}]},'original',{base,fetcher});
 assert.deepEqual(local.included,[]);assert.equal(local.omitted.length,1);assert.equal(local.omitted[0].retryable,false);assert.ok(local.text.includes('仅源码浏览'));assert.ok(!local.text.includes('secret.js'));
});
test('超限、404、内嵌媒体均列明缺失而非伪造完整交付',async()=>{
 const a={...asset,copyable:false,bundleFiles:['demos/example/big.js','demos/example/media.html','demos/example/ok.js'],sourceFiles:[{path:'demos/example/big.js'},{path:'demos/example/media.html'},{path:'demos/example/ok.js'}]};
 const r=await loadAIContext(a,'original',{base,fetcher:async url=>url.endsWith('.md')?new Response('',{status:404}):new Response(url.endsWith('big.js')?'x'.repeat(100*1024):url.endsWith('media.html')?'data:image/png;base64,AAAA':'export const n=1;')});
 assert.equal(r.omitted.length,3);assert.equal(r.omitted.filter(x=>x.retryable).length,1);assert.equal(r.included.length,1);assert.match(r.prompt,/HTTP 404/);assert.match(r.text,/大小上限/);assert.match(r.text,/内嵌媒体/);assert.ok(new TextEncoder().encode(r.text).length<=AI_CONTEXT_MAX_BYTES);
});
test('取消请求后不得产生可复制的旧结果',async()=>{
 const c=new AbortController();await assert.rejects(loadAIContext(asset,'original',{base,signal:c.signal,fetcher:async()=>{c.abort();return new Response('old');}}),{name:'AbortError'});
});

test('MIT repository and sourceFiles do not grant automatic export',async()=>{
 const a={...asset,copyable:false,designGuidePath:undefined,originRepo:'https://github.com/chrislemke/website_designs',sourceFiles:[{path:asset.code},{path:'demos/example/extra.js'}]};
 const r=await loadAIContext(a,'original',{base,fetcher:()=>{throw Error('unexpected fetch')}});
 assert.deepEqual(r.included,[]);assert.equal(r.omitted.length,2);
 const single=await loadAIContext({...a,copyable:true},'original',{base,fetcher:async url=>{assert.equal(url,base+asset.code);return new Response('approved');}});
 assert.deepEqual(single.included,[asset.code]);assert.equal(single.omitted.length,1);
});

test('Workbench 参考包含真实接入说明和可选主题，不能自动附带图标或未授权文件',async()=>{
 const a=assets.find(a=>a.id==='workbench-components');
 const plan=aiContextPlan(a);
 assert.equal(plan.guide,'demos/components/workbench-system/REUSE.md');
 assert.ok(plan.approvedFiles.has('demos/components/workbench-system/reuse-theme.css'));
 assert.ok(!plan.approvedFiles.has('assets/icons/lucide.svg'));
 const result=await loadAIContext(a,'original',{base,fetcher:async url=>new Response(await readFile(new URL('../'+url.slice(base.length),import.meta.url),'utf8'))});
 assert.ok(result.guideIncluded);
 assert.ok(result.sourceCount>=7);
 assert.match(result.prompt,/实际接入示例/);
 assert.match(result.text,/reuse-theme.css/);
 assert.ok(!result.included.includes('assets/icons/lucide.svg'));
 assert.match(result.text,/旧备注或接入指南/);
});


test('新增设计研究指南可完整读取，参考型资产不扩大源码授权',async()=>{
 const references=['endfield-nav-tab','liquid-orb-thinking-dialog','atlas-glass','atlas-bento','atlas-client-apple','atlas-client-linear'];
 const ids=[...references,'gr8r-task-workbench','frame-design-lab','design-recipe-lab','notion-design-demo','ui-foundation-kit'];
 for(const id of ids){
  const a=assets.find(a=>a.id===id);
  const plan=aiContextPlan(a);
  assert.ok(plan.guide,id);
  const guide=await readFile(new URL('../'+plan.guide,import.meta.url),'utf8');
  assert.match(guide,/^# /);
  if(references.includes(id))assert.equal(plan.approvedFiles.size,0,id);
  const r=await loadAIContext(a,'original',{base,fetcher:async url=>new Response(await readFile(new URL('../'+url.slice(base.length),import.meta.url),'utf8'))});
  assert.ok(r.guideIncluded,id);
  assert.ok(r.prompt.includes(guide),id);
  if(references.includes(id))assert.deepEqual(r.included,[plan.guide],id);
 }
});

test('Atlas 与资源索引的本地设计指南可读取且不扩大自动源码授权',async()=>{
 const references=assets.filter(a=>a.id.startsWith('atlas-')||a.id==='design-resource-library');
 assert.ok(references.length>=57);
 for(const a of references){
  const plan=aiContextPlan(a);
  assert.ok(plan.guide,a.id);
  assert.equal(plan.approvedFiles.size,0,a.id);
  const guide=await readFile(new URL('../'+plan.guide,import.meta.url),'utf8');
  assert.match(guide,/^# /,a.id);
  const result=await loadAIContext(a,'original',{base,fetcher:async url=>new Response(await readFile(new URL('../'+url.slice(base.length),import.meta.url),'utf8'))});
  assert.ok(result.guideIncluded,a.id);
  assert.ok(result.text.includes(guide),a.id);
  assert.deepEqual(result.included,[plan.guide],a.id);
 }
});

test('主资产按已登记机制提供具体验收，不把约束继承给衍生版本',()=>{
 const a=assets.find(item=>item.id==='virtual-scroll-lab');
 const original=aiContextPlan(a).prompt;
 assert.match(original,/滚动锚定 · Scroll Anchoring/);
 assert.match(original,/记录 ID 和行内偏移/);
 assert.match(original,/不代表目标项目已经通过测试/);
 const variant=aiContextPlan(a,'other-version').prompt;
 assert.doesNotMatch(variant,/## 针对本资产的实现约束与验收场景/);
 assert.doesNotMatch(variant,/交互机制（主资产登记）/);
 assert.doesNotMatch(aiContextPlan(asset).prompt,/## 针对本资产的实现约束与验收场景/);
});

test('部分源码读取失败时，仅复制源码也保留缺失清单',async()=>{
 const a={...asset,copyable:false,designGuidePath:undefined,bundleFiles:['demos/example/ok.js','demos/example/missing.js'],sourceFiles:[{path:'demos/example/ok.js'},{path:'demos/example/missing.js'}]};
 const r=await loadAIContext(a,'original',{base,fetcher:async url=>url.endsWith('ok.js')?new Response('export const n=1;'):new Response('',{status:404})});
 assert.equal(r.sourceCount,1);
 assert.match(r.sourceText,/不是完整|不等于完整/);
 assert.match(r.sourceText,/未附带源码/);
 assert.match(r.sourceText,/missing\.js：HTTP 404/);
 assert.doesNotMatch(r.prompt,/export const n=1/);
});

test('区分独立演示和设计研究，精确重复备注只出现一次',()=>{
 const p=aiContextPlan({...asset,reuseNotes:['同一条备注'],tuningPoints:['同一条备注','另一条约束']}).prompt;
 assert.match(p,/独立演示参考/);
 assert.equal(p.split('同一条备注').length,2);
 assert.match(p,/精调目标：另一条约束/);
 const r=aiContextPlan({...asset,source:'external',copyable:false}).prompt;
 assert.match(r,/视觉、设计或交互研究参考/);
 assert.doesNotMatch(r,/独立演示参考/);
});
