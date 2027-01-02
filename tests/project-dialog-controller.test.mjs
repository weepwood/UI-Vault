import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {fire,setupReactDom} from './helpers/react-harness.mjs';
import {exampleAsset,mountCatalog,mountLibrary,panelAction} from './helpers/workbench-harness.mjs';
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

test('NexaDesk 源码页优先关键 XAML，完整 ZIP 仍与复制下载分开',async t=>{
  const nexadesk=asset('nexadesk-command-ui',{title:'NexaDesk WinUI 命令启动器',source:'external',code:undefined,
    url:'https://github.com/weepwood/NexaDesk',originRepo:'https://github.com/weepwood/NexaDesk',
    sourceUrl:'https://github.com/weepwood/NexaDesk/blob/main/src/NexaDesk/Views/CommandPaletteWindow.xaml',
    license:'作者及各项许可待核实'});
  const {get,click}=await mountLibrary(t,{items:[nexadesk]});
  const preview=get('#preview-stage .preview-placeholder');
  assert.equal(preview.querySelector('strong').textContent,'Windows 原生应用');
  const message=preview.querySelector('p').textContent;
  assert.match(message,/本站仅提供资料和源文件链接/);
  assert.match(message,/不提供独立网页预览/);
  assert.equal(preview.querySelector('a').href,nexadesk.sourceUrl);
  await click('#preview-info');
  await click('#tab-page-info');
  assert.equal(get('#dialog-page-info .page-info-empty strong').textContent,'Windows 原生应用');
  assert.equal(get('#dialog-page-info .page-info-empty p').textContent,message);
  assert.doesNotMatch(get('#dialog-page-info').textContent,/可在预览中查看交互与视觉效果/);
  await click('#tab-source');
  assert.match(get('.source-compact-toggle').textContent,/XAML 与仓库 ZIP/);
  assert.match(get('#source-code').textContent,/关键 XAML 源码/);
  assert.equal(get('#source-repo').textContent.trim(),'关键 XAML 源码');
  assert.equal(get('#source-repo').href,nexadesk.sourceUrl);
  assert.equal(get('#source-repo-archive').href,'https://api.github.com/repos/weepwood/NexaDesk/zipball');
  assert.equal(get('#source-copy').disabled,true);
  assert.equal(get('#source-download').disabled,true);
  assert.match(get('.source-delivery-note').textContent,/不是本站可复制资产/);
});

test('页签指示线不拦截指针，静止边框保留选中态',()=>{
  const css=readFileSync(new URL('../assets/ui/dialog.css',import.meta.url),'utf8');
  assert.match(css,/\.dialog-tab-indicator\{[^}]*pointer-events:none/);
  assert.match(css,/button\[aria-selected="true"\]\{[^}]*border-bottom-color:var\(--accent\)/);
});

test('关闭时切换导航、打开后切换阅读工具不重算来源数量、源码清单和说明',async t=>{
  const reads={project:0,file:0,created:0};
  const first={...exampleAsset('first'),get created(){reads.created++;return '2026-01-01';},
    sourceFiles:[{get path(){reads.file++;return 'demos/first/main.js';}}]};
  const second={...exampleAsset('second'),get projectId(){reads.project++;return 'demo';}};
  const catalog={'assets.json':[first,second],'categories.json':[{id:'component',label:'组件'}],
    'projects.json':[{id:'demo',name:'组件库'}]};
  // v1 目录直接返回对象，避免 JSON 序列化提前消耗用于计数的访问器。
  const {find}=await mountCatalog(t,'/?asset=first',path=>Object.hasOwn(catalog,path)
    ?{ok:true,json:async()=>catalog[path]}:new Response('示例源码'));
  const click=selector=>panelAction(selector,()=>find(selector).click());
  assert.equal(find('.source-file-label'),null,'未打开时不提前挂载说明页');
  await click('#preview-info');
  await click('#dialog-close');
  assert.equal(find('#project-dialog').open,false);
  assert.equal(find('.source-file-label').textContent,'main.js');
  assert.match(find('.project-source-card-title').textContent,/2 条资产/);
  assert.ok(Object.values(reads).every(count=>count>0));
  const closed={...reads};
  await click('#nav-collapse-toggle');
  await click('#nav-collapse-toggle');
  assert.deepEqual(reads,closed);
  await click('#preview-info');
  await click('#tab-source');
  assert.equal(find('#source-code').textContent,'示例源码');
  t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  const opened={...reads};
  await click('.source-compact-toggle');
  await click('#source-copy');
  assert.equal(find('#toast').textContent,'项目源码已复制');
  await click('.source-compact-toggle');
  assert.deepEqual(reads,opened);
});

