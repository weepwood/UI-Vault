// Canonical TypeScript -> compatibility source/declarations, deterministic and checked.
// Do not hand edit generated files. Keep legacy paths for older JS consumers and v1 Registry.
import {transform} from 'esbuild';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {componentGeneratedEntries} from './lib/component-assets.mjs';
const entries=componentGeneratedEntries();
entries.push(['scripts/typed/registry-install.mjs','scripts/lib/registry-install.mjs'],['scripts/typed/registry-install.d.mts','scripts/lib/registry-install.d.mts'],['scripts/typed/registry-contract.d.mts','scripts/lib/registry-contract.d.mts']);
for(const name of ['shared/primitive-contract','react/UiPrimitives','react/UiButton','react/UiInput','react/UiSwitch','vue/src/components/UiPrimitives'])entries.push(['src/typed/adapters/'+name+'.d.ts','subprojects/ui-foundation-kit/adapters/'+name+'.d.ts']);
entries.push(['scripts/typed/reuse-registry.mjs','scripts/lib/reuse-registry.mjs'],['scripts/typed/reuse-registry.d.mts','scripts/lib/reuse-registry.d.mts']);
entries.push(['src/typed/core/workbench-state.js','assets/core/workbench-state.js'],['src/typed/core/workbench-state.d.ts','assets/core/workbench-state.d.ts']);
// 规范 TS 的目录决定产物位置；导入路径在生成时上移一层，调用方与公开路径保持不变。
//   src/typed/core/X.ts        → assets/core/X.js（仅运行时；assets/ 不发布 .d.ts，workbench-state 除外）
//   src/typed/components/X.tsx → src/components/X.jsx + .d.ts
//   src/typed/X.tsx            → src/X.jsx + .d.ts；app.ts 例外，产物为 assets/app.js
// 声明依赖保留在源码树内。兼容入口既可引用类型专用模块，也可使用 tsc 推导出的 import() 类型。
function liftImports(destination,text){
 const component=destination.startsWith('src/components/');
 const declaration=destination.endsWith('.d.ts');
 const corePath=declaration
  ? (component?'../typed/core/':destination.startsWith('src/')?'./typed/core/':'../../src/typed/core/')
  : (component?'../../assets/core/':'../assets/core/');
 if(destination.startsWith('assets/core/')){
  return declaration?text.replace(/(from |import\()(['"])\.\//g,'$1$2'+corePath):text;
 }
 return text.replace(/(from |import\()(['"])\.\.?\/core\//g,'$1$2'+corePath)
  .replace(/(from |import\()(['"])\.\.?\/workbench-types\.js/g,'$1$2'+(component?'../':'./')+'typed/workbench-types.js');
}
// Registry 已显式登记部分组件。其他源码按目录和扩展名映射到兼容路径。
const registered=new Set(entries.map(([,destination])=>destination));
for(const directory of ['core/','components/','']){
 const base='src/typed/'+directory;
 for(const name of readdirSync(base).sort()){
  if(!/\.tsx?$/.test(name)||name.endsWith('.d.ts')||name.endsWith('-types.ts'))continue;
  const stem=name.replace(/\.tsx?$/,'');
  const extension=name.endsWith('.tsx')?'.jsx':'.js';
  const target=directory==='core/'?'assets/core/':directory?'src/components/':name==='app.ts'?'assets/':'src/';
  for(const suffix of target.startsWith('assets/')?[extension]:[extension,'.d.ts']){
   const destination=target+stem+suffix;
   if(!registered.has(destination))entries.push([base+stem+suffix,destination]);
  }
 }
}

const verify=process.argv.includes('--check');
let stale=0;
async function sync(destination,content){
 const current=await readFile(destination,'utf8').catch(error=>{
  if(error.code!=='ENOENT')throw error;
  return null;
 });
 if(current===content)return;
 if(verify){
  console.error('类型化兼容产物过期：'+destination);
  stale++;
 }else await writeFile(destination,content);
}

// 只更新登记 Demo 中已标记的协议段，保留各自的 HTML、样式和交互实现。
async function syncBridges(){
 const {MOTION_DEMOS,FOUNDATION_PREVIEW}=await import('../assets/core/demo-parameters.js');
 const {motionBridgeSource}=await import('./lib/motion-bridge.mjs');
 const core=(await readFile('assets/core/demo-parameters.js','utf8')).replace(/^export /gm,'').trim();
 const full=[FOUNDATION_PREVIEW,'demos/effects/aurora-field/index.html','demos/components/liquid-orb/index.html','demos/layouts/warm-workbench/index.html'];
 const bridges=full.map(path=>[path,'/* UI Vault 参数核心开始 */\n'+core+'\n/* UI Vault 参数核心结束 */']);
 for(const [id,{preview}] of Object.entries(MOTION_DEMOS)){
  if(!/^[a-z0-9-]+$/.test(id)||!['components','curated','experiments'].some(folder=>preview==='demos/'+folder+'/'+id+'/index.html'))throw Error('动效预览路径无效：'+id);
  bridges.push([preview,motionBridgeSource(id)]);
 }
 for(const [path,source] of bridges){
  const html=await readFile(path,'utf8');
  const start=source.slice(0,source.indexOf('\n')),end=source.slice(source.lastIndexOf('\n')+1);
  const from=html.indexOf(start),to=html.indexOf(end);
  if(from<0||to<=from||html.lastIndexOf(start)!==from||html.lastIndexOf(end)!==to)throw Error('参数协议标记缺失或重复：'+path);
  await sync(path,html.slice(0,from)+source+html.slice(to+end.length));
 }
 return bridges.length;
}

const out=await mkdtemp(join(tmpdir(),'ui-vault-typed-'));
try{
 execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'-p','tsconfig.json','--noEmit','false','--declaration','--outDir',out,'--rootDir','.','--noEmitOnError','true','--newLine','lf'],{stdio:'inherit'});
 const destinations=entries.map(([,destination])=>destination);
 if(new Set(destinations).size!==destinations.length)throw Error('重复的类型产物目标');
 const payloads=await Promise.all(entries.map(async ([source,destination])=>{
  let emitted=await readFile(join(out,source),'utf8');
  if(source==='scripts/typed/registry-install.mjs')emitted=emitted.replace('../../src/typed/core/registry-browser.js','../../assets/core/registry-browser.js');
  // 对外纯函数保留名称，仅压缩空白。内嵌协议另需按行移除 export。
  if(destination.startsWith('assets/core/')&&destination.endsWith('.js')&&destination!=='assets/core/demo-parameters.js'){
   emitted=(await transform(emitted,{minifyWhitespace:true,charset:'utf8',target:'es2022'})).code;
  }
  if(source.startsWith('src/typed/')&&!source.startsWith('src/typed/adapters/'))emitted=liftImports(destination,emitted);
  return {destination,content:'// Generated from canonical TypeScript by npm run types:sync; do not edit.\n'+emitted};
 }));
 for(const {destination,content} of payloads)await sync(destination,content);
 // 先核对 JS，再加载协议生成器，避免在检查模式执行过期的兼容代码。
 const bridges=stale?0:await syncBridges();
 if(stale)process.exitCode=1;
 else console.log('严格 TypeScript、'+entries.length+' 个兼容产物和 '+bridges+' 个内嵌协议'+(verify?'一致性检查':'生成')+'通过');
}finally{await rm(out,{recursive:true,force:true});}
