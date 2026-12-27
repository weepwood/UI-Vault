import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act} from 'react';
import {encodeAssetIndex,detailShardOf,detailShardPath,DETAIL_SHARD_FORMAT} from '../../assets/core/catalog-manifest.js';
import {fire,setupReactDom} from './react-harness.mjs';

// 使用真实壳层、React 根和 Portals。只提供合成清单，禁止加载 iframe 页面。
const shell=readFileSync(new URL('../../index.html',import.meta.url),'utf8').split('<body>')[1].split('</body>')[0];

// 绕过 React 在输入框实例上安装的值跟踪器，按输入事件更新受控组件。
export function enterText(input,value){
  const {HTMLInputElement}=input.ownerDocument.defaultView;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);
  fire(input,'input');
  fire(input,'keyup');
}

// 与工作台同源的模块 Promise。只有触发具体入口后才等待对应模块，不猜测磁盘或事件循环时间。
const panelImports={
  '#preview-info':'loadProjectDialog',
  '#code-tab':'loadSourcePanel',
  '.motion-source':'loadProjectDialog',
  '#preview-search':'loadSearchPanel',
  '#settings-open':'loadSettingsPanel',
  '#preview-parameters':'loadParameterDock',
  '#preview-ai-copy':'loadAIContext',
  '#source-ai-copy':'loadAIContext'
};
export async function panelAction(selector,action){
  await act(async()=>{
    action();
    if(Object.hasOwn(panelImports,selector)){
      const modules=await import('../../src/panelModules.js');
      await modules[panelImports[selector]]();
    }
  });
}

export async function mountCatalog(t,route,fetcher){
  setupReactDom();
  const {window,document,history,location}=globalThis;
  const previousURL=location.href,previousState=history.state;
  const settings=window.happyDOM.settings;
  const motion=settings.device.prefersReducedMotion,iframeLoading=settings.enableIframePageLoading;
  const html=document.documentElement;
  const attributes=Array.from(html.attributes,a=>[a.name,a.value]);
  // Node 可能提供只读的 navigator 或惰性 Storage 访问器。保留描述符，不读取宿主存储。
  const previous=[];
  function provide(target,properties){
    for(const [key,value] of Object.entries(properties)){
      previous.push([target,key,Object.getOwnPropertyDescriptor(target,key)]);
      Object.defineProperty(target,key,{value,configurable:true,writable:true});
    }
  }
  let unmount;
  function dispose(){
    if(!unmount)return;
    act(unmount);
    unmount=null;
  }
  t.after(()=>{
    try{
      dispose();
    }finally{
      document.body.replaceChildren();
      history.replaceState(previousState,'',previousURL);
      settings.device.prefersReducedMotion=motion;
      settings.enableIframePageLoading=iframeLoading;
      for(const attr of Array.from(html.attributes))html.removeAttribute(attr.name);
      for(const [name,value] of attributes)html.setAttribute(name,value);
      for(const [target,key,descriptor] of previous){
        if(descriptor)Object.defineProperty(target,key,descriptor);
        else delete target[key];
      }
    }
  });
  // 同一文件复用 window，每次挂载单独提供存储，连同视口和最近搜索一起隔离。
  const stores={localStorage:new window.Storage(),sessionStorage:new window.Storage()};
  provide(window,stores);
  provide(globalThis,{
    ...stores,navigator:window.navigator,MutationObserver:window.MutationObserver,
    matchMedia:window.matchMedia.bind(window),getComputedStyle:window.getComputedStyle.bind(window)
  });
  settings.device.prefersReducedMotion='reduce';
  settings.enableIframePageLoading=false;
  history.replaceState(null,'',route);
  document.body.innerHTML=shell;
  // 路由在模块初始化时绑定 window，必须在 setupReactDom 之后导入。
  const {mountWorkbench}=await import('../../src/react-workbench.jsx');
  const reload=t.mock.method(window.location,'reload',()=>{});
  t.after(()=>assert.equal(reload.mock.callCount(),0,'工作台操作不应刷新整页'));
  t.mock.method(globalThis,'fetch',async(url,{signal}={})=>{
    const request=new URL(url,document.baseURI);
    const path=request.pathname.split('/').at(-1);
    if(request.href===new URL('content/preview-health.json',document.baseURI).href)return Response.json({});
    return fetcher(path,signal,request);
  });
  await act(async()=>{unmount=mountWorkbench();});
  const find=selector=>document.querySelector(selector);
  const root=find('#react-workbench-root');
  assert.ok(root);
  function checkContext(expectedRoute=route){
    assert.equal(location.pathname+location.search,expectedRoute);
    assert.equal(find('#settings-view').hidden,!expectedRoute.includes('view=settings'));
    assert.equal(find('#react-workbench-root'),root);
    assert.equal(reload.mock.callCount(),0);
  }
  return {find,checkContext,dispose};
}

