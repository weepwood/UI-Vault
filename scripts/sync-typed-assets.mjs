// Canonical TypeScript -> compatibility source/declarations, deterministic and checked.
// Do not hand edit generated files. Keep legacy paths for older JS consumers and v1 Registry.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {componentGeneratedEntries} from './lib/component-assets.mjs';
const out=await mkdtemp(join(tmpdir(),'ui-vault-typed-'));
const entries=componentGeneratedEntries();
entries.push(['scripts/typed/registry-install.mjs','scripts/lib/registry-install.mjs'],['scripts/typed/registry-install.d.mts','scripts/lib/registry-install.d.mts'],['scripts/typed/registry-contract.d.mts','scripts/lib/registry-contract.d.mts']);
for(const name of ['shared/primitive-contract','react/UiPrimitives','react/UiButton','react/UiInput','react/UiSwitch','vue/src/components/UiPrimitives'])entries.push(['src/typed/adapters/'+name+'.d.ts','subprojects/ui-foundation-kit/adapters/'+name+'.d.ts']);
entries.push(['scripts/typed/reuse-registry.mjs','scripts/lib/reuse-registry.mjs'],['scripts/typed/reuse-registry.d.mts','scripts/lib/reuse-registry.d.mts']);
entries.push(['src/typed/core/workbench-state.js','assets/core/workbench-state.js'],['src/typed/core/workbench-state.d.ts','assets/core/workbench-state.d.ts']);
// 规范 TS 的目录决定产物位置；导入路径在生成时上移一层，调用方与公开路径保持不变。
//   src/typed/core/X.ts        → assets/core/X.js（仅运行时；assets/ 不发布 .d.ts，workbench-state 除外）
//   src/typed/components/X.tsx → src/components/X.jsx + .d.ts
//   src/typed/X.tsx            → src/X.jsx + .d.ts；app.ts 例外，产物为 assets/app.js
const core=(destination,text)=>destination.startsWith('assets/core/')?
  text.replaceAll("from '../../../assets/core/","from './"):text;
const components=(destination,text)=>destination.startsWith('src/components/')?
  text.replaceAll("from '../../components/","from './").replaceAll("from '../components/","from './components/"):text;
// 先匹配指向未转换源码的特定路径，其余含两级以上 ../ 的导入统一上移一层。
const liftImports=(destination,text)=>{
 const specific=components(destination,core(destination,text));
 return specific!==text?specific:text.replace(/from '(?:\.\.\/)+(?=\.\.\/)/g,m=>m.slice(0,-3));
};
// 已由显式条目或 Registry 登记的产物不重复登记；其余规范源按所在目录自动登记。
const registered=new Set(entries.map(entry=>Array.isArray(entry)?entry[1]:entry.destination));
// 以 -types.ts 结尾的文件只含类型，不生成运行时文件。
const sources=dir=>readdirSync(dir).filter(name=>/\.tsx?$/.test(name)&&!name.endsWith('.d.ts')&&!/-types\.ts$/.test(name)).sort();
const outputExtension=source=>source.endsWith('.tsx')?'jsx':'js';
const add=source=>{
 const stem=source.replace(/\.tsx?$/,'');
 const targets=source.startsWith('src/typed/core/')?[['js','assets/core/'+stem.slice('src/typed/core/'.length)+'.js']]:
  source==='src/typed/app.ts'?[['js','assets/app.js']]:
  [['js','src/'+(source.startsWith('src/typed/components/')?'components/':'')+stem.split('/').at(-1)+'.'+outputExtension(source)],
   ['d.ts','src/'+(source.startsWith('src/typed/components/')?'components/':'')+stem.split('/').at(-1)+'.d.ts']];
 for(const [kind,destination] of targets)
  if(!registered.has(destination)){registered.add(destination);entries.push({source:`${stem}.${kind}`,destination,rewrite:liftImports});}
};
for(const name of sources('src/typed/core'))add('src/typed/core/'+name);
for(const name of sources('src/typed/components'))add('src/typed/components/'+name);
for(const name of sources('src/typed'))add('src/typed/'+name);
const verify=process.argv.includes('--check');
try{
 execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'-p','tsconfig.json','--noEmit','false','--declaration','--outDir',out,'--rootDir','.','--noEmitOnError','true','--newLine','lf'],{stdio:'inherit'});
 const destinations=entries.map(entry=>Array.isArray(entry)?entry[1]:entry.destination);
 if(new Set(destinations).size!==destinations.length)throw Error('重复的类型产物目标');
 const payloads=await Promise.all(entries.map(async entry=>{
  const [source,destination]=Array.isArray(entry)?entry:[entry.source,entry.destination];
  let emitted=await readFile(join(out,source),'utf8');
  // Registry 登记的数组条目同样来自 src/typed，需要上移导入；adapters 与 scripts 的条目原样输出。
  const rewrite=Array.isArray(entry)?(source.startsWith('src/typed/')&&!source.startsWith('src/typed/adapters/')?liftImports:null):entry.rewrite;
  return {destination,content:'// Generated from canonical TypeScript by npm run types:sync; do not edit.\n'+(rewrite?rewrite(destination,emitted):emitted)};
 }));
 let stale=0;
 // 数组项沿用 [来源, 目标] 的历史写法；对象项额外带产物改写函数。
 for(const {destination,content} of payloads){
  if(verify){
   const current=await readFile(destination,'utf8').catch(()=>null);
   if(current!==content){console.error('类型化兼容产物过期：'+destination);stale++;}
  }else await writeFile(destination,content);
 }
 if(stale)process.exitCode=1;
 else console.log('严格 TypeScript 与 '+entries.length+' 个兼容产物'+(verify?'一致性检查':'生成')+'通过');
}finally{await rm(out,{recursive:true,force:true});}
