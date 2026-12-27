import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {fire} from './helpers/react-harness.mjs';
import {enterText,mountCatalog,panelAction} from './helpers/workbench-harness.mjs';
import {FAVORITES_KEY} from '../assets/core/favorites.js';
import {DEFAULT_SETTINGS,SETTINGS_KEY} from '../assets/core/settings.js';
import {NAV_COLLAPSED_KEY} from '../assets/core/sidebar-collapse.js';
import {VIEWPORT_SESSION_KEY} from '../assets/core/viewport-session.js';
import {COMMAND_RECENT_KEY} from '../assets/core/global-search.js';
import {projectEmoji} from '../assets/core/workbench.js';

const version={id:'alternate',label:'备选',preview:'demos/alpha/v2.html',code:'demos/alpha/v2.html'};
const assets=['alpha','beta'].map(id=>({id,title:'示例 '+id,description:'交互夹具',type:'component',source:'local',
  preview:'demos/'+id+'/index.html',code:'demos/'+id+'/index.html',technologies:['HTML'],tags:[],
  projectId:'demo',created:'2026-01-01',...(id==='alpha'?{versions:[version]}:{curated:true,curationStage:'draft'})}));
const catalog={'assets.json':assets,'categories.json':[{id:'component',label:'界面组件'}],'projects.json':[{id:'demo',name:'Demo'}]};

async function workbench(t,route='/?asset=alpha'){
  const {find}=await mountCatalog(t,route,path=>Response.json(catalog[path]));
  const {window,document}=globalThis;
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const get=selector=>{const el=find(selector);assert.ok(el,'缺少 '+selector);return el;};
  const frame=get('#preview-stage iframe');
  const entry=frame.getAttribute('src');
  // 只记录宿主发出的替换导航，不能作为 Demo 可交互或浏览器联合历史正确的证据。
  const navigations=[],children=new WeakMap();
  t.mock.getter(window.HTMLIFrameElement.prototype,'contentWindow',function(){
    if(!children.has(this))children.set(this,{location:{replace:url=>navigations.push(url)}});
    return children.get(this);
  });
  // 重写相同 src 也可能导致重载，仅比较最终属性值会漏掉这样的回归。
  const writes=[];
  const observer=new window.MutationObserver(records=>writes.push(...records));
  observer.observe(frame,{attributes:true,attributeFilter:['src']});
  t.after(()=>observer.disconnect());
  const click=selector=>panelAction(selector,()=>get(selector).click());
  async function choose(id,value){
    const selector='#'+id+' + [aria-haspopup=listbox]';
    const trigger=get(selector);
    await click(selector);
    assert.equal(trigger.getAttribute('aria-expanded'),'true');
    const list=document.getElementById(trigger.getAttribute('aria-controls'));
    assert.ok(list&&!list.hidden,'选择菜单应可见');
    const option=list.querySelector('[role=option][data-value="'+value+'"]');
    assert.ok(option,'缺少选项 '+value);
    fire(option,'click');
    assert.equal(trigger.getAttribute('aria-expanded'),'false');
    assert.equal(get('#'+id).value,value);
  }
  function expectAsset(id,variant=null){
    const url=new URL(window.location.href);
    assert.equal(url.searchParams.get('asset'),id);
    assert.equal(url.searchParams.get('variant'),variant);
    assert.equal(get('#preview-title').textContent,'示例 '+id);
    assert.ok(get('#preview-stage iframe')===frame,'切换时应保留本地预览节点');
    assert.equal(writes.length+observer.takeRecords().length,0,'预览切换不应写入 iframe.src');
    assert.equal(frame.getAttribute('src'),entry,'不应改写首次挂载的地址');
    const target=new URL(variant?version.preview:'demos/'+id+'/index.html',url).href;
    assert.equal(frame.dataset.previewUrl,target);
    assert.equal(get('#preview-open').href,target);
    assert.equal(navigations.at(-1)??entry,target,'预览导航和当前项目必须一致');
  }
  return {window,document,get,all,click,choose,frame,navigations,expectAsset};
}