// 每次生成独立数据。两个不同来源的本地示例可验证分组、筛选及预览切换。
export function exampleAsset(id,fields={}){
  const preview='demos/'+id+'/index.html';
  return {id,title:id,description:'交互测试',source:'local',type:'component',projectId:'demo',
    ...(fields.source==='external'?{}:{preview,code:preview}),technologies:['HTML'],tags:[],created:'2026-01-01',...fields};
}

export async function mountLibrary(t,{
  items=[exampleAsset('alpha',{tags:['按钮'],copyable:true}),exampleAsset('beta',{projectId:'lab',tags:['卡片'],created:'2026-01-02'})],
  categories=[{id:'component',label:'界面组件'}],
  fetchFile=()=>new Response('示例正文')
}={}){
  const route='/UI-Vault/?asset='+items[0].id;
  const catalog={
    'assets.index.json':encodeAssetIndex(items),
    'assets.json':items,
    'categories.json':categories,
    'projects.json':[{id:'demo',name:'组件库'},{id:'lab',name:'实验室'}]
  };
  for(const {id,description,reuseNotes,tuningPoints} of items){
    const bucket=detailShardOf(id);
    const name=detailShardPath(bucket).slice('content/'.length);
    const shard=catalog[name]??={format:DETAIL_SHARD_FORMAT,bucket,assets:{}};
    shard.assets[id]={description,reuseNotes,tuningPoints};
  }
  const requests=[];
  const mounted=await mountCatalog(t,route,(name,signal,url)=>{
    const local=url.origin===globalThis.location.origin;
    if(local&&Object.hasOwn(catalog,name)&&url.pathname==='/UI-Vault/content/'+name)return Response.json(catalog[name]);
    const request={path:local?url.pathname:url.href,signal};
    requests.push(request);
    return fetchFile(request);
  });
  const {window,document}=globalThis;
  const get=selector=>{
    const node=mounted.find(selector);
    assert.ok(node,'缺少 '+selector);
    return node;
  };
  const all=selector=>Array.from(document.querySelectorAll(selector));
  // happy-dom 的程序化点击能穿过隐藏或 inert 的祖先。先核对 DOM 中明确的可操作条件。
  function control(selector){
    const node=get(selector);
    assert.ok(!node.disabled&&!node.closest('[hidden],[inert],[aria-disabled="true"]'),'不可操作的控件 '+selector);
    return node;
  }
  const click=selector=>panelAction(selector,()=>control(selector).click());
  function select(selector,value){
    const node=control(selector);
    assert.ok([...node.options].some(option=>option.value===value&&!option.disabled),'无可用选项 '+value);
    node.value=value;
    fire(node,'change');
  }
  const ids=()=>all('#gallery [data-open]').map(row=>row.dataset.open);
  assert.equal(get('#preview-title').textContent,items[0].title);
  // 禁用 iframe 页面加载时没有子窗口，只记录宿主发出的导航请求。
  const navigations=[],children=new WeakMap();
  t.mock.getter(window.HTMLIFrameElement.prototype,'contentWindow',function(){
    if(!children.has(this))children.set(this,{location:{replace:url=>navigations.push(url)},postMessage:()=>{}});
    return children.get(this);
  });
  // 验证同一预览的操作既不重建节点，也不写回相同 src 或重复导航。
  function watchPreview(){
    const frame=get('#preview-stage iframe'),src=frame.src,before=navigations.length;
    const writes=[];
    const observer=new window.MutationObserver(records=>writes.push(...records));
    observer.observe(frame,{attributes:true,attributeFilter:['src']});
    t.after(()=>observer.disconnect());
    return ()=>{
      assert.ok(get('#preview-stage iframe')===frame,'应保留预览节点');
      assert.equal(frame.src,src);
      assert.equal(frame.dataset.previewUrl,src);
      assert.equal(writes.length+observer.takeRecords().length,0,'不应重写 iframe.src');
      assert.equal(navigations.length,before,'不应重复导航');
    };
  }
  return {...mounted,window,document,get,all,click,select,ids,requests,navigations,watchPreview};
}

// 仅在浏览器下载边界截获文件，不保存至磁盘。
export function captureDownloads(t){
  const downloads=[],blobs=new Map();
  t.mock.method(URL,'createObjectURL',blob=>{
    const url='blob:fixture-'+blobs.size;
    blobs.set(url,blob);
    return url;
  });
  t.mock.method(globalThis.window.HTMLAnchorElement.prototype,'click',function(){
    downloads.push({name:this.download,blob:blobs.get(this.href)});
  });
  return downloads;
}
