import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {captureDownloads,exampleAsset,mountLibrary} from './helpers/workbench-harness.mjs';
import {getSourceFiles,downloadSourceText,SOURCE_EXTENSIONS,readSourceText,writePreparedClipboard} from '../assets/core/source-files.js';
import {checkEntry} from '../scripts/lib/catalog.mjs';

const asset={id:'example',title:'示例',description:'测试',type:'demo',source:'local',
  tags:['组件'],technologies:['HTML'],license:'原创',featured:false,created:'2026-11-22',
  preview:'demos/example/index.html',code:'demos/example/index.html',copyable:true};
const categories=[{id:'demo',label:'Demo',symbol:'D'}];

test('旧单文件 HTML 自动成为可下载源码，不需要修改历史元数据',()=>{
  assert.deepEqual(getSourceFiles(asset),[{
    path:'demos/example/index.html',name:'index.html',label:'index.html',language:'HTML'
  }]);
  assert.deepEqual(getSourceFiles({...asset,copyable:false}),[]);
  assert.deepEqual(getSourceFiles({...asset,copyable:undefined}),[]);
  assert.deepEqual(getSourceFiles({...asset,source:'external'}),[]);
});
test('多文件源码遵循显式顺序，支持 CSS JS TSX Vue WGSL 与 Rust',()=>{
  const files=['index.html','demo.css','demo.js','App.tsx','App.vue','shader.wgsl','main.rs']
    .map(name=>({path:'subprojects/demo/'+name}));
  const entries=getSourceFiles({...asset,copyable:false,sourceFiles:files});
  assert.deepEqual(entries.map(item=>item.language),['HTML','CSS','JavaScript','TSX','Vue','WGSL','Rust']);
  assert.equal(entries.length,files.length);
  assert.ok(SOURCE_EXTENSIONS.includes('.vue'));
  assert.deepEqual(checkEntry({...asset,copyable:false,sourceFiles:files},categories),[]);
});
test('禁止重名、越界、隐藏文件和不安全扩展名',()=>{
  const paths=['demos/a/index.html','demos/a/index.html','demos/../.env',
    'https://example.org/a.js','subprojects/a/secret.env','demos/a/code.js?raw=true'];
  const list=getSourceFiles({...asset,sourceFiles:paths.map(path=>({path}))});
  assert.deepEqual(list.map(item=>item.path),['demos/a/index.html']);
  assert.ok(checkEntry({...asset,sourceFiles:[{path:'demos/a/index.html'},{path:'demos/a/index.html'}]},categories)
    .some(error=>error.includes('重复文件')));
  assert.ok(checkEntry({...asset,sourceFiles:[{path:'demos/a/../secret.js'}]},categories).length);
  assert.ok(checkEntry({...asset,sourceFiles:[{path:'demos/a/secret.env'}]},categories).length);
  assert.ok(checkEntry({...asset,sourceFiles:[]},categories).length);
  assert.ok(checkEntry({...asset,source:'external',url:'https://example.org',sourceFiles:[{path:'demos/a/index.html'}]},categories).length);
});
test('本地下载使用 UTF-8 Blob，保留正确的原始扩展名',()=>{
  let clicked=false,added=false;
  const anchor={click(){clicked=true;},remove(){added=false;}};
  const doc={body:{appendChild(item){assert.equal(item,anchor);added=true;}},createElement(tag){
    assert.equal(tag,'a');return anchor;
  }};
  let blob;
  const urlAPI={createObjectURL(data){blob=data;return 'blob:demo';},revokeObjectURL(){}};
  assert.equal(downloadSourceText('<main>中文</main>','index.html',{doc,urlAPI}),'index.html');
  assert.ok(clicked);
  assert.equal(added,false);
  assert.equal(anchor.href,'blob:demo');
  assert.equal(anchor.download,'index.html');
  assert.equal(blob.type,'text/plain;charset=utf-8');
});
test('源码树禁止恢复旧文件下拉框',async()=>{
  const {readFile}=await import('node:fs/promises');
  for(const component of ['ProjectDialog','SourceDeliveryActions']){
    const source=await readFile(new URL('../src/typed/components/'+component+'.tsx',import.meta.url),'utf8');
    assert.doesNotMatch(source,/id="source-file-select"/,component);
  }
});

