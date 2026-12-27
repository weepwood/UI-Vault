import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {exampleAsset,mountLibrary} from './helpers/workbench-harness.mjs';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('原站入口保留，Topbar 不再渲染影响高度的沙箱说明',()=>{
  const toolbar=read('src/typed/components/PreviewToolbar.tsx');
  const frame=read('src/typed/components/PreviewFrame.tsx');
  const legacy=read('assets/core/workbench.js');
  const css=read('assets/styles.css')+'\n'+read('assets/ui/directory-controls.css');
  assert.doesNotMatch(toolbar,/topbar-embed-notice/);
  assert.doesNotMatch(toolbar,/沙箱会拦截嵌入页的外链跳转/);
  assert.doesNotMatch(read('assets/ui/preview-toolbar.css'),/topbar-embed-notice/);
  assert.doesNotMatch(frame,/external-preview-hint/);
  assert.doesNotMatch(legacy,/external-preview-hint/);
  assert.doesNotMatch(css,/\.external-preview-hint/);
  assert.match(frame,/getPreviewPolicy\(asset\)/);
  assert.match(frame,/sandbox=\{sandbox\}/);
});

test('目录标题并排时与 Topbar 对齐，堆叠时保留单行高度',()=>{
  const html=read('index.html');
  const css=read('assets/styles.css')+'\n'+read('assets/ui/directory-controls.css');
  const toolbarCss=read('assets/ui/preview-toolbar.css');
  assert.match(toolbarCss,/--workbench-toolbar-height:56px/);
  assert.match(toolbarCss,/\.topbar\{height:auto;min-height:var\(--workbench-toolbar-height\)/);
  assert.match(css,/\.project-panel \.list-controls \{[^}]*height:var\(--list-controls-height,var\(--workbench-toolbar-height\)\)/s);
  assert.match(css,/@media\(max-width:480px\) \{\s*\.project-panel \.list-controls \{height:var\(--workbench-toolbar-height\);\}/);
  assert.match(html,/class="list-controls-filters"/);
  assert.match(html,/id="sort"/);
  assert.match(html,/id="tag-filter"/);
  assert.match(html,/id="directory-tools"/);
  assert.match(css,/grid-template-columns:minmax\(0,1fr\) auto/);
  assert.match(css,/@container preview-toolbar \(max-width:520px\) \{\s*\.topbar \{ flex-wrap:nowrap/);
});

test('手机工具栏保住标题空间、触控尺寸和设备弹层边界',()=>{
 const css=read('assets/styles.css');
 const mobile=css.slice(css.indexOf('/* 手机把项目识别'),css.indexOf('/* v1.1 交互反馈'));
 assert.match(mobile,/flex-direction:column;align-items:stretch/);
 assert.match(mobile,/-webkit-line-clamp:2/);
 assert.match(mobile,/width:44px;height:44px;min-width:44px/);
 assert.match(mobile,/viewport-options\{inset-inline-start:0;inset-inline-end:auto/);
});

test('W21 顶栏尺寸变化时目录标题跟随边框盒高度，卸载时移除同步样式',async t=>{
  // 只提供浏览器尺寸通知，验证真实工作台的样式输出和清理。
  const previous=Object.getOwnPropertyDescriptor(globalThis,'ResizeObserver');
  const observers=new Map();
  class Observer{
    constructor(notify){this.notify=notify;}
    observe(node){observers.set(this,node);}
    disconnect(){observers.delete(this);}
  }
  Object.defineProperty(globalThis,'ResizeObserver',{configurable:true,value:Observer});
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'ResizeObserver',previous);
    else delete globalThis.ResizeObserver;
  });
  const {get,dispose}=await mountLibrary(t);
  const header=get('.topbar'),controls=get('.list-controls');
  const height=()=>controls.style.getPropertyValue('--list-controls-height');
  const resize=box=>act(()=>{
    for(const [observer,node] of observers){
      if(node===header)observer.notify([{target:node,borderBoxSize:box}]);
    }
  });
  resize([{blockSize:56}]);
  assert.equal(height(),'56px');
  resize({blockSize:72.5});
  assert.equal(height(),'72.5px');
  resize([{blockSize:0}]);
  assert.equal(height(),'72.5px');
  dispose();
  assert.equal(height(),'');
  assert.ok(![...observers.values()].includes(header));
});

test('W22 顶栏链接随本地预览与外部原站切换，目录工具保留在目录栏',async t=>{
  const siteUrl='https://example.org/view/';
  const items=[exampleAsset('alpha'),exampleAsset('remote',{source:'external',url:'https://github.com/example/demo',siteUrl})];
  const {get,click}=await mountLibrary(t,{items});
  get('#directory-tools .list-controls-filters #sort');
  get('#directory-tools #tag-filter');
  for(const [id,title,href] of [['alpha','单独打开',new URL(items[0].preview,globalThis.location.href).href],['remote','在原站查看',siteUrl]]){
    await click('[data-open="'+id+'"]');
    const link=get('.topbar #preview-open');
    assert.equal(link.hidden,false);
    assert.equal(link.href,href);
    assert.equal(link.title,title);
    assert.equal(link.textContent,title);
    assert.equal(link.target,'_blank');
    assert.equal(link.rel,'noopener noreferrer');
  }
});
