// Real site clipboard -> independent React host, with no source reads from the repository for the host.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,writeFile,realpath,stat} from 'node:fs/promises';
import {resolve,join,sep,extname,dirname} from 'node:path';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
const root=resolve('.'),data=await realpath(process.env.UI_VAULT_DATA);
assert.ok(root!==data&&!root.startsWith(data+sep)&&!data.startsWith(root+sep));
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('独立目录不得处于 Git 内');}catch(e){if(e.status!==128)throw e;}
const out=await mkdtemp(join(data,'reuse-trial','ai-first-')),host=join(out,'host');await mkdir(host);
const dist=await realpath(join(root,'dist'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.md':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),isHost=url.pathname.startsWith('/host/'),dir=isHost?host:dist;
  const p=isHost?url.pathname.slice(5):url.pathname;
  const path=await realpath(resolve(dir,'.'+decodeURIComponent(p==='/'?'/index.html':p)));
  if(!path.startsWith(dir+sep)||!(await stat(path)).isFile())throw Error('path');
  res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');res.end(await readFile(path));
 }catch{res.statusCode=404;res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/';
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
let browser;const results=[];
function extract(text,path){
 const marker='## 参考文件：'+path+'\n\n',i=text.indexOf(marker);assert.ok(i>=0,'缺少 '+path);
 const rest=text.slice(i+marker.length),line=rest.slice(0,rest.indexOf('\n')),fence=line.match(/^`{3,}/)?.[0];
 assert.ok(fence);const end=rest.indexOf('\n'+fence+'\n');assert.ok(end>=0);return rest.slice(line.length+1,end);
}
async function copy(page,id,variant='original'){
 await page.evaluate(()=>navigator.clipboard.writeText('sentinel'));
 await page.locator('#preview-ai-copy').click();
 await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toContain('- ID：'+id);
 const value=await page.evaluate(()=>navigator.clipboard.readText());assert.ok(value.includes('- 版本：'+variant));return value;
}
try{
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write'],acceptDownloads:true});
  await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>requests.push(r.url()));
  await page.goto(base+'?asset=workbench-components');
  await expect(page.locator('#preview-ai-copy')).toBeEnabled();
  const frame=page.locator('#preview-stage iframe');await expect(frame).toHaveCount(1);const original=await frame.elementHandle();
  const copied=await copy(page,'workbench-components');
  assert.ok(copied.includes('## 参考文件：src/components/SearchField.jsx'));
  await expect(page.locator('#preview-ai-copy')).toBeEnabled();
  assert.ok(!requests.some(u=>u.endsWith('knowledge-index.json')||u.includes('/registry/')),'默认复制不得请求工程索引');
  const geometry=await page.locator('#preview-ai-copy').boundingBox();assert.ok(geometry.x>=0&&geometry.x+geometry.width<=width+1,JSON.stringify(geometry));
  await page.screenshot({path:join(out,'library-'+width+'.png')});
  await page.locator('#preview-info').click();await page.locator('#tab-ai').click();
  await expect(page.getByRole('button',{name:'仅复制提示词',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'仅复制提示词',exact:true}).click();
  const prompt=await page.evaluate(()=>navigator.clipboard.readText());assert.ok(prompt.includes('# PROMPT.md'));assert.ok(!prompt.includes('## 参考文件：src/components/SearchField.jsx'));
  const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'PROMPT.md',exact:true}).click();const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'PROMPT.md');assert.equal(await readFile(await download.path(),'utf8'),prompt);
  await page.screenshot({path:join(out,'prompt-'+width+'.png')});
  await page.locator('#tab-source').click();
  const advanced=page.getByRole('button',{name:'高级交付与阅读工具'});await expect(advanced).toBeVisible();
  await expect(page.locator('#source-reuse-manifest')).not.toBeVisible();
  await expect(page.locator('#source-copy')).toBeEnabled();
  await page.locator('#source-copy').click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),extract(copied,'demos/components/workbench-system/index.html'));
  await advanced.click();await expect(page.getByRole('button',{name:'收起高级工具'})).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.locator('#project-dialog')).not.toBeVisible();
  assert.ok(await original.evaluate((el)=>el===globalThis.document.querySelector('#preview-stage iframe')),'复制和查看资料不得重建 iframe');
  if(width===1440){
   await writeFile(join(out,'AI-CONTEXT.md'),copied);await writeFile(join(out,'PROMPT.md'),prompt);
   for(const path of ['src/components/SearchField.jsx','src/components/WorkbenchSelect.jsx','src/components/Icon.jsx','assets/core/dropdown.js','assets/ui/controls.css','assets/ui/dropdown.css','assets/icons/lucide.svg','demos/components/workbench-system/reuse-theme.css']){
    const contents=extract(copied,path);assert.equal(contents,await readFile(join(dist,path),'utf8'));await mkdir(dirname(join(host,path)),{recursive:true});await writeFile(join(host,path),contents);
   }
   await writeFile(join(host,'index.html'),'<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>独立资料检索</title><link rel="stylesheet" href="main.css"><style>body{margin:0;font:14px system-ui}main{max-width:560px;margin:24px auto;padding:16px;box-sizing:border-box}section{padding:16px;display:grid;gap:12px}h1{font-size:22px}#outside{padding:12px}</style><div id="app"></div><p id="outside">宿主独立内容</p><script src="main.js"></script></html>');
   await writeFile(join(host,'main.jsx'),"import React,{useState} from 'react';import {createRoot} from 'react-dom/client';import {SearchField} from './src/components/SearchField.jsx';import {WorkbenchSelect} from './src/components/WorkbenchSelect.jsx';import './assets/ui/controls.css';import './assets/ui/dropdown.css';import './demos/components/workbench-system/reuse-theme.css';function App(){const [q,S]=useState(''),[v,V]=useState('comfortable'),[dark,D]=useState(false);return <main><h1>独立资料检索</h1><button onClick={()=>D(!dark)}>切换主题</button><section className='wb-reuse-theme' data-theme={dark?'dark':'light'}><SearchField label='检索资料' value={q} onChange={S}/><WorkbenchSelect label='显示密度' value={v} onChange={V} options={[{value:'comfortable',label:'舒适'},{value:'compact',label:'紧凑'}]}/><output id='state'>{q||'全部资料'} / {v}</output></section></main>}createRoot(document.querySelector('#app')).render(<App/>);");
   await build({entryPoints:[join(host,'main.jsx')],bundle:true,format:'iife',jsx:'automatic',outfile:join(host,'main.js'),nodePaths:[join(root,'node_modules')],logLevel:'silent'});
  }
  await page.goto(base+'?asset=website-style-bauhaus&variant=landfolio-bauhaus');
  const variant=await copy(page,'website-style-bauhaus','landfolio-bauhaus');assert.ok(variant.includes('## 参考文件：demos/experiments/landfolio/designs/bauhaus.md'));assert.ok(!variant.includes('## 参考文件：demos/experiments/website-designs/examples/Bauhaus.html'));
  const button=await page.locator('#preview-ai-copy').boundingBox();assert.ok(button.x>=0&&button.x+button.width<=width+1,JSON.stringify(button));
  await page.screenshot({path:join(out,'variant-'+width+'.png')});
  await page.goto(base+'?asset=aesthetic-frontend-skills');
  const external=await copy(page,'aesthetic-frontend-skills');assert.ok(external.includes('https://github.com/weepwood/aesthetic-frontend-skills'));assert.ok(!external.includes('## 参考文件：'));
  if(width===1440){
   await page.goto(base+'?view=operations');await expect(page.locator('#operations-title')).toBeVisible();
   await page.locator('#settings-open').click();await page.getByRole('button',{name:'关于',exact:true}).click();
   await page.locator('#operations-open').click();await expect(page.locator('#operations-title')).toBeVisible();
  }
  await page.goto(base+'host/');const search=page.getByRole('searchbox',{name:'检索资料'});await search.fill('色彩');await expect(page.locator('#state')).toContainText('色彩');
  await search.press('Escape');await expect(search).toHaveValue('');await search.fill('材质');await page.getByRole('button',{name:'清除搜索内容'}).click();await expect(search).toBeFocused();await expect(search).toHaveValue('');
  await page.getByRole('button',{name:'显示密度'}).click();await page.getByRole('option',{name:'紧凑'}).click();await expect(page.locator('#state')).toContainText('compact');
  await page.getByRole('button',{name:'切换主题'}).click();await expect(page.locator('.wb-reuse-theme')).toHaveAttribute('data-theme','dark');
  const overflow=await page.evaluate(()=>globalThis.document.documentElement.scrollWidth>globalThis.innerWidth);assert.equal(overflow,false);
  await page.screenshot({path:join(out,'host-'+width+'.png')});assert.deepEqual(errors,[]);
  results.push({width,copiedBytes:Buffer.byteLength(copied),promptBytes:Buffer.byteLength(prompt),variantBytes:Buffer.byteLength(variant),host:'passed',errors});await ctx.close();
 }
 await writeFile(join(out,'result.json'),JSON.stringify({status:'passed',browser:browser.version(),results},null,2)+'\n');console.log(JSON.stringify({out,results}));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