test('真实工作台源码仅允许固定公开依赖，其他资产或任意src文件不可发布',()=>{
 const sourceFiles=[{path:'src/components/SearchField.jsx'},{path:'assets/ui/controls.css'}];
 const workbench={...asset,id:'workbench-components',copyable:false,sourceFiles};
 assert.equal(getSourceFiles(workbench).length,2);
 assert.deepEqual(checkEntry(workbench,categories),[]);
 assert.equal(getSourceFiles({...workbench,id:'example'}).length,0);
 assert.ok(checkEntry({...workbench,id:'example'},categories).length);
 for(const path of ['src/components/Unknown.jsx','src/useWorkbench.js','assets/core/settings.js','src/components/../secret.js']){
   const entry={...workbench,sourceFiles:[{path}]};
   assert.equal(getSourceFiles(entry).length,0);assert.ok(checkEntry(entry,categories).length);
 }
});

test('从真实登记文件在隔离目录编译接入文档的React示例',async()=>{
 const {mkdtemp,mkdir,copyFile,readFile,writeFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {dirname,join,resolve}=await import('node:path');
 const {fileURLToPath}=await import('node:url');
 const {build}=await import('esbuild');
 const root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(join(tmpdir(),'ui-vault-source-reuse-'));
 try{
  const catalog=JSON.parse(await readFile(join(root,'catalog/assets/workbench-components.json'),'utf8'));
  const files=getSourceFiles(catalog).filter(f=>f.path.startsWith('src/')||f.path.startsWith('assets/')||f.path.endsWith('/reuse-theme.css'));
  assert.equal(files.length,8);
  for(const f of files){await mkdir(dirname(join(dir,f.path)),{recursive:true});await copyFile(join(root,f.path),join(dir,f.path));}
  const doc=await readFile(join(root,'demos/components/workbench-system/REUSE.md'),'utf8');
  const code=doc.match(/```jsx\n([\s\S]*?)\n```/)[1];
  await writeFile(join(dir,'main.jsx'),code+"\nimport {createRoot} from 'react-dom/client';createRoot(document.body).render(<FormDemo/>);");
  const result=await build({absWorkingDir:dir,entryPoints:['main.jsx'],nodePaths:[resolve(root,'node_modules')],bundle:true,jsx:'automatic',format:'iife',outfile:join(dir,'main.js'),write:false,logLevel:'silent'});
  assert.ok(result.outputFiles.some(f=>f.path.endsWith('.js')&&f.text.includes('reuse-result')));
  assert.ok(result.outputFiles.some(f=>f.path.endsWith('.css')&&f.text.includes('.search-field')&&f.text.includes('.wb-reuse-theme[data-theme=')));
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('私有标识与路径不进入公开源码浏览或目录构建',()=>{
 const secret='demos/private-registry/sample/index.html';
 assert.deepEqual(getSourceFiles({...asset,sourceFiles:[{path:secret}]}),[]);
 assert.deepEqual(getSourceFiles({...asset,privateSnapshot:true}),[]);
 assert.deepEqual(getSourceFiles({...asset,id:'private-sample'}),[]);
 assert.ok(checkEntry({...asset,preview:secret,code:secret},categories).length);
 assert.ok(checkEntry({...asset,sourceFiles:[{path:secret}]},categories).length);
 assert.ok(checkEntry({...asset,designGuidePath:'demos/private-registry/sample/Design.md'},categories).length);
});

test('公开源码读取严格限制大小、拒绝跳转并响应取消',async()=>{
 const base='https://example.test/UI-Vault/';
 const path='demos/example/index.html';
 assert.equal(await readSourceText(path,{base,fetcher:async(url,opts)=>{assert.equal(url,base+path);assert.equal(opts.redirect,'error');return new Response('中文');}}),'中文');
 await assert.rejects(readSourceText(path,{base,max:4,fetcher:async()=>new Response('中文')}),/大小上限/);
 await assert.rejects(readSourceText('demos/Private-Registry/example/index.html',{base,fetcher:()=>{throw Error('不得读取')}}),/非公开源码路径/);
 const controller=new AbortController();
 controller.abort();
 await assert.rejects(readSourceText(path,{base,signal:controller.signal,fetcher:()=>{throw Error('不得读取')}}),{name:'AbortError'});
 await assert.rejects(readSourceText(path,{base,timeout:5,fetcher:(_url,{signal})=>new Promise((_r,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))}),/超时/);
});

test('异步剪贴板在手势阶段立即调用，取消后不写入旧文本',async()=>{
 let resolve,invoked=false,stored='';
 const controller=new AbortController();
 const prepared=new Promise(r=>resolve=r);
 class Item{constructor(data){this.data=data;}}
 const clipboard={async write(items){invoked=true;stored=await (await items[0].data['text/plain']).text();}};
 const operation=writePreparedClipboard(prepared,{signal:controller.signal,clipboard,Item});
 assert.equal(invoked,true);
 resolve('当前资产');
 await operation;
 assert.equal(stored,'当前资产');
 const stale=new AbortController();
 let finish;
 const pending=writePreparedClipboard(new Promise(r=>finish=r),{signal:stale.signal,clipboard,Item});
 stale.abort();finish('旧资产');
 await assert.rejects(pending,{name:'AbortError'});
 assert.equal(stored,'当前资产');
});

test('文件大小检查覆盖响应头、分块字节和无流回退，超限后停止读取',async()=>{
 const path='demos/example/index.html',base='https://example.test/UI-Vault/';
 const data=new TextEncoder().encode('中文');
 const cancelled=[];
 function response(header){
  const stream=new ReadableStream({
   start(controller){
    controller.enqueue(data.slice(0,2));
    controller.enqueue(data.slice(2));
   },
   cancel(){cancelled.push(header);}
  });
  return new Response(stream,header?{headers:{'content-length':'6'}}:{});
 }
 for(const header of [true,false]){
  await assert.rejects(readSourceText(path,{base,max:5,fetcher:async()=>response(header)}),{code:'file-too-large'});
 }
 assert.deepEqual(cancelled,[true,false]);
 const fetcher=async()=>({ok:true,text:async()=>'中文'});
 await assert.rejects(readSourceText(path,{base,max:5,fetcher}),{code:'file-too-large'});
 assert.equal(await readSourceText(path,{base,max:6,fetcher}),'中文');
});

test('等待响应体期间取消会终止分块读取，不返回已收到的半份文件',async()=>{
 const path='demos/example/index.html',base='https://example.test/UI-Vault/';
 const controller=new AbortController(),started=Promise.withResolvers();
 let cancelled=false;
 const body=new ReadableStream({
  start(stream){stream.enqueue(new TextEncoder().encode('已收到的片段'));},
  pull(){started.resolve();},
  cancel(){cancelled=true;}
 });
 const task=readSourceText(path,{base,signal:controller.signal,fetcher:async()=>new Response(body)});
 await started.promise;
 controller.abort();
 await assert.rejects(task,{name:'AbortError'});
 assert.equal(cancelled,true);
 assert.equal(body.locked,false);
});

test('纯文本剪贴板回退只写入未取消的当前结果',async()=>{
 const current=Promise.withResolvers(),stale=Promise.withResolvers(),writes=[];
 const clipboard={writeText:async text=>{writes.push(text);}};
 const controller=new AbortController();
 const old=writePreparedClipboard(stale.promise,{Item:null,clipboard,signal:controller.signal});
 controller.abort();
 const next=writePreparedClipboard(current.promise,{Item:null,clipboard});
 current.resolve('当前版本');
 await next;
 stale.resolve('旧版本');
 await assert.rejects(old,{name:'AbortError'});
 assert.deepEqual(writes,['当前版本']);
});

test('W26 源码树切换中止慢请求，复制下载只使用当前文件，已读内容跨页签复用',async t=>{
  const files=['demos/example/first.js','demos/example/second.css'];
  const item=exampleAsset('example',{copyable:false,sourceFiles:files.map(path=>({path}))});
  const late=Promise.withResolvers(),retry=Promise.withResolvers();
  const firstReads=[late.promise,retry.promise];
  const css='.next { color: red; }';
  const {get,all,click,requests,watchPreview}=await mountLibrary(t,{items:[item],
    fetchFile:({path})=>path.endsWith('/first.js')?firstReads.shift():new Response(css)});
  const checkPreview=watchPreview();
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  const downloads=captureDownloads(t);
  await click('#preview-info');
  assert.equal(requests.length,0,'仅登记浏览的源码不能自动附给 AI');
  await click('#tab-source');
  const tree=get('#dialog-source details.source-file-browser');
  assert.equal(get('.source-tree-current').textContent,'first.js');
  const upstream='https://github.com/weepwood/UI-Vault/blob/main/';
  assert.equal(get('#source-repo').href,upstream+files[0]);
  assert.equal(get('#source-copy').disabled,true);
  assert.equal(get('#source-download').disabled,true);
  assert.equal(requests.length,1);
  assert.equal(requests[0].signal.aborted,false);
  await click('.source-file-browser summary');
  assert.ok(tree.open);
  await click('.source-file-browser li:nth-child(2) button');
  assert.ok(requests[0].signal.aborted);
  assert.deepEqual(requests.map(r=>r.path),files.map(p=>'/UI-Vault/'+p));
  assert.deepEqual(all('.source-file-browser button').map(o=>o.getAttribute('aria-pressed')),['false','true']);
  await act(async()=>late.resolve(new Response('旧文件')));
  assert.equal(get('.source-tree-current').textContent,'second.css');
  assert.equal(get('#source-repo').href,upstream+files[1]);
  assert.equal(get('#source-code').textContent,css);
  assert.equal(get('#source-copy').disabled,false);
  assert.equal(get('#source-download').disabled,false);
  await click('#source-copy');
  assert.equal(get('#toast').textContent,'项目源码已复制');
  await click('#source-download');
  assert.equal(get('#toast').textContent,'已下载 second.css');
  assert.deepEqual(copy.mock.calls.map(c=>c.arguments[0]),[css]);
  assert.equal(downloads.length,1);
  assert.equal(downloads[0].name,'second.css');
  assert.equal(await downloads[0].blob.text(),css);
  await click('#tab-overview');
  await click('#tab-source');
  assert.equal(requests.length,2);
  assert.equal(get('#source-code').textContent,css);
  // 从已读文件切到待读文件，不能沿用上次可复制、可下载的状态。
  if(!tree.open)await click('.source-file-browser summary');
  await click('.source-file-browser li:first-child button');
  assert.equal(get('.source-tree-current').textContent,'first.js');
  assert.equal(get('#source-code').textContent,'正在加载本地源码…');
  assert.ok(get('#source-copy').disabled&&get('#source-download').disabled);
  await act(async()=>retry.resolve(new Response('新版 JS')));
  assert.equal(get('#source-code').textContent,'新版 JS');
  assert.equal(requests[2].path,'/UI-Vault/'+files[0]);
  await click('#source-copy');
  assert.deepEqual(copy.mock.calls.map(c=>c.arguments[0]),[css,'新版 JS']);
  await click('#dialog-close');
  checkPreview();
});

test('W27 独立 ZIP、外部整仓和无登记项目的交付入口隔离，不读取未授权源码',async t=>{
  const local=exampleAsset('local',{copyable:false});
  const remote=exampleAsset('remote',{source:'external',url:'https://github.com/example/demo',
    sourceUrl:'https://github.com/example/demo/blob/main/index.html'});
  const bundle=exampleAsset('bundle',{copyable:false,bundleFiles:['demos/bundle/index.html']});
  const {window,get,find,click,requests}=await mountLibrary(t,{items:[local,remote,bundle]});
  const messages={};
  for(const item of [local,remote,bundle]){
    await click('[data-open="'+item.id+'"]');
    await click('#preview-info');
    assert.equal(find('#project-info [data-copy]'),null);
    await click('#tab-source');
    assert.ok(get('#source-copy').disabled&&get('#source-download').disabled);
    assert.equal(get('#tab-source').getAttribute('aria-selected'),'true');
    assert.equal(get('#dialog-source').hidden,false);
    messages[item.id]={status:get('#source-status').textContent,text:get('#source-code').textContent};
    assert.equal(find('#dialog-source .source-file-label, #dialog-source .source-file-browser'),null);
    assert.equal(find('#source-bundle')?.getAttribute('download'),item===bundle?'bundle.zip':undefined);
    if(item===bundle)assert.equal(get('#source-bundle').href,window.location.origin+'/UI-Vault/downloads/bundle.zip');
    assert.equal(find('#source-repo-archive')?.href,item===remote?'https://api.github.com/repos/example/demo/zipball':undefined);
    assert.equal(get('#source-repo').href,item===remote?remote.sourceUrl:'https://github.com/weepwood/UI-Vault/blob/main/'+item.code);
    const note=item===remote?/仓库 ZIP 包含完整项目/:item===bundle?/独立演示 ZIP/:/源码供参考/;
    assert.match(get('#dialog-source .source-delivery-note').textContent,note);
    assert.deepEqual(requests,[],item.id);
    await click('#dialog-close');
  }
  assert.deepEqual(requests,[]);
  const unregistered={status:'尚未登记可下载文件',text:'此多文件项目尚未登记可直接查看的源码文件，请在 GitHub 查看完整实现。'};
  assert.deepEqual(messages,{
    local:unregistered,
    remote:{status:'外部项目 · 不复制第三方源代码',text:'此项目的源代码保存在原始仓库中，请通过 GitHub 源码链接查看。'},
    bundle:unregistered
  });
});

test('W36 工作台登记的共享源码按资产 ID 放行，换成普通资产时不请求同一路径',async t=>{
  const path='src/components/SearchField.jsx';
  const items=['workbench-components','ordinary'].map(id=>exampleAsset(id,{sourceFiles:[{path}]}));
  const {get,click,requests}=await mountLibrary(t,{items,fetchFile:()=>new Response('共享搜索组件')});
  await click('#preview-info');
  // 该资产的 AI 说明会读取复用文档和示例文件，只统计随后打开源码页的请求。
  const before=requests.length;
  await click('#tab-source');
  assert.deepEqual(requests.slice(before).map(r=>r.path),['/UI-Vault/'+path]);
  assert.equal(get('#source-code').textContent,'共享搜索组件');
  assert.equal(get('#source-copy').disabled,false);
  await click('#dialog-close');
  await click('[data-open="ordinary"]');
  await click('#preview-info');
  await click('#tab-source');
  assert.doesNotMatch(get('#source-code').textContent,/共享搜索组件/);
  assert.ok(get('#source-copy').disabled&&get('#source-download').disabled);
  assert.equal(requests.length,before+1);
});

test('W37 浏览器下载失败后保留当前源码和上游入口，重试无需重新读取或导航',async t=>{
  const item=exampleAsset('example',{sourceFiles:[{path:'demos/example/main.js'}]});
  const {get,click,requests,watchPreview}=await mountLibrary(t,{items:[item],fetchFile:()=>new Response('示例脚本')});
  const checkPreview=watchPreview();
  await click('#preview-info');
  await click('#tab-source');
  const failure=t.mock.method(URL,'createObjectURL',()=>{throw Error('无法生成下载地址');});
  await click('#source-download');
  assert.equal(failure.mock.callCount(),1);
  assert.equal(get('#toast').textContent,'下载失败，请通过 GitHub 查看并保存文件');
  assert.equal(get('#source-code').textContent,'示例脚本');
  assert.equal(get('#source-repo').href,'https://github.com/weepwood/UI-Vault/blob/main/demos/example/main.js');
  failure.mock.restore();
  const downloads=captureDownloads(t);
  await click('#source-download');
  assert.equal(downloads.length,1);
  assert.equal(downloads[0].name,'main.js');
  assert.equal(await downloads[0].blob.text(),'示例脚本');
  assert.equal(get('#toast').textContent,'已下载 main.js');
  assert.deepEqual(requests.map(r=>r.path),['/UI-Vault/demos/example/main.js']);
  checkPreview();
});
