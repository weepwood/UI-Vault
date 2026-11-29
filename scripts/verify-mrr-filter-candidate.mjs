// Compare exact source and experimental candidate with the original sandbox policy.
import {createRequire} from 'node:module';
import {readFile,writeFile,realpath} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {once} from 'node:events';
const root=resolve('.'),data=await realpath(process.env.UI_VAULT_DATA),name=process.env.UI_VAULT_FILTER_TRIAL;
if(root===data||root.startsWith(data+sep)||data.startsWith(root+sep)||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||''))throw Error('独立试验目录必填');
const out=join(data,'reuse-trial',name);
const builds=JSON.parse(await readFile(join(out,'build.json'),'utf8'));
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json'));
const {webkit}=require('playwright'),{expect}=require('@playwright/test');
const payload={};
for(const kind of ['baseline','candidate']){
 const b=builds[kind];
 if(!new RegExp('^'+kind+'/bundle-[a-f0-9]{64}\\.html$').test(b.bundle))throw Error('bundle path');
 payload[kind]=await readFile(join(out,b.bundle));
 if(createHash('sha256').update(payload[kind]).digest('hex')!==b.sha256)throw Error('bundle digest');
}
const server=createServer((req,res)=>{
 const path=req.url.slice(1);
 if(Object.hasOwn(payload,path)){
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'sha256-"+builds[path].scriptHash+"'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; worker-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; sandbox allow-scripts allow-forms");
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(payload[path]);
 }else if(/^host-(baseline|candidate)$/.test(path)){
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{display:block;border:0;width:100%;height:850px}</style><iframe sandbox="allow-scripts allow-forms" src="/'+path.slice(5)+'"></iframe>');
 }else{res.statusCode=404;res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const rows=[];let browser;
try{
 browser=await webkit.launch({timeout:15000});
 for(const kind of ['baseline','candidate'])for(const width of [1100,390])for(let run=1;run<=3;run++){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(8000);
  const row={kind,width,run,errors};
  try{
   await page.goto(base+'/host-'+kind,{waitUntil:'domcontentloaded'});
   const f=page.frameLocator('iframe'),bar=f.locator('.mrr-filter-bar');
   await expect(bar).toBeVisible();
   await f.getByLabel('宽度',{exact:true}).selectOption('240');await expect(bar).toHaveClass(/mrr-filter-bar--tiny/);
   await f.getByLabel('宽度',{exact:true}).selectOption('560');await expect(bar).not.toHaveClass(/mrr-filter-bar--tiny/);
   await f.getByRole('button',{name:'高级筛选'}).click();await expect(f.getByText('高级条件示例')).toBeVisible();
   await f.getByRole('textbox',{name:'测试筛选'}).fill('合成条件');await f.getByRole('button',{name:'查询',exact:true}).click();await expect(f.locator('#state')).toHaveText('合成条件');
   await f.getByRole('button',{name:/高级筛选/}).click();await expect(f.getByText('高级条件示例')).toBeHidden();
   const samples=await bar.evaluate(async e=>{const a=[];for(let i=0;i<12;i++){await new Promise(globalThis.requestAnimationFrame);a.push([e.offsetWidth,e.offsetHeight,e.className]);}return a;});
   row.stable=samples.slice(-6).every(x=>JSON.stringify(x)===JSON.stringify(samples.at(-1)));row.assertions=true;
  }catch(e){row.assertions=false;row.failure=String(e);}
  finally{await ctx.close();}
  rows.push(row);console.log(JSON.stringify(row));await writeFile(join(out,'browser-results-v2.json'),JSON.stringify(rows,null,2)+'\n');
 }
 if(rows.some(r=>!r.assertions||!r.stable||(r.kind==='candidate'&&r.errors.length)))process.exitCode=2;
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
