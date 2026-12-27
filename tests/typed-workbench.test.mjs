import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {build} from 'esbuild';
import {ROOT} from '../scripts/lib/catalog.mjs';
import {componentGeneratedEntries} from '../scripts/lib/component-assets.mjs';
import {typedOutputPlan,typedOutputProblems,embeddedOutputPlan,generatedHeader} from '../scripts/lib/typed-outputs.mjs';
import {MOTION_DEMOS,FOUNDATION_ID,FOUNDATION_PREVIEW,parameterSchemaFor} from '../assets/core/demo-parameters.js';

test('主站兼容 JS 和 JSX 均有 TypeScript 源码，独立 Demo 不参与映射',()=>{
  for(const [compat,typed] of [['src','src/typed'],['src/components','src/typed/components'],['assets/core','src/typed/core'],['assets','src/typed']]){
    const names=compat==='assets'?['app.js']:readdirSync(join(ROOT,compat)).filter(name=>/\.jsx?$/.test(name));
    for(const name of names){
      const source=join(typed,name.replace(/\.js(x?)$/,'.ts$1'));
      assert.ok(readFileSync(join(ROOT,source),'utf8').trim(),source);
      assert.match(readFileSync(join(ROOT,compat,name),'utf8'),/^\/\/ Generated from canonical TypeScript/,name);
    }
  }
});

test('React 工作台与高亮 Worker 只从 TypeScript 源码解析本地依赖',async()=>{
  const {metafile}=await build({
    absWorkingDir:ROOT,entryPoints:['src/typed/react-workbench.tsx','src/typed/source-highlight-worker.ts'],
    bundle:true,packages:'external',write:false,metafile:true,jsx:'automatic',format:'esm',outdir:'dist'
  });
  const paths=Object.keys(metafile.inputs);
  for(const path of paths)assert.match(path,/^src\/typed\/.+\.tsx?$/,path);
  assert.ok(paths.includes('src/typed/useWorkbench.ts'));
  assert.ok(paths.includes('src/typed/core/catalog.ts'));
});

test('兼容文件、声明及内嵌协议可从目标反查规范源码，组件登记和自动映射共用一份计划',()=>{
  const outputs=typedOutputPlan(ROOT);
  assert.deepEqual(typedOutputProblems(ROOT,outputs),[]);
  const byPath=new Map(outputs.map(item=>[item.destination,item]));
  assert.equal(byPath.size,outputs.length);
  for(const {destination,source,emitted,kind} of outputs){
    assert.ok(readFileSync(join(ROOT,source),'utf8').trim(),source);
    assert.ok(readFileSync(join(ROOT,destination),'utf8').startsWith(generatedHeader+'\n'),destination);
    const suffix=kind==='declaration'?(source.endsWith('.mts')?'.d.mts':'.d.ts'):
      source.endsWith('.tsx')?'.jsx':source.endsWith('.mts')?'.mjs':'.js';
    assert.equal(emitted,source.replace(/\.(?:mts|tsx?)$/,suffix),destination);
    assert.ok(destination.endsWith(suffix),destination);
  }
  for(const [emitted,destination] of componentGeneratedEntries())assert.equal(byPath.get(destination).emitted,emitted);
  for(const [file,owner] of [
    ['assets/app.js','src/typed/app.ts'],
    ['assets/core/workbench-state.d.ts','src/typed/core/workbench-state.ts'],
    ['src/components/AIContext.d.ts','src/typed/components/AIContext.tsx'],
    ['src/components/material-contract.d.ts','src/typed/components/material-contract.ts'],
    ['scripts/lib/registry-install.mjs','scripts/typed/registry-install.mts'],
    ['scripts/lib/registry-contract.d.mts','scripts/typed/registry-contract.mts'],
    ['subprojects/ui-foundation-kit/adapters/react/UiButton.d.ts','src/typed/adapters/react/UiButton.ts']
  ])assert.equal(byPath.get(file)?.source,owner,file);
  assert.ok(!byPath.has('assets/core/catalog-manifest.d.ts'));
  const bridges=embeddedOutputPlan(outputs,{MOTION_DEMOS,FOUNDATION_ID,FOUNDATION_PREVIEW});
  assert.deepEqual(bridges.filter(item=>item.kind==='parameter-core').map(item=>item.id),
    [FOUNDATION_ID,'aurora-field','liquid-orb','warm-workbench']);
  assert.deepEqual(bridges.filter(item=>item.kind==='motion-bridge').map(item=>item.id),Object.keys(MOTION_DEMOS));
  for(const item of bridges){
    assert.equal(item.source,'src/typed/core/demo-parameters.ts');
    assert.equal(byPath.get(item.via).source,item.source);
    const html=readFileSync(join(ROOT,item.destination),'utf8');
    if(item.kind==='motion-bridge'){
      assert.equal(byPath.get(item.slot.via).source,item.slot.source);
      assert.equal(item.slot.source,'src/typed/core/motion-playground.ts');
      assert.equal(item.destination,MOTION_DEMOS[item.id].preview);
      assert.match(html,/UI Vault 单文件参数协议/);
    }else{
      assert.equal(item.generator,'scripts/lib/motion-bridge.mjs');
      assert.ok(['scoped','full'].includes(item.mode));
      assert.ok(parameterSchemaFor({source:'local',id:item.id,preview:item.destination}));
      assert.match(html,/UI Vault 参数核心开始/);
    }
  }
});

test('在内存中撤去生成映射，检查逐项报告残留，保留原文件且忽略手写脚本',()=>{
  const outputs=typedOutputPlan(ROOT);
  // 以现有公开产物作为只读夹具，模拟规范入口消失后自动映射缩减。
  const lost=new Set(['assets/core/ai-context.js','src/components/AIContext.jsx','src/components/AIContext.d.ts',
    'scripts/lib/reuse-registry.mjs','scripts/lib/reuse-registry.d.mts',
    'subprojects/ui-foundation-kit/adapters/react/UiButton.d.ts']);
  const before=[...lost].map(file=>readFileSync(join(ROOT,file)));
  const problems=typedOutputProblems(ROOT,outputs.filter(entry=>!lost.has(entry.destination)));
  assert.deepEqual(problems,[...lost].map(file=>'未登记的类型化兼容产物，请人工确认：'+file).sort());
  assert.deepEqual([...lost].map(file=>readFileSync(join(ROOT,file))),before);
  const missing=outputs.map(item=>item.destination==='scripts/lib/registry-contract.d.mts'?
    {...item,source:'scripts/typed/absent-fixture.mts'}:item);
  const errors=typedOutputProblems(ROOT,[...missing,missing[0]]);
  assert.equal(errors.length,2);
  assert.ok(errors.some(message=>message.includes('scripts/lib/registry-contract.d.mts ← scripts/typed/absent-fixture.mts')));
  assert.ok(errors.some(message=>message.includes('重复的类型产物目标：'+missing[0].destination)));
});