test('W1 目录选择推入历史，前进后退从 URL 恢复资产、版本和当前行',async t=>{
  const {window,get,click,expectAsset}=await workbench(t,'/UI-Vault/?asset=alpha&variant=alternate');
  const {history}=window;
  const length=history.length;
  expectAsset('alpha','alternate');
  await click('[data-open="beta"]');
  expectAsset('beta');
  assert.equal(history.length,length+1);
  act(()=>history.back());
  expectAsset('alpha','alternate');
  assert.equal(get('#asset-version').value,'alternate');
  assert.equal(get('[data-open="alpha"]').getAttribute('aria-current'),'true');
  assert.equal(get('[data-open="beta"]').getAttribute('aria-current'),'false');
  act(()=>history.forward());
  expectAsset('beta');
  assert.equal(get('[data-open="beta"]').getAttribute('aria-current'),'true');
  assert.equal(history.length,length+1);
});

test('W2 重选同一行保留备选版本，选择其他资产后再回来恢复原版',async t=>{
  const {window,click,choose,expectAsset,navigations}=await workbench(t);
  expectAsset('alpha');
  await choose('asset-version','alternate');
  expectAsset('alpha','alternate');
  const length=window.history.length;
  await click('[data-open="alpha"]');
  expectAsset('alpha','alternate');
  assert.equal(window.history.length,length);
  await click('[data-open="beta"]');
  expectAsset('beta');
  await click('[data-open="alpha"]');
  expectAsset('alpha');
  assert.deepEqual(navigations,[version.preview,assets[1].preview,assets[0].preview].map(path=>new URL(path,window.location.href).href));
});

test('W3 同一资产切换版本后说明弹窗复制当前深链接，不沿用上一次地址',async t=>{
  const route='/UI-Vault/?asset=alpha&theme=dark';
  const {window,get,click,choose,expectAsset}=await workbench(t,route);
  const copy=t.mock.method(window.navigator.clipboard,'writeText',async()=>{});
  const dialog=get('#project-dialog');
  for(const [index,id] of ['original','alternate','original'].entries()){
    if(index)await choose('asset-version',id);
    expectAsset('alpha',id==='original'?null:id);
    get('#preview-info').focus();
    await click('#preview-info');
    assert.equal(dialog.open,true);
    assert.equal(get('#dialog-overview').hidden,false);
    // 图标上的点击也应由所在按钮处理。
    if(id==='alternate')await act(async()=>{fire(get('#project-info [data-copy-link] svg'),'click');});
    else await click('#project-info [data-copy-link]');
    const expected=new URL(route,window.location.origin);
    if(id==='alternate')expected.searchParams.set('variant',id);
    assert.equal(copy.mock.callCount(),index+1);
    assert.equal(copy.mock.calls[index].arguments[0],expected.href);
    await click('#dialog-close');
    assert.equal(dialog.open,false);
    assert.ok(window.document.activeElement===get('#preview-info'),'关闭弹窗应恢复入口焦点');
  }
});

test('跨项目版本深链接在说明弹窗和 AI 快速复制中使用同一份项目来源',async t=>{
  const project={id:'ref-ctlsim-landfolio',name:'landfolio · ctlsim',repository:'https://github.com/ctlsim/landfolio',
    homepage:'https://example.org/landfolio/'};
  const alternate={...version,projectId:project.id,originRepo:project.repository,license:'MIT',
    sourceUrl:project.repository+'/blob/main/v2.html',designGuidePath:'demos/alpha/v2.md'};
  const asset={...assets[0],originRepo:'https://github.com/example/demo',originName:'原版',
    originDemoUrl:'https://example.org/demo/',versions:[alternate]};
  const data={...catalog,'assets.json':[asset],'projects.json':[...catalog['projects.json'],project]};
  const reads=[];
  const {find}=await mountCatalog(t,'/UI-Vault/?asset=alpha&variant=alternate',path=>{
    if(path==='assets.index.json')return new Response('',{status:404});
    if(Object.hasOwn(data,path))return Response.json(data[path]);
    reads.push(path);
    return new Response('当前版本指南');
  });
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  await panelAction('#preview-ai-copy',()=>find('#preview-ai-copy').click());
  assert.equal(copy.mock.callCount(),1);
  const [text]=copy.mock.calls[0].arguments;
  assert.ok(text.includes(project.homepage));
  assert.ok(text.includes('当前版本指南'));
  assert.ok(!text.includes(asset.originDemoUrl));
  await panelAction('#preview-info',()=>find('#preview-info').click());
  const credit=find('#project-info .project-credit');
  assert.equal(credit.querySelector('a').textContent,'ctlsim / landfolio');
  assert.equal(credit.querySelector('a:last-child').href,project.homepage);
  assert.deepEqual([...new Set(reads)],['v2.md']);
});

