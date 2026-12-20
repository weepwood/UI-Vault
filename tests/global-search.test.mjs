import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchCommandAssets,readCommandRecent,addCommandRecent,COMMAND_RECENT_KEY} from '../assets/core/global-search.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {readWorkbenchSource} from './helpers/workbench-source.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('全局搜索使用独立参数，包含跨分类项目而不修改原有目录',()=>{
 const assets=decodeAssetManifest(JSON.parse(read('content/assets.json')));
 const source=assets.map(item=>item.id);
 const result=searchCommandAssets(assets,'atlas-academia');
 assert.ok(result.some(item=>item.id==='atlas-academia'));
 assert.deepEqual(assets.map(item=>item.id),source);
 assert.ok(searchCommandAssets(assets,'not-found-xyz-9999').length===0);
});
test('最近选择缓存限制为六项且存储不可用不影响搜索',()=>{
 const data=new Map();
 const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const first=addCommandRecent('a',['b','a','c'],storage);
 assert.deepEqual(first,['a','b','c']);
 assert.equal(data.has(COMMAND_RECENT_KEY),true);
 assert.deepEqual(readCommandRecent(storage),first);
 const fallback={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 assert.deepEqual(readCommandRecent(fallback),[]);
 assert.deepEqual(addCommandRecent('a',[],fallback),['a']);
});
test('搜索组件独立于中栏过滤状态，不调用目录变更函数',()=>{
 const workbench=readWorkbenchSource();
 const panel=read('src/typed/components/CompactSearchPanel.tsx');
 const html=read('index.html');
 assert.match(workbench,/items=\{paletteItems\}/);
 assert.match(workbench,/value=\{paletteQuery\} onChange=\{setPaletteQuery\}/);
 assert.doesNotMatch(panel,/changeSearch|setCatalogQuery|dispatch\(\{type:'query'/);
 assert.doesNotMatch(html,/id="search"/);
 assert.match(panel,/aria-modal="true"/);
 assert.match(panel,/onPointerMove/);
 assert.match(panel,/onKeyDown=\{handleKeyDown\}/);
 assert.match(panel,/recentIds/);
});

test('顶栏命令搜索与目录共享稳定 Emoji，结果包含命中信息',()=>{
 const panel=read('src/typed/components/CompactSearchPanel.tsx');
 const toolbar=read('src/typed/components/PreviewToolbar.tsx');
 const row=read('src/typed/components/ProjectList.tsx');
 const css=read('assets/styles.css');
 assert.match(panel,/projectEmoji\(item.id\)/);
 assert.match(row,/projectEmoji\(asset.id\)/);
 assert.doesNotMatch(panel,/iconByType/);
 assert.match(panel,/searchMatchDetail\(item,value,labels\)/);
 assert.match(panel,/MatchTitle title=\{item.title\} query=\{value\}/);
 assert.match(toolbar,/id="preview-search"/);
 assert.ok(toolbar.indexOf('<ViewportSwitcher ') < toolbar.indexOf('id="preview-search"'));
 assert.ok(toolbar.indexOf('id="preview-search"') < toolbar.indexOf('className="topbar-separator"'));
 assert.ok(toolbar.indexOf('className="topbar-separator"') < toolbar.indexOf('id="preview-info"'));
 assert.ok(toolbar.indexOf('id="preview-search"') > toolbar.indexOf('className="topbar-tools"'));
 assert.ok(toolbar.indexOf('id="preview-search"') > toolbar.indexOf('id="menu-toggle"'));
 assert.match(css,/width:min\(720px,calc\(100vw - 32px\)\)/);
 assert.match(css,/backdrop-filter:blur\(28px\) saturate\(155%\)/);
 assert.match(css,/html\[data-theme="dark"\] \.command-palette-panel/);
});

test('首屏壳节点校验应使用顶栏搜索入口，不阻止 React 挂载',()=>{
 const startup=read('assets/app.js');
 assert.match(startup,/'preview-search'/);
 assert.doesNotMatch(startup,/'nav-expand-search'/);
});

test('搜索面板卸载后不排序和匹配全局目录，退场与背景隔离解耦',()=>{
 const workbench=readWorkbenchSource();
 assert.match(workbench,/searchMounted\?searchCommandAssets\(state.assets,paletteQuery,state.labels\):EMPTY_PALETTE_RESULTS/);
 assert.match(workbench,/\[searchMounted,state.assets,paletteQuery,state.labels\]/);
 assert.match(workbench,/onExitComplete=\{finishSearchExit\}/);
 assert.match(workbench,/if\(!compactSearchOpen\)return;/);
});

test('全局搜索显式关闭、隔离背景并恢复有效焦点',()=>{
 const workbench=readWorkbenchSource();
 const panel=read('src/typed/components/CompactSearchPanel.tsx');
 const css=read('assets/styles.css');
 assert.match(panel,/aria-label="关闭全局搜索"\s+onClick=\{\(\)=>onClose\(true\)\}/);
 assert.match(panel,/if\(value\)\{onChange\(''\);inputRef\.current\?\.focus/);
 assert.match(workbench,/background=\[nodes\.shell,nodes\.skipLink\]/);
 assert.match(workbench,/node\.toggleAttribute\('inert',states\[index\]\)/);
 assert.match(workbench,/previous\.closest\('\[inert\],\[hidden\]'\)/);
 assert.match(workbench,/event\.isComposing\|\|event\.keyCode===229\|\|nodes\.dialog\.open/);
 assert.match(workbench,/onSelect\(id,true\)/);
 assert.match(css,/\.command-palette-close:focus-visible/);
});
