import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT} from '../scripts/lib/catalog.mjs';
import {bundleCssImports,minifyCss} from '../scripts/lib/css-revision.mjs';

test('CSS 合并：登记的相对 @import 按原顺序内联，未登记者原样保留',()=>{
  const entry='@import url("./a.css");\n@import url("./b.css");\n@import url("https://example.com/x.css");\n.x{color:red}';
  const contents=new Map([['./a.css','.a{color:blue}'],['./b.css','.b{color:green}']]);
  const out=bundleCssImports(entry,contents);
  assert.ok(out.indexOf('.a{color:blue}')<out.indexOf('.b{color:green}'),'内联顺序必须与 @import 顺序一致');
  assert.ok(out.indexOf('.b{color:green}')<out.indexOf('.x{color:red}'),'被导入样式必须位于入口样式正文之前');
  assert.ok(out.includes('@import url("https://example.com/x.css");'),'未登记的外部 @import 不得被改动');
  assert.ok(!out.includes('@import url("./a.css")'),'已登记的 @import 应被内联替换');
});

test('CSS 合并：被内联文件的相对 url() 按其所在目录重定位',()=>{
  const entry='@import url("./fonts/f.css");\n.x{}';
  const contents=new Map([['./fonts/f.css','@font-face{src:url("./a.woff2") format("woff2")}']]);
  const out=bundleCssImports(entry,contents);
  assert.ok(out.includes('url("./fonts/a.woff2")'),'字体相对路径应改写为以入口目录为基准');
});

test('CSS 压缩：删除注释与安全空白，保留语义空格与原子内容',()=>{
  assert.equal(minifyCss('/* 注释 */ .a { color : red ; }'),'.a{color :red}');
  // calc() 中减号两侧空格是语义，不可删除
  assert.equal(minifyCss('.a{width:calc(100% - 10px)}'),'.a{width:calc(100% - 10px)}');
  // 选择器后代组合符（冒号前空格）不可删除
  assert.equal(minifyCss('.a :hover{color:red}'),'.a :hover{color:red}');
  // 字符串与 url() 内容逐字保留，包括其中的注释样式文本与空格
  assert.equal(minifyCss('.a{content:"/* x */ ;"}'),'.a{content:"/* x */ ;"}');
  assert.equal(minifyCss('.a{background:url("./a b.png") no-repeat}'),'.a{background:url("./a b.png") no-repeat}');
  // 子代/兄弟组合符与媒体查询
  assert.equal(minifyCss('.a > .b ~ .c { margin: 0 auto; }'),' .a>.b~.c{margin:0 auto}'.trim());
  assert.equal(minifyCss('@media (min-width: 768px){.a{display:none}}'),'@media (min-width:768px){.a{display:none}}');
});

test('CSS 合并：真实主站入口合并后无 @import 残留且包含全部组件哨兵',async()=>{
  const entry=await readFile(join(ROOT,'assets/styles.css'),'utf8');
  const paths=[...entry.matchAll(/@import\s+url\(\s*["'](\.\/[^"'?#\s]+\.css)["']\s*\)/g)].map(m=>m[1]);
  assert.equal(paths.length,12,'主站入口应登记 12 条相对 @import');
  assert.deepEqual(paths.slice(-3),['./ui/workbench-visual.css','./ui/workbench-motion.css','./ui/search-visual-refinement.css']);
  const contents=new Map();
  // Font CSS is generated at build time; the unit test uses a deterministic fixture.
  // The real build/check-dist still requires the actual generated font stylesheet.
  for(const path of paths){
    const css=path==='./fonts/975-yuan.css'?'@font-face{font-family:test;src:url("./975yuan-400-latin.woff2") format("woff2");}':await readFile(join(ROOT,'assets',path.slice(2)),'utf8');
    contents.set(path,css);
  }
  const bundled=minifyCss(bundleCssImports(entry,contents));
  assert.ok(!bundled.includes('@import'),'合并产物不得残留 @import');
  for(const sentinel of ['fonts/975yuan-400-latin.woff2','.search-field','.select-field--sort','.project-item','.project-dialog','.topbar-project','.project-panel','.ui-continuous-disclosure','.ui-animated-tabs','.topbar-search-copy','.category-indicator','.command-palette-kind']){
    assert.ok(bundled.includes(sentinel),'合并产物缺少哨兵：'+sentinel);
  }
  const rawTotal=entry.length+[...contents.values()].reduce((sum,css)=>sum+css.length,0);
  assert.ok(bundled.length<rawTotal,'压缩后体积应小于源文件总和');
});