test('W4 收藏、只看收藏和取消收藏同步目录、按钮和实际存储',async t=>{
  const {window,get,all,click,expectAsset,navigations,frame}=await workbench(t);
  await click('[data-open="beta"]');
  const betaURL=new URL(assets[1].preview,window.location.href).href;
  assert.equal(get('#favorite-count').textContent,'0');
  await click('#preview-favorite');
  expectAsset('beta');
  assert.equal(get('#favorite-count').textContent,'1');
  assert.deepEqual(JSON.parse(window.localStorage.getItem(FAVORITES_KEY)),['beta']);
  assert.equal(get('#preview-favorite').getAttribute('aria-pressed'),'true');
  await click('.quick-filters [aria-label="我的收藏"]');
  assert.equal(all('#gallery [data-open]').length,1);
  assert.equal(get('#gallery [data-open]').dataset.open,'beta');
  expectAsset('beta');
  assert.deepEqual(navigations,[betaURL],'收藏和筛选不应重复导航');
  await click('#preview-favorite');
  assert.deepEqual(JSON.parse(window.localStorage.getItem(FAVORITES_KEY)),[]);
  assert.equal(all('#gallery [data-open]').length,0);
  assert.equal(get('#empty').hidden,false);
  assert.equal(get('#favorite-count').textContent,'0');
  assert.equal(get('#preview-favorite').getAttribute('aria-pressed'),'false');
  assert.equal(all('#preview-stage iframe').length,0);
  // 模拟另一标签页重新收藏 beta。新节点若从 alpha 入口开始，需再次导航到 beta。
  const beforeRestore=navigations.length;
  window.localStorage.setItem(FAVORITES_KEY,'["beta"]');
  act(()=>window.dispatchEvent(new window.StorageEvent('storage',{key:FAVORITES_KEY,newValue:'["beta"]'})));
  assert.equal(get('#empty').hidden,true);
  assert.deepEqual(all('#gallery [data-open]').map(row=>row.dataset.open),['beta']);
  const restored=get('#preview-stage iframe');
  assert.notEqual(restored,frame);
  assert.equal(restored.dataset.previewUrl,betaURL);
  assert.deepEqual(navigations.slice(beforeRestore),restored.getAttribute('src')===betaURL?[]:[betaURL]);
  assert.equal(get('#preview-title').textContent,'示例 beta');
  assert.equal(get('#preview-favorite').getAttribute('aria-pressed'),'true');
});

test('W5 设置分类同步可见内容和 aria-current，往返设置保留预览节点',async t=>{
  const {window,get,all,click,expectAsset,navigations}=await workbench(t,'/?asset=alpha&variant=alternate');
  function expectSettings(open){
    assert.equal(get('#settings-view').hidden,!open);
    assert.equal(get('.app-shell').classList.contains('is-settings'),open);
    assert.equal(get('#main').inert,open);
    assert.equal(get('#settings-open').getAttribute('aria-current'),open?'page':null);
    assert.equal(new URL(window.location.href).searchParams.get('view'),open?'settings':null);
    expectAsset('alpha','alternate');
  }
  expectSettings(false);
  await click('#settings-open');
  expectSettings(true);
  const scroll=get('.settings-scroll');
  const sections=all('.settings-section');
  assert.equal(sections.length,6);
  assert.equal(get('.settings-section:not([hidden])').id,'appearance');
  for(const id of ['typography','preview','interface','data','about','appearance']){
    scroll.scrollTop=120;
    assert.equal(scroll.scrollTop,120);
    await click('[data-settings-section="'+id+'"]');
    assert.ok(get('.settings-scroll')===scroll,'切换分类不应重建滚动容器');
    assert.ok(sections.every(section=>scroll.contains(section)),'应保留各分类内容节点');
    assert.equal(scroll.scrollTop,0);
    assert.deepEqual(all('.settings-section:not([hidden])').map(section=>section.id),[id]);
    assert.deepEqual(all('[data-settings-section][aria-current=page]').map(link=>link.dataset.settingsSection),[id]);
    expectSettings(true);
  }
  await click('.quick-filters [aria-label="全部资源"]');
  expectSettings(false);
  act(()=>window.history.back());
  expectSettings(true);
  act(()=>window.history.forward());
  expectSettings(false);
  assert.deepEqual(navigations,[]);
});

