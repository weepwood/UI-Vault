// Canonical TypeScript -> compatibility source/declarations, deterministic and checked.
// Do not hand edit generated files. Keep legacy paths for older JS consumers and v1 Registry.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {componentGeneratedEntries} from './lib/component-assets.mjs';
const out=await mkdtemp(join(tmpdir(),'ui-vault-typed-'));
const entries=componentGeneratedEntries();
entries.push(['scripts/typed/registry-install.mjs','scripts/lib/registry-install.mjs'],['scripts/typed/registry-install.d.mts','scripts/lib/registry-install.d.mts'],['scripts/typed/registry-contract.d.mts','scripts/lib/registry-contract.d.mts']);
for(const name of ['shared/primitive-contract','react/UiPrimitives','react/UiButton','react/UiInput','react/UiSwitch','vue/src/components/UiPrimitives'])entries.push(['src/typed/adapters/'+name+'.d.ts','subprojects/ui-foundation-kit/adapters/'+name+'.d.ts']);
entries.push(['scripts/typed/reuse-registry.mjs','scripts/lib/reuse-registry.mjs'],['scripts/typed/reuse-registry.d.mts','scripts/lib/reuse-registry.d.mts']);
entries.push(['src/typed/workbench-state.js','assets/core/workbench-state.js'],['src/typed/workbench-state.d.ts','assets/core/workbench-state.d.ts']);
// 工作台入口层：规范 TS 位于 src/typed/，产物写回 src/ 下的既有路径，相对导入因此上移一层。
const liftImports=text=>text.replaceAll("from '../../","from '../");
for(const name of ['source-highlight','source-highlight-worker','workbench-reducer','useCatalogResults','useDirectoryDisclosure','useCommandPalette'])
 entries.push({source:`src/typed/${name}.js`,destination:`src/${name}.js`,rewrite:liftImports},
  {source:`src/typed/${name}.d.ts`,destination:`src/${name}.d.ts`,rewrite:liftImports});
const verify=process.argv.includes('--check');
try{
 execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'-p','tsconfig.json','--noEmit','false','--declaration','--outDir',out,'--rootDir','.','--noEmitOnError','true','--newLine','lf'],{stdio:'inherit'});
 const destinations=entries.map(entry=>Array.isArray(entry)?entry[1]:entry.destination);
 if(new Set(destinations).size!==destinations.length)throw Error('重复的类型产物目标');
 const payloads=await Promise.all(entries.map(async entry=>{
  const [source,destination]=Array.isArray(entry)?entry:[entry.source,entry.destination];
  let emitted=await readFile(join(out,source),'utf8');
  // The workbench model is emitted into assets/core rather than src/typed.
  if(source.startsWith('src/typed/workbench-state.'))emitted=emitted.replaceAll("from '../../assets/core/","from './");
  const rewrite=Array.isArray(entry)?null:entry.rewrite;
  return {destination,content:'// Generated from canonical TypeScript by npm run types:sync; do not edit.\n'+(rewrite?rewrite(emitted):emitted)};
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
