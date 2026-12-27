import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {installWorkbench,workbenchEntry,workbenchGraph} from '../scripts/lib/workbench-chunks.mjs';

async function stage(t){
  const root=await mkdtemp(join(tmpdir(),'ui-vault-chunks-'));
  t.after(()=>rm(root,{force:true,recursive:true}));
  const file=name=>join(root,'assets/chunks',name);
  const install=(entry,items={})=>installWorkbench(root,[
    {path:join(root,workbenchEntry),contents:entry},
    ...Object.entries(items).map(([name,contents])=>({path:file(name),contents}))
  ]);
  return {root,file,install};
}

test('只清理本次构建已不使用且未经编辑的上轮生成物，保留未知或修改过的文件',async t=>{
  const {root,file,install}=await stage(t);
  const a='Panel-AAAAAAAA.js',b='Panel-BBBBBBBB.js',other='Panel-CCCCCCCC.js';
  await install('import("./chunks/'+a+'")',{[a]:'export const x=1'});
  await writeFile(file(other),'independent');
  await install('import("./chunks/'+b+'")',{[b]:'export const x=2'});
  await assert.rejects(readFile(file(a)),{code:'ENOENT'});
  assert.deepEqual([...workbenchGraph(root).lazy],['assets/chunks/'+b]);
  await writeFile(file(b),'edited');
  await assert.rejects(install('ignored',{[b]:'different'}),/拒绝覆盖/);
  await assert.rejects(install('ignored',{'../other.js':'outside'}),/越界/);
  await install('export {}');
  assert.equal(await readFile(file(b),'utf8'),'edited');
  assert.equal(await readFile(file(other),'utf8'),'independent');
  assert.equal(workbenchGraph(root).files.size,1);
});

test('入口、静态共享、动态嵌套与交叉依赖按语法归属，版本错配、缺漏和越界会失败',async t=>{
  const {root,install,file}=await stage(t);
  const entry='import("./chunks/Search-AAAAAAAA.js?v=a"); export * from "./chunks/chunk-BBBBBBBB.js?v=a";';
  await install('export {}',{
    'Search-AAAAAAAA.js':'export {};',
    'chunk-BBBBBBBB.js':'// import "./ignored-DDDDDDDD.js";',
    'Nested-CCCCCCCC.js':'export const hint="import(\'./fake-EEEEEEEE.js\')";'
  });
  await writeFile(file('Search-AAAAAAAA.js'),'import "./chunk-BBBBBBBB.js?v=a"; import("./Nested-CCCCCCCC.js?v=a");');
  await writeFile(join(root,workbenchEntry),entry);
  const {initial,lazy}=workbenchGraph(root,{revision:'a'});
  assert.deepEqual([...initial],[workbenchEntry,'assets/chunks/chunk-BBBBBBBB.js']);
  assert.deepEqual([...lazy],['assets/chunks/Search-AAAAAAAA.js','assets/chunks/Nested-CCCCCCCC.js']);
  assert.throws(()=>workbenchGraph(root,{revision:'b'}),/版本不一致/);
  await rm(file('Nested-CCCCCCCC.js'));
  assert.throws(()=>workbenchGraph(root),{code:'ENOENT'});
  for(const spec of ['../elsewhere.js','./private.js','https://outside.invalid/x.js','react']){
    await writeFile(join(root,workbenchEntry),'import("'+spec+'");');
    assert.throws(()=>workbenchGraph(root),/发布目录外/);
  }
  await writeFile(join(root,workbenchEntry),'import(path)');
  assert.throws(()=>workbenchGraph(root),/动态导入/);
});

test('分块重试只替换真实的动态导入，首次失败后换 URL 并复用成功的模块',async t=>{
  const {root,install}=await stage(t);
  await writeFile(join(root,'package.json'),'{"type":"module"}');
  const panel='Search-AAAAAAAA.js';
  const hint='import("./chunks/Note-ZZZZZZZZ.js")';
  const entry=`export const hint=${JSON.stringify(hint)};
    export const search=()=>import("./chunks/${panel}");
    export const other=()=>import("./chunks/Other-BBBBBBBB.js");`;
  await install(entry,{
    [panel]:`export const url=new URL(import.meta.url);
      if(!url.searchParams.has("retry"))throw new Error("first request failed");`,
    'Other-BBBBBBBB.js':'export const url=new URL(import.meta.url);'
  });
  const api=await import(pathToFileURL(join(root,workbenchEntry)).href);
  assert.equal(api.hint,hint);
  await assert.rejects(api.search(),/first request failed/);
  const result=await api.search();
  assert.equal(result.url.search,'?retry=1');
  assert.equal(await api.search(),result);
  assert.equal((await api.other()).url.search,'');
  assert.equal(workbenchGraph(root).lazy.size,2);
});
