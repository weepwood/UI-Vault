// Canonical TypeScript -> compatibility source/declarations, deterministic and checked.
// Do not hand edit generated files. Keep legacy paths for older JS consumers and v1 Registry.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const out=await mkdtemp(join(tmpdir(),'ui-vault-typed-'));
const names=['MaterialColorInput','GradientStopEditor','ShadowLayerEditor','ContinuousDisclosure','material-contract','material-history'];
const entries=names.flatMap((name,i)=>[i<4?name+'.jsx':name+'.js',name+'.d.ts']).map(name=>['src/typed/'+name,'src/components/'+name]);
entries.push(...['SpringDisclosure.jsx','SpringDisclosure.d.ts','spring-motion.js','spring-motion.d.ts'].map(name=>['src/typed/'+name,'src/components/'+name]));
entries.push(['scripts/typed/registry-install.mjs','scripts/lib/registry-install.mjs'],['scripts/typed/registry-install.d.mts','scripts/lib/registry-install.d.mts'],['scripts/typed/registry-contract.d.mts','scripts/lib/registry-contract.d.mts']);
for(const name of ['shared/primitive-contract','react/UiPrimitives','react/UiButton','react/UiInput','react/UiSwitch','vue/src/components/UiPrimitives'])entries.push(['src/typed/adapters/'+name+'.d.ts','subprojects/ui-foundation-kit/adapters/'+name+'.d.ts']);
entries.push(['scripts/typed/reuse-registry.mjs','scripts/lib/reuse-registry.mjs'],['scripts/typed/reuse-registry.d.mts','scripts/lib/reuse-registry.d.mts']);
entries.push(['src/typed/workbench-state.js','assets/core/workbench-state.js'],['src/typed/workbench-state.d.ts','assets/core/workbench-state.d.ts']);
const verify=process.argv.includes('--check');
try{
 execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'-p','tsconfig.json','--noEmit','false','--declaration','--outDir',out,'--rootDir','.','--noEmitOnError','true','--newLine','lf'],{stdio:'inherit'});
 const destinations=entries.map(([,destination])=>destination);
 if(new Set(destinations).size!==destinations.length)throw Error('重复的类型产物目标');
 const payloads=await Promise.all(entries.map(async ([source,destination])=>{
  let emitted=await readFile(join(out,source),'utf8');
  // The workbench model is emitted into assets/core rather than src/typed.
  if(source.startsWith('src/typed/workbench-state.'))emitted=emitted.replaceAll("from '../../assets/core/","from './");
  return {destination,content:'// Generated from canonical TypeScript by npm run types:sync; do not edit.\n'+emitted};
 }));
 let stale=0;
 for(const {destination,content} of payloads){
  if(verify){
   const current=await readFile(destination,'utf8').catch(()=>null);
   if(current!==content){console.error('类型化兼容产物过期：'+destination);stale++;}
  }else await writeFile(destination,content);
 }
 if(stale)process.exitCode=1;
 else console.log('严格 TypeScript 与 '+entries.length+' 个兼容产物'+(verify?'一致性检查':'生成')+'通过');
}finally{await rm(out,{recursive:true,force:true});}
