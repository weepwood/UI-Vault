import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createElement} from 'react';
import {render,setupReactDom} from './helpers/react-harness.mjs';
import {AIContextPanel} from '../src/components/AIContext.jsx';

setupReactDom();
const path='demos/example/index.html';
const asset={id:'sample',title:'示例',source:'local',copyable:true,code:path,preview:path};
const code='<button>真实组件</button>';
async function show(t,options={}){
 const props={asset,version:'original',notify:()=>{},onCopyText:async()=>false,...options};
 t.mock.method(globalThis,'fetch',async()=>new Response(code));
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
