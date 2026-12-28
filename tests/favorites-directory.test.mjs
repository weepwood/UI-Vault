import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act} from 'react';
import {exampleAsset,mountLibrary,mountCatalog,panelAction,enterText} from './helpers/workbench-harness.mjs';
import {fire} from './helpers/react-harness.mjs';
import {FAVORITES_KEY} from '../assets/core/favorites.js';
import {snapshotFilters} from '../assets/core/filter-presets.js';

const categories=[{id:'component',label:'界面组件'},{id:'effect',label:'动效实验'}];
const items=[exampleAsset('alpha'),exampleAsset('beta'),exampleAsset('gamma',{type:'effect'})];
const favorites='[data-favorites="toggle"]';
const component='#category-nav [data-category="component"]';
const effect='#category-nav [data-category="effect"]';
const remove=id=>'[data-remove-favorite="'+id+'"]';
function sync(window,ids){
  window.localStorage.setItem(FAVORITES_KEY,JSON.stringify(ids));
  act(()=>window.dispatchEvent(new window.StorageEvent('storage',{key:FAVORITES_KEY})));
}
function navigate(window,query){
  act(()=>{
    window.history.pushState(null,'','/UI-Vault/?'+query);
    window.dispatchEvent(new window.PopStateEvent('popstate'));
  });
}

test('收藏只统计当前目录可用项，空状态引导浏览，保留其它目录的存储记录',async t=>{
  const {get,click,window,find}=await mountLibrary(t,{items,categories});
  sync(window,['missing']);
  assert.equal(get('#favorite-count').textContent,'0');
  await click(favorites);
  assert.match(get('#empty-message').textContent,/还没有收藏.*心形按钮/);
  assert.equal(get('#clear-filters').textContent,'浏览全部资源');
  assert.equal(find('#favorites-search'),null);
  await click('#clear-filters');
  assert.equal(get(favorites).getAttribute('aria-pressed'),'false');
  assert.equal(new URL(window.location.href).searchParams.has('fav'),false);
  assert.deepEqual(JSON.parse(window.localStorage.getItem(FAVORITES_KEY)),['missing']);
  assert.equal(find('[data-remove-favorite]'),null);
});

test('收藏和分类双向组合，筛选无结果可回全部收藏，查询可独立移除，方案保留交集',async t=>{
  const {window,get,click,ids}=await mountLibrary(t,{items,categories});
  sync(window,['alpha','beta']);
  await click(component);
  await click(favorites);
  assert.deepEqual(ids(),['alpha','beta']);
  const params=()=>new URL(window.location.href).searchParams;
  assert.equal(params().get('fav'),'1');
  assert.equal(params().get('category'),'component');
  await click(effect);
  assert.equal(params().get('category'),'effect');
  assert.equal(params().get('fav'),'1');
  assert.equal(get('#results-count').textContent,'0 / 2');
  assert.match(get('#empty-message').textContent,/没有匹配的收藏/);
  assert.equal(get('#clear-filters').textContent,'查看全部收藏');
  await click('#clear-filters');
  assert.deepEqual(ids(),['alpha','beta']);
  assert.equal(params().has('category'),false);
  assert.equal(params().get('fav'),'1');
  navigate(window,'asset=alpha&category=component&q=alpha&fav=1');
  await act(async()=>{});
  assert.deepEqual(ids(),['alpha']);
  assert.match(get('#results-status').textContent,/收藏共 2 项，当前显示 1 项/);
  assert.equal(get('#results-count').textContent,'1 / 2');
  await click('.directory-query');
  assert.deepEqual(ids(),['alpha','beta']);
  assert.ok(!params().has('q')&&params().has('fav')&&params().has('category'));
  assert.equal(snapshotFilters({category:'effect',favoritesOnly:true}).category,'effect');
  await click('[data-category="all"]');
  assert.ok(!params().has('fav')&&!params().has('category'));
});

