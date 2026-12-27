import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('React 根以 Portals 驱动工作台全域交互',()=>{
 const app=read('src/typed/app.ts'),react=read('src/typed/react-workbench.tsx');
 const hooks=read('src/typed/useWorkbench.ts');
 assert.match(app,/import \{mountWorkbench\} from '[.]\/react-workbench[.]js'/);
 assert.match(app,/mountWorkbench\(\)/);
 assert.doesNotMatch(app,/innerHTML|addEventListener\('click'/);
 assert.match(react,/function WorkbenchPortals\(/);
 for(const name of ['ProjectRow','ProjectList','CategoryNavigation','PreviewToolbar','PreviewFrame','ProjectDialog','SettingsPanel','WorkbenchSelect']){
   assert.ok(react.includes(name),'全工作台缺少 React 组件 '+name);
 }
 for(const id of ['gallery','settings','topbar','stage','quickFilters','listControls']){
   assert.match(react,new RegExp('createPortal\\([\\s\\S]*?nodes\\.'+id+'\\)'),'React 未接管挂载节点 '+id);
 }
 assert.match(react,/<ProjectDialog root={nodes.dialog}/);
 assert.match(hooks,/useReducer\(workbenchReducer/);
 // 路由、收藏、设置与重复通知由 workbench-interactions.test.mjs W1、W4–W7 实测。
});

test('React iframe 管理与独立 Demo 发布保持分离',()=>{
 const builder=read('scripts/build-react.mjs'),build=read('scripts/build.mjs');
 const pkg=JSON.parse(read('package.json'));
 const toolbar=read('src/typed/components/PreviewToolbar.tsx');
 assert.equal(pkg.dependencies.react,pkg.dependencies['react-dom']);
 assert.match(pkg.dependencies.react,/^19\./);
 assert.match(builder,/src\/typed\/react-workbench[.]tsx/);
 assert.match(builder,/format:'esm'/);
 assert.match(builder,/target:\['chrome109'/);
 assert.match(pkg.scripts.build,/npm run react:build/);
 assert.match(build,/copyTree\('assets',webAssets\)/);
 assert.match(build,/included\.add\(a.preview\)/);
 // 设备选择、布局输出与预览节点连续性见 workbench-interactions.test.mjs W2、W4–W6、W11。
 assert.match(toolbar,/export \{ViewportSwitcher\}/);
});

test('React iframe 权限从经过验证的资产元数据生成',()=>{
 const preview=read('src/typed/components/PreviewFrame.tsx');
 assert.match(preview,/getPreviewPolicy\(asset\)/);
 assert.match(preview,/sandbox=\{sandbox\}/);
 assert.match(preview,/allow=\{permissions\}/);
 assert.match(preview,/allowFullScreen=\{allowFullScreen\}/);
 assert.doesNotMatch(preview,/allow-same-origin/);
});

// 版本保留与分享链接见 workbench-interactions.test.mjs W1–W3。
// W2、W4 分别覆盖同节点切换和空目录后重新挂载的替换导航，
// 跨信任边界换节点由 react-behavior.cases.jsx 的 PreviewFrame 用例覆盖。
