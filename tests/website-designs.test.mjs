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
const oldIndex=file('demos/experiments/website-designs/index.html');
const match=oldIndex.match(/<script id="design-data" type="application\/json">([^<]+)<\/script>/);
const styles=match?JSON.parse(match[1]):[];
const metaNames=readdirSync(join(root,'catalog/assets')).filter(name=>/^website-style-[a-z0-9-]+\.json$/.test(name));
const assets=metaNames.map(name=>JSON.parse(file('catalog/assets/'+name)));
const manifest=decodeAssetManifest(JSON.parse(file('content/assets.json')));
const categories=JSON.parse(file('content/categories.json'));

test('24 种设计风格直接列在主项目目录，废弃二级图鉴入口',()=>{
  assert.equal(styles.length,314);
  assert.equal(new Set(styles).size,314);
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
