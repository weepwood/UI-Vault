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
 assert.match(hooks,/router[.]subscribe/);
 assert.match(hooks,/saveFavorites/);
 assert.match(hooks,/applySettings/);
});

test('重复通知相同文案时仍会重新显示 toast',()=>{
 const hooks=read('src/typed/useWorkbench.ts');
 const react=read('src/typed/react-workbench.tsx');
 assert.match(hooks,/noticeRevision/);
 assert.match(hooks,/setNoticeRevision\(revision=>revision\+1\)/);
 assert.match(react,/\[notice,noticeRevision,nodes\]/);
});

test('React iframe 管理与独立 Demo 发布保持分离',()=>{
 const builder=read('scripts/build-react.mjs'),build=read('scripts/build.mjs');
 const pkg=JSON.parse(read('package.json'));
 const preview=read('src/typed/components/PreviewFrame.tsx');
 const toolbar=read('src/typed/components/PreviewToolbar.tsx');
 assert.equal(pkg.dependencies.react,pkg.dependencies['react-dom']);
 assert.match(pkg.dependencies.react,/^19\./);
 assert.match(builder,/src\/typed\/react-workbench[.]tsx/);
 assert.match(builder,/format:'esm'/);
 assert.match(builder,/target:\['chrome109'/);
 assert.match(pkg.scripts.build,/npm run react:build/);
 assert.match(build,/copyTree\('assets',webAssets\)/);
 assert.match(build,/included\.add\(a.preview\)/);
 assert.match(preview,/memo\(PreviewContent/);
 assert.match(preview,/applyPreviewLayout\(/);
 assert.match(toolbar,/export \{ViewportSwitcher\}/);
 assert.match(read('src/typed/components/ViewportSwitcher.tsx'),/data-preview-size=\{item.mode\}/);
});

test('React iframe 权限从经过验证的资产元数据生成',()=>{
 const preview=read('src/typed/components/PreviewFrame.tsx');
 assert.match(preview,/getPreviewPolicy\(asset\)/);
 assert.match(preview,/sandbox=\{sandbox\}/);
 assert.match(preview,/allow=\{permissions\}/);
 assert.match(preview,/allowFullScreen=\{allowFullScreen\}/);
 assert.doesNotMatch(preview,/allow-same-origin/);
});


test('再次选择同一风格不会丢弃当前版本，切换其它风格回归 V1',()=>{
 const hook=read('src/typed/useWorkbench.ts');
 assert.match(hook,/const version=id===state\.active\?\.id\?state\.versionId:'original'/);
 assert.match(hook,/router\.setAsset\(id,options\.historyMode\|\|'push',version\)/);
});


test('分享按钮跟随同一资产的版本切换更新闭包',()=>{
 const hooks=read('src/typed/useWorkbench.ts');
 assert.ok(hooks.includes('router.assetURL(state.active.id,state.versionId)'));
 assert.ok(hooks.includes('},[state.active,state.versionId,copyText])'));
});


test('资产与风格版本切换使用 iframe replace 导航，避免污染浏览器历史',()=>{
 const preview=read('src/typed/components/PreviewFrame.tsx');
 assert.ok(preview.includes('contentWindow.location.replace(src)'));
 // src 属性只承担首次挂载：入口地址冻结在状态中，切换资产/版本一律走 replace，
 // 否则子框架导航会向联合历史追加条目，浏览器后退时外壳与预览错位。
 assert.ok(preview.includes("if(assetSource==='local'&&src&&!iframeEntrySrc)setIframeEntrySrc(src)"));
 assert.ok(preview.includes('previous.frame===frame.current?previous.src:iframeEntrySrc'));
 assert.ok(preview.includes('src={iframeEntrySrc??undefined}'));
 assert.ok(preview.includes('data-preview-url={src}'));
});