test('参数栏首次直达源码，切换说明后再打开仍直达源码且复用同一文件',async t=>{
  setupReactDom();
  if(typeof ResizeObserver==='undefined'){
    globalThis.ResizeObserver=globalThis.window.ResizeObserver;
    t.after(()=>{delete globalThis.ResizeObserver;});
  }
  const id='split-flap-display',preview='demos/components/'+id+'/index.html';
  const items=[exampleAsset(id,{preview,code:preview,copyable:true})];
  const {get,click,requests}=await mountLibrary(t,{items});
  await panelAction('#preview-parameters',()=>{});
  const openSource=async()=>{
    await click('.motion-source');
    assert.equal(get('#tab-source').getAttribute('aria-selected'),'true');
    assert.equal(get('#dialog-source').hidden,false);
    assert.equal(get('#source-code').textContent,'示例正文');
  };
  await openSource();
  assert.deepEqual(requests.map(r=>r.path),['/UI-Vault/'+preview]);
  await click('#tab-overview');
  assert.equal(get('#dialog-overview').hidden,false);
  await click('#dialog-close');
  // 概览中的 AI 参考可能独立读取文件。再次直达源码应命中上一次的正文。
  const count=requests.length;
  await openSource();
  assert.equal(requests.length,count);
});

test('同一资产跨来源切换版本，关闭的弹窗也更新项目数量、说明和源码白名单',async t=>{
  const version={id:'alternate',label:'备选',projectId:'lab',description:'新版本说明',
    preview:'demos/alpha/alternate.html',code:'demos/alpha/alternate.html'};
  const items=[exampleAsset('alpha',{versions:[version]}),exampleAsset('beta'),exampleAsset('gamma',{projectId:'lab'})];
  const {get,click,requests}=await mountLibrary(t,{items});
  await click('#preview-info');
  await click('#dialog-close');
  for(const id of ['alternate','original']){
    await click('#asset-version + [aria-haspopup=listbox]');
    await click('#asset-version-listbox [data-value="'+id+'"]');
    const alternate=id==='alternate';
    assert.equal(get('#project-dialog').open,false);
    assert.equal(get('.project-source-card-title strong').textContent,alternate?'实验室':'组件库');
    assert.equal(get('.project-source-card-title span:last-child').textContent,alternate?'1 条资产':'2 条资产');
    assert.equal(get('#project-info p').textContent,alternate?version.description:items[0].description);
    await click('#preview-info');
    await click('#tab-source');
    assert.equal(get('#source-code').textContent,alternate?'示例正文':'此多文件项目尚未登记可直接查看的源码文件，请在 GitHub 查看完整实现。');
    assert.equal(get('#source-copy').disabled,!alternate);
    assert.equal(get('#source-download').disabled,!alternate);
    await click('#dialog-close');
  }
  assert.deepEqual(requests.map(r=>r.path),['/UI-Vault/'+version.code]);
});

test('关闭时接收当前预览的页面信息，打开后只响应同一窗口和路径的更新',async t=>{
  const {window,get,click,watchPreview}=await mountLibrary(t);
  const checkPreview=watchPreview();
  const frame=get('#preview-stage iframe'),path=new URL(frame.src).pathname;
  const send=(summary,source=frame.contentWindow,pathname=path)=>act(()=>window.dispatchEvent(
    new window.MessageEvent('message',{source,data:{type:'ui-vault:page-info',path:pathname,info:{summary}}})));
  send('打开前');
  await click('#preview-info');
  await click('#tab-page-info');
  const summary=()=>get('.page-info-intro p').textContent;
  assert.equal(summary(),'打开前');
  send('其他窗口',window);
  send('旧路径',frame.contentWindow,'/old');
  assert.equal(summary(),'打开前');
  send('更新后');
  assert.equal(summary(),'更新后');
  checkPreview();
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
