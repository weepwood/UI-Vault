import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createElement} from 'react';
import {render,setupReactDom} from './helpers/react-harness.mjs';
import {AIContextPanel,AIQuickCopy} from '../src/components/AIContext.jsx';

setupReactDom();
const path='demos/example/index.html';
const asset={id:'sample',title:'示例',source:'local',copyable:true,code:path,preview:path};
const code='<button>真实组件</button>';
async function show(t,options={},fetcher=async()=>new Response(code)){
 const props={asset,version:'original',notify:()=>{},onCopyText:async()=>false,...options};
 t.mock.method(globalThis,'fetch',fetcher);
 const view=render(createElement(AIContextPanel,props));
 t.after(()=>view.unmount());
 await act(async()=>{});
 const get=selector=>view.container.querySelector(selector);
 const buttons=()=>[...view.container.querySelectorAll('.ai-context-actions button')];
 return {...view,get,buttons};
}
const click=async element=>act(async()=>element.click());

test('写入被拒后选中与点击范围完全一致的文本，切换提示词不泄露源码',async t=>{
 const attempts=[];
 const {get,buttons}=await show(t,{onCopyText:async text=>{attempts.push(text);return false;}});
 for(const [index,button] of buttons().entries()){
  button.focus();
  await click(button);
  assert.equal(get('.ai-context-details').open,true);
  const field=get('textarea');
  assert.ok(field.readOnly);
  assert.equal(field.value,attempts[index]);
  assert.equal(field.value.includes(code),index!==1);
  assert.equal(field.value.includes('PROMPT.md'),index!==2);
  assert.equal(field.ownerDocument.activeElement,field);
  assert.deepEqual([field.selectionStart,field.selectionEnd],[0,field.value.length]);
 }
 assert.equal(attempts.length,3);
});

test('资料预览按需展开，手动选择不写剪贴板，未获准源码没有独立入口',async t=>{
 const copy=t.mock.fn(async()=>true);
 const {get,buttons}=await show(t,{asset:{...asset,copyable:false,sourceFiles:[{path}]},onCopyText:copy});
 assert.equal(buttons().length,2);
 assert.equal(get('textarea'),null);
 await click(buttons()[0]);
 assert.equal(get('.ai-context-details').open,false);
 assert.equal(copy.mock.callCount(),1);
 const details=get('.ai-context-details');
 const toggled=new Promise(resolve=>details.addEventListener('toggle',resolve,{once:true}));
 await act(async()=>{details.querySelector('summary').click();await toggled;});
 assert.ok(get('textarea').value.includes('仅源码浏览'));
 assert.ok(!get('textarea').value.includes(code));
 assert.equal(get('[value="sourceText"]'),null);
 await click(get('[value="prompt"]'));
 assert.ok(!get('textarea').value.includes('## 未附带文件'));
 await click(get('.ai-context-select-all'));
 const field=get('textarea');
 assert.equal(field.selectionEnd-field.selectionStart,field.value.length);
 assert.equal(copy.mock.callCount(),1);
 await click(buttons()[0]);
 assert.equal(get('textarea').value,copy.mock.calls[1].arguments[0]);
});

test('晚到的拒绝结果不能覆盖新一次复制或抢走焦点',async t=>{
 const old=Promise.withResolvers();
 let order=0;
 const {get,buttons}=await show(t,{onCopyText:()=>++order===1?old.promise:Promise.resolve(true)});
 await click(buttons()[0]);
 await click(buttons()[1]);
 await act(async()=>old.resolve(false));
 assert.equal(get('.ai-context-details').open,false);
 assert.equal(get('textarea'),null);
});

test('剪贴板权限返回前焦点已离开时，拒绝结果不弹开预览',async t=>{
 const pending=Promise.withResolvers();
 const {get,buttons}=await show(t,{onCopyText:()=>pending.promise});
 buttons()[0].focus();
 await click(buttons()[0]);
 buttons()[1].focus();
 await act(async()=>pending.resolve(false));
 assert.equal(get('.ai-context-details').open,false);
 assert.equal(buttons()[1].ownerDocument.activeElement,buttons()[1]);
});

test('展开后只计量当前范围的 UTF-8 文本，切换范围不写剪贴板',async t=>{
 const copy=t.mock.fn(async()=>true);
 const {get}=await show(t,{onCopyText:copy});
 assert.equal(get('.ai-context-size'),null);
 const details=get('.ai-context-details');
 const toggled=new Promise(resolve=>details.addEventListener('toggle',resolve,{once:true}));
 await act(async()=>{details.querySelector('summary').click();await toggled;});
 const sizes=[];
 for(const field of ['text','prompt','sourceText']){
  await click(get('[value="'+field+'"]'));
  const payload=get('textarea').value;
  const bytes=new TextEncoder().encode(payload).byteLength;
  assert.ok(bytes>payload.length,'不能把 UTF-16 长度冒充 UTF-8 字节数');
  assert.equal(get('.ai-context-size').textContent,'文本大小 '+bytes.toLocaleString('zh-CN')+' B');
  sizes.push(bytes);
 }
 assert.ok(sizes[0]>sizes[1]&&sizes[0]>sizes[2]);
 assert.equal(copy.mock.callCount(),0);
});

