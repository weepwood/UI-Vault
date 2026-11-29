// Real background-effects Studio integration from a fixed Git tree and installed Registry.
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
const registryDir=join(target,'registry-source'),ids=['foundation-react-hex-color'];
await writeRegistry(resolve(REGISTRY_ROOT),registryDir);
run(process.execPath,['scripts/install-registry.mjs','--host-check',registryDir,target,...ids]);
run(process.execPath,['scripts/install-registry.mjs',registryDir,target,...ids]);
const registry=await readLocalRegistry(registryDir),evidence=await verifyRegistrySnapshot(registry,ids,target);
if(!evidence.verified)throw Error('Registry 验证失败');
const control=join(target,'src/components/ControlField.tsx');
let source=await readFile(control,'utf8');
const start=source.indexOf('  if (control.kind === "color") {'),end=source.indexOf('  if (control.kind === "range") {');
if(start<0||end<=start)throw Error('宿主结构变化');
source="import { HexColorInput } from '../../ui-foundation/src/components/MaterialColorInput.jsx';\nimport '../../ui-foundation/materials/material.css';\n"+source.slice(0,start)+`  if (control.kind === "color") {
    return <div className="flex flex-col gap-2 ui-material-editor" style={{"--ui-surface":"var(--panel-2)","--ui-text":"var(--text-1)","--ui-border-strong":"var(--border-2)","--ui-accent":"var(--color-accent)"} as CSSProperties}>
      {label}<span className="flex items-center gap-2">
       <input type="color" aria-label={controlLabel(control.label)} value={String(value)} onChange={e=>onChange(e.target.value)}/>
       <HexColorInput label={controlLabel(control.label)+" HEX"} color={String(value)} onCommit={onChange}/>
      </span></div>;
  }

`+source.slice(end);
await writeFile(control,source);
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
  const fields=page.locator('.ui-material-editor .material-hex-input'),field=fields.first(),native=page.locator('.ui-material-editor input[type=color]').first();
  await expect(fields).toHaveCount(2);
  const initial=await native.inputValue();await field.fill('#12');await expect(field).toHaveAttribute('aria-invalid','true');await field.press('Enter');await expect(native).toHaveValue(initial);
  await field.fill('#123456');await field.press('Enter');await expect(native).toHaveValue('#123456');
  await field.fill('#abcdef');await field.press('Escape');await expect(field).toHaveValue('#123456');
  await native.fill('#654321');await expect(field).toHaveValue('#654321');
  await expect(page.locator('canvas').first()).toBeVisible();
  if(errors.length)throw Error(errors.join('\n'));
  const image=join(target,theme+'.png');await page.screenshot({path:image,animations:'disabled'});
  results.push({theme,sha256:sha(await readFile(image)),initial,final:await native.inputValue()});await ctx.close();
 }
 await writeFile(join(target,'result.json'),JSON.stringify({status:'passed',hostCommit:commit,hostLockSha256:lock,dependencyMode:'isolated-existing-installation-copy',evidence,results,limitations:['未修改原宿主','未运行全部效果 GPU 性能及发布验收']},null,2)+'\n');
 console.log(JSON.stringify({status:'passed',evidence,results}));
}finally{await browser?.close();if(server.exitCode===null){server.kill();await once(server,'exit');}}
