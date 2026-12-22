// Real Chromium verification of the isolated inspector candidate; no host or Registry write.
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile,realpath} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=await realpath('.'),parent=await realpath(process.env.UI_VAULT_AUDIT_PARENT);
if(parent===root||parent.startsWith(root+sep)||root.startsWith(parent+sep))throw Error('External audit directory required');
const out=join(parent,'number-field-runtime');await mkdir(out,{mode:0o700});
const app=`import React from 'react';import {createRoot} from 'react-dom/client';import {NumberField} from './src/components/NumberField.jsx';
function App(){const [value,setValue]=React.useState(.1),[commits,setCommits]=React.useState(0),[disabled,setDisabled]=React.useState(false),[max,setMax]=React.useState(.9);
return <main><NumberField value={value} label="宽度" min={-.3} max={max} step={.1} unit="px" disabled={disabled} onCommit={n=>{setValue(n);setCommits(v=>v+1)}}/><output id="commits">{commits}</output><output id="value">{value}</output><button id="external" onClick={()=>setValue(.2)}>外部值</button><button id="range" onClick={()=>setMax(.4)}>缩小范围</button><button id="disable" onClick={()=>setDisabled(v=>!v)}>切换禁用</button></main>};
createRoot(document.getElementById('app')).render(<App/>);`;
const bundle=await build({stdin:{contents:app,resolveDir:root,loader:'jsx'},bundle:true,write:false,jsx:'automatic'});
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
const css=await readFile(join(root,'assets/ui/property-inspector.css'),'utf8');
const browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});const results=[];
try{
 for(const [width,theme] of [[1100,'light'],[390,'dark']]){
  const context=await browser.newContext({viewport:{width,height:500},colorScheme:theme});
  try{
   await context.route('**/*',r=>r.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.setContent('<!doctype html><meta charset="utf-8"><html lang="zh-CN"><div id="app"></div></html>');
   await page.addStyleTag({content:css+'\n*{box-sizing:border-box}body{font:14px system-ui;color:#17212f;background:#f5f6f8}main{max-width:280px;margin:20px auto} @media(prefers-color-scheme:dark){body{color:#e2e8f0;background:#17212f;--ui-text:#e2e8f0;--ui-muted:#aab5c3;--ui-border:#435065;--ui-surface:#253045;--parameter-error:#ff9d95}}'});
   await page.addScriptTag({content:bundle.outputFiles[0].text});
   const field=page.getByRole('spinbutton',{name:'宽度'}),commit=page.locator('#commits'),value=page.locator('#value'),grip=page.getByRole('button',{name:'宽度 拖动调整'});
   await expect(field).toHaveValue('0.1');
   await field.fill('-');await expect(field).toHaveAttribute('aria-invalid','true');await field.press('Enter');await expect(commit).toHaveText('0');
   await field.press('Escape');await expect(field).toHaveValue('0.1');
   await field.fill('.3');await field.press('Enter');await expect(field).toHaveValue('0.3');await expect(commit).toHaveText('1');
   await field.press('Tab');await expect(commit).toHaveText('1');
   await field.press('ArrowUp');await expect(field).toHaveValue('0.4');await expect(commit).toHaveText('2');
   const box=await grip.boundingBox();if(!box)throw Error('Missing drag handle');
   const x=box.x+box.width/2,y=box.y+box.height/2;
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+18,y,{steps:3});
   await expect(field).toHaveValue('0.7');await expect(commit).toHaveText('2');await expect(value).toHaveText('0.4');
   await page.mouse.up();await expect(value).toHaveText('0.7');await expect(commit).toHaveText('3');
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-18,y,{steps:3});
   await expect(field).toHaveValue('0.4');await grip.dispatchEvent('pointercancel',{pointerId:1,pointerType:'mouse'});await page.mouse.up();
   await expect(field).toHaveValue('0.7');await expect(commit).toHaveText('3');
   // External value must discard an uncommitted draft without implicit blur/commit.
   await field.fill('-0.2');await page.locator('#external').evaluate(e=>e.click());await expect(field).toHaveValue('0.2');await expect(commit).toHaveText('3');
   // Mid-gesture domain change invalidates the preview and cancels the pointer capture.
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+24,y,{steps:4});await expect(field).toHaveValue('0.6');
   await page.locator('#range').evaluate(e=>e.click());await expect(field).toHaveValue('0.2');await page.mouse.up();await expect(commit).toHaveText('3');
   await page.getByRole('button',{name:'宽度 增加'}).click();await expect(field).toHaveValue('0.3');
   await page.getByRole('button',{name:'宽度 增加'}).click();await expect(field).toHaveValue('0.4');
   await expect(page.getByRole('button',{name:'宽度 增加'})).toHaveAttribute('aria-disabled','true');
   await field.press('ArrowUp');await expect(commit).toHaveText('5');
   await page.locator('#disable').click();await expect(field).toBeDisabled();await expect(grip).toBeDisabled();await expect(commit).toHaveText('5');
   const geometry=await page.evaluate(()=>({viewport:globalThis.innerWidth,documentWidth:globalThis.document.documentElement.scrollWidth,fieldWidth:globalThis.document.querySelector('.ui-number-field').getBoundingClientRect().width}));
   if(geometry.documentWidth>width||errors.length)throw Error(JSON.stringify({geometry,errors}));
   const screenshot=join(out,theme+'.png');await page.screenshot({path:screenshot});
   results.push({width,theme,geometry,commits:5,sha256:createHash('sha256').update(await readFile(screenshot)).digest('hex')});
  }finally{await context.close();}
 }
 await writeFile(join(out,'result.json'),JSON.stringify({status:'passed',scope:'isolated source candidate; not registered or host-integrated',results},null,2)+'\n');console.log(JSON.stringify(results));
}finally{await browser.close();}