test('W6 设置下拉切换主题和字号立即应用并保存，重置恢复默认值',async t=>{
  const {window,document,get,click,choose,expectAsset,navigations}=await workbench(t);
  const root=document.documentElement;
  function stored(){
    const settings=window.localStorage.getItem(SETTINGS_KEY);
    assert.ok(settings,'更改偏好后应写入设置');
    return JSON.parse(settings);
  }
  const systemTheme=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  await click('#settings-open');
  for(const theme of ['light','dark']){
    await choose('settings-theme',theme);
    assert.equal(root.dataset.theme,theme);
    assert.equal(stored().theme,theme);
    expectAsset('alpha');
  }
  await click('[data-settings-section="typography"]');
  await choose('settings-fontSize','15');
  assert.equal(root.dataset.fontSize,'15');
  assert.equal(stored().fontSize,'15');
  expectAsset('alpha');
  await click('#settings-reset');
  assert.deepEqual(stored(),DEFAULT_SETTINGS);
  assert.equal(get('#settings-theme').value,'system');
  assert.equal(root.dataset.theme,systemTheme);
  assert.equal(root.dataset.fontSize,DEFAULT_SETTINGS.fontSize);
  expectAsset('alpha');
  assert.deepEqual(navigations,[]);
});

test('W7 相同设置重置通知再次出现并重新计时',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {get,click}=await workbench(t);
  await click('#settings-open');
  const toast=get('#toast');
  await click('#settings-reset');
  assert.equal(toast.classList.contains('show'),true);
  const message=toast.textContent;
  assert.equal(message,'已恢复默认设置');
  act(()=>t.mock.timers.tick(2000));
  await click('#settings-reset');
  act(()=>t.mock.timers.tick(2599));
  assert.equal(toast.classList.contains('show'),true);
  assert.equal(toast.textContent,message);
  act(()=>t.mock.timers.tick(1));
  assert.equal(toast.classList.contains('show'),false);
  await click('#settings-reset');
  assert.equal(toast.classList.contains('show'),true);
  assert.equal(toast.textContent,message);
});

test('W8 侧栏折叠状态持久化，折叠后顶栏仍可打开搜索并选择结果',async t=>{
  const {window,get,click,expectAsset}=await workbench(t);
  await click('#nav-collapse-toggle');
  assert.ok(get('.app-shell').classList.contains('is-nav-collapsed'));
  assert.equal(get('#nav-collapse-toggle').getAttribute('aria-expanded'),'false');
  assert.equal(window.localStorage.getItem(NAV_COLLAPSED_KEY),'true');
  for(const [selector,label] of [
    ['#category-nav [data-category="component"]','界面组件'],['[data-category="all"]','全部资源'],
    ['[data-curated]','手工精调'],['[data-favorites]','我的收藏'],['[data-imported]','跨仓资源']
  ]){
    assert.equal(get(selector).getAttribute('aria-label'),label);
    assert.equal(get(selector).title,label);
  }
  await click('#preview-search');
  assert.equal(get('#preview-search').getAttribute('aria-expanded'),'true');
  await click('[data-command-id="beta"]');
  expectAsset('beta');
  assert.equal(get('#preview-search').getAttribute('aria-expanded'),'false');
  await click('#nav-collapse-toggle');
  assert.equal(get('.app-shell').classList.contains('is-nav-collapsed'),false);
  assert.equal(get('#nav-collapse-toggle').getAttribute('aria-expanded'),'true');
  assert.equal(window.localStorage.getItem(NAV_COLLAPSED_KEY),'false');
});

