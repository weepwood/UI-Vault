import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkEntry,inspectCatalog} from '../scripts/lib/catalog.mjs';
import {getAssetDeliveryLabel,getStandaloneBundlePath,getRepositoryArchiveUrl,getFoundationProjectPath} from '../assets/core/project-delivery.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

const data=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const assets=decodeAssetManifest(data('content/assets.json'));
const notion=assets.find(item=>item.id==='notion-design-demo');
const categories=data('content/categories.json');

test('外部 GitHub 项目下载完整源仓快照，而不伪装为某个子目录',()=>{
  assert.equal(getRepositoryArchiveUrl({source:'external',originRepo:'https://github.com/weepwood/NOEMA'}),
    'https://api.github.com/repos/weepwood/NOEMA/zipball');
  assert.equal(getRepositoryArchiveUrl({source:'external',url:'https://github.com/weepwood/page-mirror/tree/main/sites/demo'}),
    'https://api.github.com/repos/weepwood/page-mirror/zipball');
  assert.equal(getRepositoryArchiveUrl({source:'local',originRepo:'https://github.com/weepwood/UI-Vault'}),null);
  assert.equal(getRepositoryArchiveUrl({source:'external',url:'https://example.org/demo'}),null);
  assert.equal(getRepositoryArchiveUrl({source:'external',url:'https://github.com.evil.example/owner/repo'}),null);
  assert.equal(getRepositoryArchiveUrl({source:'external',url:'http://github.com/owner/repo'}),null);
  assert.equal(getRepositoryArchiveUrl({source:'external',url:'https://user:pass@github.com/a/b'}),null);
});
test('只有人工登记 bundleFiles 的本地 Demo 出现完整 ZIP',()=>{
  assert.equal(getStandaloneBundlePath(notion),'downloads/notion-design-demo.zip');
  assert.equal(getStandaloneBundlePath({...notion,source:'external'}),null);
  assert.equal(getStandaloneBundlePath({...notion,bundleFiles:undefined}),null);
});
test('本地多文件 Bundle 只能包含本 Demo 已发布且真实存在的文件',async()=>{
  assert.ok(notion.bundleFiles.includes(notion.preview));
  assert.equal(notion.bundleFiles.length,9);
  assert.equal(notion.sourceFiles.length,9);
  assert.deepEqual(checkEntry(notion,categories),[]);
  const bad=[
    {...notion,copyable:true},
    {...notion,bundleFiles:[notion.preview,'demos/other/demo.js']},
    {...notion,bundleFiles:[notion.preview,'demos/experiments/notion-design-demo/missing.js']},
    {...notion,bundleFiles:[notion.preview,notion.preview]},
    {...notion,bundleFiles:[notion.preview,'demos/experiments/notion-design-demo/../../private.js']}
  ];
  for(const x of bad)assert.ok(checkEntry(x,categories).some(v=>v.includes('bundleFiles')||v.includes('copyable')));
  const result=await inspectCatalog();
  assert.deepEqual(result.errors,[]);
});

test('Foundation 工程交付仅匹配明确本地资产及入口，外站/同名别名不获得 ZIP',()=>{
 const asset=assets.find(x=>x.id==='ui-foundation-kit');assert.equal(getFoundationProjectPath(asset),'downloads/ui-foundation-kit-project.zip');
 assert.equal(getFoundationProjectPath({...asset,source:'external'}),null);assert.equal(getFoundationProjectPath({...asset,preview:'demos/other/index.html'}),null);assert.equal(getFoundationProjectPath(notion),null);
});

test('Notion 演示与独立源项目的存储修复保持一致',()=>{
  for(const name of ['script.js','library.js','styles.css']){
    const demo=readFileSync(new URL('../demos/experiments/notion-design-demo/'+name,import.meta.url),'utf8');
    const source=readFileSync(new URL('../subprojects/notion-design-demo/'+name,import.meta.url),'utf8');
    assert.equal(demo,source);
    if(name.endsWith('.js'))assert.match(demo,/try\{(?:return )?window\.localStorage\./);
  }
});

test('交付标注区分参考、文件和独立运行，不从精选状态或上游仓库推断',()=>{
  const asset={id:'example',source:'local',code:'demos/effects/example/index.html'};
  assert.equal(getAssetDeliveryLabel({...asset,curated:true,curationStage:'stable'}),'仅参考');
  assert.equal(getAssetDeliveryLabel({...asset,source:'external',originRepo:'https://github.com/example/ui',copyable:true,bundleFiles:['index.html']}),'仅参考');
  assert.equal(getAssetDeliveryLabel({...asset,sourceFiles:[{path:asset.code}]}),'源码参考');
  assert.equal(getAssetDeliveryLabel({...asset,sourceFiles:[{path:'demos/../private.txt'}]}),'仅参考');
  assert.equal(getAssetDeliveryLabel({...asset,copyable:true,code:'demos/../index.html'}),'仅参考');
  assert.equal(getAssetDeliveryLabel({...asset,copyable:true}),'可独立交付');
  assert.equal(getAssetDeliveryLabel({...asset,bundleFiles:['index.html']}),'可独立交付');
  assert.equal(getAssetDeliveryLabel({id:'ui-foundation-kit',source:'local',preview:'demos/experiments/ui-foundation-kit/index.html'}),'仅参考');
  assert.equal(getAssetDeliveryLabel({...asset,privateSnapshot:true,copyable:true,bundleFiles:['index.html']}),'本地档案');
});
