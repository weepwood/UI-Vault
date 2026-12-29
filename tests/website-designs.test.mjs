import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {captureDownloads,exampleAsset,mountLibrary} from './helpers/workbench-harness.mjs';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const file=path=>readFileSync(join(root,path),'utf8');
const styles=JSON.parse(file('demos/experiments/website-designs/imported-styles.json'));
const metaNames=readdirSync(join(root,'catalog/assets')).filter(name=>/^website-style-[a-z0-9-]+\.json$/.test(name));
const assets=metaNames.map(name=>JSON.parse(file('catalog/assets/'+name)));
const manifest=decodeAssetManifest(JSON.parse(file('content/assets.json')));
const categories=JSON.parse(file('content/categories.json'));

test('24 种设计风格直接列在主项目目录，废弃二级图鉴入口',()=>{
  assert.equal(styles.length,314);
  assert.equal(new Set(styles).size,314);
  const guides=readdirSync(join(root,'demos/experiments/website-designs/designs')).filter(name=>name.endsWith('.md'));
  assert.deepEqual(styles.map(name=>name+'.md').sort(),guides.sort());
  assert.equal(assets.length,24);
  assert.equal(new Set(assets.map(a=>a.id)).size,24);
  assert.ok(categories.some(c=>c.id==='design-style'&&c.label==='设计风格'));
  assert.ok(!manifest.some(a=>a.id==='website-designs-gallery'));
  assert.equal(manifest.filter(a=>a.type==='design-style').length,37);
  assert.equal(manifest.filter(a=>a.id.startsWith('landfolio-style-')).length,12);
  assert.deepEqual(new Set(assets.map(a=>a.id)),new Set(manifest.filter(a=>a.id.startsWith('website-style-')).map(a=>a.id)));
});

test('每个风格都有独立 HTML 源码与对应 Markdown 指南',()=>{
  const previews=new Set(),guides=new Set();
  for(const a of assets){
    assert.equal(a.source,'local');
    assert.equal(a.type,'design-style');
    assert.equal(a.copyable,false);
    assert.equal(a.projectId,'ref-chrislemke-website-designs');
    assert.equal(a.sourceFiles.length,1);
    assert.equal(a.sourceFiles[0].path,a.preview);
    assert.equal(a.code,a.preview);
    assert.ok(existsSync(join(root,a.preview)),a.id+' HTML 不存在');
    assert.ok(a.preview.startsWith('demos/experiments/website-designs/examples/'));
    const name=a.preview.split('/').at(-1).slice(0,-5);
    assert.ok(styles.includes(name),name+' 未登记在上游清单中');
    assert.equal(a.designGuidePath,'demos/experiments/website-designs/designs/'+name+'.md');
    assert.ok(!a.designGuideUrl,'不再允许运行时从第三方仓库加载指南');
    assert.ok(existsSync(join(root,a.designGuidePath)),a.id+' 归档指南不存在');
    assert.ok(file(a.designGuidePath).trim().startsWith('#'),a.id+' 归档指南为空或缺少标题');
    guides.add(a.designGuidePath);
    assert.ok(a.originRepo.includes('chrislemke/website_designs'));
    assert.ok(a.license.startsWith('MIT'));
    previews.add(a.preview);
  }
  assert.equal(previews.size,24);
  assert.equal(guides.size,24);
  assert.ok(manifest.filter(x=>x.type==='design-style').every(x=>x.designGuidePath && !x.designGuideUrl));
  assert.ok(assets.some(asset=>asset.publish?.includes('demos/experiments/website-designs/LICENSE.txt')),'发布白名单必须包含 MIT 许可证');
  assert.ok(file('demos/experiments/website-designs/LICENSE.txt').includes('Copyright (c) 2026 Chris Lemke'));
});

test('设计指南禁止读取历史远程地址字段',()=>{
  const reader=file('src/typed/components/DesignGuide.tsx');
  assert.ok(!reader.includes('designGuideUrl'));
});

test('W31 指南按页签读取，中止旧请求，复制和下载使用同一份本地 Markdown',async t=>{
  const guide='demos/sample/Design.md';
  const item=exampleAsset('sample',{designGuidePath:guide,copyable:false});
  const late=Promise.withResolvers();
  let pending=false;
  const markdown='# 设计指南\n\n**正文**';
  const {window,get,click,requests}=await mountLibrary(t,{items:[item],fetchFile:()=>pending?late.promise:new Response(markdown)});
  const copy=t.mock.method(globalThis.navigator.clipboard,'writeText',async()=>{});
  const downloads=captureDownloads(t);
  assert.equal(requests.length,0);
  await click('#preview-info');
  assert.equal(get('#tab-design-guide').textContent,'设计指南');
  // 说明页的 AI 面板也会读取指南。单独跟踪随后打开阅读器所发出的请求。
  const before=requests.length;
  pending=true;
  await click('#tab-design-guide');
  assert.equal(requests.length,before+1);
  const read=requests.at(-1);
  assert.equal(read.signal.aborted,false);
  assert.ok(get('.design-guide-toolbar button').disabled);
  assert.ok(get('.design-guide-toolbar button:nth-child(2)').disabled);
  await click('#tab-source');
  assert.ok(read.signal.aborted);
  pending=false;
  await click('#tab-design-guide');
  assert.equal(requests.length,before+2);
  await act(async()=>late.resolve(new Response('过期指南')));
  await click('#tab-source');
  await click('#tab-design-guide');
  assert.equal(requests.length,before+2,'重开指南应读取已完成请求的缓存');
  assert.equal(get('.design-guide-markdown strong').textContent,'正文');
  assert.equal(get('.design-guide-toolbar a').href,window.location.origin+'/UI-Vault/'+guide);
  await click('.design-guide-toolbar button:first-child');
  await click('.design-guide-toolbar button:nth-child(2)');
  assert.deepEqual(copy.mock.calls.map(c=>c.arguments[0]),[markdown]);
  assert.equal(downloads.length,1);
  assert.equal(downloads[0].name,'Design.md');
  assert.equal(await downloads[0].blob.text(),markdown);
  assert.ok(requests.every(r=>r.path==='/UI-Vault/'+guide));
});

