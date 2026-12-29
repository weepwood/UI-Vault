// Canonical TypeScript -> compatibility source/declarations, deterministic and checked.
// Do not hand edit generated files. Keep legacy paths for older JS consumers and v1 Registry.
import {syncSelectEmbeds} from './lib/select-embeds.mjs';
import {transform} from 'esbuild';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {generatedHeader,typedOutputPlan,typedOutputProblems,embeddedOutputPlan} from './lib/typed-outputs.mjs';

const root=process.cwd();
const entries=typedOutputPlan(root);
const problems=typedOutputProblems(root,entries);
if(problems.length){
 console.error(problems.join('\n'));
 process.exit(1);
}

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
// --list 是只读检查，成功时输出包含规范源码、兼容产物和内嵌段的 JSON 归属表。
const list=process.argv.includes('--list');
const verify=list||process.argv.includes('--check');
let stale=0;
async function sync({source,destination},content){
 const current=await readFile(destination,'utf8').catch(error=>{
  if(error.code!=='ENOENT')throw error;
  return null;
 });
 if(current===content)return;
 if(verify){
  console.error('类型化兼容产物过期：'+destination+' ← '+source);
  stale++;
 }else await writeFile(destination,content);
}

// 只更新登记 Demo 中已标记的协议段，保留各自的 HTML、样式和交互实现。
async function syncBridges(){
 const bridges=embeddedOutputPlan(entries,await import('../assets/core/demo-parameters.js'));
 const {motionBridgeSource,parameterCoreSource}=await import('./lib/motion-bridge.mjs');
 const core=(await readFile('assets/core/demo-parameters.js','utf8')).replace(/^export /gm,'').trim();
 for(const bridge of bridges){
  const path=bridge.destination;
  const source=bridge.kind==='motion-bridge'?motionBridgeSource(bridge.id):parameterCoreSource(bridge,core);
  const html=await readFile(path,'utf8');
  const start=source.slice(0,source.indexOf('\n')),end=source.slice(source.lastIndexOf('\n')+1);
  const from=html.indexOf(start),to=html.indexOf(end);
  if(from<0||to<=from||html.lastIndexOf(start)!==from||html.lastIndexOf(end)!==to)throw Error('参数协议标记缺失或重复：'+path);
  await sync(bridge,html.slice(0,from)+source+html.slice(to+end.length));
 }
 return bridges;
}

const out=await mkdtemp(join(tmpdir(),'ui-vault-typed-'));
try{
 execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'-p','tsconfig.json','--noEmit','false','--declaration','--outDir',out,'--rootDir','.','--noEmitOnError','true','--newLine','lf'],{stdio:'inherit'});
 const payloads=await Promise.all(entries.map(async entry=>{
  const {emitted:compiledPath,destination}=entry;
  let emitted=await readFile(join(out,compiledPath),'utf8');
  if(compiledPath==='scripts/typed/registry-install.mjs')emitted=emitted.replace('../../src/typed/core/registry-browser.js','../../assets/core/registry-browser.js');
  // 兼容路径保持 ESM 导出、函数及类名称。较小模块保留只压空白的结果，避免名称辅助函数反而增重。
  // 内嵌协议另需按行移除 export，仍保持原样。
  if(destination.startsWith('assets/core/')&&destination.endsWith('.js')&&destination!=='assets/core/demo-parameters.js'){
   const options={minifyWhitespace:true,charset:'utf8',target:'es2022'};
   const [plain,compact]=await Promise.all([
    transform(emitted,options),
    transform(emitted,{...options,minifySyntax:true,minifyIdentifiers:true,keepNames:true})
   ]);
   emitted=Buffer.byteLength(compact.code)<Buffer.byteLength(plain.code)?compact.code:plain.code;
  }
  if(compiledPath.startsWith('src/typed/')&&!compiledPath.startsWith('src/typed/adapters/'))emitted=liftImports(destination,emitted);
  return {entry,content:generatedHeader+'\n'+emitted};
 }));
 for(const {entry,content} of payloads)await sync(entry,content);
 // 先核对 JS，再加载协议生成器，避免在检查模式执行过期的兼容代码。
 const bridges=stale?[]:await syncBridges();
 const menus=stale?[]:await syncSelectEmbeds(root,sync);
 if(stale)process.exitCode=1;
 else if(list)console.log(JSON.stringify([...entries,...bridges,...menus],null,2));
 else console.log('严格 TypeScript、'+entries.length+' 个兼容产物和 '+bridges.length+' 个内嵌协议、'+menus.length+' 份统一菜单'+(verify?'一致性检查':'生成')+'通过');
}finally{await rm(out,{recursive:true,force:true});}
