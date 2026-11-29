// Real built site, not a fixture. Keep screenshots and logs outside Git.
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,realpath,stat} from 'node:fs/promises';
import {resolve,join,sep,extname} from 'node:path';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=resolve('.'),data=await realpath(process.env.UI_VAULT_DATA),name=process.env.UI_VAULT_PREVIEW_TRIAL;
if(root===data||root.startsWith(data+sep)||data.startsWith(root+sep)||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||''))throw Error('独立目录必填');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const out=join(data,'reuse-trial',name);await mkdir(out,{mode:0o700});
const dist=await realpath(join(root,'dist'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),path=await realpath(resolve(dist,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname)));
  if(!path.startsWith(dist+sep)||!(await stat(path)).isFile())throw Error('path');
  res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');res.end(await readFile(path));
 }catch{res.statusCode=404;res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/';
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
let browser;const results=[];
try{
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
 for(const [width,theme] of [[1440,'light'],[390,'dark']]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
  await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'?asset=ui-foundation-kit',{waitUntil:'domcontentloaded'});
  await page.locator('#preview-info').click();await page.locator('#tab-source').click();
  const button=page.getByRole('button',{name:'浏览 Foundation Registry',exact:true});
  const tools=page.getByRole('button',{name:'高级交付与阅读工具'});
  await expect(button.or(tools).first()).toBeVisible();
  if(!(await button.isVisible()))await tools.click();
  await button.click();
  const select=page.getByLabel('选择 Registry 模块',{exact:true});await expect(select.locator('option')).toHaveCount(18);
  await select.selectOption('foundation-react-gradient-editor');
  const preview=page.getByRole('region',{name:'Registry 实际组件预览'});
  await preview.getByLabel('预览主题').selectOption(theme);
  const stop=preview.getByRole('slider',{name:'第一中色标',exact:true});await stop.press('ArrowRight');await expect(stop).toHaveAttribute('aria-valuenow','51');
  await preview.getByRole('button',{name:'撤销',exact:true}).click();await expect(stop).toHaveAttribute('aria-valuenow','50');
  await page.getByRole('button',{name:'复制预检命令',exact:true}).click();
  const copied=await page.evaluate('navigator.clipboard.readText()');if(!copied.endsWith('foundation-react-gradient-editor'))throw Error('复制错误');
  const file=join(out,theme+'-gradient.png');await page.screenshot({path:file});
  await select.selectOption('foundation-react-continuous-disclosure');await preview.getByRole('button',{name:'进度面板'}).click();await expect(preview.getByRole('button',{name:'进度面板'})).toHaveAttribute('aria-expanded','false');
  await select.selectOption('foundation-react-spring-disclosure');await preview.getByRole('button',{name:'进度面板'}).click();await expect(preview.locator('.ui-spring-fold')).toHaveAttribute('data-motion-state','idle');await expect(preview.getByRole('button',{name:'进度面板'})).toHaveAttribute('aria-expanded','false');
  await select.selectOption('foundation-react-animated-tabs');await preview.getByLabel('预览宽度').selectOption('280');
  await preview.getByRole('tab',{name:'活动记录'}).click();await expect(preview.getByRole('tab',{name:'活动记录'})).toHaveAttribute('aria-selected','true');
  await expect(preview.getByRole('tabpanel')).toHaveText('最近更新、任务与变更');
  await page.locator('.registry-closure-files summary').click();await expect(page.locator('.registry-closure-files')).toContainText('src/components/AnimatedTabs.jsx');
  const tabsFile=join(out,theme+'-tabs.png');await page.screenshot({path:tabsFile});
  await select.selectOption('foundation-react-sortable-list');
  const handle=preview.getByRole('button',{name:'移动 起草方案'});await handle.focus();await handle.press('Space');await expect(preview.locator('[data-sortable-id=draft]')).toHaveAttribute('data-dragging','true');await page.evaluate(()=>new Promise(resolve=>globalThis.requestAnimationFrame(()=>globalThis.requestAnimationFrame(resolve))));await handle.press('ArrowDown');await expect(preview.locator('[aria-live]').filter({hasText:'over droppable area review'})).toHaveCount(1);await handle.press('Space');
  await expect(preview.locator('[data-sortable-id]').first()).toHaveAttribute('data-sortable-id','review');
  await page.getByRole('button',{name:'复制预检命令',exact:true}).click();
  if(!(await page.evaluate('navigator.clipboard.readText()')).endsWith('foundation-react-sortable-list'))throw Error('排序资产复制错误');
  const listFile=join(out,theme+'-list.png');await page.screenshot({path:listFile});
  await select.selectOption('foundation-react-gradient-editor');await expect(stop).toHaveAttribute('aria-valuenow','50');
  const geometry=await page.locator('.registry-browser').evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));if(geometry.scroll>geometry.client+1)throw Error('Registry 横溢 '+JSON.stringify(geometry));
  if(errors.length)throw Error(errors.join('\n'));
  results.push({width,theme,geometry,tabsSha256:createHash('sha256').update(await readFile(tabsFile)).digest('hex'),listSha256:createHash('sha256').update(await readFile(listFile)).digest('hex'),sha256:createHash('sha256').update(await readFile(file)).digest('hex')});await ctx.close();
 }
 await writeFile(join(out,'result.json'),JSON.stringify({status:'passed',results},null,2)+'\n');console.log(JSON.stringify(results));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
