import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchCommandAssets,deriveCommandResults,commandResultContext,readCommandRecent,addCommandRecent,COMMAND_RECENT_KEY} from '../assets/core/global-search.js';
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

const adjustable={id:'split-flap-display',source:'local',preview:'demos/components/split-flap-display/index.html'};
test('空查询按最近记录顺序分组，忽略失效 ID，推荐排除最近项且最多 12 条',()=>{
 const items=Object.freeze(Array.from({length:18},(_,i)=>({id:String(i)})));
 for(const recentIds of [[],['missing'],['17','0','missing','3'],['2','2','1']]){
  // 用原面板的逐项查找和全量过滤核对显示顺序，包括存储中重复的最近记录。
  const recent=recentIds.map(id=>items.find(item=>item.id===id)).filter(Boolean);
  const recommended=items.filter(item=>!recentIds.includes(item.id)).slice(0,12);
  const {groups,flat,showPlayground}=deriveCommandResults(items,'  ',recentIds,60);
  assert.deepEqual(groups,[
   ...(recent.length?[{label:'最近打开',items:recent}]:[]),
   {label:'推荐项目',items:recommended}
  ]);
  assert.deepEqual(flat,[...recent,...recommended]);
  assert.equal(showPlayground,false);
 }
 assert.deepEqual(deriveCommandResults([],'',[],60).flat,[]);
});

test('可调入口覆盖推荐范围外的项目，查齐推荐、可调项和最近记录后停止扫描',()=>{
 const head=Array.from({length:12},(_,i)=>({id:String(i)}));
 const last={id:'last'};
 const tail={get id(){throw Error('结果已齐，不应再读取后续项目');}};
 const result=deriveCommandResults([...head,adjustable,last,tail],'',['last'],60);
 assert.equal(result.showPlayground,true);
 assert.deepEqual(result.flat,[last,...head]);
 assert.equal(deriveCommandResults([adjustable],'实时调参',[],60).showPlayground,false);
});

test('有查询时只截取已排序的命中项，保留别名匹配说明和空结果',()=>{
 const alias={id:'a',title:'示例',tags:['玻璃']};
 const direct={id:'b',title:'Glass'};
 const query=' glass ';
 const items=searchCommandAssets([alias,direct],query);
 assert.deepEqual(items,[direct,alias]);
 const {groups,flat}=deriveCommandResults(items,query,['a'],1);
 assert.deepEqual(groups,[{label:'搜索结果',items:[direct]}]);
 assert.deepEqual(flat,[direct]);
 assert.equal(commandResultContext(alias,query,{}),'标签 · 玻璃');
 assert.deepEqual(deriveCommandResults([],'missing',['a'],60).flat,[]);
});

test('实时调参优先展示前三个参数短名，其他命中与空查询沿用原说明',()=>{
 const item={...adjustable,get tags(){throw Error('已有参数文案时不应再扫描匹配字段');}};
 assert.equal(commandResultContext(item,' 实时调参 ',{}),'首条标语 / 单片时长 / 字格错峰');
 assert.equal(commandResultContext({id:'other',tags:['实时调参']},'实时调参',{}),'标签 · 实时调参');
 const extra={subtitle:'副标题',description:'描述',projectId:'project'};
 assert.equal(commandResultContext(extra,' ',{}),'副标题');
 assert.equal(commandResultContext({...extra,subtitle:''},'',{}),'描述');
 assert.equal(commandResultContext({projectId:'project'},'',{}),'project');
 assert.equal(commandResultContext({},'',{}),'UI Vault');
});

test('搜索组件独立于中栏过滤状态，不调用目录变更函数',()=>{
 const panel=read('src/typed/components/CompactSearchPanel.tsx');
 const html=read('index.html');
 // workbench-interactions.test.mjs W10 覆盖查询隔离、指针高亮、键盘选择与最近打开。
 assert.doesNotMatch(panel,/changeSearch|setCatalogQuery|dispatch\(\{type:'query'/);
 assert.doesNotMatch(html,/id="search"/);
 assert.match(panel,/aria-modal="true"/);
});

test('顶栏搜索入口位置和面板样式保持一致，禁止按类型分配图标',()=>{
 const panel=read('src/typed/components/CompactSearchPanel.tsx');
 const toolbar=read('src/typed/components/PreviewToolbar.tsx');
 const css=read('assets/styles.css');
 // W9、W10 从目录和命令结果核对同一 ID 的图标、分类命中说明和标题高亮。
 assert.doesNotMatch(panel,/iconByType/);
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
 assert.match(workbench,/searchMounted\?searchCommandAssets\(state\.assets,paletteQuery,state\.labels,\{/);
 assert.match(workbench,/\[searchMounted,fullText\.ready,state\.assets,paletteQuery,state\.labels,state\.favorites,pinyinIndex,paletteParsed\]/);
 assert.match(workbench,/includeDetail:fullText\.ready/);
 assert.match(workbench,/queryText=\{paletteParsed\.text\}/);
 assert.match(workbench,/tokens=\{paletteParsed\.tokens\}/);
 assert.match(workbench,/suggestions=\{paletteSuggestions\}/);
 assert.match(workbench,/onLocate=\{locatePaletteItem\}/);
 assert.match(workbench,/onExitComplete=\{finishSearchExit\}/);
 assert.match(workbench,/if\(!compactSearchOpen\)return;/);
});

test('全局搜索显式关闭、隔离背景并恢复有效焦点',()=>{
 const workbench=readWorkbenchSource();
 const panel=read('src/typed/components/CompactSearchPanel.tsx');
 const css=read('assets/styles.css');
 assert.match(panel,/aria-label="关闭全局搜索"/);
 // W10 验证 Escape 清空、背景隔离、选中后聚焦预览及关闭后归还焦点。
 assert.match(workbench,/node\.toggleAttribute\('inert',states\[index\]\)/);
 assert.match(workbench,/previous\.closest\('\[inert\],\[hidden\]'\)/);
 assert.match(workbench,/event\.isComposing\|\|event\.keyCode===229\|\|nodes\.dialog\.open/);
 assert.match(css,/\.command-palette-close:focus-visible/);
});