test('W9 目录图标随资产 ID 渲染，点击后高亮和读屏选中态同时迁移',async t=>{
  const {get,all,click,expectAsset}=await workbench(t);
  for(const id of ['beta','alpha']){
    const row=get('[data-open="'+id+'"]'),icon=row.querySelector('.project-row-icon.project-row-emoji');
    assert.equal(icon.textContent,projectEmoji(id));
    assert.equal(icon.getAttribute('aria-hidden'),'true');
    const subtitle=id==='beta'?'手工精选 · 待精调':'界面组件';
    assert.equal(row.querySelector('.asset-delivery-context').textContent,subtitle+' · 可运行网页');
    await click('[data-open="'+id+'"]');
    expectAsset(id);
    for(const selector of ['.project-item.is-selected .project-row','.project-row[aria-current=true]']){
      assert.deepEqual(all(selector).map(item=>item.dataset.open),[id]);
    }
  }
});

test('W10 全局搜索独立于收藏筛选，快捷键、清空、选择和最近打开按顺序生效',async t=>{
  const {window,document,get,all,click,expectAsset}=await workbench(t);
  await click('#preview-favorite');
  await click('[data-favorites]');
  const directory=()=>all('#gallery [data-open]').map(row=>row.dataset.open);
  assert.deepEqual(directory(),['alpha']);
  await panelAction('#preview-search',()=>fire(document,'keydown',{key:'k',ctrlKey:true}));
  const input=get('#compact-search-input');
  assert.ok(document.activeElement===input);
  assert.equal(get('#compact-search-dialog').getAttribute('aria-modal'),'true');
  assert.ok(get('.app-shell').hasAttribute('inert'));
  assert.ok(get('.skip-link').hasAttribute('inert'));
  assert.equal(input.value,'');
  enterText(input,'界面组件');
  const rows=all('[data-command-id]');
  assert.equal(rows.length,2);
  assert.equal(rows[0].querySelector('.asset-delivery-context').textContent,'分类 · 界面组件');
  fire(rows[1],'pointermove');
  assert.equal(rows[1].getAttribute('aria-selected'),'true');
  assert.equal(input.getAttribute('aria-activedescendant'),rows[1].id);
  enterText(input,'beta');
  const result=get('[role=gridcell][data-command-id=beta]');
  assert.equal(all('[data-command-id]').length,1);
  assert.equal(result.getAttribute('aria-selected'),'true');
  assert.equal(input.getAttribute('aria-activedescendant'),result.id);
  assert.equal(result.querySelector('.project-row-emoji').textContent,projectEmoji('beta'));
  assert.equal(result.querySelector('mark').textContent,'beta');
  assert.deepEqual(directory(),['alpha']);
  expectAsset('alpha');
  const close=get('[aria-label="关闭全局搜索"]');
  close.focus();
  assert.ok(document.activeElement===close);
  fire(close,'keydown',{key:'Escape'});
  assert.equal(input.value,'');
  assert.ok(document.activeElement===input);
  assert.equal(all('[data-command-id]').length,2);
  enterText(input,'beta');
  fire(input,'keydown',{key:'Enter'});
  expectAsset('beta');
  await new Promise(resolve=>window.requestAnimationFrame(resolve));
  assert.ok(document.activeElement===get('#preview-title'),'选中搜索结果应把焦点移到预览标题');
  assert.deepEqual(directory(),['alpha']);
  assert.ok(!get('.app-shell').hasAttribute('inert'));
  assert.ok(!get('.skip-link').hasAttribute('inert'));
  assert.deepEqual(JSON.parse(window.sessionStorage.getItem(COMMAND_RECENT_KEY)),['beta']);
  get('#preview-search').focus();
  fire(document,'keydown',{key:'k',metaKey:true});
  assert.equal(get('#preview-search').getAttribute('aria-expanded'),'true');
  assert.equal(get('#compact-search-input').value,'');
  assert.equal(get('[role=rowgroup][aria-label="最近打开"] [data-command-id]').dataset.commandId,'beta');
  await click('[aria-label="关闭全局搜索"]');
  assert.equal(get('#preview-search').getAttribute('aria-expanded'),'false');
  await new Promise(resolve=>window.requestAnimationFrame(resolve));
  assert.ok(document.activeElement===get('#preview-search'),'关闭应把焦点还给搜索入口');
});

