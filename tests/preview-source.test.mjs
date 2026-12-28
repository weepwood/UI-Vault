import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {readFileSync} from 'node:fs';
import {contrastRatio,cssSemanticColors} from '../scripts/lib/contrast.mjs';
import {fire,setupReactDom} from './helpers/react-harness.mjs';
import {exampleAsset,mountLibrary,panelAction} from './helpers/workbench-harness.mjs';

const copyButton='#preview-source .source-buttons button';
const code='#inline-source-code';
const tree='#preview-source .source-file-browser';
function multi(id){
  return exampleAsset(id,{copyable:false,sourceFiles:['main.js','theme.css'].map(name=>({path:'demos/'+id+'/'+name}))});
}

test('预览页签支持键盘循环与首尾导航，切页和收藏、筛选、字号、设置保留原预览及已读文件',async t=>{
  const {get,document,click,watchPreview,requests,window}=await mountLibrary(t);
  const checkFrame=watchPreview(),initial=window.location.href;
  const stage=get('#preview-stage'),panel=get('#preview-source');
  const preview=get('#preview-tab'),source=get('#code-tab');
  assert.ok(preview.closest('[role=tablist]')===source.parentElement);
  assert.equal(requests.length,0);
  assert.ok(panel.hidden&&!stage.hidden);
  for(const [button,target] of [[preview,stage],[source,panel]]){
    assert.equal(button.getAttribute('role'),'tab');
    assert.equal(button.getAttribute('aria-controls'),target.id);
    assert.equal(target.getAttribute('role'),'tabpanel');
    assert.equal(target.getAttribute('aria-labelledby'),button.id);
  }
  preview.focus();
  for(const [key,next] of [['ArrowLeft',source],['Home',preview],['End',source],['ArrowRight',preview],['ArrowRight',source]]){
    await panelAction('#code-tab',()=>assert.ok(fire(document.activeElement,'keydown',{key}).defaultPrevented));
    assert.ok(document.activeElement===next,key);
    assert.equal(next.tabIndex,0);
    assert.equal(next.getAttribute('aria-selected'),'true');
    const other=next===source?preview:source;
    assert.equal(other.tabIndex,-1);
    assert.equal(other.getAttribute('aria-selected'),'false');
    assert.equal(stage.hidden,next===source);
    assert.equal(panel.hidden,next===preview);
    assert.equal(window.location.href,initial);
    checkFrame();
  }
  assert.equal(get(code).textContent,'示例正文');
  await click('#preview-favorite');
  await click('.quick-filters [aria-label="我的收藏"]');
  checkFrame();
  await click('#settings-open');
  await click('[data-settings-section="typography"]');
  await click('#settings-fontSize + [aria-haspopup=listbox]');
  await click('#settings-fontSize-listbox [data-value="15"]');
  assert.equal(document.documentElement.dataset.fontSize,'15');
  checkFrame();
  await click('.quick-filters [aria-label="全部资源"]');
  assert.ok(!panel.hidden&&stage.hidden);
  assert.equal(get(code).textContent,'示例正文');
  await click('#preview-tab');
  assert.ok(!stage.hidden&&panel.hidden);
  checkFrame();
  assert.deepEqual(requests.map(r=>r.path),['/UI-Vault/demos/alpha/index.html']);
});

