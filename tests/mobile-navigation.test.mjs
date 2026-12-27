import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {fire} from './helpers/react-harness.mjs';
import {enterText,mountLibrary,panelAction} from './helpers/workbench-harness.mjs';
const nextFrame=()=>new Promise(resolve=>globalThis.window.requestAnimationFrame(resolve));

test('W18 手机目录在预览和设置间切换时同步遮罩、可操作区域和焦点',async t=>{
  const {window,document,get,click,watchPreview}=await mountLibrary(t);
  const width=window.innerWidth;
  const resize=value=>act(()=>window.happyDOM.setViewport({width:value}));
  t.after(()=>resize(width));
  const rail=get('#library-rail'),checkPreview=watchPreview();
  function check(open,settings=false,mobile=true){
    assert.equal(rail.inert,mobile&&!open);
    assert.equal(rail.classList.contains('is-open'),open);
    assert.equal(get('#mobile-shade').hidden,!open);
    assert.equal(get('#main').inert,open||settings);
    assert.equal(get('#settings-view').inert,open||!settings);
    assert.equal(get(settings?'#settings-menu-toggle':'#menu-toggle').getAttribute('aria-expanded'),String(open));
    checkPreview();
  }
  await click('#sort + button');
  assert.equal(get('#sort-listbox').hidden,false);
  await click('#settings-open');
  assert.equal(get('#sort-listbox').hidden,true);
  await click('[data-category="all"]');
  resize(760);
  check(false);
  await click('#menu-toggle');
  check(true);
  assert.ok(document.activeElement===get('#sidebar-dismiss'));
  fire(document,'keydown',{key:'Escape'});
  await nextFrame();
  check(false);
  assert.ok(document.activeElement===get('#menu-toggle'));
  await click('#menu-toggle');
  await click('#settings-open');
  await nextFrame();
  check(false,true);
  await click('#settings-theme + button');
  assert.equal(get('#settings-theme-listbox').hidden,false);
  await click('#settings-menu-toggle');
  check(true,true);
  assert.equal(get('#settings-theme-listbox').hidden,true);
  await click('#mobile-shade');
  await nextFrame();
  check(false,true);
  assert.ok(document.activeElement===get('#settings-menu-toggle'));
  await click('#settings-menu-toggle');
  resize(761);
  check(false,true,false);
  resize(760);
  check(false,true);
});

test('W19 可编辑控件不拦截斜杠，快捷键从手机目录打开搜索、全选并在卸载后失效',async t=>{
  const {window,document,get,find,click,dispose}=await mountLibrary(t);
  const width=window.innerWidth;
  t.after(()=>window.happyDOM.setViewport({width}));
  act(()=>window.happyDOM.setViewport({width:480}));
  await click('#menu-toggle');
  await click('.directory-filter-toggle');
  await click('.directory-management summary');
  // 目录已有输入框和选择器，另外两个可编辑宿主供全局快捷键测试。
  const textarea=document.createElement('textarea'),editable=document.createElement('div');
  editable.setAttribute('contenteditable','true');
  get('#library-rail').append(textarea,editable);
  for(const field of [get('#directory-preset-name'),get('#tag-filter'),textarea,editable]){
    field.focus();
    assert.equal(fire(field,'keydown',{key:'/'}).defaultPrevented,false);
    assert.ok(document.activeElement===field);
  }
  textarea.remove();
  editable.remove();
  assert.equal(find('#compact-search-dialog'),null);
  await click('#sort + button');
  assert.equal(get('#sort-listbox').hidden,false);
  await panelAction('#preview-search',()=>fire(document,'keydown',{key:'k',ctrlKey:true}));
  assert.equal(get('#sort-listbox').hidden,true);
  assert.equal(get('#library-rail').inert,true);
  const input=get('#compact-search-input');
  assert.ok(document.activeElement===input);
  enterText(input,'alpha');
  input.setSelectionRange(2,2);
  fire(input,'keydown',{key:'K',metaKey:true});
  assert.deepEqual([input.selectionStart,input.selectionEnd],[0,5]);
  fire(input,'keydown',{key:'Escape'});
  assert.equal(input.value,'');
  assert.equal(get('#preview-search').getAttribute('aria-expanded'),'true');
  fire(input,'keydown',{key:'Escape'});
  await nextFrame();
  assert.equal(get('#preview-search').getAttribute('aria-expanded'),'false');
  assert.equal(fire(document,'keydown',{key:'/'}).defaultPrevented,true);
  assert.ok(document.activeElement===get('#compact-search-input'));
  dispose();
  assert.equal(fire(document,'keydown',{key:'k',ctrlKey:true}).defaultPrevented,false);
});

test('W20 移除已聚焦的目录筛选后焦点返回筛选入口',async t=>{
  const {document,get,click,select,ids}=await mountLibrary(t);
  await click('.directory-filter-toggle');
  select('#tag-filter','按钮');
  const remove=get('[aria-label="移除筛选：按钮"]');
  remove.focus();
  fire(remove,'click');
  assert.ok(!remove.isConnected);
  assert.deepEqual(ids().sort(),['alpha','beta']);
  assert.ok(document.activeElement===get('.directory-filter-toggle'));
});