test('W11 设备菜单切换预设、适配容器尺寸并保存选择，不重建或重新导航 iframe',async t=>{
  const {window,document,get,click,frame,navigations,expectAsset}=await workbench(t);
  // happy-dom 不排版。给出容器输入尺寸，仅核验工作台写入的样式和模式。
  const stage=get('#preview-stage');
  Object.defineProperties(stage,{clientWidth:{value:480,writable:true},clientHeight:{value:400}});
  const trigger=get('#viewport-current');
  for(const [mode,width,transform] of [
    ['mobile',390,'none'],['tablet',768,'scale(0.625)'],['desktop',1280,'scale(0.375)'],['fluid',480,'none']
  ]){
    await click('#viewport-current');
    assert.equal(get('#viewport-options').hidden,false);
    const preset='[data-preview-size="'+mode+'"]';
    await click(preset);
    assert.equal(trigger.getAttribute('aria-expanded'),'false');
    assert.ok(document.activeElement===trigger);
    assert.equal(get(preset).getAttribute('aria-pressed'),'true');
    assert.equal(stage.dataset.size,mode);
    assert.equal(frame.style.width,width+'px');
    assert.equal(frame.style.transform,transform);
    assert.equal(JSON.parse(window.localStorage.getItem(VIEWPORT_SESSION_KEY)).mode,mode);
    expectAsset('alpha');
  }
  stage.clientWidth=500;
  fire(window,'resize');
  assert.equal(frame.style.width,'500px');
  await click('#viewport-current');
  const width=get('#viewport-custom-input');
  width.focus();
  enterText(width,'319');
  assert.equal(get('#viewport-options button[type=submit]').disabled,true);
  enterText(width,'1000');
  await click('#viewport-options button[type=submit]');
  assert.equal(stage.dataset.size,'custom');
  assert.equal(frame.style.width,'1000px');
  assert.equal(frame.style.transform,'scale(0.5)');
  assert.deepEqual(JSON.parse(window.localStorage.getItem(VIEWPORT_SESSION_KEY)),{mode:'custom',width:1000});
  expectAsset('alpha');
  assert.deepEqual(navigations,[]);
});

test('W12 模拟 load 仅更新加载状态，过期回复不能确认当前预览就绪',async t=>{
  // 只验证宿主对合作协议的处理，无 Demo 脚本执行、真实交互或视觉证据。
  const preview='demos/experiments/ui-foundation-kit/index.html';
  const asset={...assets[1],id:'ui-foundation-kit',preview,code:preview};
  const {find}=await mountCatalog(t,'/?asset='+asset.id,path=>Response.json(path==='assets.json'?[asset]:catalog[path]));
  const {window}=globalThis;
  const frame=find('#preview-stage iframe');
  const child={postMessage:t.mock.fn()};
  Object.defineProperty(frame,'contentWindow',{value:child,configurable:true});
  function load(){
    act(()=>frame.dispatchEvent(new window.Event('load')));
    assert.equal(frame.dataset.previewStatus,'loaded');
    assert.equal(frame.dataset.previewReady,'unverified');
    const probe=child.postMessage.mock.calls.at(-1).arguments[0];
    assert.equal(probe.action,'probe');
    assert.equal(probe.assetId,asset.id);
    return probe;
  }
  function reply(probe){
    act(()=>window.dispatchEvent(new window.MessageEvent('message',{
      source:child,origin:'null',data:{...probe,action:'ready'}
    })));
  }
  const first=load();
  reply(first);
  assert.equal(frame.dataset.previewReady,'verified');
  const next=load();
  assert.notEqual(first.nonce,next.nonce);
  reply(first);
  assert.equal(frame.dataset.previewReady,'unverified');
  reply(next);
  assert.equal(frame.dataset.previewReady,'verified');
});
