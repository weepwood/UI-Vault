import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  PANEL_MOTION,PANEL_MOTION_EASE,DIALOG_CLOSE_DURATION,panelMotionDuration,panelOrigin
} from '../assets/core/panel-motion.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('面板动效时长按输入方式与展开/收起阶段取值，曲线统一',()=>{
  assert.deepEqual(PANEL_MOTION.search,{open:{pointer:200,touch:320,keyboard:160},close:{pointer:150,touch:220,keyboard:120}});
  assert.deepEqual(PANEL_MOTION.directory,{open:{pointer:200,touch:300,keyboard:160},close:{pointer:140,touch:200,keyboard:100}});
  assert.deepEqual(PANEL_MOTION.viewport,{open:{pointer:180,touch:280,keyboard:150},close:{pointer:130,touch:190,keyboard:100}});
  assert.equal(PANEL_MOTION_EASE.open,'cubic-bezier(.2,.8,.2,1)');
  assert.equal(PANEL_MOTION_EASE.close,'cubic-bezier(.4,0,1,1)');
  assert.equal(panelMotionDuration('search','open','touch'),320);
  assert.equal(panelMotionDuration('viewport','close',undefined),100);
  assert.equal(panelMotionDuration('directory','open',null),160);
  assert.equal(DIALOG_CLOSE_DURATION,140);
  // 锚点中心相对面板左上角，缩放从触发按钮方向开始。
  assert.equal(panelOrigin({left:100,top:20},{left:300,top:0,width:34,height:34}),'217px -3px');
});

test('搜索面板删除空白底板，本体带着内容进退场并延后恢复触发按钮激活态',()=>{
  const panel=read('src/typed/components/CompactSearchPanel.tsx');
  const toolbar=read('src/typed/components/PreviewToolbar.tsx');
  const workbench=read('src/typed/react-workbench.tsx');
  const styles=read('assets/styles.css');
  const refine=read('assets/ui/search-visual-refinement.css');
  assert.doesNotMatch(panel,/command-palette-surface/);
  assert.doesNotMatch(styles,/command-palette-surface/);
  assert.doesNotMatch(refine,/command-palette-surface/);
  assert.match(panel,/panelMotionDuration\('search'/);
  assert.match(panel,/const primary=play\(panel,/);
  assert.match(panel,/panel\.style\.transformOrigin=panelOrigin\(box,anchor\)/);
  assert.match(panel,/transform:transform\?\?\(open\?SEARCH_PANEL_CLOSED:SEARCH_PANEL_OPEN\)/);
  assert.doesNotMatch(panel,/fieldsFrom|offset:0\.5/);
  assert.match(toolbar,/data-search-visible=\{searchVisible\?'true':'false'\}/);
  assert.match(workbench,/searchVisible=\{searchMounted\}/);
  assert.match(read('assets/ui/preview-toolbar.css'),/\.topbar-search-action\[data-search-visible="true"\]/);
  assert.match(refine,/\.command-palette-overlay > \.command-palette-veil/);
});

test('目录筛选在真实文档流中过渡高度与内容，不再绝对定位空白底板',()=>{
  const hook=read('src/typed/useDirectoryDisclosure.ts');
  const list=read('src/typed/components/ListControls.tsx');
  const css=read('assets/ui/directory-controls.css');
  assert.doesNotMatch(hook,/directory-facet-surface|--directory-motion-|directoryExit/);
  assert.doesNotMatch(list,/directory-facet-surface/);
  assert.doesNotMatch(css,/directory-facet-surface|--directory-motion-|data-directory-exit/);
  assert.match(hook,/form\.animate\(frames/);
  assert.match(hook,/panelMotionDuration\('directory'/);
  assert.match(hook,/form\.setAttribute\('data-directory-animating',''\)/);
  assert.match(hook,/button\.dataset\.filterVisible='true'/);
  assert.match(hook,/inFlight:\s*false,height:0,opacity:0/);
  assert.match(css,/\.directory-facets\[data-directory-animating\]/);
  assert.match(css,/\.directory-facets\[hidden\]\[data-directory-animating\] \{\s*display:grid!important;/);
  assert.match(css,/\[data-active="true"\]\[aria-expanded="false"\]:not\(\[data-filter-visible="true"\]\)/);
});

test('项目说明弹窗退场先播放再 close，Escape 通过 cancel 进入同一路径',()=>{
  const dialog=read('src/typed/components/ProjectDialog.tsx');
  const css=read('assets/ui/dialog.css');
  assert.match(dialog,/DIALOG_CLOSE_DURATION/);
  assert.match(dialog,/markDialogClosing\(root,true\)/);
  assert.match(dialog,/markDialogClosing\(root,false\)/);
  assert.match(dialog,/function markDialogClosing\(root:HTMLDialogElement,closing:boolean\)\{\s*root\.toggleAttribute\('data-dialog-closing',closing\)/);
  assert.match(dialog,/if\(root\.open\)root\.close\(\)/);
  assert.match(dialog,/event\.preventDefault\(\);\s*onOpenChange\(false\)/);
  assert.match(dialog,/root\.addEventListener\('cancel',cancel\)/);
  assert.match(css,/\.project-dialog\[data-dialog-closing\]\{animation:none;pointer-events:none\}/);
  assert.match(css,/\.project-dialog\[data-dialog-closing\]::backdrop\{animation:dialog-backdrop-out/);
  assert.match(css,/@keyframes dialog-backdrop-out/);
});
