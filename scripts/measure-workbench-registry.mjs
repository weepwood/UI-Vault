// Local, repeatable diagnostic; timings are evidence, not release thresholds.
import {createServer} from 'node:http';
import {readFile,realpath,stat,writeFile} from 'node:fs/promises';
import {resolve,join,sep,extname} from 'node:path';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {filterAssets,catalogFacetOptions} from '../assets/core/catalog.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
const root=await realpath('.'),dist=await realpath('dist'),data=await realpath(process.env.UI_VAULT_DATA);
const name=process.env.UI_VAULT_PERF_NAME;
if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||'')||root===data||data.startsWith(root+sep)||root.startsWith(data+sep))throw Error('独立证据路径必填');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const assets=decodeAssetManifest(JSON.parse(await readFile(join(dist,'content/assets.json'),'utf8')));
const categories=JSON.parse(await readFile(join(dist,'content/categories.json'),'utf8'));
const labels=Object.fromEntries(categories.map(c=>[c.id,c.label]));
const queries=['glass','button','渐变','react dialog','workspace','unknown-zz'];
const time=fn=>{const start=performance.now();const value=fn();return {ms:performance.now()-start,value};};
const search=[];
for(const query of queries){
 const samples=[];let ids=[];
 for(let i=0;i<12;i++){const r=time(()=>filterAssets(assets,{query,labels}));ids=r.value.map(a=>a.id);if(i>=2)samples.push(r.ms);}
 samples.sort((a,b)=>a-b);search.push({query,medianMs:samples[5],maxMs:samples.at(-1),count:ids.length,resultDigest:createHash('sha256').update(JSON.stringify(ids)).digest('hex')});
}
const facets=time(()=>catalogFacetOptions(assets,{}));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://localhost'),p=await realpath(resolve(dist,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname)));if(!p.startsWith(dist+sep)||!(await stat(p)).isFile())throw Error('path');res.setHeader('Content-Type',types[extname(p)]||'application/octet-stream');res.end(await readFile(p));}catch{res.statusCode=404;res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/';
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const cdp=await ctx.newCDPSession(page);await cdp.send('Performance.enable');
 const heap=async()=>{await cdp.send('HeapProfiler.collectGarbage');const r=await cdp.send('Performance.getMetrics');return Object.fromEntries(r.metrics.filter(m=>['JSHeapUsedSize','Nodes','JSEventListeners','Documents'].includes(m.name)).map(m=>[m.name,m.value]));};
 const t=performance.now();await page.goto(base+'?asset=ui-foundation-kit',{waitUntil:'domcontentloaded'});await expect(page.locator('#preview-info')).toBeEnabled();const readyMs=performance.now()-t;
 const entry=await page.evaluate('performance.getEntriesByType("navigation")[0].toJSON()');
 await page.locator('#preview-info').click();await page.locator('#tab-source').click();
 const button=page.getByRole('button',{name:'浏览 Foundation Registry',exact:true});if(!(await button.isVisible()))await page.getByRole('button',{name:'交付与阅读工具'}).click();
 const r=performance.now();await button.click();const select=page.getByLabel('选择 Registry 模块',{exact:true});await expect(select.locator('option')).toHaveCount(18);const registryMs=performance.now()-r;
 const preview=page.getByRole('region',{name:'Registry 实际组件预览'});const cycles=[];await select.selectOption('foundation-react-gradient-editor');await expect(preview.getByRole('slider',{name:'第一中色标'})).toBeVisible();const before=await heap();
 for(let i=0;i<12;i++){const a=performance.now();await select.selectOption('foundation-react-spring-disclosure');await expect(preview.locator('.ui-spring-fold')).toHaveAttribute('data-motion-state','idle');await preview.getByRole('button',{name:'进度面板'}).click();await select.selectOption('foundation-react-gradient-editor');await expect(preview.getByRole('slider',{name:'第一中色标'})).toBeVisible();cycles.push(performance.now()-a);}
 const after=await heap();
 const assetSwitches=[];
 await page.locator('#dialog-close').click();
 for(const id of ['aurora-field','editor-shell','ui-foundation-kit']){
  const item=assets.find(asset=>asset.id===id);if(!item)throw Error('缺少基准资产 '+id);
  await page.locator('#preview-search').click();
  const searchInput=page.locator('#compact-search-input'),start=performance.now();
  await searchInput.fill(item.title);
  const result=page.getByRole('option').filter({has:page.locator('.command-palette-item-label').getByText(item.title,{exact:true})}).first();
  await expect(result).toBeVisible();const searchMs=performance.now()-start;
  const selectStart=performance.now();await result.click();
  await expect(page.locator('#preview-title').first()).toHaveText(item.title);
  await expect(page.locator('#preview-stage iframe[data-preview-frame="local"]')).toHaveAttribute('data-preview-url',new RegExp(item.preview.replaceAll('.','[.]')+'(?:[?#]|$)'));
  assetSwitches.push({id,searchMs,switchMs:performance.now()-selectStart});
 }
 if(errors.length)throw Error(errors.join('\n'));
 const report={sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),assetCount:assets.length,search,facetMs:facets.ms,readyMs,registryMs,domContentLoadedMs:entry.domContentLoadedEventEnd,cyclesMs:cycles,before,after,assetSwitches,errors,scope:'本机无外网；单次浏览器、循环组件切换与动画中断；GC 后指标不是长期泄漏认证',bundleSha256:createHash('sha256').update(await readFile(join(dist,'assets/react-workbench.js'))).digest('hex')};
 await writeFile(join(data,'reuse-trial',name+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));await ctx.close();
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
