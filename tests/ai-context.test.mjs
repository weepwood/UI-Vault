import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {aiContextPlan,loadAIContext,AI_CONTEXT_MAX_BYTES} from '../assets/core/ai-context.js';
import {selectAssetVersion} from '../assets/core/asset-versions.js';

const assets=JSON.parse(await readFile(new URL('../content/assets.json',import.meta.url),'utf8'));
const base='https://example.test/UI-Vault/';
const asset={id:'sample',title:'示例',source:'local',copyable:true,code:'demos/example/index.html',preview:'demos/example/index.html',designGuidePath:'demos/example/Design.md',technologies:['HTML'],description:'视觉参考',license:'MIT'};
test('全部公共资产与各版本生成独立 AI 提示词',()=>{
 let count=0;
 for(const a of assets){
  for(const id of ['original',...(a.versions||[]).map(v=>v.id)]){
   const effective=selectAssetVersion(a,id),plan=aiContextPlan(effective,id);
   assert.ok(plan, a.id);assert.ok(plan.prompt.includes('- ID：'+a.id));assert.ok(plan.prompt.includes('- 版本：'+id));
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
 assert.deepEqual(local.included,[]);assert.equal(local.omitted.length,1);assert.ok(local.text.includes('仅源码浏览'));assert.ok(!local.text.includes('secret.js'));
});
test('超限、404、内嵌媒体均列明缺失而非伪造完整交付',async()=>{
 const a={...asset,sourceFiles:[{path:'demos/example/big.js'},{path:'demos/example/media.html'},{path:'demos/example/ok.js'}]};
 const r=await loadAIContext(a,'original',{base,fetcher:async url=>url.endsWith('.md')?new Response('',{status:404}):new Response(url.endsWith('big.js')?'x'.repeat(100*1024):url.endsWith('media.html')?'data:image/png;base64,AAAA':'export const n=1;')});
 assert.equal(r.omitted.length,3);assert.equal(r.included.length,1);assert.match(r.prompt,/HTTP 404/);assert.match(r.text,/大小上限/);assert.match(r.text,/内嵌媒体/);assert.ok(new TextEncoder().encode(r.text).length<=AI_CONTEXT_MAX_BYTES);
});
test('取消请求后不得产生可复制的旧结果',async()=>{
 const c=new AbortController();await assert.rejects(loadAIContext(asset,'original',{base,signal:c.signal,fetcher:async()=>{c.abort();return new Response('old');}}),{name:'AbortError'});
});
