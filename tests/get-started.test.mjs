import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {readFileSync} from 'node:fs';
import {mountLibrary} from './helpers/workbench-harness.mjs';
import {fire} from './helpers/react-harness.mjs';
import {createWorkbenchRouter} from '../assets/core/workbench-router.js';

test('入门指南静态正文与导航同在主壳，交付方式和许可边界明确',()=>{
  const html=readFileSync('index.html','utf8');
  const guide=html.split('<main class="main"')[1].split('</main>')[0].split('<article id="start-view"')[1];
  assert.match(html,/id="start-open"[^>]+href="\.\/\?view=start"[^>]+aria-label="入门指南"/);
  assert.match(guide,/aria-labelledby="start-title"[^>]*hidden/);
  for(const label of ['全局搜索','我的收藏','预览','源码','单独打开','复制单文件','下载独立 ZIP','复制给 AI','学习参考','再分发','许可未核实'])assert.ok(guide.includes(label),label);
  const css=readFileSync('assets/styles.css','utf8');
  assert.match(css,/#start-actions button\{[^}]*min-height:44px/);
  assert.match(css,/#start-open\{min-height:44px;min-width:44px/);
  assert.match(css,/data-motion="reduced"\] #start-actions/);
});

test('入门直链保留目录条件、资产和版本，选中项目一步返回',()=>{
  const location={href:'https://example.test/UI-Vault/?asset=a&variant=v2&view=start&q=card'};
  const history={state:{},pushState(data,title,url){this.state=data;location.href=url.href;}};
  const router=createWorkbenchRouter({location,history});
  assert.equal(router.read().view,'start');
  assert.equal(router.viewURL('library').searchParams.get('variant'),'v2');
  router.setAsset('b','push');
  assert.equal(router.read().view,'library');
  assert.equal(router.read().asset,'b');
  assert.equal(new URL(location.href).searchParams.get('q'),'card');
  assert.equal(new URL(location.href).searchParams.has('variant'),false);
});

test('入门页保留三栏、收藏、源码页签、历史与原始 iframe',async t=>{
  const {get,click,watchPreview,window,document}=await mountLibrary(t);
  const check=watchPreview();
  await click('#preview-favorite');
  await click('#code-tab');
  const url=window.location.href;
  await click('#start-open');
  assert.equal(get('#start-view').hidden,false);
  assert.equal(get('#start-open').getAttribute('aria-current'),'page');
  assert.ok(document.activeElement===get('#start-title'));
  assert.ok(!get('#project-panel').inert&&!get('#main').inert);
  assert.ok(get('#preview-source').hidden&&get('#preview-stage').hidden);
  assert.equal(new URL(window.location.href).searchParams.get('view'),'start');
  check();
  act(()=>window.history.back());
  assert.equal(window.location.href,url);
  assert.ok(get('#start-view').hidden&&!get('#preview-source').hidden);
  assert.equal(get('#preview-favorite').getAttribute('aria-pressed'),'true');
  act(()=>window.history.forward());
  assert.equal(get('#start-view').hidden,false);
  fire(document,'keydown',{key:'Escape'});
  assert.ok(get('#start-view').hidden);
  check();
  await click('#start-open');
  await click('[data-open="alpha"]');
  assert.equal(window.location.href,url);
  check();
  await click('#start-open');
  const length=window.history.length;
  await click('[data-open="beta"]');
  assert.equal(window.history.length,length+1);
  assert.equal(get('#preview-title').textContent,'beta');
  assert.ok(get('#start-view').hidden);
});

test('手机从目录进入指南后可再次展开目录，返回工作台不重载',async t=>{
  const {get,window,document,click,watchPreview}=await mountLibrary(t);
  const check=watchPreview(),width=window.innerWidth;
  t.after(()=>act(()=>window.happyDOM.setViewport({width})));
  act(()=>window.happyDOM.setViewport({width:390}));
  await click('#menu-toggle');
  await click('#start-open');
  assert.ok(!get('#main').inert&&get('#library-rail').inert);
  await click('#start-menu-toggle');
  assert.ok(get('#main').inert);
  fire(document,'keydown',{key:'Escape'});
  await new Promise(resolve=>window.requestAnimationFrame(resolve));
  assert.ok(document.activeElement===get('#start-menu-toggle'));
  await click('#start-actions button:last-child');
  assert.ok(get('#start-view').hidden);
  check();
});
