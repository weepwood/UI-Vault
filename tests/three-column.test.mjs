import test from 'node:test';
import assert from 'node:assert/strict';
import {mountLibrary} from './helpers/workbench-harness.mjs';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT} from '../scripts/lib/catalog.mjs';
const read=path=>readFile(join(ROOT,path),'utf8');

test('资源导航、项目列表、真实预览在独立三栏',async()=>{
 const [html,css]=await Promise.all(['index.html','assets/styles.css'].map(read));
 const root=html.slice(html.indexOf('<div class="app-shell">'),html.indexOf('<dialog id="project-dialog"'));
 const nav=root.indexOf('<aside class="sidebar"');
 const navEnd=root.indexOf('</aside>',nav);
 const panel=root.indexOf('<section class="project-panel"');
 const panelEnd=root.indexOf('</section>',panel);
 const main=root.indexOf('<main class="main"');
 assert.ok(nav>=0&&navEnd>nav&&panel>navEnd&&panelEnd>panel&&main>panelEnd);
 const left=root.slice(nav,navEnd);
 const middle=root.slice(panel,panelEnd);
 const right=root.slice(main);
 for(const id of ['category-nav','total-count','favorite-count','shortcut-components','shortcut-recipe-lab'])
  assert.ok(left.includes('id="'+id+'"'),'导航栏缺少 '+id);
 for(const id of ['gallery','sort','tag-filter','curated-count','imported-count','results-status','empty'])
  assert.ok(middle.includes('id="'+id+'"'),'项目栏缺少 '+id);
 for(const id of ['preview-search','preview-stage','preview-title','viewport-controls'])
  assert.ok(right.includes('id="'+id+'"'),'预览栏缺少 '+id);
 assert.doesNotMatch(left,/id="gallery"|id="tag-filter"|data-curated|data-imported/);
 assert.ok(left.indexOf('id="category-nav"')<left.indexOf('id="shortcut-components"'));
 assert.match(left,/id="category-nav"[^>]*aria-label="基础元素"/);
 assert.doesNotMatch(middle,/id="category-nav"|id="search"/);
 assert.match(css,/--navigation-width:\s*208px/);
 assert.match(css,/--directory-width:\s*292px/);
 assert.match(css,/grid-template-columns:\s*calc\(var\(--navigation-width\) \+ var\(--directory-width\)\) minmax\(0,1fr\)/);
 assert.match(css,/\.library-rail\s*\{\s*display:\s*grid/);
 assert.match(css,/\.project-panel\s*\{\s*display:\s*flex/);
});
test('项目列表有独立滚动区域',async()=>{
 const css=await read('assets/styles.css');
 assert.match(css,/[.]project-panel [.]project-scroll\s*\{[^}]*flex:\s*1 1 0/);
 assert.match(css,/[.]project-panel [.]project-scroll\s*\{[^}]*overscroll-behavior:\s*contain/);
});
test('手机目录保留控制锚点、遮罩样式和断点',async()=>{
 const [html,css]=await Promise.all(['index.html','assets/styles.css'].map(read));
 assert.match(html,/id="menu-toggle"[^>]*aria-controls="library-rail"/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/[.]library-rail[.]is-open/);
 assert.match(css,/@media\(max-width:480px\)/);
 assert.match(css,/grid-template-rows:\s*minmax\(0, auto\) minmax\(0,1fr\)/);
});

test('W16 目录按原生分面筛选，行随 ID 移动，活动预览独立保留',async t=>{
 const {window,get,click,select,ids,checkContext,watchPreview,navigations}=await mountLibrary(t);
 get('#preview-stage iframe[data-preview-frame="local"]');
 const checkPreview=watchPreview();
 const historySize=window.history.length;
 const expectRoute=(asset,...tags)=>{
  const params=new URLSearchParams({asset});
  for(const tag of tags)params.append('tag',tag);
  params.set('sort','newest');
  checkContext('/UI-Vault/?'+params);
  assert.equal(window.history.length,historySize,'调整分面时不能向历史记录追加条目');
 };
 const row=get('#gallery [data-open="alpha"]');
 await click('#sort + button');
 await click('#sort-listbox [data-value="newest"]');
 assert.deepEqual(ids(),['beta','alpha']);
 assert.ok(get('#gallery [data-open="alpha"]')===row);
 await click('#directory-tools .directory-filter-toggle');
 const tag=get('#directory-tools #tag-filter');
 assert.equal(tag.localName,'select');
 select('#tag-filter','按钮');
 assert.equal(tag.value,'按钮');
 assert.deepEqual(ids(),['alpha']);
 assert.equal(get('#results-count').textContent,'1');
 assert.ok(get('#gallery [data-open="alpha"]')===row);
 checkPreview();
 select('#tag-filter','卡片');
 assert.equal(tag.value,'按钮','多选时原生选择器仍显示首项');
 assert.deepEqual(ids().sort(),['alpha','beta']);
 checkPreview();
 expectRoute('alpha','按钮','卡片');
 await click('[aria-label="移除筛选：按钮"]');
 assert.equal(tag.value,'卡片');
 assert.deepEqual(ids(),['beta']);
 assert.equal(get('#preview-title').textContent,'beta');
 expectRoute('beta','卡片');
 await click('[aria-label="移除筛选：卡片"]');
 assert.equal(tag.value,'');
 expectRoute('beta');
 assert.deepEqual(ids(),['beta','alpha']);
 assert.equal(get('[data-open=beta]').getAttribute('aria-current'),'true');
 assert.deepEqual(navigations,[new URL('demos/beta/index.html',window.location.href).href]);
});
