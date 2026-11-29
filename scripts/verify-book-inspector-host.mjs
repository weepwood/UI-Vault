// Real isolated Book3D inspector trial. No private source enters this repository.
import {execFileSync,spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,realpath,stat} from 'node:fs/promises';
import {resolve,join,dirname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const data=await realpath(process.env.UI_VAULT_DATA);
const host=await realpath(process.env.UI_VAULT_BOOK_HOST);
const commit=process.env.UI_VAULT_BOOK_COMMIT;
const vaultCommit=process.env.UI_VAULT_INSPECTOR_COMMIT;
const name=process.env.UI_VAULT_TRIAL_NAME;
const browserPath=process.env.UI_VAULT_CHROMIUM;
if(![commit,vaultCommit].every(v=>/^[a-f0-9]{40}$/.test(v||''))||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||''))throw Error('固定提交及试验名称必填');
if([root,host].some(p=>p===data||p.startsWith(data+sep)||data.startsWith(p+sep)))throw Error('独立私有目录必填');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const run=(file,args,options={})=>execFileSync(file,args,{cwd:root,stdio:'pipe',maxBuffer:32*1024*1024,...options});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const delivery=join(data,'deliveries','fourth-number-control');
const lock=JSON.parse(await readFile(join(delivery,'UI-ASSET-LOCK.json'),'utf8'));
if(lock.asset!=='private-todo-number-control')throw Error('交付身份错误');
run(process.execPath,['scripts/product-registry.mjs','preflight',lock.asset,lock.snapshot,'fourth-number-control']);
const target=join(data,'reuse-trial',name);
await mkdir(target,{mode:0o700});
const archive=run('git',['-C',host,'archive',commit,'src','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts']);
run('tar',['-x','-C',target],{input:archive,stdio:['pipe','pipe','pipe']});
for(const file of lock.files){
 const bytes=await readFile(join(delivery,file.path));
 if(hash(bytes)!==file.sha256)throw Error('交付摘要错误');
 const dest=join(target,'src/reuse',file.path.replace(/^src\//,''));
 await mkdir(dirname(dest),{recursive:true});await writeFile(dest,bytes,{flag:'wx'});
}
const colorPath='src/components/MaterialColorInput.jsx';
const color=run('git',['show',vaultCommit+':'+colorPath]);
await writeFile(join(target,'src/reuse/MaterialColorInput.jsx'),color,{flag:'wx'});
await writeFile(join(target,'src/reuse/MaterialColorInput.d.ts'),"export function HexColorInput(props:{color:string;disabled?:boolean;onCommit:(color:string)=>void;label?:string}):import('react').ReactNode;\n");
await writeFile(join(target,'src/reuse/design-system/Controls.d.ts'),"import type {InputHTMLAttributes,PointerEventHandler,ReactNode} from 'react';\nexport function NumberControl(props:{label:string;min:number;max:number;unit?:string;disabled?:boolean;minusDisabled?:boolean;plusDisabled?:boolean;onStep:(delta:number)=>void;inputProps?:InputHTMLAttributes<HTMLInputElement>;onStepPointerDown?:PointerEventHandler<HTMLButtonElement>}):ReactNode;\n");
const main=join(target,'src/main.tsx');
let source=await readFile(main,'utf8');
const replace=(from,to)=>{if(source.split(from).length!==2)throw Error('宿主结构不匹配: '+from.slice(0,80));source=source.replace(from,to);};
source="import {NumberControl} from './reuse/design-system/Controls.jsx'\nimport {HexColorInput} from './reuse/MaterialColorInput.jsx'\n"+source;
replace('<div className="number-field"><input aria-label={label+\' 数值\'}','{label===\'内页数量\'?<NumberControl label={label+\' 数值\'} min={min} max={max} unit={unit} minusDisabled={value<=min} plusDisabled={value>=max} onStepPointerDown={e=>e.preventDefault()} onStep={delta=>{const n=commitNumber(draft,value,min,max,step);const next=Math.max(min,Math.min(max,n+delta));setDraft(String(next));if(next!==value)onChange(next)}} inputProps={{value:draft,onChange:e=>setDraft(e.target.value),onBlur:commit,onKeyDown:e=>{if(e.key===\'Enter\')e.currentTarget.blur();if(e.key===\'Escape\'){e.preventDefault();cancelled.current=true;e.currentTarget.blur()}}}}/>:<div className="number-field"><input aria-label={label+\' 数值\'}');
replace('<small>{unit}</small></div></div><input aria-label={label}', '<small>{unit}</small></div>}</div><input aria-label={label}');
replace('<label className="color"><span>{label}</span><input type="color" value={config[k]} onChange={e=>change(k,e.target.value)}/><code>{config[k]}</code></label>','<div className="color"><span>{label}</span><input aria-label={label} type="color" value={config[k]} onChange={e=>change(k,e.target.value)}/><HexColorInput label={label+\' HEX\'} color={config[k]} onCommit={v=>change(k,v)}/></div>');
await writeFile(main,source);
const css=join(target,'src/style.css');
await writeFile(css,(await readFile(css,'utf8'))+`\n/* isolated inspector adaptation; do not import TODO global theme */
.range-head .number-control{display:flex;align-items:center;gap:2px;min-width:0}
.range-head .number-step{width:25px;min-width:25px;height:26px;padding:0;display:grid;place-items:center}
.range-head .number-value{min-width:0}
.range-head .number-value input.number-field{width:48px;min-width:0;padding:3px;text-align:center;font:inherit}
.color .material-hex-input{width:84px;min-width:0;font:inherit;font-family:monospace;padding:3px}
.color .material-hex-input[aria-invalid=true]{outline:2px solid #b45309}
`);
const manifestBefore=hash(await readFile(join(target,'package-lock.json')));
const useExisting=process.env.UI_VAULT_BOOK_USE_EXISTING==='1';
if(useExisting){
 if(hash(await readFile(join(host,'package-lock.json')))!==manifestBefore)throw Error('现有宿主锁与固定提交不一致');
 run('cp',['-cR',join(host,'node_modules'),join(target,'node_modules')]);
 run('npm',['ls','--depth=0'],{cwd:target,stdio:'inherit'});
}else run('npm',['ci','--offline','--ignore-scripts','--no-audit','--no-fund'],{cwd:target,stdio:'inherit'});
if(hash(await readFile(join(target,'package-lock.json')))!==manifestBefore)throw Error('宿主锁文件被修改');
run('npm',['run','build'],{cwd:target,stdio:'inherit'});
const require=createRequire(join(target,'package.json'));
const {chromium}=require('playwright');
const {expect}=require('@playwright/test');
await stat(browserPath);
const server=spawn(process.execPath,[join(target,'node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','0','--strictPort'],{cwd:target,stdio:['ignore','pipe','pipe']});
let browser;
try{
 const base=await new Promise((ok,fail)=>{
  let output='';const timer=setTimeout(()=>fail(Error('preview startup timeout')),15000);
  server.stdout.on('data',b=>{output+=b.toString();const m=/http:\/\/127\.0\.0\.1:(\d+)\//.exec(output);if(m){clearTimeout(timer);ok(m[0]);}});
  server.once('exit',code=>{clearTimeout(timer);fail(Error('preview exit '+code));});
 });
 browser=await chromium.launch({executablePath:browserPath,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>{errors.push(String(e));console.error('BROWSER_PAGE_ERROR',String(e));});
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'内页',exact:true}).click();
 const field=page.getByRole('spinbutton',{name:'内页数量 数值',exact:true});
 const plus=page.getByRole('button',{name:'内页数量 数值增加',exact:true});
 await expect(field).toHaveValue('12');
 await plus.click();await expect(field).toHaveValue('13');
 await field.fill('17');await field.press('Enter');await expect(field).toHaveValue('17');
 await field.fill('22');await field.press('Escape');await expect(field).toHaveValue('17');
 await field.fill('999');await field.press('Enter');await expect(field).toHaveValue('40');await expect(plus).toBeDisabled();
 await page.screenshot({path:join(target,'number-result.png'),animations:'disabled'});
 await page.getByRole('button',{name:'场景',exact:true}).click();
 await expect(page.getByLabel('背景 HEX',{exact:true})).toBeVisible();
 const hex=page.getByLabel('背景 HEX',{exact:true});
 const initial=await hex.inputValue();
 await hex.fill('#12');await expect(hex).toHaveAttribute('aria-invalid','true');await hex.press('Enter');await expect(hex).toHaveValue(initial);
 await hex.fill('#123456');await hex.press('Enter');await expect(hex).toHaveValue('#123456'.toUpperCase());
 await expect(page.locator('.viewport')).toHaveCSS('background-color','rgb(18, 52, 86)');
 await hex.fill('#abcdef');await hex.press('Escape');await expect(hex).toHaveValue('#123456'.toUpperCase());
 await expect(page.locator('canvas').first()).toBeVisible();
 if(errors.length)throw Error(errors.join('\n'));
 const image=join(target,'reuse-result.png');await page.screenshot({path:image,animations:'disabled'});
 const report={status:'passed',hostProject:'Book3D-Studio',hostCommit:commit,sourceAsset:lock.asset,sourceCommit:lock.commit,snapshot:lock.snapshot,sourceFiles:lock.files.map(({path,sha256})=>({path,sha256})),colorSource:{commit:vaultCommit,path:colorPath,sha256:hash(color)},hostLockSha256:manifestBefore,dependencyMode:useExisting?'isolated-copy-of-existing-installation':'offline-npm-ci',checks:[useExisting?'固定锁一致、现有依赖隔离副本及构建':'真实宿主锁文件离线安装及构建','页数步进、输入确认、取消、上限','HEX 非法拒绝、确认、取消','真实画布挂载、无 pageerror'],limitations:['原宿主未改动','未完成双主题及全量业务回归','独立试验证据，尚未晋升正式资产'],imageSha256:hash(await readFile(image))};
 await writeFile(join(target,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser?.close();if(server.exitCode===null){server.kill();await once(server,'exit');}}
