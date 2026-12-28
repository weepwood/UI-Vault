import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {fire} from './helpers/react-harness.mjs';
import {mountLibrary} from './helpers/workbench-harness.mjs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/catalog.mjs';
const read=path=>readFile(join(ROOT,path),'utf8');

test('Topbar 包含项目名称、分类、设备模式与全部操作，预览紧随其后',async()=>{
 const html=await read('index.html');
 const header=html.slice(html.indexOf('<header class="topbar"'),html.indexOf('</header>')+9);
 for(const id of ['preview-kind','preview-title','preview-subtitle','viewport-controls',
 'preview-info','preview-favorite','preview-github','preview-open'])
   assert.ok(header.includes('id="'+id+'"'),'控件不在 Topbar：'+id);
 assert.doesNotMatch(header,/id="preview-copy-link"|复制当前项目链接/);
 assert.match(header,/id="preview-github"[\s\S]*lucide\.svg#github/);
 assert.match(header,/target="_blank" rel="noopener noreferrer"/);
 assert.match(html,/<\/header>\s*<section id="preview-stage"/);
 assert.doesNotMatch(html,/class="selection-head"|class="preview-toolbar"|class="workbench-footer"|id="project-notes"|id="preview-status"|id="workbench-count"/);
 assert.doesNotMatch(html,/本地 Demo · 可以直接操作网页|9 个本地 Demo \/ 35 个项目/);
});
test('工作台启动校验使用 GitHub 源码入口节点',async()=>{
 const app=await read('src/typed/app.ts');
 assert.match(app,/'preview-github'/);
 assert.doesNotMatch(app,/'preview-copy-link'/);
});
test('预览与源码共用主栏，默认只显示预览，保留原生资料弹窗',async()=>{
 const [html,css,dialogCss,app]=await Promise.all(['index.html','assets/styles.css','assets/ui/dialog.css','src/typed/app.ts'].map(read));
 assert.match(html,/class="preview-tabs" role="tablist"/);
 for(const [tab,panel,selected] of [['preview-tab','preview-stage',true],['code-tab','preview-source',false]]){
   assert.match(html,new RegExp('role="tab" id="'+tab+'" aria-controls="'+panel+'" aria-selected="'+selected+'"'));
   const section=html.match(new RegExp('<section id="'+panel+'"[^>]*>'))[0];
   assert.ok(section.includes('role="tabpanel" aria-labelledby="'+tab+'"'));
   assert.equal(section.includes('hidden'),!selected);
   assert.ok(app.includes("'"+panel+"'"));
 }
 assert.match(html,/<dialog id="project-dialog" class="project-dialog" aria-labelledby="dialog-title">/);
 assert.match(html,/id="dialog-overview".*role="tabpanel"/);
 assert.match(html,/id="dialog-source".*role="tabpanel"/);
 assert.match(html,/id="source-code"/);
 assert.match(html,/id="source-copy" disabled/);
 assert.match(dialogCss,/\.project-dialog::backdrop/);
 assert.match(css,/\.preview-stage\s*\{[^}]*flex:1 1 0/);
 assert.doesNotMatch(css,/\.workbench-footer/);
});
test('旧入口只挂载工作台，不接管源码或页签',async()=>{
 const app=await read('src/typed/app.ts');
 assert.match(app,/mountWorkbench\(\)/);
 assert.doesNotMatch(app,/sourceLoadKey|sourceLoadedId|setInfoTab\(/);
});

test('W28 原生资料弹窗键盘换页、取消拖动与遮罩关闭，关闭后归还焦点',async t=>{
 const {window,document,get,click,dispose}=await mountLibrary(t);
 const dialog=get('#project-dialog'),opener=get('#preview-info');
 // happy-dom 的 show 和 showModal 都只设置 open，须观察实际调用来区分。
 const showModal=t.mock.method(dialog,'showModal'),close=t.mock.method(dialog,'close');
 const box=new window.DOMRect(30,30,520,431.5);
 t.mock.method(dialog,'getBoundingClientRect',()=>box);
 const focus=t.mock.method(opener,'focus');
 opener.focus();
 await click('#preview-info');
 assert.equal(showModal.mock.callCount(),1);
 assert.ok(dialog.open);
 assert.equal(dialog.style.height,'432px');
 assert.equal(dialog.dataset.stableHeight,'true');
 get('#tab-overview').focus();
 for(const [key,tab] of [['ArrowRight','source'],['End','page-info'],['ArrowRight','overview'],['ArrowLeft','page-info'],['Home','overview']]){
   await act(async()=>{fire(document.activeElement,'keydown',{key});});
   const active=get('#tab-'+tab);
   assert.ok(document.activeElement===active);
   assert.equal(active.getAttribute('aria-selected'),'true');
   assert.equal(dialog.querySelectorAll('[role=tab][aria-selected=true]').length,1);
   assert.equal(get('#dialog-'+tab).hidden,false);
   assert.equal(dialog.style.height,'432px');
 }
 const pointer=(type,x)=>act(()=>{
   dialog.dispatchEvent(new window.PointerEvent(type,{bubbles:true,isPrimary:true,button:0,pointerId:2,clientX:x,clientY:100}));
 });
 pointer('pointerdown',10);
 pointer('pointercancel',10);
 pointer('pointerup',10);
 assert.ok(dialog.open);
 pointer('pointerdown',100);
 pointer('pointerup',10);
 assert.ok(dialog.open);
 pointer('pointerdown',10);
 pointer('pointerup',10);
 assert.ok(!dialog.open);
 assert.equal(close.mock.callCount(),1);
 assert.equal(dialog.style.height,'');
 assert.equal(dialog.dataset.stableHeight,undefined);
 assert.ok(document.activeElement===opener);
 assert.equal(focus.mock.calls.at(-1).arguments[0]?.preventScroll,true);
 await click('#preview-info');
 assert.ok(dialog.open);
 act(()=>dialog.close());
 assert.ok(!dialog.open&&document.activeElement===opener);
 await click('#preview-info');
 assert.ok(dialog.open,'原生关闭后应能从同一入口再次打开');
 await click('#dialog-close');
 dispose();
 // 卸载后原生容器可以独立复用，旧 close 处理器不应再清掉外部样式。
 dialog.style.height='240px';
 dialog.showModal();
 dialog.close();
 assert.equal(dialog.style.height,'240px');
});

test('慢加载占位与资料共用一次原生打开，接管后关闭仍回到原入口',async t=>{
 const {window,document,get,click,dispose}=await mountLibrary(t);
 const dialog=get('#project-dialog'),opener=get('#preview-info');
 const show=t.mock.method(dialog,'showModal'),close=t.mock.method(dialog,'close');
 t.mock.method(dialog,'getBoundingClientRect',()=>new window.DOMRect(0,0,520,400));
 // 在模块 Promise 完成前触发本轮占位，不依赖机器读取模块的速度。
 const schedule=window.setTimeout.bind(window);
 let pending;
 t.mock.method(window,'setTimeout',(fn,delay,...args)=>{
   if(delay===180&&dialog.querySelector('[role="status"]')){pending=fn;return 0;}
   return schedule(fn,delay,...args);
 });
 try{
   opener.focus();
   act(()=>opener.click());
   assert.equal(typeof pending,'function');
   act(()=>pending());
   assert.equal(show.mock.callCount(),1);
   assert.ok(dialog.open);
   dialog.querySelector('button').focus();
   await act(async()=>{
     const {loadProjectDialog}=await import('../src/panelModules.js');
     await loadProjectDialog();
   });
   assert.equal(show.mock.callCount(),1);
   assert.equal(close.mock.callCount(),0);
   assert.equal(dialog.style.height,'400px');
   assert.ok(document.activeElement===get('#dialog-close'));
   await click('#dialog-close');
   assert.equal(close.mock.callCount(),1);
   assert.ok(document.activeElement===opener);
 }finally{dispose();}
});
