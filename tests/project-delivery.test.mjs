import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
import {checkEntry,inspectCatalog} from '../scripts/lib/catalog.mjs';
import {getAssetCapabilities,getAssetDeliveryLabel,getStandaloneBundlePath,getRepositoryArchiveUrl,getFoundationProjectPath} from '../assets/core/project-delivery.js';
import {getSourceFiles} from '../assets/core/source-files.js';
import {filterAssets} from '../assets/core/catalog.js';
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

test('Notion 演示的全部登记运行文件与独立源项目逐字节一致',()=>{
  const prefix=posix.dirname(notion.preview)+'/';
  for(const path of notion.bundleFiles){
    assert.ok(path.startsWith(prefix),path);
    const name=path.slice(prefix.length);
    const demo=readFileSync(new URL('../'+path,import.meta.url));
    const source=readFileSync(new URL('../subprojects/'+notion.id+'/'+name,import.meta.url));
    assert.ok(demo.equals(source),'Notion 运行文件与独立源项目不一致：'+name);
    if(name==='script.js'||name==='library.js'){
      assert.match(demo.toString('utf8'),/try\{(?:return )?window\.localStorage\./,name);
    }
  }
});

test('目录「可独立交付」恰好覆盖单文件与独立 ZIP 的并集',()=>{
  const ids=matches=>new Set(assets.filter(matches).map(asset=>asset.id));
  const single=ids(asset=>asset.copyable===true);
  const bundles=ids(asset=>asset.bundleFiles?.length);
  const overlap=single.intersection(bundles);
  const standalone=ids(asset=>getAssetDeliveryLabel(asset)==='可独立交付');

  // 当前基准为 369 + 7 - 6 = 370。按登记文件核对重叠，避免同数错标。
  const filtered=reuse=>new Set(filterAssets(assets,{reuse}).map(asset=>asset.id));
  const singleResults=filtered('singleFile'),bundleResults=filtered('standaloneBundle');
  assert.deepEqual(singleResults,single);
  assert.deepEqual(bundleResults,bundles);
  assert.deepEqual(singleResults.intersection(bundleResults),overlap);
  assert.deepEqual(singleResults.union(bundleResults),standalone);
  assert.ok(overlap.size>0&&overlap.size<bundles.size);
  assert.deepEqual(ids(getStandaloneBundlePath),bundles);
  assert.deepEqual(overlap,ids(asset=>asset.bundleFiles?.length===1));
  assert.deepEqual(standalone,single.union(bundles));
  assert.equal(standalone.size,single.size+bundles.size-overlap.size);
  assert.deepEqual(ids(asset=>getAssetDeliveryLabel(asset)==='源码参考'),
    ids(asset=>asset.sourceFiles?.length).difference(standalone));
});

test('逐项派生能力，预览类型、浏览清单与交付标签各自保留原有边界',()=>{
  for(const asset of assets){
    const caps=getAssetCapabilities(asset);
    assert.equal(caps.singleFile,asset.copyable===true,asset.id);
    assert.equal(caps.standaloneBundle,Boolean(asset.bundleFiles?.length),asset.id);
    assert.deepEqual(caps.browsableSources,getSourceFiles(asset),asset.id);
    assert.equal(caps.externalReference,asset.source==='external',asset.id);
    assert.equal(caps.previewKind,asset.source==='local'?'local':asset.siteUrl?'external':'reference',asset.id);
    assert.equal(caps.deliveryLabel,getAssetDeliveryLabel(asset),asset.id);
  }
  const local={id:'example',source:'local',copyable:true,code:'demos/example/index.html',bundleFiles:['demos/example/index.html']};
  for(const patch of [{privateSnapshot:true},{id:'private-example'},{source:'external'}]){
    const item={...local,...patch};
    const caps=getAssetCapabilities(item);
    assert.equal(caps.singleFile,false);
    assert.equal(caps.standaloneBundle,false);
    assert.equal(getStandaloneBundlePath(item),null);
    assert.deepEqual(caps.browsableSources,[]);
    assert.equal(caps.previewKind,patch.source?'reference':'archive');
    assert.deepEqual(filterAssets([item],{reuse:'singleFile'}),[]);
    assert.deepEqual(filterAssets([item],{reuse:'standaloneBundle'}),[]);
  }
  assert.equal(getAssetCapabilities({...local,code:'demos/../example.html'}).singleFile,false);
  assert.equal(getAssetCapabilities({...local,copyable:undefined}).singleFile,false);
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
