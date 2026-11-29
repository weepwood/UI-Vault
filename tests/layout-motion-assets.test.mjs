import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {posix} from 'node:path';
import {componentAssets,componentGeneratedEntries} from '../scripts/lib/component-assets.mjs';
import {buildRegistry,REGISTRY_ROOT} from '../scripts/lib/reuse-registry.mjs';
import {planRegistryInstall} from '../scripts/lib/registry-install.mjs';
import {readRegistryIndex,registryDependencyList,registryClosureSummary} from '../assets/core/registry-browser.js';
import {supportsRegistryPreview} from '../src/components/RegistryAssetPreview.jsx';
import {reorderIds} from '../src/components/SortableList.jsx';
test('登记组件自动生成映射唯一，预览可用，静态 import 闭包与实际安装一致',async()=>{
 const registry=await buildRegistry(REGISTRY_ROOT),index=readRegistryIndex(registry.index);
 const entries=componentGeneratedEntries();
 assert.equal(new Set(entries.map(([,dest])=>dest)).size,entries.length);
 for(const asset of componentAssets){
  assert.ok(supportsRegistryPreview(asset.id),asset.id);
  const plan=planRegistryInstall(registry,[asset.id]),files=new Set(plan.files.map(f=>f.path));
  const summary=registryClosureSummary(registryDependencyList(index,asset.id));
  assert.equal(summary.complete,true);assert.deepEqual(summary.conflicts,[]);
  assert.deepEqual(summary.files,plan.files.map(({path,sha256})=>({path,sha256})));
  assert.deepEqual(Object.fromEntries(summary.runtime),plan.runtime);
  for(const file of plan.files.filter(f=>/^src\/components\/.+\.(?:jsx|js|ts)$/.test(f.path))){
   const source=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true);
   for(const statement of source.statements){
    if(!ts.isImportDeclaration(statement)&&!ts.isExportDeclaration(statement))continue;
    if(!statement.moduleSpecifier||!ts.isStringLiteral(statement.moduleSpecifier))continue;
    const spec=statement.moduleSpecifier.text;
    if(spec.startsWith('.')){
     const target=posix.normalize(posix.join(posix.dirname(file.path),spec));
     assert.ok(files.has(target)||files.has(target.replace(/\.(?:jsx|js)$/,'.d.ts')),asset.id+': '+file.path+' -> '+target);
    }else{
     const name=spec.startsWith('@')?spec.split('/').slice(0,2).join('/'):spec.split('/')[0];
     assert.ok(Object.hasOwn(plan.runtime,name),asset.id+': missing '+name);
    }
   }
  }
 }
});
test('索引闭包明确报告缺失摘要与文件、运行依赖冲突',()=>{
 const item={files:[{path:'x',sha256:'a'}],runtime:[['react','19']]};
 const summary=registryClosureSummary([item,{files:[{path:'X',sha256:'b'}],runtime:[['react','18']]},{runtime:[]}]);
 assert.equal(summary.complete,false);assert.deepEqual(summary.conflicts,['文件：X','依赖：react']);assert.equal(summary.files.length,1);
});
test('排序是受控 ID 变换，不修改源数组，未知目标不改变顺序',()=>{
 const ids=Object.freeze(['a','b','c','d']);
 assert.deepEqual(reorderIds(ids,'a','c'),['b','c','a','d']);
 assert.deepEqual(reorderIds(ids,'d','a'),['d','a','b','c']);
 for(const [a,b] of [['x','a'],['a','x'],['a','a']])assert.deepEqual(reorderIds(ids,a,b),ids);
 assert.deepEqual(ids,['a','b','c','d']);
});
