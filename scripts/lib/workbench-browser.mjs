/* global window, document, requestAnimationFrame, location */
// 仅供 measure-workbench.mjs 显式启用。Playwright 的响应夹具不监听端口，也不访问外网。
import {createRequire} from 'node:module';
import {resolve,extname} from 'node:path';
import {distribution,origin,pinyinPath} from './workbench-baseline.mjs';

export const browserSettings={viewport:{width:1440,height:900},locale:'zh-CN',reducedMotion:'reduce',offline:true};
export const browserSampling={coldContexts:3,warmup:1,rounds:5};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};

export function fixturePath(url,allowed){
  const target=new URL(url);
  if(target.origin+'/'!==origin)return null;
  const path=target.pathname.slice(1)||'index.html';
  return allowed.has(path)||/^assets\/fonts\/[\w-]+\.woff2$/.test(path)?path:null;
}

// Playwright 1.55 的 serviceWorkers: 'block' 会在沙箱子帧读取 navigator.serviceWorker 并触发
// SecurityError。改在每个新文档的原型上阻止注册，保持 iframe 的不透明来源与页面异常记录。
export function blockServiceWorkers(){
  const container=globalThis.ServiceWorkerContainer;
  if(container)Object.defineProperty(container.prototype,'register',{value:async()=>undefined,writable:false,configurable:false});
}

