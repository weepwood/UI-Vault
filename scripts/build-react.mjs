import {build} from 'esbuild';
import {ROOT} from './lib/catalog.mjs';
import {workbenchBundle} from './lib/workbench-bundle.mjs';
import {installWorkbench} from './lib/workbench-chunks.mjs';
import {resolve} from 'node:path';

// 只打包主站 React 组件：demos/** 和 subprojects/** 保留各自运行框架。
// 构建产物仍交给现有白名单发布器统一指纹化，兼容 GitHub Pages 子路径。
const shared = {
  bundle:true,
  format:'esm',
  platform:'browser',
  target:['chrome109','safari16'],
  jsx:'automatic',
  // Preserve legacy demo compilation; canonical TS assets are emitted separately by tsc.
  tsconfigRaw:{compilerOptions:{}},
  minify:true,
  legalComments:'eof',
  sourcemap:false,
  logLevel:'info'
};

await Promise.all([
  build({...shared,format:'iife',entryPoints:[resolve(ROOT,'src/typed/source-highlight-worker.ts')],outfile:resolve(ROOT,'assets/source-highlight-worker.js')}),
  build({
    ...shared,
    // 首屏之外的交互面板通过动态 import() 拆成按需块；入口与静态共享块随首屏加载。
    splitting:true,write:false,charset:'utf8',
    plugins:[workbenchBundle],
    entryPoints:{'react-workbench':resolve(ROOT,'src/typed/react-workbench.tsx')},
    outdir:resolve(ROOT,'assets'),
    entryNames:'[name]',
    chunkNames:'chunks/[name]-[hash]'
  }).then(({outputFiles})=>installWorkbench(ROOT,outputFiles)),
  build({
    ...shared,
    // The main workbench runs local demos in sandbox="allow-scripts" iframes.
    // A classic bundled script can load there without granting same-origin access;
    // an ES module would require CORS permission from the opaque iframe origin.
    format:'iife',
    entryPoints:[resolve(ROOT,'demos/experiments/atlas-client-ant/src/main.jsx')],
    outfile:resolve(ROOT,'assets/style-atlas/ant-design-demo.js')
  }),
  build({
    ...shared,
    // Material Web is bundled into the local iframe as native custom elements.
    format:'iife',
    entryPoints:[resolve(ROOT,'demos/experiments/atlas-client-material/src/main.js')],
    outfile:resolve(ROOT,'assets/style-atlas/material3-demo.js')
  }),
  build({...shared,format:'iife',entryPoints:[resolve(ROOT,'demos/components/interaction-examples/demo.jsx')],outfile:resolve(ROOT,'assets/showcase/interaction-examples.js')}),
  build({
    ...shared,
    // 组件展厅直接渲染 src/components/ 中的主站组件。展厅在工作台中运行于
    // sandbox="allow-scripts" iframe，与上面两个图鉴一样使用经典 IIFE 脚本。
    // 输出到 assets/ 下，由 build.mjs 的 copyTree('assets') 统一发布和指纹化。
    format:'iife',
    loader:{'.svg':'text'},
    entryPoints:[resolve(ROOT,'demos/components/workbench-system/demo.jsx')],
    outfile:resolve(ROOT,'assets/showcase/workbench-system.js')
  })
]);
console.log('React 工作台、组件展厅、Ant Design 与 Material Web 图鉴构建完成。');
