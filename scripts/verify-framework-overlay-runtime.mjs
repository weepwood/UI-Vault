// Actual installed React/Radix and Vue/Reka pages produced by verify-registry-frameworks.mjs.
import {createRequire} from 'node:module';
import {readFile,writeFile,realpath} from 'node:fs/promises';
import {resolve,join,sep,extname} from 'node:path';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
const target=await realpath(process.argv[2]),root=await realpath('.'),data=await realpath(process.env.UI_VAULT_DATA);
if(!target.startsWith(data+sep)||data.startsWith(root+sep)||root.startsWith(data+sep))throw Error('隔离试验目录必填');
const site=await realpath(join(target,'runtime-site'));
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),path=await realpath(resolve(site,'.'+decodeURIComponent(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname)));
  if(!path.startsWith(site+sep))throw Error('path');
  res.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[extname(path)]||'application/octet-stream');res.end(await readFile(path));
 }catch{res.statusCode=404;res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port+'/';
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
let browser;const results=[];
try{
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
 for(const framework of ['react','vue'])for(const [theme,width] of [['light',1100],['dark',390]]){
  const ctx=await browser.newContext({viewport:{width,height:844},colorScheme:theme,reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+framework+'/');
  await page.getByRole('textbox',{name:'名称'}).fill('示例');const toggle=page.getByRole('switch',{name:'通知'});await toggle.press('Space');await expect(page.locator('#form-state')).toHaveText('示例|true');
  const first=page.getByRole('tab',{name:'第一项'});await first.press('ArrowRight');await expect(page.getByRole('tabpanel',{name:'第二项'})).toBeVisible();
  const trigger=page.getByRole('button',{name:'打开对话框'});await trigger.click();const dialog=page.getByRole('dialog',{name:'示例对话框'});await expect(dialog).toBeVisible();const dialogColor=await dialog.evaluate(e=>e.ownerDocument.defaultView.getComputedStyle(e).backgroundColor);
  await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
  const select=page.getByRole('combobox',{name:'选择选项',exact:true});await select.click();await expect(page.getByRole('option',{name:'不可选'})).toHaveAttribute('aria-disabled','true');await page.getByRole('option',{name:'乙',exact:true}).click();await expect(page.getByTestId('selected-value')).toHaveText('b');
  const edge=page.getByRole('button',{name:'边缘浮层'});await edge.click();const popup=page.getByTestId('edge-content').locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," ui-primitive-popover ")][1]');await expect(popup).toBeVisible();
  await expect.poll(async()=>{const box=await popup.boundingBox();return box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=845;},{message:framework+' '+theme+' 浮层边缘定位'}).toBeTruthy();
  const popoverColor=await popup.evaluate(e=>e.ownerDocument.defaultView.getComputedStyle(e).backgroundColor);
  await page.keyboard.press('Escape');await expect(edge).toBeFocused();
  if(errors.length)throw Error(errors.join('\n'));
  const screenshot=join(target,framework+'-'+theme+'.png');await page.screenshot({path:screenshot});results.push({framework,theme,width,dialogColor,popoverColor,sha256:createHash('sha256').update(await readFile(screenshot)).digest('hex')});await ctx.close();
 }
 for(const framework of ['react','vue']){
  const [light,dark]=results.filter(r=>r.framework===framework);if(light.dialogColor===dark.dialogColor||light.popoverColor===dark.popoverColor)throw Error('未验证主题 '+framework);
 }
 await writeFile(join(target,'overlay-results.json'),JSON.stringify({status:'passed',results},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(results));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
