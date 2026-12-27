import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {fire} from './helpers/react-harness.mjs';
import {exampleAsset,mountLibrary} from './helpers/workbench-harness.mjs';
import {readFileSync} from 'node:fs';
import {projectInfoMarkup} from '../assets/core/workbench.js';
import {getSourceFiles} from '../assets/core/source-files.js';

const asset=(id,overrides={})=>({
  id,title:'资源 '+id,type:'demo',source:'local',code:'demos/'+id+'/index.html',
  description:'组件示例',tags:[],technologies:['HTML'],created:'2026-11-21',license:'MIT',...overrides
});

test('项目详情文本安全转义',()=>{
  const html=projectInfoMarkup(asset('one',{description:'<script>alert(1)</script>'}),{demo:'独立 Demo'});
  assert.match(html,/&lt;script&gt;/);
  assert.ok(!html.includes('<script>'));
});

test('未登记的多文件 Demo 和外部项目不暴露源码',()=>{
  assert.deepEqual(getSourceFiles(asset('many',{copyable:false})),[]);
  assert.deepEqual(getSourceFiles(asset('remote',{source:'external',code:undefined})),[]);
});

test('页签指示线不拦截指针，静止边框保留选中态',()=>{
  const css=readFileSync(new URL('../assets/ui/dialog.css',import.meta.url),'utf8');
  assert.match(css,/\.dialog-tab-indicator\{[^}]*pointer-events:none/);
  assert.match(css,/button\[aria-selected="true"\]\{[^}]*border-bottom-color:var\(--accent\)/);
});

test('W29 关闭说明再选择其他项目会取消旧读取，迟到响应不覆盖当前同名文件',async t=>{
  const items=['first','second'].map(id=>exampleAsset(id,{
    sourceFiles:[{path:'demos/'+id+'/code.js'}],copyable:false
  }));
  const late=Promise.withResolvers();
  const {get,click,requests}=await mountLibrary(t,{items,fetchFile:({path})=>
    path.includes('/first/')?late.promise:new Response('第二个项目')});
  await click('#preview-info');
  await click('#tab-source');
  assert.equal(requests.length,1);
  assert.ok(!requests[0].signal.aborted&&get('#source-copy').disabled);
  await click('#dialog-close');
  assert.ok(requests[0].signal.aborted);
  await click('[data-open="second"]');
  await click('#preview-info');
  assert.equal(get('#dialog-overview').hidden,false);
  await click('#tab-source');
  assert.equal(get('#source-code').textContent,'第二个项目');
  await act(async()=>late.resolve(new Response('第一个项目')));
  assert.equal(get('#source-code').textContent,'第二个项目');
  assert.equal(get('#source-copy').disabled,false);
  assert.deepEqual(requests.map(r=>r.path),['/UI-Vault/demos/first/code.js','/UI-Vault/demos/second/code.js']);
});

test('W30 说明内图标复制纯单文件，AI 快速复制和弹窗复制保留相同资产信息',async t=>{
  const code='<!doctype html><title>仅当前示例</title>';
  const {get,click,requests}=await mountLibrary(t,{fetchFile:()=>new Response(code)});
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  await click('#preview-ai-copy');
  await click('#preview-info');
  await click('.ai-context-actions .ai-copy-primary');
  await act(async()=>{fire(get('#project-info [data-copy] svg'),'click');});
  const writes=copy.mock.calls.map(c=>c.arguments[0]);
  assert.equal(writes.length,3);
  assert.match(writes[0],/- ID：alpha/);
  assert.ok(writes[0].includes(code));
  assert.equal(writes[1],writes[0]);
  assert.equal(writes[2],code);
  assert.ok(requests.every(r=>r.path==='/UI-Vault/demos/alpha/index.html'));
});

test('W33 键盘换页时指示线仅改变 transform，减少动效时不启动动画',async t=>{
  const {window,document,get,click}=await mountLibrary(t);
  await click('#preview-info');
  const indicator=get('.dialog-tab-indicator[aria-hidden="true"]');
  const overview=get('#tab-overview'),source=get('#tab-source');
  // 仅提供页签矩形和浏览器动画接口，换页由工作台键盘事件触发。
  t.mock.method(overview,'getBoundingClientRect',()=>new window.DOMRect(0,0,80,30));
  t.mock.method(source,'getBoundingClientRect',()=>new window.DOMRect(80,0,100,30));
  indicator.animate=t.mock.fn(()=>({cancel:t.mock.fn()}));
  overview.focus();
  await act(async()=>{fire(overview,'keydown',{key:'ArrowRight'});});
  assert.ok(document.activeElement===source);
  assert.equal(indicator.animate.mock.callCount(),0);
  window.happyDOM.settings.device.prefersReducedMotion='no-preference';
  await act(async()=>{fire(source,'keydown',{key:'ArrowLeft'});});
  assert.equal(indicator.animate.mock.callCount(),1);
  const [frames]=indicator.animate.mock.calls[0].arguments;
  assert.deepEqual(frames.map(frame=>Object.keys(frame)),[['transform'],['transform']]);
  assert.notEqual(frames[0].transform,frames[1].transform);
});
