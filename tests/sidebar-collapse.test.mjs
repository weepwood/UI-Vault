import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NAV_COLLAPSED_KEY,readNavCollapsed,saveNavCollapsed} from '../assets/core/sidebar-collapse.js';
import {readWorkbenchSource} from './helpers/workbench-source.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
function mockStorage(initial){
 const store=new Map(initial);
 return {getItem:key=>store.get(key)??null,setItem:(key,val)=>store.set(key,val)};
}
test('导航栏持久化开关支持真假值和不可用 localStorage 降级',()=>{
 const storage=mockStorage([]);
 assert.equal(readNavCollapsed(storage),false);
 assert.equal(saveNavCollapsed(true,storage),true);
 assert.equal(readNavCollapsed(storage),true);
 assert.equal(saveNavCollapsed(false,storage),true);
 assert.equal(readNavCollapsed(storage),false);
 assert.equal(NAV_COLLAPSED_KEY,'ui-vault:nav-collapsed:v1');
 const blocked={getItem(){throw Error('denied')},setItem(){throw Error('denied')}};
 assert.equal(readNavCollapsed(blocked),false);
 assert.equal(saveNavCollapsed(true,blocked),false);
});
test('左上 Logo 为支持 hover 与键盘的原生 button，并保留移动端品牌链接',()=>{
 const html=read('index.html');
 const css=read('assets/styles.css');
 const symbols=read('assets/icons/lucide.svg');
 assert.match(html,/<button type="button" id="nav-collapse-toggle"/);
 assert.match(html,/aria-controls="sidebar"/);
 assert.match(html,/class="brand-mark brand-mobile-mark" href="\.\/"/);
 assert.match(symbols,/<symbol id="panel-left-close"/);
 assert.match(symbols,/<symbol id="panel-left-open"/);
 assert.match(css,/nav-collapse-toggle:is\(:hover,:focus-visible\)/);
 assert.match(css,/\.app-shell\.is-nav-collapsed \{ --navigation-width:62px; \}/);
 // 折叠状态、存储、分类与筛选的无障碍名称、顶栏搜索见 workbench-interactions.test.mjs W8。
});

test('侧栏展开先完成列宽过渡，再显示不折行的品牌和导航文字',()=>{
 const css=read('assets/styles.css');
 const react=readWorkbenchSource();
 assert.match(css,/\.app-shell\.is-nav-revealing/);
 assert.match(css,/white-space:nowrap/);
 assert.match(css,/opacity:0/);
 assert.match(react,/event\.propertyName==='grid-template-columns'/);
 assert.match(react,/nodes\.shell\.addEventListener\('transitionend',onEnd\)/);
 assert.match(react,/if\(wait<=20\)\{finish\(\);return;\}/);
 assert.match(react,/window\.clearTimeout\(fallback\)/);
});

test('全局搜索为居中对话框，入口位于设备选择器和说明按钮之间',()=>{
 const html=read('index.html'),jsx=readWorkbenchSource();
 const panel=read('src/typed/components/CompactSearchPanel.tsx');
 const css=read('assets/styles.css');
 assert.match(html,/id="preview-search"[^>]*aria-label="打开全局搜索"/);
 assert.doesNotMatch(html,/id="nav-expand-search"/);
 assert.ok(html.indexOf('id="viewport-controls"') < html.indexOf('id="preview-search"'));
 assert.ok(html.indexOf('id="preview-search"') < html.indexOf('class="topbar-separator"'));
 assert.ok(html.indexOf('class="topbar-separator"') < html.indexOf('id="preview-info"'));
 assert.doesNotMatch(html,/class="library-search"/);
 // 搜索初值、输入与跨筛选匹配见 workbench-interactions.test.mjs W10。
 assert.match(jsx,/createPortal\(\s*<CompactSearchPanel/);
 assert.match(panel,/id="compact-search-dialog"/);
 assert.match(panel,/id="compact-search-input"/);
 assert.match(css,/\.command-palette-overlay/);
 assert.match(css,/\.command-palette-panel/);
 assert.match(css,/\.quick-filters \.filter-button>\.ui-icon/);
 assert.match(css,/\.nav-index>\.ui-icon/);
});

test('侧栏两种宽度下分类标题保留等高槽位，顶栏搜索按钮尺寸固定',()=>{
 const css=read('assets/styles.css');
 assert.match(css,/\.app-shell\.is-nav-collapsed \.library-rail \.category-section>\.section-row/);
 assert.match(css,/display:flex;visibility:hidden;opacity:0;pointer-events:none/);
 const toolbar=read('assets/ui/preview-toolbar.css');
 assert.match(toolbar,/\.topbar-search-action/);
 assert.match(toolbar,/flex:0 0 34px;width:34px;height:34px/);
});
