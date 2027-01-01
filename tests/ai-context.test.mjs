import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {aiContextPlan,loadAIContext,AI_CONTEXT_MAX_BYTES,AIContextAbortError} from '../assets/core/ai-context.js';
import {approvedReferenceSource,getSourceFiles} from '../assets/core/source-files.js';
import {selectAssetVersion} from '../assets/core/asset-versions.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

const assets=decodeAssetManifest(JSON.parse(await readFile(new URL('../content/assets.json',import.meta.url),'utf8')));
const base='https://example.test/UI-Vault/';
const asset={id:'sample',title:'示例',source:'local',copyable:true,code:'demos/example/index.html',preview:'demos/example/index.html',designGuidePath:'demos/example/Design.md',technologies:['HTML'],description:'视觉参考',license:'MIT'};
test('全部公共资产与各版本的资料计划、深链接和候选文件对应当前身份',t=>{
 const identities=new Set();
 for(const a of assets){
  for(const id of ['original',...(a.versions||[]).map(v=>v.id)]){
   const effective=selectAssetVersion(a,id),plan=aiContextPlan(a,id);
   assert.ok(plan,a.id);
   assert.equal(plan.assetId,a.id);assert.equal(plan.version,id);
   identities.add(plan.assetId+':'+plan.version);
   const lines=plan.prompt.split('\n');
   assert.ok(lines.includes('- ID：'+a.id));assert.ok(lines.includes('- 版本：'+id));
   const url=new URL('https://weepwood.github.io/UI-Vault/');
   url.searchParams.set('asset',a.id);
   if(id!=='original')url.searchParams.set('variant',id);
   assert.ok(lines.includes('- UI-Vault 预览入口（需已发布）：'+url.href));
   if(effective.source==='local')assert.ok(lines.includes('- 预览路径：'+effective.preview));
   if(effective.designGuidePath)assert.equal(plan.guide,effective.designGuidePath);
   assert.ok(lines.includes('- 许可（登记声明）：'+effective.license));
   assert.deepEqual(plan.files,getSourceFiles(effective));
   assert.deepEqual(plan.candidates.map(c=>c.path),[...new Set([plan.guide,...plan.files.map(f=>f.path)].filter(Boolean))]);
   const expected=plan.files.map(f=>f.path).filter(path=>id==='original'&&path!==plan.guide&&(
    (effective.copyable===true&&path===effective.code)||effective.bundleFiles?.includes(path)||approvedReferenceSource(path,a.id)
   ));
   assert.deepEqual([...plan.approvedFiles],expected);
   assert.deepEqual(plan.candidates.filter(c=>c.eligibility==='approved').map(c=>c.path),expected);
   if(id!=='original'){
    assert.deepEqual(plan,aiContextPlan(effective,id));
    assert.equal(plan.files[0].path,effective.code);
   }
  }
 }
 const variants=assets.reduce((n,a)=>n+(a.versions?.length||0),0);
 assert.equal(identities.size,assets.length+variants);
 t.diagnostic(assets.length+' 个主资产，'+variants+' 个附加版本，'+identities.size+' 个独立计划');
});
test('指南原文与源码使用当前路径和安全围栏，提示词不含源码',async()=>{
 const guide='### 设计\n'+String.fromCharCode(96).repeat(3)+'css\nbody{}\n'+String.fromCharCode(96).repeat(3);
 const code='<button>实际组件</button>',calls=[];
 const r=await loadAIContext(asset,'original',{base,fetcher:async(url,opts)=>{calls.push(url);assert.equal(opts.redirect,'error');return new Response(url.endsWith('.md')?guide:code);}});
 assert.deepEqual(calls,[base+asset.designGuidePath,base+asset.code]);
 assert.ok(r.prompt.includes(guide));assert.ok(!r.prompt.includes(code));assert.ok(r.text.includes(code));assert.ok(r.prompt.includes(String.fromCharCode(96).repeat(4)+'markdown'));
 assert.deepEqual(r.included,[asset.designGuidePath,asset.code]);assert.deepEqual(r.omitted,[]);
});
async function checkOriginalComponentContext(id,directory='components'){
 const a=assets.find(item=>item.id===id);
 assert.ok(a,id);
 const root=`demos/${directory}/${id}`;
 const guidePath=`${root}/DESIGN.md`;
 const htmlPath=`${root}/index.html`;
 const plan=aiContextPlan(a,'original');
 assert.equal(plan.assetId,id);
 assert.equal(plan.version,'original');
 assert.equal(plan.guide,guidePath);
 assert.deepEqual([...plan.approvedFiles],[htmlPath]);

 const files=new Map();
 const result=await loadAIContext(a,'original',{base,fetcher:async url=>{
  const path=url.slice(base.length);
  const text=await readFile(new URL('../'+path,import.meta.url),'utf8');
  files.set(path,text);
  return new Response(text);
 }});
 const lines=result.prompt.split('\n');
 assert.ok(lines.includes('- ID：'+id));
 assert.ok(lines.includes('- 版本：original'));
 assert.ok(lines.includes('- UI-Vault 预览入口（需已发布）：https://weepwood.github.io/UI-Vault/?asset='+id));
 assert.ok(lines.includes('- 预览路径：'+htmlPath));
 assert.deepEqual(result.omitted,[]);
 assert.deepEqual(result.included,[guidePath,htmlPath]);
 assert.deepEqual([...files.keys()],result.included);
 assert.ok(result.guideIncluded);
 assert.equal(result.sourceCount,1);

 const guide=files.get(guidePath),html=files.get(htmlPath);
 assert.ok(result.prompt.includes(guide));
 assert.ok(result.text.includes(result.prompt));
 assert.equal(result.text.split(html).length-1,1);
 assert.ok(!result.prompt.includes(html));
 assert.doesNotMatch(result.prompt,/<(?:!doctype html|html|script)\b/i);
 return {guide,prompt:result.prompt};
}
test('展开搜索框原版的提示词含复刻指南且不含源码，完整资料附带一份获准的 HTML',async()=>{
 const {prompt}=await checkOriginalComponentContext('expandable-search');
 for(const spec of [
  '点击放大镜展开并聚焦输入框',
  '没有匹配的演示条目，请更换关键词或清空搜索。',
  '点击「清空搜索」恢复全部条目，保持展开并将焦点放回输入框',
  '带值失焦时保持展开',
  '仅当输入为空且焦点离开整个搜索区时自动收起',
  '按 Esc 清空并收起，焦点回到「展开搜索框」',
  '展开后点击放大镜或在输入框按回车',
  '用真实数据和检索逻辑替换演示条目',
  '换用另一组目标数据',
  '实际验证环境、通过项、偏差与未验证项'
 ])assert.ok(prompt.includes(spec),spec);
});
test('可搜索下拉选择原版的提示词含选值指南且不含源码，完整资料附带一份获准的 HTML',async()=>{
 const {guide}=await checkOriginalComponentContext('combobox-search');
 // 直接检查随提示词附带的指南，避免登记备注或专项约束掩盖指南缺项。
 assert.match(guide,/输入恰好等于已选值时不过滤/);
 assert.match(guide,/中文输入法组词期间不误选/);
 assert.match(guide,/展开时按 Esc 恢复已选值/);
 assert.match(guide,/收起时按 Esc 清空输入和已选值/);
 assert.match(guide,/「清空输入」.*保留已选值/);
});
test('搜索建议原版的提示词含开放查询指南且不含源码，完整资料附带一份获准的 HTML',async()=>{
 const {guide}=await checkOriginalComponentContext('search-suggest-lab','curated');
 assert.match(guide,/分组建议/);
 assert.match(guide,/最近搜索.*热门词/);
 assert.match(guide,/最近搜索.*匹配结果/);
 assert.match(guide,/无活动项.*Enter.*提交.*输入/);
 assert.match(guide,/零命中.*写入最近搜索/);
 assert.match(guide,/过期结果.*丢弃.*(计数|stale)/);
 assert.match(guide,/Esc.*关闭.*保留输入/);
 assert.match(guide,/未复制.*APG 示例源码/);
 assert.match(guide,/保留.*署名.*原链接/);
 assert.ok(guide.includes('https://www.w3.org/WAI/ARIA/apg/patterns/combobox/'));
});
test('外部、私有、未授权本地源码不自动读取',async t=>{
 const fetcher=t.mock.fn(()=>{throw Error('禁止读取')});
 const ext=await loadAIContext({...asset,source:'external',url:'https://example.org/'},'original',{base,fetcher});
 assert.equal(ext.included.length,0);assert.ok(ext.text.includes('https://example.org/'));
 assert.equal(aiContextPlan({...asset,id:'private-test'}),null);assert.equal(aiContextPlan({...asset,privateSnapshot:true}),null);
 await assert.rejects(loadAIContext({...asset,privateLive:true},'original',{base,fetcher}),/私有/);
 const local=await loadAIContext({...asset,copyable:false,designGuidePath:undefined,sourceFiles:[{path:asset.code},{path:'demos/private-registry/a.js'},{path:'demos/../secret.js'}]},'original',{base,fetcher});
 assert.equal(fetcher.mock.callCount(),0);
 assert.equal(local.omitted[0].code,'browse-only');
 assert.deepEqual(local.included,[]);assert.equal(local.omitted.length,1);assert.equal(local.omitted[0].retryable,false);assert.ok(local.text.includes('仅源码浏览'));assert.ok(!local.text.includes('secret.js'));
});
test('超限、404、内嵌媒体均列明缺失而非伪造完整交付',async()=>{
 const a={...asset,copyable:false,bundleFiles:['demos/example/big.js','demos/example/media.html','demos/example/ok.js'],sourceFiles:[{path:'demos/example/big.js'},{path:'demos/example/media.html'},{path:'demos/example/ok.js'}]};
 const r=await loadAIContext(a,'original',{base,fetcher:async url=>url.endsWith('.md')?new Response('',{status:404}):new Response(url.endsWith('big.js')?'x'.repeat(100*1024):url.endsWith('media.html')?'data:image/png;base64,AAAA':'export const n=1;')});
 assert.equal(r.omitted.length,3);assert.equal(r.omitted.filter(x=>x.retryable).length,1);assert.equal(r.included.length,1);assert.match(r.prompt,/HTTP 404/);assert.match(r.text,/大小上限/);assert.match(r.text,/内嵌媒体/);assert.ok(new TextEncoder().encode(r.text).length<=AI_CONTEXT_MAX_BYTES);
 assert.deepEqual(r.omitted.map(item=>item.code),['request-failed','file-too-large','embedded-media']);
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

function bundle(...names){
 const bundleFiles=names.map(name=>'demos/example/'+name);
 return {...asset,copyable:false,designGuidePath:undefined,bundleFiles,sourceFiles:bundleFiles.map(path=>({path}))};
}

test('目录中的超大单文件保留可用的指南，逐项明确 96 KiB 限制',async t=>{
 const oversized=[];
 for(const a of assets){
  if(a.source!=='local'||a.copyable!==true||!getSourceFiles(a).some(f=>f.path===a.code))continue;
  const size=(await stat(new URL('../'+a.code,import.meta.url))).size;
  if(size<=96*1024)continue;
  const result=await loadAIContext(a,'original',{base,fetcher:async url=>new Response(await readFile(new URL('../'+url.slice(base.length),import.meta.url)))});
  const missing=result.omitted.find(f=>f.path===a.code);
  assert.equal(missing.code,'file-too-large',a.id);
  assert.equal(missing.retryable,false);
  assert.match(missing.reason,/96 KiB/);
  assert.ok(result.text.includes(a.code+'：'+missing.reason));
  assert.equal(result.sourceText,'');
  assert.equal(result.sourceCount,0);
  if(a.designGuidePath)assert.ok(result.guideIncluded);
  oversized.push(a.id);
 }
 t.diagnostic('已核验的超大单文件 '+oversized.join('、'));
});

test('单文件、独立包、逐项授权都不能绕过源码浏览白名单，附加版本不继承原版授权',async()=>{
 const extra='demos/example/extra.js',unlisted='demos/example/unlisted.js';
 const sourceFiles=[{path:extra},{path:'demos/Private-Registry/a.js'},{path:'demos/example/raw.bin'}];
 const a={...asset,sourceFiles,designGuidePath:undefined,bundleFiles:[asset.code,unlisted,'demos/Private-Registry/a.js','demos/example/raw.bin']};
 const plan=aiContextPlan(a);
 assert.equal(plan.approvedFiles.size,0);
 const calls=[];
 const fetcher=async url=>{calls.push(url);return new Response('公开说明');};
 const result=await loadAIContext(a,'original',{base,fetcher});
 assert.deepEqual(calls,[]);
 assert.deepEqual(result.omitted.map(x=>[x.path,x.code,x.retryable]),[[extra,'not-approved',false]]);
 assert.doesNotMatch(result.text,/unlisted|Private-Registry|raw\.bin/);
 const variant={id:'v2',label:'当前版本',preview:'demos/example/v2.html',code:'demos/example/v2.html',designGuidePath:'demos/example/v2.md',license:'版本许可'};
 const versioned={...asset,versions:[variant]};
 assert.deepEqual(aiContextPlan(versioned,'missing'),aiContextPlan(versioned,'original'));
 const file='src/components/SearchField.jsx';
 const current=await loadAIContext({...a,id:'workbench-components',sourceFiles:[{path:file}],versions:[variant]},variant.id,{base,fetcher});
 assert.deepEqual(calls,[base+variant.designGuidePath]);
 assert.deepEqual(current.included,[variant.designGuidePath]);
 assert.deepEqual(current.omitted.map(x=>[x.path,x.code]),[[variant.code,'not-approved']]);
 assert.match(current.text,/版本许可/);
 assert.doesNotMatch(current.text,/SearchField\.jsx|example\/index\.html/);
});

test('指南去重后串行读取，忽略独立包排列，附带与未附带各自保持登记顺序',async()=>{
 const a=bundle('one.js','two.js','three.js','four.js');
 const [one,two,three,four]=a.bundleFiles;
 a.bundleFiles.reverse();
 a.designGuidePath=asset.designGuidePath;
 const extra='demos/example/extra.css';
 a.sourceFiles.splice(2,0,{path:extra},{path:a.designGuidePath},{path:one});
 const calls=[],first=Promise.withResolvers();
 const task=loadAIContext(a,'original',{base,fetcher:async url=>{
  const path=url.slice(base.length);
  calls.push(path);
  if(path===a.designGuidePath)return first.promise;
  if(path===two)throw Error('内部请求细节不应进入资料');
  if(path===four)return new Response(new Uint8Array([0xff]));
  return new Response('正文 '+path);
 }});
 assert.deepEqual(calls,[a.designGuidePath]);
 first.resolve(new Response('指南正文'));
 const result=await task;
 assert.deepEqual(calls,[a.designGuidePath,one,two,three,four]);
 assert.deepEqual(result.included,[a.designGuidePath,one,three]);
 assert.deepEqual(result.omitted.map(x=>[x.path,x.code,x.retryable]),[
  [two,'request-failed',true],[extra,'not-approved',false],[four,'invalid-text',false]
 ]);
 assert.doesNotMatch(result.text,/内部请求细节/);
 assert.ok(result.text.indexOf('正文 '+one)<result.text.indexOf('正文 '+three));
 assert.equal(result.sourceCount,2);
 assert.doesNotMatch(result.sourceText,/指南正文/);
});

test('单文件恰好 96 KiB 可用，总量不足时整项略过并继续附带后面的小文件',async()=>{
 const a=bundle('first.txt','second.txt','tail.txt');
 const [first,second,tail]=a.bundleFiles;
 const exact='中'.repeat(32*1024);
 const result=await loadAIContext(a,'original',{base,fetcher:async url=>new Response(url.endsWith(tail)?'短文本':exact)});
 assert.deepEqual(result.included,[first,tail]);
 assert.deepEqual(result.omitted.map(x=>[x.path,x.code,x.retryable]),[[second,'total-too-large',false]]);
 assert.equal(AI_CONTEXT_MAX_BYTES,192*1024);
 for(const output of [result.text,result.sourceText]){
  assert.ok(Buffer.byteLength(output)<=192*1024);
  assert.ok(output.includes(exact));
  assert.match(output,/短文本/);
  assert.match(output,/192 KiB/);
 }
});

test('读取超时可重试，单次 6 秒、整批 12 秒，剩余不足 6 秒时不延长时限',async t=>{
 t.mock.timers.enable({apis:['Date','setTimeout']});
 const a=bundle('one.js','two.js','three.js','four.js');
 const signals=[];
 const task=loadAIContext(a,'original',{base,fetcher:(_url,{signal})=>{
  signals.push(signal);
  if(signals.length===1){
   t.mock.timers.tick(3000);
   return Promise.resolve(new Response('已读取'));
  }
  return new Promise(()=>{});
 }});
 await new Promise(resolve=>setImmediate(resolve));
 t.mock.timers.tick(5999);
 assert.equal(signals[1].aborted,false);
 t.mock.timers.tick(1);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(signals[1].aborted,true);
 assert.equal(signals.length,3);
 t.mock.timers.tick(2999);
 assert.equal(signals[2].aborted,false);
 t.mock.timers.tick(1);
 const result=await task;
 assert.equal(signals.length,3);
 assert.equal(signals[2].aborted,true);
 assert.deepEqual(result.included,[a.bundleFiles[0]]);
 assert.deepEqual(result.omitted.map(x=>x.path),a.bundleFiles.slice(1));
 assert.ok(result.omitted.every(x=>x.code==='timeout'&&x.retryable));
 assert.match(result.omitted[0].reason,/文件读取超时/);
 assert.match(result.omitted[1].reason,/12 秒/);
 assert.match(result.omitted.at(-1).reason,/12 秒/);
 assert.match(result.sourceText,/已读取/);
});

test('取消或切换资产时，即使已有部分结果也要终止整次准备',async()=>{
 for(const code of ['cancelled','asset-changed']){
  const controller=new AbortController(),started=Promise.withResolvers(),calls=[];
  const a=bundle('one.js','two.js','three.js');
  const task=loadAIContext(a,'original',{base,signal:controller.signal,fetcher:async url=>{
   calls.push(url);
   if(calls.length===1)return new Response('第一份已读');
   started.resolve();
   return new Promise(()=>{});
  }});
  await started.promise;
  controller.abort(code==='cancelled'?undefined:new AIContextAbortError(code));
  await assert.rejects(task,{name:'AbortError',code});
  assert.equal(calls.length,2);
 }
});

test('资料页与三维场景补齐指南，原有的复制与浏览范围保持不变',async()=>{
 for(const id of ['browser-flags-guide','design-skill-handbook','design-vocabulary','immersive-3d-forma']){
  const a=assets.find(item=>item.id===id);
  const full=id==='browser-flags-guide'||id==='design-skill-handbook';
  const plan=aiContextPlan(a);
  assert.equal(plan.guide,'demos/experiments/'+id+'/DESIGN.md');
  assert.deepEqual([...plan.approvedFiles],full?[a.code]:[],id);
  const result=await loadAIContext(a,'original',{base,fetcher:async url=>
   new Response(await readFile(new URL('../'+url.slice(base.length),import.meta.url),'utf8'))});
  assert.ok(result.guideIncluded,id);
  assert.deepEqual(result.included,full?[plan.guide,a.code]:[plan.guide],id);
 }
});
