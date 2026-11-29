// Standalone Chromium fixture exercising the actual workbench editor modules.
// The fixture uses the existing parameter schema/CSS, not a second editor implementation.
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile,realpath} from 'node:fs/promises';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {writeRegistry,REGISTRY_ROOT} from './lib/reuse-registry.mjs';
import {readLocalRegistry} from './install-registry.mjs';
import {verifyRegistrySnapshot} from './lib/registry-install.mjs';
const root=resolve('.');
const data=await realpath(process.env.UI_VAULT_DATA);
const name=process.env.UI_VAULT_MATERIAL_TRIAL;
if(root===data||root.startsWith(data+sep)||data.startsWith(root+sep)||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||''))throw Error('需要独立私有目录及新试验名称');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const output=join(data,'reuse-trial',name);await mkdir(output,{mode:0o700});
const {chromium}=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json'))('playwright');
const {expect}=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json'))('@playwright/test');
const installed=process.env.UI_VAULT_MATERIAL_INSTALLED==='1';
const ids=['foundation-react-gradient-editor','foundation-react-shadow-editor'];
let sourceRoot=root,registryEvidence=null;
if(installed){
 execFileSync(process.execPath,[join(REGISTRY_ROOT,'scripts/build-tokens.mjs')],{stdio:'pipe'});
 const dir=join(output,'registry');await writeRegistry(resolve(REGISTRY_ROOT),dir);
 execFileSync(process.execPath,['scripts/install-registry.mjs',dir,output,...ids],{stdio:'pipe'});
 const registry=await readLocalRegistry(dir);
 registryEvidence=await verifyRegistrySnapshot(registry,ids,output);
 if(!registryEvidence.verified)throw Error('已安装 Registry 复验失败');
 sourceRoot=join(output,'ui-foundation');
}
const app=`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {GradientStopEditor} from './src/components/GradientStopEditor.jsx';
import {ShadowActions} from './src/components/ShadowLayerEditor.jsx';
import {MATERIAL_DEFAULTS,normalizeMaterial,materialStyle} from './src/components/material-contract.js';
const defaults=MATERIAL_DEFAULTS;
function App(){
 const [values,setValues]=React.useState({...defaults,gradient:true,gradientMid:true,gradientMid2:true,shadowOpacity:15,shadow2Opacity:20});
 const [disabled,setDisabled]=React.useState(false);
 const patch=delta=>setValues(v=>normalizeMaterial({...v,...delta}));
 const noop=()=>{};
 const props={values,disabled,onPatch:patch,onEditStart:noop,onEditEnd:noop,numberProps:key=>({type:'number',disabled,value:values[key],onChange:e=>{if(e.target.value!=='')patch({[key]:Number(e.target.value)})}})};
 const css=materialStyle(values);
 return <main id="material-fixture" className="ui-material-editor"><label><input type="checkbox" checked={disabled} onChange={e=>setDisabled(e.target.checked)}/>禁用编辑</label>
 <div id="material-sample" style={{height:80,borderRadius:8,...css}}/>
 <GradientStopEditor {...props} onStart={noop} onMove={(key,v)=>patch({[key]:v})} onEnd={noop}/>
 <ShadowActions {...props}/><output id="material-values" hidden>{JSON.stringify(values)}</output></main>;
}
createRoot(document.getElementById('app')).render(<App/>);
`;
const bundle=await build({stdin:{contents:app,resolveDir:sourceRoot,loader:'jsx'},nodePaths:[join(root,'node_modules')],bundle:true,write:false,jsx:'transform',define:{'process.env.NODE_ENV':'"production"'}});
const stylesheet=installed?(await readFile(join(sourceRoot,'dist/theme.css'),'utf8'))+'\n'+(await readFile(join(sourceRoot,'materials/material.css'),'utf8')):await readFile(join(root,'assets/styles.css'),'utf8');
const browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
const results=[];
try{
 for(const [theme,width] of [['light',1100],['dark',390]]){
  const context=await browser.newContext({viewport:{width,height:960},reducedMotion:'reduce',colorScheme:theme});
  await context.route('**/*',route=>route.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setContent('<!doctype html><html data-theme="'+theme+'"><head><meta charset="utf-8"></head><body><div id="app"></div></body></html>');
  await page.addStyleTag({content:stylesheet+'\nbody{display:block;overflow:auto}#material-fixture{display:grid;gap:16px;max-width:640px;margin:16px auto;padding:16px;box-sizing:border-box;background:var(--ui-canvas,var(--canvas,#fff));color:var(--ui-text,var(--text,#17212f))}'});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const value=async()=>JSON.parse(await page.locator('#material-values').textContent());
  const stop=page.getByRole('slider',{name:'第一中色标',exact:true});
  await expect(stop).toHaveAttribute('aria-valuenow','50');
  await stop.press('ArrowRight');await expect(stop).toHaveAttribute('aria-valuenow','51');
  await page.getByRole('button',{name:'渐变方向 90 度',exact:true}).click();
  await expect(page.locator('#material-sample')).toHaveCSS('background-image',/linear-gradient\(90deg/);
  const hex=page.getByLabel('当前色标 HEX',{exact:true});await hex.fill('#123456');await hex.press('Enter');
  await expect(page.locator('#material-sample')).toHaveCSS('background-image',/rgb\(18, 52, 86\)/);
  const before=(await value()).shadowReversed;
  await page.getByRole('button',{name:'交换阴影层顺序'}).click();
  if((await value()).shadowReversed===before)throw Error('阴影顺序未改变');
  await page.getByRole('button',{name:'编辑第二层阴影',exact:true}).click();
  await page.getByLabel('选中阴影层模糊',{exact:true}).fill('12');
  if((await value()).shadow2Blur!==12)throw Error('第二层数值未生效');
  await page.getByRole('button',{name:'第二层阴影 · 启用',exact:true}).click();
  if((await value()).shadow2Opacity!==0)throw Error('阴影关闭未生效');
  await page.getByRole('button',{name:'第二层阴影 · 关闭',exact:true}).click();
  if((await value()).shadow2Opacity!==20)throw Error('阴影恢复失败');
  await page.getByLabel('禁用编辑').check();await expect(stop).toBeDisabled();await expect(page.getByLabel('选中阴影层 HEX')).toBeDisabled();
  await page.getByLabel('禁用编辑').uncheck();
  if(errors.length)throw Error(errors.join('\n'));
  const geometry=await page.evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth})');
  if(geometry.scrollWidth>geometry.width)throw Error('文档横溢 '+JSON.stringify(geometry));
  const file=join(output,theme+'.png');await page.screenshot({path:file,fullPage:true,animations:'disabled'});
  results.push({theme,width,geometry,sha256:createHash('sha256').update(await readFile(file)).digest('hex')});await context.close();
 }
 const report={status:'passed',jsx:'classic',source:installed?'verified-installed-registry':'workbench-source',registryEvidence,results,limitations:['独立夹具，不是完整 UI-Vault 工作台或新宿主产品','仅 Chromium，未认证所有状态和四浏览器']};
 await writeFile(join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close();}
