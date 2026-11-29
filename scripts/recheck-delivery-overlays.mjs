// Read-only recheck of previously sealed private fixtures; no historical index writes.
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile,realpath} from 'node:fs/promises';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
const root=resolve('.'),data=await realpath(process.env.UI_VAULT_DATA),name=process.env.UI_VAULT_OVERLAY_TRIAL;
if(root===data||root.startsWith(data+sep)||data.startsWith(root+sep)||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||''))throw Error('独立新试验目录必填');
const out=join(data,'reuse-trial',name);await mkdir(out,{mode:0o700});
const rows=JSON.parse(await readFile(join(data,'delivery-fixtures/verified-fourth.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const entries=new Map();
for(const key of ['date-picker','time-control','dialog','pagination']){
 const row=rows.find(r=>r.asset.endsWith('-'+key));
 if(!row||!new RegExp('^delivery-fixtures/'+key+'-[a-z0-9_]+$').test(row.fixture))throw Error('fixture path');
 const lock=row.lock;
 execFileSync(process.execPath,['scripts/product-registry.mjs','preflight',row.asset,row.snapshot,'fourth-'+key],{stdio:'pipe'});
 for(const file of lock.files){
  const path=join(data,row.fixture,file.path.replace(/^frontend-fantastic-admin\//,''));
  if(sha(await readFile(path))!==file.sha256)throw Error('fixture file hash mismatch');
 }
 if(!/^[a-f0-9]{64}$/.test(row.bundleSha256))throw Error('bundle digest invalid');
 const bytes=await readFile(join(data,row.fixture,'bundle-'+row.bundleSha256+'.html'));
 if(sha(bytes)!==row.bundleSha256)throw Error('sealed bundle mismatch');
 const script=bytes.toString().match(/<script type="module">([\s\S]*)<\/script>/)?.[1];
 if(!script)throw Error('sealed script missing');
 entries.set(key,{bytes,scriptHash:createHash('sha256').update(script).digest('base64')});
}
const server=createServer((req,res)=>{
 const entry=entries.get(req.url.slice(1));
 if(!entry){res.statusCode=404;res.end();return;}
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'sha256-"+entry.scriptHash+"'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'");
 res.end(entry.bytes);
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
let browser;const results=[];
try{
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
 for(const key of entries.keys())for(const theme of ['light','dark']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',colorScheme:theme});
  await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(5000);
  const row={asset:key,theme,errors,checks:[]};
  try{
   await page.goto(base+'/'+key);await expect(page.locator('.fixture-stage')).toBeVisible();
   await page.getByLabel('主题',{exact:true}).selectOption(theme);await page.getByLabel('宽度',{exact:true}).selectOption('240');
   const inViewport=async loc=>{const b=await loc.boundingBox();if(!b||b.x<-.5||b.x+b.width>390.5)throw Error('浮层横向越界 '+JSON.stringify(b));row.popupBackground=await loc.evaluate(e=>globalThis.getComputedStyle(e).backgroundColor);};
   if(key==='date-picker'){
    const trigger=page.getByRole('button',{name:'测试日期',exact:true});
    await trigger.click();const popup=page.locator('.date-popover');await expect(popup).toBeVisible();await inViewport(popup);
    await page.keyboard.press('Escape');await expect(popup).toHaveCount(0);await expect(trigger).toBeFocused();row.checks.push('窄屏定位及 Escape 焦点恢复');
    await trigger.click();const field=page.getByRole('textbox',{name:'测试日期直接输入'});await field.fill('2026-02-30');await page.getByRole('button',{name:'应用',exact:true}).click();await expect(page.getByText('日期无效，请使用 YYYY-MM-DD')).toBeVisible();
    await field.fill('2026-12-01');await page.getByRole('button',{name:'应用',exact:true}).click();await expect(page.locator('#state')).toHaveText('2026-12-01');row.checks.push('非法日期拒绝及提交');
   }else if(key==='time-control'){
    const trigger=page.getByRole('button',{name:'测试时间选择器'});
    await trigger.click();const popup=page.locator('.time-picker-popover');await expect(popup).toBeVisible();await inViewport(popup);
    await page.keyboard.press('Escape');await expect(popup).toHaveCount(0);await expect(trigger).toBeFocused();row.checks.push('窄屏定位及 Escape 焦点恢复');
    await trigger.click();await page.getByRole('button',{name:'14时',exact:true}).click();await page.getByRole('button',{name:'15分',exact:true}).click();await page.getByRole('button',{name:'应用时间'}).click();await expect(page.locator('#state')).toHaveText('14:15');row.checks.push('实际时间选择及提交');
    const field=page.getByRole('textbox',{name:'测试时间',exact:true});await field.fill('25:00');await expect(field).toHaveAttribute('aria-invalid','true');await expect(page.locator('#state')).toHaveText('14:15');row.checks.push('非法时间不提交');
   }else if(key==='dialog'){
    const trigger=page.getByRole('button',{name:'打开编辑弹窗'});
    await trigger.click();const popup=page.getByRole('dialog');await expect(popup).toBeVisible();await inViewport(page.locator('.mrr-dialog-shell'));
    await page.keyboard.press('Escape');await expect(popup).toBeHidden();await expect(trigger).toBeFocused();row.checks.push('窄屏定位及 Escape 焦点恢复');
   }else{
    const jump=page.locator('.el-pagination__jump input');await jump.fill('999');await jump.press('Tab');
    await expect(page.locator('#state')).toContainText('当前页 1');await expect(page.locator('.mrr-pagination-range-error')).toBeVisible();row.checks.push('游标范围外跳页拒绝');
    await page.locator('.el-pager li.number').filter({hasText:/^2$/}).click();await expect(page.locator('#state')).toContainText('当前页 2');row.checks.push('可达页跳转');
   }
   if(errors.length)throw Error(errors.join('\n'));row.status='passed';
  }catch(e){row.status='failed';row.failure=String(e);}
  finally{await ctx.close();}
  results.push(row);console.log(JSON.stringify(row));await writeFile(join(out,'result.json'),JSON.stringify(results,null,2)+'\n');
 }
 for(const asset of ['date-picker','time-control','dialog']){const a=results.filter(r=>r.asset===asset);if(a.length!==2||!a.every(r=>r.status==='passed'&&r.popupBackground&&!r.popupBackground.endsWith(', 0)'))||a[0].popupBackground===a[1].popupBackground){console.error('主题面板未确认：'+asset);process.exitCode=2;}}
 if(results.some(r=>r.status!=='passed'))process.exitCode=2;
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