test('内嵌文件树只复制当前文件，迟到的请求不能覆盖文本，弹窗与内嵌阅读器 ID 独立',async t=>{
  const first=Promise.withResolvers(),text='</code><img src="test" onerror="invalid">';
  const {get,find,all,click,requests,watchPreview}=await mountLibrary(t,{items:[multi('alpha')],
    fetchFile:({path})=>path.endsWith('main.js')?first.promise:new Response(text)});
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  const checkFrame=watchPreview();
  await click('#code-tab');
  assert.equal(get(copyButton).disabled,true);
  await click(tree+' summary');
  await click(tree+' li:nth-child(2) button');
  assert.ok(requests[0].signal.aborted);
  await act(async()=>first.resolve(new Response('错误的旧文件')));
  assert.equal(get(code).textContent,text);
  assert.equal(find(code+' img'),null);
  assert.equal(get(tree+' [aria-pressed=true] span').textContent,'theme.css');
  await click(copyButton);
  assert.equal(get('#toast').textContent,'已复制 theme.css');
  assert.deepEqual(copy.mock.calls.map(c=>c.arguments[0]),[text]);
  copy.mock.mockImplementation(async()=>{throw Error('denied');});
  await click(copyButton);
  assert.match(get('#toast').textContent,/复制失败/);
  await click('#preview-info');
  await click('#tab-source');
  assert.equal(get('#source-code').textContent,'错误的旧文件');
  assert.equal(all('#source-code').length,1);
  assert.equal(all('#source-copy').length,1);
  await click('#dialog-close');
  assert.equal(get(code).textContent,text);
  assert.ok(!get('#preview-source').hidden);
  checkFrame();
});

test('源码跟随当前资产与版本，替换、离开时中止读取，晚到响应和失效路径不可复制',async t=>{
  const version={id:'alternate',label:'备选',preview:'demos/alpha/new.html',code:'demos/alpha/new.html'};
  const pending=Promise.withResolvers();
  const items=[{...multi('alpha'),versions:[version]},multi('beta'),exampleAsset('none')];
  const {get,find,click,requests,window}=await mountLibrary(t,{items,
    fetchFile:({path})=>path.endsWith('new.html')?new Response('新版本'):pending.promise});
  await click('#code-tab');
  await click('#preview-tab');
  assert.ok(requests[0].signal.aborted);
  await click('#code-tab');
  await click('#asset-version + [aria-haspopup=listbox]');
  await click('#asset-version-listbox [data-value="alternate"]');
  assert.ok(requests[1].signal.aborted);
  assert.equal(new URL(window.location.href).searchParams.get('variant'),'alternate');
  assert.equal(get(code).textContent,'新版本');
  assert.equal(find(tree),null);
  await click('[data-open="beta"]');
  assert.ok(get(copyButton).disabled);
  assert.equal(get(code).textContent,'正在加载本地源码…');
  await click('[data-open="none"]');
  assert.ok(requests[3].signal.aborted);
  await act(async()=>pending.resolve(new Response('旧版')));
  assert.equal(find(copyButton),null);
  assert.doesNotMatch(get('#preview-source').textContent,/旧版|新版本/);
  assert.deepEqual(requests.map(r=>r.path),['/UI-Vault/demos/alpha/main.js','/UI-Vault/demos/alpha/main.js',
    '/UI-Vault/demos/alpha/new.html','/UI-Vault/demos/beta/main.js']);
});

test('外部、未登记、无效路径与私有资产提供原因，不读取文件，不显示复制入口',async t=>{
  const items=[exampleAsset('blank',{copyable:false}),exampleAsset('bad',{sourceFiles:[{path:'demos/../bad.js'}]}),
    exampleAsset('private-example',{privateSnapshot:true,copyable:true}),
    exampleAsset('remote',{source:'external',url:'https://github.com/example/test',siteUrl:'https://example.org/'})];
  const {get,find,click,requests}=await mountLibrary(t,{items});
  await click('#code-tab');
  for(const [id,reason] of [['blank',/尚未登记/],['bad',/尚未登记/],['private-example',/历史与源码/],['remote',/外部参考/]]){
    await click('[data-open="'+id+'"]');
    assert.match(get('#preview-source [role=status]').textContent,reason);
    assert.equal(find(copyButton),null);
    assert.equal(find(code),null);
    assert.equal(requests.length,0);
  }
  const frame=get('#preview-stage iframe');
  assert.doesNotMatch(frame.getAttribute('sandbox'),/allow-same-origin/);
  await click('#preview-tab');
  assert.ok(get('#preview-stage iframe')===frame);
});