test('W32 越界指南没有归档链接、下载或远程请求',async t=>{
  const item=exampleAsset('invalid',{designGuidePath:'demos/invalid/../guide.md',designGuideUrl:'https://example.org/guide.md'});
  const {get,find,click,requests}=await mountLibrary(t,{items:[item]});
  await click('#preview-info');
  await click('#tab-design-guide');
  assert.match(get('#dialog-design-guide [role=alert]').textContent,/未登记有效/);
  assert.equal(find('.design-guide-toolbar a'),null);
  assert.ok(get('.design-guide-toolbar button').disabled);
  assert.ok(get('.design-guide-toolbar button:nth-child(2)').disabled);
  assert.deepEqual(requests,[]);
});

test('长指南用正文标题生成目录，往返聚焦同名章节时只滚动指南且复制保留原文',async t=>{
  const markdown=['# 使用指南','## **示例**','甲'.repeat(920),
    '````md','## 围栏内','```','### 仍在围栏内','````',
    '### `示例`','~~~md `标题`','## 波浪线围栏内','~~~','> ## 引文',
    '## [参考](https://example.org/guide)','#### 四级','## <img src=x>'].join('\r\n');
  const item=exampleAsset('guide-long',{designGuidePath:'demos/guide-long/DESIGN.md'});
  const {window,document,get,all,find,click,watchPreview}=await mountLibrary(t,{
    items:[item],fetchFile:()=>new Response(markdown)
  });
  const checkPreview=watchPreview(),copy=t.mock.method(window.navigator.clipboard,'writeText',async()=>{});
  await click('#preview-info');
  await click('#tab-design-guide');
  const pane=get('#dialog-design-guide'),entries=all('.guide-toc button');
  assert.equal(entries.length,4);
  assert.equal(new Set(entries.map(b=>b.getAttribute('aria-controls'))).size,4);
  assert.equal(find('.guide-toc a'),null);
  assert.equal(find('.design-guide-markdown img'),null);
  assert.equal(get('.design-guide-markdown h2 a').textContent,'参考');
  assert.deepEqual(entries.map(b=>b.lastElementChild.textContent),['示例','示例','参考','<img src=x>']);
  assert.ok(get('.guide-toc details').open);
  const entry=entries[1],heading=document.getElementById(entry.getAttribute('aria-controls'));
  assert.equal(heading.tagName,'H3');
  assert.equal(heading.tabIndex,-1);
  const {href}=window.location,{length}=window.history,main=get('#main');
  main.scrollTop=73;
  // happy-dom 不排版。构造弹窗内的目标位置，单独核对焦点和滚动容器。
  t.mock.method(heading,'getBoundingClientRect',()=>new window.DOMRect(0,500,300,30));
  entry.focus();
  await click('.guide-toc li:nth-child(2) button');
  assert.ok(document.activeElement===heading);
  assert.ok(pane.scrollTop>0);
  const reading=pane.scrollTop;
  t.mock.method(entry,'getBoundingClientRect',()=>new window.DOMRect(0,-200,200,36));
  await act(async()=>heading.nextElementSibling.click());
  assert.ok(document.activeElement===entry);
  assert.ok(pane.scrollTop<reading);
  assert.equal(main.scrollTop,73);
  assert.equal(window.location.href,href);
  assert.equal(window.history.length,length);
  await click('.design-guide-toolbar button:first-child');
  assert.equal(copy.mock.calls.at(-1).arguments[0],markdown);
  checkPreview();
});

test('指南换资产后滚动归零，短文、章节不足和未闭合围栏不产生额外导航',async t=>{
  const sections=['## 目的','## 操作','### 参数','## 反例'];
  const guides={
    many:['# 长文','甲'.repeat(950),...Array.from({length:10},(_,i)=>'## 章节 '+i)].join('\n'),
    brief:['# 速查',...sections].join('\n'),
    few:['# 附录','乙'.repeat(950),...sections.slice(0,3),'```md','## 此行仍是代码'].join('\n')
  };
  const items=Object.keys(guides).map(id=>exampleAsset(id,{designGuidePath:'demos/guide-switch/'+id+'.md'}));
  const {get,find,click}=await mountLibrary(t,{items,fetchFile:({path})=>new Response(guides[path.split('/').at(-1).slice(0,-3)])});
  for(const id of Object.keys(guides)){
    await click('[data-open="'+id+'"]');
    await click('#preview-info');
    await click('#tab-design-guide');
    const pane=get('#dialog-design-guide');
    assert.equal(pane.scrollTop,0);
    assert.ok(get('.design-guide-markdown h1').textContent);
    if(id==='many'){
      assert.equal(get('.guide-toc details').open,false);
      pane.scrollTop=400;
    }else{
      assert.equal(find('.guide-toc'),null);
      assert.equal(find('.guide-section-heading'),null);
      if(id==='few')assert.match(get('.guide-code').textContent,/此行仍是代码/);
    }
    await click('#dialog-close');
  }
});
