// Fixed source TODO gallery; never touch original task data, worktree or dependencies.
import {execFileSync,spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readLocalRegistry} from './install-registry.mjs';
import {verifyRegistrySnapshot,registryFingerprint} from './lib/registry-install.mjs';
const root=await realpath('.'),data=await realpath(process.env.UI_VAULT_DATA),host=await realpath(process.env.UI_VAULT_TODO_HOST);
const name=process.env.UI_VAULT_TODO_TRIAL,commit=process.env.UI_VAULT_TODO_COMMIT;
if(!/^[a-f0-9]{40}$/.test(commit||'')||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||'')||[root,host].some(p=>p===data||p.startsWith(data+sep)||data.startsWith(p+sep)))throw Error('固定提交、独立目录及新试验名必填');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const run=(file,args,opts={})=>execFileSync(file,args,{cwd:root,maxBuffer:128*1024*1024,stdio:'pipe',...opts});
const sha=b=>createHash('sha256').update(b).digest('hex');
const target=join(data,'reuse-trial',name);await mkdir(target,{mode:0o700});
const originalStatus=run('git',['-C',host,'status','--porcelain'],{encoding:'utf8'});
run('tar',['-x','-C',target],{input:run('git',['-C',host,'archive',commit,'src','public','index.html','capture.html','package.json','package-lock.json','vite.config.js','scripts'])});
const lock=sha(await readFile(join(target,'package-lock.json')));
if(lock!==sha(await readFile(join(host,'package-lock.json'))))throw Error('宿主锁与固定提交不一致');
run('npm',['ci','--offline','--ignore-scripts','--no-audit','--no-fund'],{cwd:target,stdio:'inherit'});
if(sha(await readFile(join(target,'package-lock.json')))!==lock)throw Error('隔离宿主锁变化');
const registryDir=resolve('dist/registry'),ids=['foundation-react-sortable-list'];
run(process.execPath,['scripts/install-registry.mjs','--host-check',registryDir,target,...ids],{stdio:'inherit'});
run(process.execPath,['scripts/install-registry.mjs',registryDir,target,...ids],{stdio:'inherit'});
const registry=await readLocalRegistry(registryDir),verified=await verifyRegistrySnapshot(registry,ids,target);
if(!verified.verified)throw Error('安装失败');
const gallery=join(target,'src/design-system/ComponentGallery.jsx');
const original=await readFile(gallery,'utf8'),anchor=' <GallerySection title="反馈与空状态"';
if(original.split(anchor).length!==2)throw Error('宿主结构变化');
const fixture=`
function RegistrySortableSample(){
 const initial=[{id:'a',label:'确认需求'},{id:'b',label:'完成设计'},{id:'c',label:'验收交付'}];
 const [items,setItems]=useState(initial);
 return <section className="todo-registry-sortable" aria-label="Registry 排序资产" style={{'--ui-surface':'var(--panel)','--ui-text':'var(--text)','--ui-muted':'var(--muted)','--ui-border':'var(--border)','--ui-accent':'var(--accent)'}}>
  <SortableList items={items} label="交付阶段" onReorder={ids=>setItems(ids.map(id=>items.find(item=>item.id===id)))}/>
  <button type="button" onClick={()=>setItems(initial)}>重置交付阶段</button>
 </section>;
}
`;
const source="import {SortableList} from '../../ui-foundation/src/components/SortableList.jsx';\nimport '../../ui-foundation/assets/ui/layout-motion.css';\n"+original.replace(anchor,' <GallerySection title="Registry 复用排序" caption="隔离示例，不写入任务。"><RegistrySortableSample/></GallerySection>\n'+anchor)+fixture;
await writeFile(gallery,source);
run('npm',['run','build'],{cwd:target,stdio:'inherit'});
const require=createRequire(join(target,'package.json')),{chromium,expect}=require('@playwright/test');
const server=spawn(process.execPath,[join(target,'node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','0','--strictPort'],{cwd:target,stdio:['ignore','pipe','pipe']});
let browser;
try{
 const base=await new Promise((ok,fail)=>{
  let output='';const timer=setTimeout(()=>fail(Error('preview timeout')),15000);
  server.stdout.on('data',b=>{output+=b.toString();const m=/http:\/\/127\.0\.0\.1:(\d+)\/[^\s]*/.exec(output);if(m){clearTimeout(timer);ok(m[0]);}});
  server.once('exit',c=>{clearTimeout(timer);fail(Error('preview exit '+c));});
 });
 browser=await chromium.launch({executablePath:process.env.UI_VAULT_CHROMIUM});
 const results=[];
 for(const theme of ['light','dark']){
  const ctx=await browser.newContext({viewport:{width:1440,height:920},colorScheme:theme,reducedMotion:'reduce'});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base);await page.locator('[data-view-key=inbox]').click();
  await page.locator('.rail').getByRole('button',{name:'设置',exact:true}).click();
  await page.getByRole('navigation',{name:'设置分类'}).getByRole('button',{name:'外观与布局'}).click();
  await page.getByRole('button',{name:theme==='light'?'浅色':'深色',exact:true}).click();
  await page.getByRole('navigation',{name:'设置分类'}).getByRole('button',{name:'组件展厅',exact:true}).click();
  const section=page.getByRole('region',{name:'Registry 排序资产'}),handle=section.getByRole('button',{name:'移动 确认需求'});
  await expect(handle).toBeVisible();const before=await page.evaluate(()=>globalThis.localStorage.getItem('todo-workbench-v1'));
  await handle.focus();await handle.press('Space');await expect(section.locator('[data-sortable-id=a]')).toHaveAttribute('data-dragging','true');
  await page.evaluate(()=>new Promise(resolve=>globalThis.requestAnimationFrame(()=>globalThis.requestAnimationFrame(resolve))));
  await handle.press('ArrowDown');await expect(page.locator('[aria-live]').filter({hasText:'over droppable area b'})).toHaveCount(1);await handle.press('Space');
  const order=()=>section.locator('[data-sortable-id]').evaluateAll(rows=>rows.map(e=>e.dataset.sortableId));
  await expect.poll(order).toEqual(['b','a','c']);
  await expect.poll(()=>page.evaluate(()=>globalThis.localStorage.getItem('todo-workbench-v1'))).toBe(before);
  const geometry=await section.evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));
  if(geometry.scroll>geometry.client+1||errors.length)throw Error('宿主溢出或页面异常 '+JSON.stringify({geometry,errors}));
  const file=join(target,theme+'.png');await section.screenshot({path:file});
  results.push({theme,order:await order(),geometry,sha256:sha(await readFile(file))});await ctx.close();
 }
 if(sha(await readFile(join(target,'package-lock.json')))!==lock||run('git',['-C',host,'status','--porcelain'],{encoding:'utf8'})!==originalStatus)throw Error('宿主状态变化');
 const report={status:'passed',commit,lockSha256:lock,registry:registryFingerprint(registry),verified,results,scope:'actual TODO app settings gallery; sample state only, no task reorder or storage writes'};
 await writeFile(join(target,'result.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));
}finally{await browser?.close();server.kill('SIGTERM');}
