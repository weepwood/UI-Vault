// 本地研究实验浏览器验收；复用可信已有 Playwright，不新增项目依赖。
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdtemp,realpath} from 'node:fs/promises';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {execFileSync} from 'node:child_process';
const root=resolve('.'),data=await realpath(process.env.UI_VAULT_DATA),host=await realpath(process.env.UI_VAULT_BROWSER_HOST);
assert.ok(!data.startsWith(root+sep)&&!root.startsWith(data+sep)&&root!==data);
const out=await mkdtemp(join(data,'research/art-style-browser-'));
const require=createRequire(join(host,'package.json')),{chromium}=require('playwright');
const paths=['docs/art-style-research/lab/index.html','docs/art-style-research/lab/math.mjs','src/components/spring-motion.js','demos/experiments/design-recipe-lab/index.html','subprojects/ui-foundation-kit/dist/theme.css'];
const buffers=new Map(await Promise.all(paths.map(async p=>[p,await readFile(join(root,p))])));
const sha=b=>createHash('sha256').update(b).digest('hex');
const server=createServer((req,res)=>{const p=req.url.slice(1),body=buffers.get(p);if(!body){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':'text/javascript; charset=utf-8','Cache-Control':'no-store'}).end(body)});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
let browser;const results=[];
try{
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
 for(const [width,theme] of [[1280,'light'],[390,'dark'],[320,'light']]){
  const ctx=await browser.newContext({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce'});
  const blocked=[],errors=[];await ctx.route('**/*',r=>{if(r.request().url().startsWith(base+'/'))return r.continue();blocked.push(r.request().url());return r.abort()});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'/'+paths[0]);await page.waitForFunction(()=>globalThis.document.querySelector('#artResult').textContent.includes('fractal'));
  if(theme==='dark')await page.getByRole('button',{name:'切换浅深主题'}).click();
  const initial=await page.locator('#colorResult').textContent();await page.locator('#light').focus();await page.keyboard.press('ArrowRight');assert.notEqual(await page.locator('#colorResult').textContent(),initial);
  await page.locator('#ior').focus();await page.keyboard.press('End');assert.match(await page.locator('#materialResult').textContent(),/18\.37%/);
  const hashes={};for(const mode of ['fractal','voronoi','reaction','noise','particles']){
   await page.locator('#mode').selectOption(mode);await page.getByRole('button',{name:'生成图形'}).click();
   const png=await page.locator('#art').evaluate(e=>e.toDataURL());hashes[mode]=sha(png);
   await page.getByRole('button',{name:'生成图形'}).click();assert.equal(sha(await page.locator('#art').evaluate(e=>e.toDataURL())),hashes[mode]);
  }
  assert.equal(new Set(Object.values(hashes)).size,5);
  await page.locator('#reverse').focus();await page.keyboard.press('End');assert.match(await page.locator('#motionResult').textContent(),/终点 0\.000 · idle/);
  const layout=await page.evaluate(()=>({width:globalThis.document.documentElement.clientWidth,scroll:globalThis.document.documentElement.scrollWidth,columns:globalThis.getComputedStyle(globalThis.document.querySelector('.grid')).gridTemplateColumns,theme:globalThis.document.documentElement.dataset.theme||'light',token:globalThis.getComputedStyle(globalThis.document.documentElement).getPropertyValue('--ui-space-6').trim()}));
  assert.equal(layout.theme,theme);assert.ok(layout.scroll<=layout.width);assert.equal(layout.columns.split(' ').length,width>650?2:1);assert.equal(layout.token,'24px');
  await page.addScriptTag({path:join(root,'node_modules/axe-core/axe.min.js')});
  const axe=await page.evaluate(async()=> (await globalThis.axe.run()).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
  assert.deepEqual(axe,[]);
  await page.locator('#mode').selectOption('reaction');await page.getByRole('button',{name:'生成图形'}).click();
  await page.screenshot({path:join(out,width+'-'+theme+'.png'),fullPage:true});
  await page.goto(base+'/'+paths[3]);await page.locator('#recipe-nav button').first().waitFor();
  await page.locator('#recipe-nav button').first().click();const before=await page.locator('.grid-study').evaluate(e=>globalThis.getComputedStyle(e).gap);
  await page.locator('#value').focus();await page.keyboard.press('End');const after=await page.locator('.grid-study').evaluate(e=>globalThis.getComputedStyle(e).gap);assert.notEqual(before,after);
  assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);results.push({width,theme,layout,hashes,axe,grid:{before,after},errors,blocked});await ctx.close();
 }
 const result={status:'passed',baseCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),files:Object.fromEntries([...buffers].map(([p,b])=>[p,sha(b)])),results};
 await writeFile(join(out,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({out,...result}));
}finally{await browser?.close();server.close();}
