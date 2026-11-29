// Verify the actual RegistryBrowser preview against installed source modules.
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile,realpath} from 'node:fs/promises';
import {resolve,join,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {buildRegistry,REGISTRY_ROOT} from './lib/reuse-registry.mjs';
import {installRegistrySnapshot,verifyRegistrySnapshot,preflightRegistryUpdate,prepareRegistryUpdate} from './lib/registry-install.mjs';
import {readLocalRegistry} from './install-registry.mjs';
const root=resolve('.'),data=await realpath(process.env.UI_VAULT_DATA),name=process.env.UI_VAULT_PREVIEW_TRIAL;
if(root===data||root.startsWith(data+sep)||data.startsWith(root+sep)||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||''))throw Error('独立新试验目录必填');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const out=join(data,'reuse-trial',name);await mkdir(out,{mode:0o700});
const ids=['foundation-react-gradient-editor','foundation-react-shadow-editor','foundation-react-continuous-disclosure'];
execFileSync(process.execPath,[REGISTRY_ROOT+'/scripts/build-tokens.mjs']);
const registry=await buildRegistry(resolve(REGISTRY_ROOT));
const {target}=await installRegistrySnapshot(registry,ids,out);
const verified=await verifyRegistrySnapshot(registry,ids,out);
if(!verified.verified)throw Error('安装失败');
const previous=await readLocalRegistry(join(data,'reuse-trial/material-registry-20261129-final/registry'));
const materialIds=ids.slice(0,2),upgradeHost=join(out,'upgrade');await mkdir(upgradeHost);
await installRegistrySnapshot(previous,materialIds,upgradeHost);
const upgrade=await preflightRegistryUpdate(previous,registry,materialIds,upgradeHost);
if(!upgrade.readyForReview)throw Error('历史升级冲突');
const candidate=await prepareRegistryUpdate(previous,registry,materialIds,upgradeHost,'next');
if(!candidate.sourcePreserved)throw Error('历史安装不完整');
const preview=(await readFile(join(root,'src/components/RegistryAssetPreview.jsx'),'utf8')).replaceAll("from './","from './ui-foundation/src/components/");
await writeFile(join(out,'RegistryAssetPreview.jsx'),preview);
const app=`import React from 'react';import {createRoot} from 'react-dom/client';
import {RegistryAssetPreview} from './RegistryAssetPreview.jsx';
function App(){const [id,setId]=React.useState('foundation-react-gradient-editor');return <main><select aria-label="资产" value={id} onChange={e=>setId(e.target.value)}>{['foundation-react-gradient-editor','foundation-react-shadow-editor','foundation-react-continuous-disclosure'].map(id=><option key={id}>{id}</option>)}</select><RegistryAssetPreview key={id} id={id}/></main>};
createRoot(document.getElementById('app')).render(<App/>);`;
const bundle=await build({stdin:{contents:app,resolveDir:out,loader:'jsx'},nodePaths:[join(root,'node_modules')],bundle:true,write:false,jsx:'automatic'});
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
const css=(await readFile(join(target,'dist/theme.css'),'utf8'))+'\n'+(await readFile(join(target,'materials/material.css'),'utf8'))+'\n'+(await readFile(join(target,'assets/ui/continuous-disclosure.css'),'utf8'))+'\n'+(await readFile(join(root,'assets/styles.css'),'utf8')).split('\n').filter(s=>!s.startsWith('@import')).join('\n')+'\n'+(await readFile(join(root,'assets/ui/dialog.css'),'utf8'))+'\nbody{display:block;overflow:auto}main{max-width:480px;margin:16px auto;padding:12px;box-sizing:border-box}';
const browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});const results=[];
try{
 for(const [width,theme] of [[1100,'light'],[390,'dark']]){
  const ctx=await browser.newContext({viewport:{width,height:920},reducedMotion:'no-preference'});await ctx.route('**/*',r=>r.abort());const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="app"></div></body></html>');await page.addStyleTag({content:css});await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.getByLabel('预览主题').selectOption(theme);
  const stop=page.getByRole('slider',{name:'第一中色标',exact:true});await expect(stop).toHaveAttribute('aria-valuenow','50');
  const box=await stop.boundingBox(),track=await page.locator('.material-stop-track').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(track.x+track.width*.65,box.y+box.height/2,{steps:8});await page.mouse.up();
  await expect(stop).toHaveAttribute('aria-valuenow','65');await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(stop).toHaveAttribute('aria-valuenow','50');await expect(page.getByRole('button',{name:'撤销',exact:true})).toBeDisabled();await page.getByRole('button',{name:'重做',exact:true}).click();await expect(stop).toHaveAttribute('aria-valuenow','65');
  await page.getByLabel('资产').selectOption(ids[1]);await page.getByRole('button',{name:'交换阴影层顺序'}).click();await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(page.getByRole('button',{name:'撤销',exact:true})).toBeDisabled();
  await page.getByLabel('资产').selectOption(ids[2]);await page.getByLabel('预览主题').selectOption(theme);
  const trigger=page.getByRole('button',{name:'进度面板'}),fold=page.locator('.ui-disclosure-fold');await expect(trigger).toHaveAttribute('aria-expanded','true');
  const openHeight=(await fold.boundingBox()).height;await trigger.click();await page.waitForTimeout(100);
  const mid=(await fold.boundingBox()).height;if(!(mid>0&&mid<openHeight))throw Error('未发生真实中间帧 '+mid+'/'+openHeight);
  await trigger.click();await expect(trigger).toHaveAttribute('aria-expanded','true');await expect.poll(async()=>Math.abs((await fold.boundingBox()).height-openHeight)).toBeLessThan(1);
  await trigger.click();await expect.poll(async()=>(await fold.boundingBox()).height).toBeLessThan(1);await expect(page.getByRole('checkbox',{name:'阶段 1'})).toHaveCount(0);
  const hiddenContent=page.locator('.ui-disclosure-clip > div');await expect(hiddenContent).toHaveAttribute('inert','');await expect(hiddenContent).toHaveAttribute('aria-hidden','true');
  const focused=await hiddenContent.evaluate(e=>{const input=e.querySelector('input');input.focus();return e.contains(e.ownerDocument.activeElement);});if(focused)throw Error('折叠内容仍可聚焦');
  await page.emulateMedia({reducedMotion:'reduce'});await trigger.click();const duration=await fold.evaluate(e=>parseFloat(e.ownerDocument.defaultView.getComputedStyle(e).transitionDuration));if(duration>0.000011)throw Error('减少动态效果仍有过渡 '+duration);await expect.poll(async()=>(await fold.boundingBox()).height).toBeGreaterThan(1);
  await page.getByRole('button',{name:'增加内容'}).click();await expect(page.getByRole('checkbox',{name:'阶段 3'})).toBeVisible();
  if(errors.length)throw Error(errors.join('\n'));const geometry=await page.evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth})');if(geometry.scrollWidth>width)throw Error('横向溢出');
  const file=join(out,theme+'.png');await page.screenshot({path:file,fullPage:true});results.push({width,theme,openHeight,mid,geometry,sha256:createHash('sha256').update(await readFile(file)).digest('hex')});await ctx.close();
 }
 await writeFile(join(out,'result.json'),JSON.stringify({status:'passed',verified,upgrade,results,scope:'installed source and actual preview component, isolated fixture'},null,2)+'\n');console.log(JSON.stringify({verified,upgrade:upgrade.readyForReview,results}));
}finally{await browser.close();}