test('面板只统计成功附件，超大的源码直接说明限制且不提供重试',async t=>{
 const a={...asset,designGuidePath:'demos/example/Design.md'};
 const {get,buttons}=await show(t,{asset:a},async url=>new Response(url.endsWith('.md')?'设计说明':'x'.repeat(96*1024+1)));
 assert.match(get('[role="status"]').textContent,/含设计说明.*无附带源码.*1 项未附带.*96 KiB/);
 assert.equal(get('.ai-context-recovery'),null);
 assert.equal(buttons().length,2);
 assert.match(get('.ai-context-details li').textContent,/index\.html.*96 KiB/);
});

test('重试期间禁用旧资料，重试成功后复制范围和摘要同步更新',async t=>{
 const second='demos/example/second.js';
 const a={...asset,copyable:false,bundleFiles:[path,second],sourceFiles:[{path},{path:second}]};
 const retry=Promise.withResolvers(),copy=t.mock.fn(async()=>true);
 let attempts=0;
 const {get,buttons}=await show(t,{asset:a,onCopyText:copy},async url=>{
  if(url.endsWith(second))return new Response('第二份源码');
  return ++attempts===1?new Response('',{status:503}):retry.promise;
 });
 assert.match(get('[role="status"]').textContent,/含资产描述.*1 个源码文件.*1 项未附带/);
 await click(get('.ai-context-recovery button'));
 assert.ok(buttons().every(button=>button.disabled));
 assert.equal(get('textarea'),null);
 await act(async()=>retry.resolve(new Response('重试成功')));
 assert.match(get('[role="status"]').textContent,/2 个源码文件$/);
 assert.equal(get('.ai-context-recovery'),null);
 await click(buttons()[2]);
 assert.match(copy.mock.calls[0].arguments[0],/重试成功[\s\S]*第二份源码/);
});

const variant={id:'v2',label:'第二版',code:'demos/example/v2.html',preview:'demos/example/v2.html',designGuidePath:'demos/example/v2.md'};
const versioned={...asset,versions:[variant]};

test('面板原位切换版本马上清除旧预览，读取中再切换资产不会回填过期内容',async t=>{
 const delayed=Promise.withResolvers(),copy=t.mock.fn(async()=>false);
 const props={asset:versioned,onCopyText:copy,notify:()=>{}};
 let previous;
 const {get,buttons,rerender}=await show(t,props,async (url,{signal})=>{
  if(url.endsWith('v2.md')){previous=signal;return delayed.promise;}
  return new Response(url.endsWith(path)?code:'新资产内容');
 });
 await click(buttons()[0]);
 assert.ok(get('textarea').value.includes(code));
 rerender(createElement(AIContextPanel,{...props,version:variant.id}));
 assert.equal(get('textarea'),null);
 assert.ok(buttons().every(button=>button.disabled));
 assert.equal(get('.ai-context-details').open,false);
 const next={...asset,id:'next',code:'demos/next/index.html',preview:'demos/next/index.html'};
 rerender(createElement(AIContextPanel,{...props,asset:next,version:'original'}));
 assert.ok(previous.aborted);
 await act(async()=>delayed.resolve(new Response('旧版内容')));
 await click(buttons()[0]);
 assert.match(get('textarea').value,/- ID：next[\s\S]*新资产内容/);
 assert.doesNotMatch(get('textarea').value,/真实组件|旧版内容/);
 assert.equal(copy.mock.callCount(),2);
});

function override(t,object,key,value){
 const descriptor=Object.getOwnPropertyDescriptor(object,key);
 Object.defineProperty(object,key,{configurable:true,value});
 t.after(()=>{
  if(descriptor)Object.defineProperty(object,key,descriptor);
  else delete object[key];
 });
}

for(const useItem of [true,false]){
 test('快速复制重复点击只准备一次，切换版本后只写新资料 · '+(useItem?'ClipboardItem':'writeText'),async t=>{
  const writes=[],notices=[],signals=[],old=Promise.withResolvers(),current=Promise.withResolvers();
  class Item{constructor(data){this.data=data;}}
  override(t,globalThis,'ClipboardItem',useItem?Item:undefined);
  override(t,globalThis.navigator,'clipboard',{
   async write([item]){writes.push(await (await item.data['text/plain']).text());},
   async writeText(text){writes.push(text);}
  });
  t.mock.method(globalThis,'fetch',(url,{signal})=>{
   signals.push(signal);
   return url.endsWith(path)?old.promise:current.promise;
  });
  const props={asset:versioned,version:'original',onCopyText:async()=>true,notify:message=>notices.push(message)};
  const view=render(createElement(AIQuickCopy,props));
  t.after(()=>view.unmount());
  const button=()=>view.container.querySelector('#preview-ai-copy');
  await click(button());
  await click(button());
  assert.ok(button().disabled);
  assert.equal(signals.length,1);
  view.rerender(createElement(AIQuickCopy,{...props,version:variant.id}));
  assert.equal(signals[0].aborted,true);
  assert.equal(signals[0].reason.code,'asset-changed');
  assert.equal(button().disabled,false);
  await click(button());
  await act(async()=>old.resolve(new Response('过期源码')));
  assert.ok(button().disabled);
  assert.deepEqual(writes,[]);
  assert.deepEqual(notices,[]);
  await act(async()=>current.resolve(new Response('当前指南')));
  assert.equal(signals.length,2);
  assert.equal(writes.length,1);
  assert.match(writes[0],/- 版本：v2[\s\S]*当前指南/);
  assert.doesNotMatch(writes[0],/过期源码|example\/index\.html/);
  assert.deepEqual(notices,['AI 参考资料已复制（含未附带文件说明）']);
  assert.equal(button().disabled,false);
 });
}
