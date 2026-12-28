import {fileURLToPath} from 'node:url';

const typedRoot=fileURLToPath(new URL('../../src/typed/',import.meta.url));
const panelModules=fileURLToPath(new URL('../../src/typed/panelModules.ts',import.meta.url));
const runtime=fileURLToPath(new URL('./workbench-react.mjs',import.meta.url));

// esbuild 按引用方集合拆块。让五个面板引用相同的首屏依赖，避免小块分别
// 传输导入表，并让相同内容在一次 gzip 中压缩。只列已经静态可达的模块。
const sharedImports = `
  import './core/global-search.js';
  import './core/asset-versions.js';
  import './core/github-source-link.js';
  import './core/workbench.js';
  import './core/favorites-backup.js';
  import './core/panel-motion.js';
  import './components/AIQuickCopy.jsx';
  import './components/PanelLoader.jsx';
  import './components/WorkbenchSelect.jsx';
`;

export const workbenchBundle = {
  name:'workbench-bundle',
  setup(build){
    // 仅包装 panelModules 的动态入口。每个面板仍有自己的 URL、导出和失败重试。
    build.onResolve({filter:/[.]jsx$/},({kind,importer,path,resolveDir})=>{
      if(kind==='dynamic-import'&&importer===panelModules){
        return {path,namespace:'workbench-panel',pluginData:resolveDir};
      }
    });
    build.onLoad({filter:/.*/,namespace:'workbench-panel'},({path,pluginData})=>({
      contents:`export * from ${JSON.stringify(path)};\n${sharedImports}`,
      resolveDir:pluginData
    }));

    // 只处理工作台源码的 ESM 导入。React DOM 及运行时自身仍直接使用原包。
    build.onResolve({filter:/^react(\/jsx-runtime)?$/},({importer,kind})=>{
      if(kind==='import-statement'&&importer.startsWith(typedRoot))return {path:runtime};
    });
  }
};