// 在导航前注册。起点来自页面内捕获的真实事件，终点为目标结果已布局的首个 rAF。
// Playwright 的选择器等待、进程间通信和操作前的自动等待均不计入耗时。
export function installObservers(){
  if(window!==window.top)return;
  const probe=window.__vaultMeasure={loads:0};
  const frame=()=>document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
  const visible=el=>el&&el.getClientRects().length&&el.getBoundingClientRect().height>0;
  function onFrame(ready,done){
    function check(){
      if(ready())done(performance.now());
      else requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  }
  onFrame(()=>visible(document.querySelector('#gallery .project-row[data-open]')),time=>{probe.firstRowMs=time;});
  document.addEventListener('load',e=>{if(e.target===frame())probe.loads++;},true);
  document.addEventListener('input',event=>{
    const task=probe.query;
    if(!task||event.target.id!=='compact-search-input'||event.target.value!==task.query)return;
    const start=performance.now();
    onFrame(()=>{
      if(document.querySelector('#compact-search-input[aria-busy="true"], #compact-search-dialog .command-palette-retry'))return false;
      const first=document.querySelector('[data-command-index="0"]');
      return task.firstId?first?.dataset.commandId===task.firstId&&visible(first):
        !first&&visible(document.querySelector('.command-palette-empty strong'));
    },time=>{task.elapsed=time-start;});
  },true);
  document.addEventListener('click',event=>{
    const task=probe.switchTo;
    if(!task||event.target.closest('[data-command-id]')?.dataset.commandId!==task.id)return;
    const start=performance.now();
    onFrame(()=>new URL(location.href).searchParams.get('asset')===task.id&&
      document.querySelector('#preview-title')?.textContent===task.title&&
      frame()?.dataset.previewUrl===new URL(task.preview,document.baseURI).href,
    time=>{task.elapsed=time-start;task.sameNode=frame()===probe.frame;});
  },true);
}

async function searchTimings(page,probes,pinyinProbe,beginFullText){
  const input=page.locator('#compact-search-input');
  const samples=[];
  await page.locator('#preview-search').click();
  await input.waitFor();
  async function sample({query,firstId}){
    await page.evaluate(task=>{window.__vaultMeasure.query=task;},{query,firstId});
    await input.fill(query);
    await page.waitForFunction(()=>Number.isFinite(window.__vaultMeasure.query.elapsed));
    return page.evaluate(()=>{
      const result=window.__vaultMeasure.query.elapsed;
      window.__vaultMeasure.query=null;
      return result;
    });
  }
  // 首个输入只通过拼音命中，等待完整正文校验和界面更新，单独报告首次全文成本。
  beginFullText();
  const firstQueryMs=await sample(pinyinProbe);
  for(let round=-browserSampling.warmup;round<browserSampling.rounds;round++){
    for(const probe of probes){
      const ms=await sample(probe);
      if(round>=0)samples.push(ms);
    }
  }
  return {firstQueryMs,inputToRender:distribution(samples)};
}

async function frameState(page){
  return page.evaluate(()=>({
    sameNode:document.querySelector('#preview-stage iframe')===window.__vaultMeasure.frame,
    loads:window.__vaultMeasure.loads
  }));
}

async function switchAssets(page,items,output){
  const frame=page.locator('#preview-stage iframe[data-preview-frame="local"]');
  // 测量结束时搜索面板仍打开，第一项直接复用它。
  for(let i=1;i<items.length;i++){
    const {id,title,preview}=items[i];
    if(i>1)await page.locator('#preview-search').click();
    await page.locator('#compact-search-input').fill(title);
    await page.evaluate(task=>{window.__vaultMeasure.switchTo=task;},{id,title,preview});
    await page.locator('[data-command-id="'+id+'"]').click();
    await page.waitForFunction(()=>Number.isFinite(window.__vaultMeasure.switchTo.elapsed));
    const selection=await page.evaluate(()=>window.__vaultMeasure.switchTo);
    const changed=items[i-1].preview!==preview;
    const child=await (await frame.elementHandle()).contentFrame();
    await child.waitForURL(new URL(preview,origin).href,{waitUntil:'load'});
    await page.locator('#preview-ai-copy:enabled').waitFor();
    const settled=await frameState(page);
    output.push({id,previewChanged:changed,selectionToPreviewMs:selection.elapsed,
      sameNode:selection.sameNode&&settled.sameNode,loads:settled.loads});
    await page.locator('#compact-search-input').waitFor({state:'detached'});
  }
}

// 只观察目标请求，保持原 fetch 返回值和 signal。读取超时由 SourceReadError 表示，单独排除。
export function observeSourceRequest(target){
  const original=window.fetch;
  const probe=window.__vaultMeasure;
  probe.restore=()=>{window.fetch=original;};
  window.fetch=function(input,init){
    if(!probe.tracked&&String(input)===target&&init?.signal){
      probe.tracked=true;
      init.signal.addEventListener('abort',()=>{
        if(init.signal.reason?.name==='AbortError')probe.abortAt=performance.now();
      },{once:true});
    }
    return original.call(this,input,init);
  };
}

// 每个夹具独占一页或一个上下文。Playwright 1.55 的 unrouteAll 会先移除路由，
// 此时首个回调结束就可能让其他未响应的请求自动继续。先等它们及期间新来的请求完成。
export async function registerFixtureRoute(owner,pattern,handler){
  const active=new Set();
  await owner.route(pattern,async route=>{
    const done=Promise.withResolvers();
    active.add(done.promise);
    try{return await handler(route);}
    finally{
      active.delete(done.promise);
      done.resolve();
    }
  });
  return async()=>{
    while(active.size)await Promise.all(active);
    await owner.unrouteAll({behavior:'wait'});
  };
}

// 仅在最后一次试验暂扣源码响应。
export async function cancellation(page,current,previous){
  // 概览挂载 AIContextPanel，也可能读取同一份文件。先离开概览，再只观察源码标签的请求。
  await page.locator('#preview-info').click();
  await page.locator('#tab-page-info').click();
  await page.locator('#tab-page-info[aria-selected="true"]').waitFor();
  const url=new URL(current.code,origin).href;
  const gate=Promise.withResolvers();
  let held=false;
  const pause=async route=>{
    if(route.request().resourceType()!=='fetch'||held)return route.fallback();
    held=true;
    await page.evaluate(()=>{window.__vaultMeasure.held=true;});
    await gate.promise;
    // 已在页面内记录完主动取消（或超时）。结束被暂扣的请求，不再转交给离线文件路由。
    await route.abort('aborted');
  };
  const release=await registerFixtureRoute(page,url,pause);
  try{
    await page.evaluate(observeSourceRequest,url);
    await page.locator('#tab-source').click();
    await page.waitForFunction(()=>window.__vaultMeasure.tracked&&window.__vaultMeasure.held);
    await page.evaluate(()=>{
      window.__vaultMeasure.backAt=performance.now();
      window.history.back();
    });
    await page.waitForFunction(({id,title})=>new URL(location.href).searchParams.get('asset')===id&&
      document.querySelector('#preview-title')?.textContent===title,{id:previous.id,title:previous.title});
    // 独立的短观察窗口，不把读取本身的超时误算为资产切换取消。
    await page.waitForFunction(()=>window.__vaultMeasure.abortAt!==undefined,null,{timeout:3000})
      .catch(error=>{if(error.name!=='TimeoutError')throw error;});
    const elapsed=await page.evaluate(()=>{
      const {abortAt,backAt}=window.__vaultMeasure;
      return abortAt>=backAt?abortAt-backAt:null;
    });
    return {held,aborted:held&&elapsed!==null,backToAbortMs:held?elapsed:null};
  }finally{
    gate.resolve();
    // 该页只注册这个临时路由。等回调结束，再让外层关闭上下文。全程保留 context 的离线拦截。
    try{await release();}
    finally{await page.evaluate(()=>window.__vaultMeasure.restore?.());}
  }
}

async function runScenario(browser,data,row){
  const targets=data.switchIds.map(id=>data.assets.find(asset=>asset.id===id));
  const lazy=data.lazyModules();
  const allowed=new Set([...lazy,'content/assets.json',pinyinPath,...data.detailPaths,...row.transfer.files.map(f=>f.path),'favicon.svg','assets/icons/lucide.svg',
    'content/preview-health.json','assets/source-highlight-worker.js',...targets.flatMap(a=>[a.preview,a.designGuidePath])]);
  const cold=[],errors=[];
  const result=row.browser={status:'running',switches:[],errors};
  for(let pass=0;pass<browserSampling.coldContexts;pass++){
    const context=await browser.newContext(browserSettings);
    const details=[];
    let textStarted=false,fullRequests=0,interacting=false;
    let release;
    try{
      await context.addInitScript(blockServiceWorkers);
      release=await registerFixtureRoute(context,'**/*',async route=>{
        const url=route.request().url();
        const path=fixturePath(url,allowed);
        // 正常路径应先拿到当前桶，首次自由文本查询才读完整清单。回退会改变测量口径。
        if(path==='content/assets.json'){
          fullRequests++;
          if(!textStarted||fullRequests!==1)errors.push('unexpected-full-manifest');
        }
        if(!interacting&&lazy.has(path))errors.push('unexpected-startup-chunk');
        if(data.detailPaths.has(path))details.push(path);
        else if(new URL(url).pathname.startsWith('/content/assets.detail-'))errors.push('unexpected-detail');
        if(!path)return route.abort();
        let body;
        try{body=await data.read(path);}
        catch{return route.fulfill({status:404,body:''});}
        return route.fulfill({contentType:types[extname(path)]??'application/octet-stream',body});
      });
      const page=await context.newPage();
      page.on('pageerror',error=>errors.push(error.name));
      await page.addInitScript(installObservers);
      await page.goto(origin+'?asset='+targets[0].id,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>Number.isFinite(window.__vaultMeasure.firstRowMs));
      cold.push(await page.evaluate(()=>window.__vaultMeasure.firstRowMs));
      result.firstRow=distribution(cold);
      if(pass+1<browserSampling.coldContexts)continue;
      await page.waitForSelector('#preview-stage iframe[data-preview-status="loaded"]');
      await page.locator('#preview-ai-copy:enabled').waitFor();
      await page.evaluate(()=>{
        const probe=window.__vaultMeasure;
        probe.frame=document.querySelector('#preview-stage iframe');
        probe.loads=0;
      });
      await page.locator('#preview-favorite').click();
      await page.waitForSelector('#preview-favorite[aria-pressed="true"]');
      result.afterFavorite=await frameState(page);
      interacting=true;
      const timings=await searchTimings(page,row.search.queries,data.pinyinProbe,()=>{textStarted=true;});
      result.inputToRender=timings.inputToRender;
      result.firstFullText={...data.fullTextBytes,elapsedMs:timings.firstQueryMs};
      result.afterSearch=await frameState(page);
      await switchAssets(page,targets,result.switches);
      result.cancellation=await cancellation(page,targets.at(-1),targets.at(-2));
      if(details.length!==1)errors.push('detail-count');
      if(fullRequests!==1)errors.push('full-text-count');
      result.detailShards=details.length;
      result.firstFullText.requests=fullRequests;
      result.status=errors.length?'page-errors':'measured';
    }finally{
      // 先等离线夹具完成在途响应，避免冷启动首行刚出现时仍有字体或预览文件在读取。
      try{await release?.();}
      finally{await context.close();}
    }
  }
}

function failure(error){
  if(error.message.includes('Hatch WebGL domain policy'))return 'Chromium 要求 Hatch WebGL 域策略，启动失败';
  if(error.code==='MODULE_NOT_FOUND')return '未找到 Playwright，请指定 UI_VAULT_BROWSER_HOST';
  return error.message.split('\n')[0].slice(0,180);
}

export async function browserBaselines(report,inputs){
  let browser;
  try{
    const root=process.env.UI_VAULT_BROWSER_HOST;
    const require=createRequire(root?resolve(root,'package.json'):import.meta.url);
    const {chromium}=require('playwright');
    report.environment.playwright=require('playwright/package.json').version;
    browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
    report.environment.browser='Chromium '+browser.version();
    for(const [i,data] of inputs.entries()){
      const row=report.datasets[i];
      try{await runScenario(browser,data,row);}
      catch(error){row.browser={...row.browser,status:'failed',reason:failure(error)};}
    }
  }catch(error){
    for(const row of report.datasets)row.browser={status:'unavailable',reason:failure(error)};
  }finally{await browser?.close();}
}