test('失败时允许原位重试，大文件只限制显示范围，复制保留完整原文，超出读取上限拒绝复制',async t=>{
  const text='x'.repeat(128*1024-1)+'🚀尾部';
  const responses=[new Response('',{status:503}),new Response(text),new Response('x',{headers:{'Content-Length':String(2*1024*1024+1)}})];
  const {get,click,watchPreview}=await mountLibrary(t,{items:[multi('large')],fetchFile:()=>responses.shift()});
  const checkFrame=watchPreview();
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  await click('#code-tab');
  assert.equal(get(copyButton).disabled,true);
  await click('#preview-source .text-reset');
  assert.equal(get(code).textContent,'x'.repeat(128*1024-1));
  assert.equal(get(code).dataset.highlightState,'unsupported');
  assert.match(get('#preview-source [role=status]').textContent,/复制包含全文/);
  await click(copyButton);
  assert.equal(copy.mock.calls[0].arguments[0],text);
  await click(tree+' summary');
  await click(tree+' li:last-child button');
  assert.match(get(code).textContent,/超过 2 MiB/);
  assert.ok(get(copyButton).disabled);
  checkFrame();
});

test('切到源码暂时隐藏已打开的参数面板，返回时编辑器和 iframe 都保留',async t=>{
  setupReactDom();
  if(typeof ResizeObserver==='undefined'){
    globalThis.ResizeObserver=globalThis.window.ResizeObserver;
    t.after(()=>{delete globalThis.ResizeObserver;});
  }
  const id='split-flap-display',preview='demos/components/'+id+'/index.html';
  const {get,click,watchPreview}=await mountLibrary(t,{items:[exampleAsset(id,{preview,code:preview,copyable:true})]});
  await panelAction('#preview-parameters',()=>{});
  const checkFrame=watchPreview(),dock=get('#parameter-dock'),editor=get('#parameter-dock .demo-parameter-panel');
  assert.equal(dock.hidden,false);
  await click('#code-tab');
  assert.ok(dock.hidden&&get('#viewport-controls').hidden);
  checkFrame();
  await click('#preview-tab');
  assert.ok(!dock.hidden&&!get('#viewport-controls').hidden);
  assert.ok(get('#parameter-dock .demo-parameter-panel')===editor);
  checkFrame();
});