test('收藏行快速移除同步存储与焦点，删除其它行不切换预览，末项移除后可继续浏览',async t=>{
  const {window,get,click,ids,document,watchPreview}=await mountLibrary(t,{items,categories});
  const check=watchPreview();
  sync(window,['alpha','beta','gamma']);
  await click(favorites);
  get(remove('beta')).focus();
  assert.equal(get(remove('beta')).getAttribute('aria-label'),'取消收藏 beta');
  await click(remove('beta'));
  assert.deepEqual(ids(),['alpha','gamma']);
  assert.ok(document.activeElement===get(remove('gamma')));
  assert.deepEqual(JSON.parse(window.localStorage.getItem(FAVORITES_KEY)),['alpha','gamma']);
  await click(remove('gamma'));
  assert.ok(document.activeElement===get(remove('alpha')));
  assert.equal(get('#favorite-count').textContent,'1');
  check();
  await click(remove('alpha'));
  assert.ok(document.activeElement===get('#clear-filters'));
  assert.equal(get('#favorite-count').textContent,'0');
  assert.equal(get('#preview-favorite').getAttribute('aria-pressed'),'false');
  await click('#clear-filters');
  assert.ok(document.activeElement===get('.directory-filter-toggle'));
});

test('分类分享不污染当前指南或深链接，返回和前进保留预览；无效分类回落全部',async t=>{
  const {window,get,click,ids,watchPreview}=await mountLibrary(t,{items,categories});
  const check=watchPreview();
  sync(window,['alpha']);
  await click(favorites);
  await click(component);
  await click('#start-open');
  const url=window.location.href,length=window.history.length;
  const copy=t.mock.method(window.navigator.clipboard,'writeText',async()=>{});
  await click('#copy-category-link');
  assert.equal(copy.mock.calls[0].arguments[0],window.location.origin+'/UI-Vault/?category=component');
  assert.equal(window.location.href,url);
  assert.equal(window.history.length,length);
  assert.equal(get('#start-view').hidden,false);
  await click(component);
  assert.ok(get('#start-view').hidden);
  act(()=>window.history.back());
  assert.equal(window.location.href,url);
  act(()=>window.history.forward());
  assert.deepEqual(ids(),['alpha']);
  navigate(window,'category=retired&asset=alpha&view=start&keep=yes');
  const params=new URL(window.location.href).searchParams;
  assert.equal(params.has('category'),false);
  assert.equal(params.get('keep'),'yes');
  assert.equal(params.get('view'),'start');
  assert.equal(params.get('asset'),'alpha');
  check();
});

test('仅使用分类直链冷启动时，列表和首次预览都落在该分类',async t=>{
  const catalog={'assets.json':items,'categories.json':categories,'projects.json':[{id:'demo',name:'组件库'}]};
  const {find}=await mountCatalog(t,'/UI-Vault/?category=effect',
    name=>Object.hasOwn(catalog,name)?Response.json(catalog[name]):new Response('',{status:404}));
  assert.equal(find(effect).getAttribute('aria-pressed'),'true');
  assert.equal(find('#results-count').textContent,'1');
  assert.equal(find('#gallery [data-open]').dataset.open,'gamma');
  assert.equal(find('#preview-title').textContent,'gamma');
  const url=new URL(globalThis.location.href);
  assert.equal(url.searchParams.get('category'),'effect');
  assert.equal(url.searchParams.get('asset'),'gamma');
});

test('从指南点我的收藏返回已选范围时不会反向关闭收藏',async t=>{
  const {window,click,get,watchPreview,ids}=await mountLibrary(t,{items,categories});
  sync(window,['alpha']);
  const check=watchPreview();
  await click(component);
  await click(favorites);
  await click('#start-open');
  await click(favorites);
  assert.ok(get('#start-view').hidden);
  assert.equal(get(favorites).getAttribute('aria-pressed'),'true');
  assert.equal(get(component).getAttribute('aria-pressed'),'true');
  assert.deepEqual(ids(),['alpha']);
  check();
});

