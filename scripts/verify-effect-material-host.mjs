// Real background-effects Studio frame material integration, using installed editors.
import {execFileSync,spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {writeRegistry,REGISTRY_ROOT} from './lib/reuse-registry.mjs';
import {readLocalRegistry} from './install-registry.mjs';
import {verifyRegistrySnapshot} from './lib/registry-install.mjs';
const root=resolve('.'),data=await realpath(process.env.UI_VAULT_DATA),host=await realpath(process.env.UI_VAULT_EFFECT_HOST);
const name=process.env.UI_VAULT_EFFECT_TRIAL,commit=process.env.UI_VAULT_EFFECT_COMMIT;
if(!/^[a-f0-9]{40}$/.test(commit||'')||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||'')||[root,host].some(p=>p===data||p.startsWith(data+sep)||data.startsWith(p+sep)))throw Error('固定提交、独立目录及新试验名必填');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const run=(file,args,opts={})=>execFileSync(file,args,{cwd:root,maxBuffer:64*1024*1024,stdio:'pipe',...opts});
const sha=b=>createHash('sha256').update(b).digest('hex');
const target=join(data,'reuse-trial',name);await mkdir(target,{mode:0o700});
run('tar',['-x','-C',target],{input:run('git',['-C',host,'archive',commit,'src','public','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts'])});
const lock=sha(await readFile(join(target,'package-lock.json')));
if(lock!==sha(await readFile(join(host,'package-lock.json'))))throw Error('宿主锁与固定提交不一致');
run('cp',['-cR',join(host,'node_modules'),join(target,'node_modules')]);
run('npm',['ls','--depth=0'],{cwd:target,stdio:'inherit'});
run(process.execPath,[REGISTRY_ROOT+'/scripts/build-tokens.mjs']);
const registryDir=join(target,'registry-source'),ids=['foundation-react-gradient-editor','foundation-react-shadow-editor'];
await writeRegistry(resolve(REGISTRY_ROOT),registryDir);
run(process.execPath,['scripts/install-registry.mjs','--host-check',registryDir,target,...ids]);
run(process.execPath,['scripts/install-registry.mjs',registryDir,target,...ids]);
const registry=await readLocalRegistry(registryDir),evidence=await verifyRegistrySnapshot(registry,ids,target);
if(!evidence.verified)throw Error('Registry 验证失败');
const frame=join(target,'src/components/MaterialFrame.tsx');
await writeFile(frame,`import {useReducer,type ReactNode,type CSSProperties} from 'react';
import {GradientStopEditor,type MaterialEditorProps} from '../../ui-foundation/src/components/GradientStopEditor.jsx';
import {ShadowActions} from '../../ui-foundation/src/components/ShadowLayerEditor.jsx';
import {MATERIAL_FIELDS,MATERIAL_DEFAULTS,materialStyle} from '../../ui-foundation/src/components/material-contract.js';
import {createMaterialHistory,reduceMaterialHistory} from '../../ui-foundation/src/components/material-history.js';
import '../../ui-foundation/materials/material.css';
export function MaterialFrame({children}:{children:ReactNode}){
 const [state,dispatch]=useReducer(reduceMaterialHistory,{...MATERIAL_DEFAULTS,gradient:true,gradientMid:true,gradientMid2:true,shadowOpacity:15,shadow2Opacity:20},createMaterialHistory);
 const props:MaterialEditorProps={values:state.values,onPatch:patch=>dispatch({type:'patch',patch}),onEditStart:()=>dispatch({type:'begin'}),onEditEnd:()=>dispatch({type:'end'}),numberProps:key=>{
  const f=MATERIAL_FIELDS.find(f=>f.key===key);if(!f||f.min===undefined||f.max===undefined)throw Error('Invalid numeric field');
  const min=f.min,max=f.max;return {type:'number',min,max,value:state.values[key],onChange:e=>{if(e.target.value!==''&&Number.isFinite(e.target.valueAsNumber))dispatch({type:'patch',patch:{[key]:Math.round(Math.max(min,Math.min(max,e.target.valueAsNumber)))}})}};
 }};
 return <>
 <div data-testid="actual-effect-frame" style={{padding:14,borderRadius:18,...materialStyle(state.values)}}>{children}</div>
 <section className="ui-material-editor" aria-label="预览框材质" onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))e.stopPropagation()}} style={{display:'grid',gap:10,marginTop:18,...({"--ui-surface":"var(--panel-2)","--ui-text":"var(--text-1)","--ui-muted":"var(--text-3)","--ui-border-strong":"var(--border-2)","--ui-accent":"var(--color-accent)"} as CSSProperties)}}>
 <div style={{display:'flex',gap:8,alignItems:'center'}}><strong>预览框材质</strong><button type="button" disabled={!state.past.length||!!state.transaction} onClick={()=>dispatch({type:'undo'})}>撤销</button><button type="button" disabled={!state.future.length||!!state.transaction} onClick={()=>dispatch({type:'redo'})}>重做</button></div>
 <GradientStopEditor {...props} onStart={()=>dispatch({type:'begin'})} onMove={(key,value)=>dispatch({type:'patch',patch:{[key]:value}})} onEnd={()=>dispatch({type:'end'})}/>
 <ShadowActions {...props}/></section></>;
}`);
const studio=join(target,'src/components/Studio.tsx');
let source=await readFile(studio,'utf8');
const start='        {/* Preview — the effect canvas itself stays dark in both themes */}';
const end='        <div\n          className="mono-label mt-3 flex flex-wrap items-center justify-between gap-2"';
if(source.split(start).length!==2||source.split(end).length!==2)throw Error('宿主结构变化');
source="import {MaterialFrame} from './MaterialFrame';\n"+source.replace(start,start+'\n        <MaterialFrame>').replace(end,'        </MaterialFrame>\n'+end);
await writeFile(studio,source);
run('npm',['run','typecheck'],{cwd:target,stdio:'inherit'});
run('npm',['run','build'],{cwd:target,stdio:'inherit'});
const require=createRequire(resolve(process.env.UI_VAULT_BROWSER_HOST,'package.json')),{chromium}=require('playwright'),{expect}=require('@playwright/test');
const server=spawn(process.execPath,[join(target,'node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','0','--strictPort'],{cwd:target,stdio:['ignore','pipe','pipe']});
let browser;
try{
 const base=await new Promise((ok,fail)=>{
  let output='';const timer=setTimeout(()=>fail(Error('preview timeout')),15000);
  server.stdout.on('data',b=>{output+=b.toString();const m=/http:\/\/127\.0\.0\.1:(\d+)\/[^\s]*/.exec(output);if(m){clearTimeout(timer);ok(m[0]);}});
  server.once('exit',c=>{clearTimeout(timer);fail(Error('preview exit '+c));});
 });
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const results=[];
 for(const theme of ['light','dark']){
  const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',colorScheme:theme});
  await ctx.addInitScript("localStorage.setItem('fx-theme-mode',"+JSON.stringify(theme)+")");
  await ctx.route('**/*',r=>r.request().url().startsWith(new URL(base).origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(12000);
  await page.goto(base+'#/fx/veil-rays',{waitUntil:'domcontentloaded'});
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  const frame=page.getByTestId('actual-effect-frame'),panel=page.getByRole('region',{name:'预览框材质'});
  await expect(frame).toHaveCSS('background-image',/linear-gradient/);
  const stop=panel.getByRole('slider',{name:'第一中色标',exact:true});await expect(stop).toHaveAttribute('aria-valuenow','50');
  const box=await stop.boundingBox(),track=await panel.locator('.material-stop-track').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(track.x+track.width*.65,box.y+box.height/2,{steps:8});await page.mouse.up();
  await expect(stop).toHaveAttribute('aria-valuenow','65');await expect(frame).toHaveCSS('background-image',/65%/);
  await panel.getByRole('button',{name:'撤销',exact:true}).click();await expect(stop).toHaveAttribute('aria-valuenow','50');await expect(panel.getByRole('button',{name:'撤销',exact:true})).toBeDisabled();
  await panel.getByRole('button',{name:'重做',exact:true}).click();await expect(stop).toHaveAttribute('aria-valuenow','65');
  await stop.press('ArrowRight');await expect(stop).toHaveAttribute('aria-valuenow','66');if(!page.url().endsWith('#/fx/veil-rays'))throw Error('宿主导航冲突');
  const initial=await frame.evaluate(e=>e.ownerDocument.defaultView.getComputedStyle(e).boxShadow);
  await panel.getByRole('button',{name:'交换阴影层顺序'}).click();const final=await frame.evaluate(e=>e.ownerDocument.defaultView.getComputedStyle(e).boxShadow);if(initial===final)throw Error('真实阴影未改变');
  await panel.getByRole('button',{name:'撤销',exact:true}).click();await expect(frame).toHaveCSS('box-shadow',initial);
  await expect(page.locator('canvas').first()).toBeVisible();
  if(errors.length)throw Error(errors.join('\n'));
  const image=join(target,theme+'.png');await page.screenshot({path:image,animations:'disabled'});
  results.push({theme,sha256:sha(await readFile(image)),initial,final});await ctx.close();
 }
 await writeFile(join(target,'result.json'),JSON.stringify({status:'passed',hostCommit:commit,hostLockSha256:lock,dependencyMode:'isolated-existing-installation-copy',evidence,results,limitations:['仅预览框 CSS 材质，不修改 shader 或源码导出','未修改原宿主；未运行全部 GPU 性能及发布验收']},null,2)+'\n');
 console.log(JSON.stringify({status:'passed',evidence,results}));
}finally{await browser?.close();if(server.exitCode===null){server.kill();await once(server,'exit');}}
