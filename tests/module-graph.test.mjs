import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {moduleGraph} from '../scripts/lib/module-graph.mjs';
test('维护源码静态运行时 import 无循环',()=>{
 const result=moduleGraph(resolve('.'));assert.ok(result.modules>100);assert.deepEqual(result.cycles,[]);
});
test('循环检查识别真实环，忽略 type-only 边',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ui-vault-graph-'));
 try{
  const src=join(root,'src');await mkdir(src);
  await writeFile(join(src,'a.ts'),"import type {B} from './b.js'; export type A=B;");
  await writeFile(join(src,'b.ts'),"import './a.js'; export type B=string;");
  assert.deepEqual(moduleGraph(root,['src']).cycles,[]);
  await writeFile(join(src,'a.ts'),"import './b.js';");
  assert.equal(moduleGraph(root,['src']).cycles.length,1);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('兼容扩展、重导出和纯类型成员分别解析，动态导入不改变原循环检查',async t=>{
  const root=await mkdtemp(join(tmpdir(),'ui-vault-graph-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const src=join(root,'src');
  await mkdir(src);
  await writeFile(join(src,'a.ts'),`
    import {type B} from './b.jsx';
    export {type B as T} from './b.jsx';
    export {type B, value} from './b.jsx';
  `);
  await writeFile(join(src,'b.tsx'),"export * from './c.mjs'; export type B=string;");
  await writeFile(join(src,'c.mts'),"export const value=import('./a.js');");
  await writeFile(join(src,'a.d.ts'),"export * from './a.js';");
  assert.deepEqual(moduleGraph(root,[src]),{modules:3,edges:2,cycles:[]});
});
