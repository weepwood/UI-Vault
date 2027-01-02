import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/catalog.mjs';
import { projectRowSubtitle, projectInfoMarkup, projectPreviewMarkup } from '../assets/core/workbench.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

const read=path=>readFile(join(ROOT,path),'utf8');
const base={
  id:'sample-asset',title:'示例项目',subtitle:'可交互界面',
  type:'layout',source:'local',preview:'demos/layouts/editor-shell/index.html',
  code:'demos/layouts/editor-shell/index.html',copyable:true,
  description:'用于检查页面布局',technologies:['HTML','CSS'],
  tags:['工作台'],created:'2026-11-21',license:'独立实现',featured:true
};
const labels={layout:'布局模板',reference:'设计参考'};
function withBaseURI(callback){
  const old=globalThis.document;
  globalThis.document={baseURI:'https://example.test/UI-Vault/'};
  try{return callback();}finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
}
test('主站为常驻左侧目录和右侧网页画布，不使用弹出抽屉',async()=>{
  const [html,css,app]=await Promise.all(['index.html','assets/styles.css','assets/app.js'].map(read));
  for(const id of ['sidebar','category-nav','gallery','preview-search','preview-stage','project-dialog','preview-info','viewport-controls']){
    assert.ok(html.includes('id="'+id+'"'),'缺少 '+id);
  }
  assert.doesNotMatch(html,/id="detail-drawer"|id="drawer-overlay"/);
  assert.match(html,/<dialog id="project-dialog"/);
  assert.match(html,/id="dialog-overview"/);
  assert.match(html,/id="dialog-source"/);
  assert.doesNotMatch(html,/class="workbench-footer"|class="project-notes"|class="preview-toolbar"/);
  assert.match(css,/grid-template-columns:\s*calc\(var\(--navigation-width\) \+ var\(--directory-width\)\) minmax\(0,1fr\)/);
  assert.match(css,/\.library-rail\s*\{\s*display: grid;/);
  assert.match(html,/id="library-rail"/);
  assert.match(html,/id="project-panel"/);
  assert.match(css,/\.preview-stage\s*\{[^}]*flex:\s*1 1 0/);
  assert.match(app,/mountWorkbench\(\)/);
  // 目录、分类和预览联动见 workbench-interactions.test.mjs W1、W4、W8。
  assert.doesNotMatch(app,/drawer\.classList|overlay\.classList|openDetail\(/);
});
test('左侧目录条目保留分类副标题，不显示爱心',async()=>{
  const list=await read('src/typed/components/ProjectList.tsx');
  // 目录图标、点击和唯一选中态见 workbench-interactions.test.mjs W9。
  assert.doesNotMatch(list,/data-favorite|project-star/);
  assert.equal(projectRowSubtitle(base,labels),'布局模板 · 可运行网页');
});

test('本地项目直接显示真实 iframe，使用沙箱和 GitHub Pages 子路径',()=>withBaseURI(()=>{
  const result=projectPreviewMarkup(base);
  assert.match(result,/src="https:\/\/example\.test\/UI-Vault\/demos\/layouts\/editor-shell\/index\.html"/);
  assert.match(result,/sandbox="allow-scripts"/);
  assert.match(result,/referrerpolicy="no-referrer"/);
  assert.match(result,/data-preview-frame="local"/);
  assert.doesNotMatch(result,/card-preview|reference-cover|drawer|loading="lazy"/);
}));
test('有在线站点的外部资源可尝试嵌入，第三方限制提示交由 Topbar',()=>{
  const external={...base,source:'external',siteUrl:'https://example.org/showcase',url:'https://github.com/example/demo'};
  const result=projectPreviewMarkup(external);
  assert.match(result,/src="https:\/\/example\.org\/showcase"/);
  assert.match(result,/sandbox="allow-scripts allow-forms"/);
  assert.doesNotMatch(result,/外部站点可能禁止嵌入|在原站查看/);
});
test('外链点击提示仅为显式合作站点开启消息桥接',()=>{
  const external={...base,source:'external',siteUrl:'https://example.org/showcase',url:'https://github.com/example/demo'};
  const ordinary=projectPreviewMarkup(external);
  const cooperative=projectPreviewMarkup({...external,externalLinkBridge:true});
  assert.doesNotMatch(ordinary,/data-external-link-bridge/);
  assert.match(cooperative,/data-external-link-bridge="true"/);
  assert.match(cooperative,/sandbox="allow-scripts allow-forms"/);
});
test('没有可嵌入站点时显示真实来源，不伪造截图',()=>{
  const external={...base,source:'external',url:'https://github.com/example/demo',siteUrl:undefined,
    originRepo:'https://github.com/example/origin',sourceUrl:'https://github.com/example/demo/blob/main/demo.js'};
  const preview=projectPreviewMarkup(external);
  assert.match(preview,/尚未纳入可独立运行的网页 Demo/);
  assert.ok(preview.includes('href="'+external.url+'"'));
  const info=projectInfoMarkup(external,labels);
  assert.match(info,/原始项目/);
  assert.match(info,/来源仓库/);
  assert.doesNotMatch(preview,/<iframe|<img|reference-cover/);
});
test('NexaDesk 外部索引明确平台、研究目的和关键 XAML 入口',async()=>{
  const nexadesk=JSON.parse(await read('catalog/assets/nexadesk-command-ui.json'));
  const preview=projectPreviewMarkup(nexadesk);
  assert.match(preview,/Windows 原生应用/);
  assert.match(preview,/本站仅提供资料和源文件链接/);
  assert.match(preview,/动作检索、历史记录与快捷键设计/);
  assert.match(preview,/CommandPaletteWindow\.xaml|blob\/main\/src\/NexaDesk\/Views\/CommandPaletteWindow\.xaml/);
  assert.doesNotMatch(preview,/NexaDesk WinUI 命令启动器<\/strong>/);
  const info=projectInfoMarkup(nexadesk,labels);
  assert.match(info,/关键 XAML 源码/);
  assert.match(info,/作者及各项许可待核实/);
  assert.equal((info.match(/href="https:\/\/github\.com\/weepwood\/NexaDesk"/g)||[]).length,1);
});
test('项目说明安全转义并带有源码、技术栈与手工精调说明',()=>{
  const asset={...base,description:'<script>alert(1)</script>',reuseNotes:['验证视觉层级'],
    tuningPoints:['复核键盘交互'],originRepo:'https://github.com/example/design'};
  const content=projectInfoMarkup(asset,labels);
  assert.ok(!content.includes('<script>'));
  assert.match(content,/&lt;script&gt;/);
  assert.match(content,/验证视觉层级/);
  assert.match(content,/复核键盘交互/);
  assert.match(content,/Github|GitHub|本仓源码/);
  assert.match(content,/data-copy="sample-asset"/);
  assert.match(content,/data-copy-link="true"/);
});
// 历史写入、订阅与取消订阅见 workbench-router.test.mjs，挂载后前进后退见 workbench-interactions.test.mjs W1、W5。
// 设备选择与自定义宽度见 W11。容器 ResizeObserver 分支仍需专项覆盖。
test('预览监听容器变化，工作台保留移动端与减少动画样式',async()=>{
 const preview=await read('src/typed/components/PreviewFrame.tsx');
 assert.match(preview,/ResizeObserver/);
 const css=await read('assets/styles.css');
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/[.]sidebar[.]is-open/);
 assert.match(css,/prefers-reduced-motion/);
});

test('已部署的 NOEMA 通过受限 iframe 预览，仍保留仓库和独立原站 URL',async()=>{
  const [source,index]=await Promise.all([read('catalog/assets/noema.json'),read('content/assets.json')]);
  const asset=JSON.parse(source);
  const generated=decodeAssetManifest(JSON.parse(index)).find(x=>x.id==='noema');
  assert.ok(generated,'生成索引必须包含 NOEMA');
  assert.equal(asset.siteUrl,'https://weepwood.github.io/NOEMA/');
  assert.equal(generated.siteUrl,asset.siteUrl);
  assert.equal(asset.url,'https://github.com/weepwood/NOEMA');
  assert.equal(asset.source,'external');
  assert.equal(asset.preview,undefined,'不能将外部部署伪装成本地 Demo');
  const html=projectPreviewMarkup(generated);
  assert.match(html,/data-preview-frame="external"/);
  assert.match(html,/src="https:\/\/weepwood\.github\.io\/NOEMA\/"/);
  assert.match(html,/sandbox="allow-scripts allow-forms"/);
  assert.doesNotMatch(html,/allow-same-origin/);
  assert.doesNotMatch(html,/在原站查看/);
  assert.match(projectRowSubtitle(generated,labels),/在线预览/);
  const info=projectInfoMarkup(generated,labels);
  assert.match(info,/https:\/\/github\.com\/weepwood\/NOEMA/);
  assert.match(info,/https:\/\/weepwood\.github\.io\/NOEMA\//);
});
