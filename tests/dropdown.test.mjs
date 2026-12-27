import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createElement} from 'react';
import {fire,render,setupReactDom} from './helpers/react-harness.mjs';
import {mountLibrary} from './helpers/workbench-harness.mjs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/catalog.mjs';
import { ICON_NAMES } from '../assets/core/icons.js';
import { closeDropdowns, trackDropdown } from '../assets/core/dropdown.js';
import * as dropdownModule from '../assets/core/dropdown.js';

const read=path=>readFile(join(ROOT,path),'utf8');

test('首屏保留排序和标签的原生选择器及默认选项',async()=>{
  const html=await read('index.html');
  assert.match(html,/class="select-field select-field--sort"><select id="sort"/);
  assert.match(html,/class="select-field select-field--tag"><select id="tag-filter"/);
  assert.match(html,/<option value="featured">精选优先<\/option>/);
  assert.match(html,/<option value="">全部标签<\/option>/);
});

test('排序弹层禁止将初始焦点延迟到下一帧',async()=>{
  const source=await read('src/typed/components/WorkbenchSelect.tsx');
  assert.doesNotMatch(source,/requestAnimationFrame\(/,'展开后不可延迟初始焦点');
});

test('closeDropdowns 统一收起所有已登记的展开菜单，注销后不再影响',()=>{
  assert.equal('enhanceSelect' in dropdownModule,false,'原生 enhanceSelect 已移除');
  const closed=[];
  const untrackA=trackDropdown({close:()=>closed.push('a')});
  const untrackB=trackDropdown({close:()=>closed.push('b')});
  closeDropdowns();
  assert.deepEqual(closed.sort(),['a','b']);
  untrackA();untrackB();
  closeDropdowns();
  assert.equal(closed.length,2,'注销后的菜单不应再被调用');
});

test('排序、标签、展开、选中图标均在 Lucide 精简图标集中',()=>{
  for(const name of ['arrow-up-down','layers','calendar-days','bookmark','check','chevron-down'])
    assert.ok(ICON_NAMES.includes(name),'缺少 Lucide 图标 '+name);
});

test('菜单包含弹层边界、可见焦点、激活态及减少动画支持',async()=>{
  const entry=await read('assets/styles.css');
  const css=await read('assets/ui/dropdown.css');
  assert.ok(entry.includes('@import url("./ui/dropdown.css")'),'全局入口必须加载同一份下拉样式');
  assert.match(css,/\.select-popover\s*\{[^}]*max-height:/);
  assert.match(css,/\.select-option:focus-visible\s*\{/);
  assert.match(css,/\.select-option\[aria-selected="true"\]/);
  assert.match(css,/\.select-field\.has-filter/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)\s*\{[^}]*\.select-trigger/);
});

test('W13 排序菜单同步焦点、滚动、图标与目录顺序，支持键盘和外部关闭',async t=>{
  const {document,get,click,ids}=await mountLibrary(t);
  const native=get('#directory-tools .list-controls-filters #sort');
  const trigger=get('#sort + [aria-haspopup=listbox]');
  const menu=document.getElementById(trigger.getAttribute('aria-controls'));
  assert.ok(native.hidden&&native.tabIndex===-1);
  assert.equal(menu.getAttribute('role'),'listbox');
  const options=Array.from(menu.querySelectorAll('[role=option]'));
  assert.deepEqual(options.map(o=>o.querySelector('.select-option-text').textContent),['精选优先','最新添加','名称排序']);
  assert.deepEqual(options.map(o=>o.querySelector('use').getAttribute('href').split('#')[1]),['layers','calendar-days','arrow-up-down']);
  assert.ok(options.every(o=>o.querySelector('use[href$="#check"]')));
  assert.ok(trigger.querySelector('use[href$="#chevron-down"]'));
  // happy-dom 没有布局，给出一屏两项的可见范围。
  Object.defineProperty(menu,'clientHeight',{value:40});
  options.forEach((item,i)=>Object.defineProperties(item,{offsetTop:{value:20*i},offsetHeight:{value:20}}));
  const key=key=>fire(document.activeElement,'keydown',{key});
  trigger.focus();
  const focusOption=t.mock.method(options[0],'focus');
  const focusTrigger=t.mock.method(trigger,'focus');
  key('ArrowDown');
  assert.equal(trigger.getAttribute('aria-expanded'),'true');
  assert.ok(document.activeElement===options[0]);
  assert.equal(focusOption.mock.calls[0].arguments[0]?.preventScroll,true);
  for(const [name,index,scroll] of [['End',2,20],['ArrowDown',0,0],['ArrowUp',2,20],['Home',0,0],['ArrowDown',1,0]]){
    key(name);
    assert.ok(document.activeElement===options[index],name);
    assert.equal(menu.scrollTop,scroll);
  }
  key('Enter');
  assert.ok(menu.hidden&&document.activeElement===trigger);
  assert.equal(focusTrigger.mock.calls.at(-1).arguments[0]?.preventScroll,true);
  assert.equal(native.value,'newest');
  assert.equal(trigger.querySelector('.select-value').textContent,'最新添加');
  assert.deepEqual(options.map(o=>o.getAttribute('aria-selected')),['false','true','false']);
  assert.deepEqual(ids(),['beta','alpha']);
  // 隐藏的原生选择器仍支持旧调用方派发 change。
  native.value='az';
  fire(native,'change');
  assert.deepEqual(ids(),['alpha','beta']);
  assert.equal(trigger.querySelector('.select-value').textContent,'名称排序');
  for(const close of [()=>key('Escape'),()=>key('Tab'),()=>fire(get('#main'),'pointerdown'),
    ()=>act(()=>get('#preview-info').focus()),()=>act(()=>closeDropdowns())]){
    await click('#sort + button');
    assert.ok(!menu.hidden&&document.activeElement===options[2]);
    close();
    assert.ok(menu.hidden);
    assert.equal(trigger.getAttribute('aria-expanded'),'false');
  }
});

test('W34 下拉框缺少当前值时显示占位，禁用后收起且不接受变更',async t=>{
  setupReactDom();
  const {WorkbenchSelect}=await import('../src/components/WorkbenchSelect.jsx');
  const changes=[];
  const field=disabled=>createElement(WorkbenchSelect,{label:'选择示例',value:'removed',disabled,
    options:[{value:'active',label:'可用项'}],onChange:value=>changes.push(value)});
  const {container,rerender,unmount}=render(field(false));
  t.after(unmount);
  const trigger=container.querySelector('button'),menu=container.querySelector('[role=listbox]');
  const native=container.querySelector('select');
  assert.equal(trigger.querySelector('.select-value').textContent,'请选择');
  assert.equal(trigger.getAttribute('aria-label'),'选择示例：请选择');
  fire(trigger,'click');
  assert.equal(menu.hidden,false);
  assert.equal(menu.querySelector('[role=option]').getAttribute('aria-selected'),'false');
  rerender(field(true));
  assert.ok(menu.hidden&&trigger.disabled&&native.disabled);
  assert.equal(trigger.getAttribute('aria-expanded'),'false');
  native.value='active';
  fire(native,'change');
  assert.deepEqual(changes,[]);
  rerender(field(false));
  assert.ok(menu.hidden);
  fire(trigger,'click');
  fire(menu.querySelector('[role=option]'),'click');
  assert.deepEqual(changes,['active']);
});
