import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {WARM_LAYOUT_FIELDS} from '../assets/core/demo-parameters.js';
const require=createRequire(import.meta.url);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const values=Object.fromEntries(WARM_LAYOUT_FIELDS.map(f=>[f.key,f.default]));
const noop=()=>{};
const props={values:{...values,gradient:true,gradientMid:true,gradientMid2:true},disabled:false,onPatch:noop,onStart:noop,onMove:noop,onEnd:noop,onEditStart:noop,onEditEnd:noop,numberProps:key=>({value:values[key],readOnly:true})};
for(const jsx of ['transform','automatic']){
 test('渐变和阴影编辑器以真实源码闭包独立编译：'+jsx,()=>{
  const result=buildSync({entryPoints:['src/components/MaterialActions.jsx'],bundle:true,write:false,platform:'node',format:'cjs',jsx,external:['react','react/jsx-runtime']});
  const module={exports:{}};
  new Function('module','exports','require',result.outputFiles[0].text)(module,module.exports,require);
  const {GradientStopEditor,ShadowActions}=module.exports;
  const gradient=renderToStaticMarkup(React.createElement(GradientStopEditor,props));
  const shadow=renderToStaticMarkup(React.createElement(ShadowActions,props));
  assert.match(gradient,/第一中色标/);assert.match(gradient,/第二中色标/);
  assert.match(gradient,/渐变方向 90 度/);assert.match(shadow,/交换阴影层顺序/);
  assert.match(shadow,/选中阴影层 HEX/);
 });
}
