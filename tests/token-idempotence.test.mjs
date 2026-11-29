import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,cp,stat,readFile,rm,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
test('并行 Token 构建发布完整字节，重复构建不改产物时间戳',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ui-vault-token-'));
 try{
  await mkdir(join(root,'scripts'));await cp(resolve('subprojects/ui-foundation-kit/tokens'),join(root,'tokens'),{recursive:true});
  await cp(resolve('subprojects/ui-foundation-kit/scripts/build-tokens.mjs'),join(root,'scripts/build-tokens.mjs'));
  const build=()=>run(process.execPath,[join(root,'scripts/build-tokens.mjs')]);
  await Promise.all(Array.from({length:4},build));
  const out=join(root,'dist'),names=await readdir(out);
  assert.deepEqual(names.sort(),['theme.css','tokens.json','tokens.rs','tokens.ts']);
  const before=await Promise.all(names.map(async name=>[await readFile(join(out,name),'utf8'),(await stat(join(out,name))).mtimeMs]));
  JSON.parse(before[names.indexOf('tokens.json')][0]);
  await build();
  const after=await Promise.all(names.map(async name=>[await readFile(join(out,name),'utf8'),(await stat(join(out,name))).mtimeMs]));
  assert.deepEqual(after,before);
 }finally{await rm(root,{recursive:true,force:true});}
});
