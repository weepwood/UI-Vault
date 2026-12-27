import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import React from 'react';
import jsxRuntime from 'react/jsx-runtime';
import * as runtime from '../scripts/lib/workbench-react.mjs';
import {workbenchBundle} from '../scripts/lib/workbench-bundle.mjs';
import {workbenchEntry} from '../scripts/lib/workbench-chunks.mjs';

test('工作台的 React、Hooks 和 JSX 绑定保留官方运行时引用',()=>{
  assert.equal(runtime.default,React);
  for(const name of ['jsx','jsxs','Fragment'])assert.equal(runtime[name],jsxRuntime[name],name);
  for(const name of ['createContext','createElement','memo','Suspense','useState','useSyncExternalStore']){
    assert.equal(runtime[name],React[name],name);
  }
});

// 比较同一份源码在默认拆包和合包后的实际模块归属，忽略分块哈希和构建辅助模块。
async function bundleGraph(plugins){
  const {metafile:{outputs}}=await build({
    entryPoints:['src/typed/react-workbench.tsx'],outdir:'assets',chunkNames:'chunks/[name]-[hash]',
    platform:'browser',target:['chrome109','safari16'],jsx:'automatic',tsconfigRaw:{compilerOptions:{}},
    format:'esm',bundle:true,splitting:true,minify:true,charset:'utf8',write:false,metafile:true,plugins
  });
  const initial=new Set([workbenchEntry]);
  for(const file of initial){
    for(const edge of outputs[file].imports)if(edge.kind!=='dynamic-import')initial.add(edge.path);
  }
  const sources=new Map(),entries=new Map();
  for(const [file,chunk] of Object.entries(outputs)){
    const name=file.split('/').at(-1).replace(/-[A-Z0-9]{8}\.js$/,'.js');
    if(chunk.entryPoint)entries.set(name,chunk.exports);
    const phase=initial.has(file)?'initial':name;
    const inputs=sources.get(phase)??new Set();
    for(const [path,{bytesInOutput}] of Object.entries(chunk.inputs)){
      if(bytesInOutput&&/^(src|node_modules)\//.test(path))inputs.add(path);
    }
    sources.set(phase,inputs);
  }
  return {initial,sources,entries};
}

test('合并首屏共享块不提前加载面板，也不改变任何入口的导出和模块归属',async()=>{
  const [before,after]=await Promise.all([bundleGraph([]),bundleGraph([workbenchBundle])]);
  assert.equal(after.initial.size,2,'入口和一个首屏共享块');
  assert.equal(after.sources.size,6,'首屏和五个独立按需块');
  assert.deepEqual(after.entries,before.entries);
  assert.deepEqual(after.sources,before.sources);
});