test('分类直达冷启动按 URL 建立目录，显式资产及版本优先于分类并兼容指南',async t=>{
  const version={id:'alt',label:'备选',preview:'demos/alpha/alt.html',code:'demos/alpha/alt.html'};
  const catalog={'assets.json':[{...items[0],versions:[version]},...items.slice(1)],
    'categories.json':categories,'projects.json':[{id:'demo',name:'组件库'}]};
  const {find}=await mountCatalog(t,'/UI-Vault/?category=effect&asset=alpha&variant=alt&view=start',
    name=>Object.hasOwn(catalog,name)?Response.json(catalog[name]):new Response('',{status:404}));
  assert.equal(find(effect).getAttribute('aria-pressed'),'false','指南激活时不标记侧栏分类');
  assert.equal(find('#gallery [data-open]').dataset.open,'gamma');
  assert.equal(find('#start-view').hidden,false);
  assert.equal(find('#preview-title').textContent,'alpha');
  assert.equal(new URL(globalThis.window.location.href).searchParams.get('variant'),'alt');
  assert.ok(find('#preview-stage iframe').src.endsWith('/demos/alpha/alt.html'));
});

test('分组收藏中取消目录外预览的其它收藏，保留资产和 iframe',async t=>{
  const {window,get,click,ids,watchPreview}=await mountLibrary(t,{items,categories});
  const check=watchPreview();
  sync(window,['beta','gamma']);
  navigate(window,'asset=alpha&fav=1&group=category');
  assert.ok(get(remove('beta')).closest('.asset-project-group'));
  await click(remove('beta'));
  assert.deepEqual(ids(),['gamma']);
  assert.equal(new URL(window.location.href).searchParams.get('asset'),'alpha');
  check();
});

test('搜索收藏预填收藏和当前分类，输入与关闭均不改变目录或预览',async t=>{
  const {window,get,all,click,ids,watchPreview}=await mountLibrary(t,{items,categories});
  const check=watchPreview();
  sync(window,['alpha','gamma']);
  await click(favorites);
  await click(component);
  const url=window.location.href;
  await panelAction('#preview-search',()=>get('#favorites-search').click());
  const input=get('#compact-search-input');
  assert.equal(input.value,'fav:1 type:component ');
  assert.deepEqual(all('[data-command-id]').map(row=>row.dataset.commandId),['alpha']);
  enterText(input,input.value+'alpha');
  fire(input,'keydown',{key:'Escape'});
  fire(input,'keydown',{key:'Escape'});
  assert.equal(window.location.href,url);
  assert.deepEqual(ids(),['alpha']);
  await click('#preview-search');
  assert.equal(get('#compact-search-input').value,'');
  check();
});

test('收藏与分类入口在手机紧凑模式保留独立 44px 触控区域和可访问名称',async t=>{
  const {window,document,get,click}=await mountLibrary(t,{items,categories});
  sync(window,['alpha']);
  await click(favorites);
  await click(component);
  const style=document.createElement('style');
  const width=window.innerWidth;
  t.after(()=>{style.remove();window.happyDOM.setViewport({width});});
  act(()=>window.happyDOM.setViewport({width:390}));
  await click('#menu-toggle');
  document.documentElement.dataset.density='compact';
  const css=file=>readFileSync(new URL('../assets/'+file,import.meta.url),'utf8');
  style.textContent=css('styles.css').replace(/^@import url\("\.\/([^"]+)"\);/gm,(_,file)=>file.startsWith('ui/')?css(file):'');
  document.head.append(style);
  for(const selector of [favorites,component,remove('alpha'),'#copy-category-link','#favorites-search','#clear-filters']){
    const button=get(selector);
    const computed=window.getComputedStyle(button);
    assert.ok(parseFloat(computed.minHeight)>=44,selector+' '+computed.minHeight);
    assert.ok(button.getAttribute('aria-label')||button.textContent.trim());
  }
});
