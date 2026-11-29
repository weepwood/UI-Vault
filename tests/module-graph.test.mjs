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
