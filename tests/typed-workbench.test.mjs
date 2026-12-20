import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {build} from 'esbuild';
import {ROOT} from '../scripts/lib/catalog.mjs';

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