test('内嵌源码浅深六套语义配色与语法高亮满足正文 AA，焦点对比度至少 3:1',()=>{
  const css=readFileSync(new URL('../assets/styles.css',import.meta.url),'utf8');
  const rules=Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g),m=>[m[1].split('*/').at(-1).trim(),m[2]]);
  const colors=selector=>cssSemanticColors(rules.filter(([s])=>s===selector).map(([,value])=>value).join('\n'));
  for(const dark of [false,true]){
    const theme=dark?'html[data-theme="dark"]':'';
    const syntax=rules.filter(([s])=>s.includes('.syntax-')&&s.startsWith('html[data-theme="dark"]')===dark)
      .map(([,value])=>value.match(/color:(#[\da-f]{6})/i)?.[1]);
    assert.equal(syntax.length,5);
    for(const accent of ['','teal','violet']){
      const palette={...colors(':root'),...colors(theme),...colors(accent?(theme||'html')+'[data-accent="'+accent+'"]':'')};
      const aa=(fg,bg,min=4.5)=>assert.ok(contrastRatio(fg,bg)>=min,theme+' '+accent+' '+fg+' / '+bg);
      for(const fg of syntax)aa(fg,palette.canvas);
      for(const bg of ['surface','canvas','hover','accent-soft']){
        aa(palette.accent,palette[bg]);
        aa(palette.text,palette[bg]);
        aa(palette.focus,palette[bg],3);
      }
    }
  }
});

const usage='#preview-source .source-usage';
test('获取与用法复用文件、独立 ZIP 与 AI 交付，收起说明不重读文件或重建预览',async t=>{
  const preview='demos/layouts/warm-workbench/index.html';
  const item=exampleAsset('warm-workbench',{code:preview,preview,copyable:true,bundleFiles:[preview],license:'原创示例'});
  const {get,all,click,watchPreview,requests,document}=await mountLibrary(t,{items:[item]});
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  const checkFrame=watchPreview();
  await click('#code-tab');
  const region=get(usage),toggle=get(usage+' [aria-controls="source-usage-notes"]');
  assert.equal(region.getAttribute('aria-label'),'获取与用法');
  for(const text of ['可独立交付','可调参数','保存为 .html','打开 index.html','复制源码','复制给 AI','查看来源','原创示例']){
    assert.ok(region.textContent.includes(text),text);
  }
  assert.equal(get(usage+' a[download]').getAttribute('download'),'warm-workbench.zip');
  assert.equal(get(usage+' a[download]').href,'https://ui-vault.local/UI-Vault/downloads/warm-workbench.zip');
  assert.equal(get(usage+' a[target="_blank"]').href,'https://ui-vault.local/UI-Vault/'+preview);
  assert.equal(all('#preview-ai-copy').length,1);
  toggle.focus();
  await click(usage+' [aria-expanded]');
  assert.equal(get('#source-usage-notes').hidden,true);
  assert.equal(toggle.getAttribute('aria-expanded'),'false');
  assert.ok(document.activeElement===toggle);
  assert.equal(requests.length,1);
  await click(copyButton);
  assert.equal(copy.mock.calls[0].arguments[0],'示例正文');
  get(usage+' a[download]').addEventListener('click',event=>event.preventDefault());
  await click(usage+' a[download]');
  assert.match(get('#toast').textContent,/已请求下载 warm-workbench\.zip/);
  await click('#source-ai-copy');
  assert.match(copy.mock.calls[1].arguments[0],/PROMPT\.md/);
  assert.match(get('#toast').textContent,/AI 参考资料已复制/);
  checkFrame();
});

test('多文件 ZIP 与派生版本分别说明，切换后不继承原版独立交付权限或署名',async t=>{
  const version={id:'alt',label:'其他版本',preview:'demos/example/alt.html',code:'demos/example/alt.html',
    license:'授权待核实',sourceUrl:'https://example.org/alternate',originRepo:'https://github.com/example/other',projectId:'lab'};
  const item={...multi('example'),bundleFiles:['demos/example/index.html','demos/example/main.js'],
    originName:'原版作者',license:'示例许可',versions:[version]};
  const {find,get,click}=await mountLibrary(t,{items:[item]});
  await click('#code-tab');
  assert.match(get(usage).textContent,/完整解压后打开 index\.html/);
  assert.match(get(usage).textContent,/原版作者/);
  assert.doesNotMatch(get(usage).textContent,/保存为 .html/);
  assert.equal(get(copyButton).textContent,'复制当前文件');
  assert.ok(get(usage+' [download]'));
  await click('#asset-version + [aria-haspopup=listbox]');
  await click('#asset-version-listbox [data-value=alt]');
  assert.equal(find(usage+' [download]'),null);
  assert.match(get(usage).textContent,/源码参考/);
  assert.match(get(usage).textContent,/授权待核实/);
  assert.doesNotMatch(get(usage).textContent,/原版作者|可独立交付|可再分发|独立 ZIP|保存为 .html/);
  assert.equal(get(usage+' a:last-child').href,version.sourceUrl);
  assert.ok(get(usage+' a').href.endsWith(version.preview));
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  await click('#source-ai-copy');
  assert.match(copy.mock.calls[0].arguments[0],/版本：alt/);
  assert.doesNotMatch(copy.mock.calls[0].arguments[0],/示例正文/);
});

test('仅参考、外部引用及私有档案都不出现交付动作，来源与许可安全显示',async t=>{
  const remote=exampleAsset('remote',{source:'external',url:'https://github.com/example/ui',
    copyable:true,sourceFiles:[{path:'demos/remote/index.html'}],bundleFiles:['index.html'],license:'未核实 <b>示例</b>'});
  const items=[exampleAsset('local',{copyable:false,sourceUrl:'javascript:void(0)'}),remote,
    exampleAsset('private-sample',{privateSnapshot:true,copyable:true,bundleFiles:['index.html']}),
    exampleAsset('live',{privateLive:true,copyable:true,bundleFiles:['index.html']})];
  const {get,click,requests}=await mountLibrary(t,{items});
  await click('#code-tab');
  for(const item of items){
    if(item!==items[0])await click('[data-open="'+item.id+'"]');
    const region=get(usage);
    assert.equal(region.querySelector('button,[download],b'),null);
    assert.doesNotMatch(region.textContent,/复制给 AI|可独立交付|可再分发/);
    assert.equal(region.querySelector('a[href^="javascript:"]'),null);
    if(item===remote){
      assert.equal(region.querySelectorAll('a').length,1);
      const link=region.querySelector('a');
      assert.equal(link.href,remote.url);
      assert.equal(link.rel,'noopener noreferrer');
      assert.ok(region.textContent.includes(remote.license));
    }else if(item.privateSnapshot||item.privateLive)assert.equal(region.querySelector('a'),null);
    else assert.match(region.textContent,/许可 · 未核实/);
  }
  assert.equal(requests.length,0);
});

test('ZIP 用法取登记入口，未登记浏览文件时不推断可复制源码，来源链接拒绝无效地址',async t=>{
  const preview='demos/zip-only/start.html';
  const item=exampleAsset('zip-only',{preview,code:preview,copyable:false,
    bundleFiles:[preview,'demos/zip-only/app.js'],sourceUrl:'https://[',
    originRepo:'https://example.org/example',license:'原创示例'});
  const {get,find,requests,click}=await mountLibrary(t,{items:[item]});
  await click('#code-tab');
  const region=get(usage);
  assert.match(region.textContent,/完整解压后打开 start\.html/);
  assert.doesNotMatch(region.textContent,/index\.html|复制源码|复制当前文件|保存为|尚未登记/);
  assert.equal(get(usage+' [download]').download,'zip-only.zip');
  assert.equal(get(usage+' a:last-child').href,item.originRepo);
  assert.equal(find(code),null);
  assert.equal(requests.length,0);
});

test('内嵌 AI 复制保留焦点、拦截连按，拒绝时可恢复，切换项目撤销旧请求',async t=>{
  const pending=Promise.withResolvers(),stale=Promise.withResolvers();
  let reads=0;
  const {get,find,document,requests,click}=await mountLibrary(t,{fetchFile:()=>{
    reads++;
    return reads===1?new Response('源码'):reads===2?pending.promise:stale.promise;
  }});
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{throw Error('denied');});
  await click('#code-tab');
  const button=get('#source-ai-copy');
  button.focus();
  await click('#source-ai-copy');
  await act(async()=>button.click());
  assert.ok(document.activeElement===button);
  assert.equal(button.getAttribute('aria-busy'),'true');
  assert.equal(button.getAttribute('aria-disabled'),'true');
  assert.equal(reads,2);
  await act(async()=>pending.resolve(new Response('参考源码')));
  assert.match(get('#toast').textContent,/未能复制.*手动复制/);
  assert.ok(document.activeElement===button);
  assert.ok(!button.hasAttribute('aria-disabled'));
  await click('#source-ai-copy');
  await click('[data-open="beta"]');
  assert.ok(requests[2].signal.aborted);
  await act(async()=>stale.resolve(new Response('上一个项目')));
  assert.equal(copy.mock.callCount(),1);
  assert.equal(find('#source-ai-copy'),null);
  assert.match(get(usage).textContent,/仅参考/);
});
