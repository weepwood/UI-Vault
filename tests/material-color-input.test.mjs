import test from 'node:test';
import assert from 'node:assert/strict';
import {transformSync} from 'esbuild';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const source=readFileSync(new URL('../src/components/MaterialColorInput.jsx',import.meta.url),'utf8');
for(const jsx of ['transform','automatic']){
 test('HEX 控件兼容 '+jsx+' JSX runtime，无隐式全局 React',()=>{
  const {code}=transformSync(source,{loader:'jsx',format:'cjs',jsx});
  const module={exports:{}};
  // Execute only the trusted local source transformed by the installed esbuild.
  new Function('module','exports','require',code)(module,module.exports,require);
  const html=renderToStaticMarkup(React.createElement(module.exports.HexColorInput,{color:'#abcdef',label:'背景 HEX',disabled:true,onCommit(){}}));
  assert.match(html,/aria-label="背景 HEX"/);assert.match(html,/value="#ABCDEF"/);assert.match(html,/disabled/);
 });
}
