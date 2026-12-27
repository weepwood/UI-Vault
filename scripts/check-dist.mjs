import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {lstat,readdir,readFile,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {ROOT,inspectCatalog} from './lib/catalog.mjs';
import {runPythonOrThrow} from './lib/python.mjs';
import {readBudgetedAssets,readFirstScreenJsonBudget} from './lib/performance-budget.mjs';
import {decodeAssetIndex,decodeAssetDetailShard,decodeAssetManifest,mergeAssetDetails} from '../assets/core/catalog-manifest.js';
import {EXCLUDED_CORE_MODULES} from './lib/public-assets.mjs';
const out=resolve(ROOT,'dist');
await assert.rejects(stat(join(out,'assets/core/workbench-state.d.ts')),{code:'ENOENT'},'内部类型声明不得进入静态站点');
for(const path of EXCLUDED_CORE_MODULES){
  await assert.rejects(lstat(join(out,path)),{code:'ENOENT'},'不得发布历史兼容模块：'+path);
}
const {errors,items,pinyinManifest,indexManifest,detailShards}=await inspectCatalog();
if(errors.length)throw Error(errors.join('\n'));
assert.equal(await readFile(join(out,'content/search-pinyin.json'),'utf8'),pinyinManifest.trimEnd(),'发布拼音索引与权威条目不一致');
const paths=['index.html','settings.html','favicon.svg','assets/app.js','assets/styles.css','assets/core/catalog.js','assets/core/render.js','assets/core/favorites.js','assets/core/dropdown.js','assets/react-workbench.js','assets/source-highlight-worker.js','assets/vendor/Prism-LICENSE.txt','assets/vendor/Layout-motion-LICENSE.txt','assets/showcase/workbench-system.js','assets/showcase/interaction-examples.js','assets/core/workbench-state.js','assets/core/workbench-router.js','assets/ui/controls.css','assets/ui/dropdown.css','assets/ui/project-row.css','assets/ui/dialog.css','assets/ui/preview-toolbar.css','content/assets.json','content/assets.index.json','content/search-pinyin.json','content/projects.json','content/preview-health.json','content/categories.json'];
for(const a of items){
  if(a.source==='local'){paths.push(a.preview);if(a.copyable!==false)paths.push(a.code);if(a.publish)paths.push(...a.publish);if(a.sourceFiles)paths.push(...a.sourceFiles.map(file=>file.path));if(a.designGuidePath)paths.push(a.designGuidePath);for(const version of a.versions||[]){paths.push(version.preview,version.code,version.designGuidePath);}}
  if(a.coverImage)paths.push(a.coverImage);
}
for(const shard of detailShards)paths.push('content/'+shard.name);
for(const p of new Set(paths))assert.ok((await stat(join(out,p))).isFile(),'缺失发布文件：'+p);

// Product boundary: legacy engineering outputs and private snapshots must not be published.
for(const path of ['registry','content/knowledge-index.json','content/project-health.json','downloads/ui-foundation-kit-project.zip','demos/private-registry','subprojects/rare-ui-study','scripts/serve-rare-ui-study.mjs']){
  await assert.rejects(stat(join(out,path)),{code:'ENOENT'},'不得发布历史工程制品或私有数据：'+path);
}
const previewHealth=JSON.parse(await readFile(join(out,'content/preview-health.json'),'utf8'));
assert.equal(previewHealth.version,1,'预览快照协议版本不正确');
assert.equal(previewHealth.checkedAt,null,'静态构建不得伪造站点探测结果');
assert.deepEqual(Object.keys(previewHealth.assets).sort(),items.map(a=>a.id).sort(),
  '预览快照没有覆盖全部资产');
for(const entry of Object.values(previewHealth.assets)){
 assert.equal(entry.http,'unverified','离线构建不应伪造网页可达性');
 assert.equal(entry.framePolicy,'unverified','离线构建不应宣称 iframe 可用');
}
const publishedHTML=await readFile(join(out,'index.html'),'utf8');
const cssFingerprint=publishedHTML.match(/href="\.\/assets\/styles\.([a-f0-9]{16})\.css"/)?.[1];
const jsFingerprint=publishedHTML.match(/src="\.\/assets\/app\.([a-f0-9]{16})\.js"/)?.[1];
assert.ok(cssFingerprint&&jsFingerprint,'入口未绑定带指纹的 JS/CSS，请勿发布无版本静态文件');
assert.equal(cssFingerprint,jsFingerprint,'HTML 的 JS 与 CSS 版本标记不一致');
for(const file of [`assets/styles.${cssFingerprint}.css`,`assets/app.${jsFingerprint}.js`]){
  assert.ok((await stat(join(out,file))).isFile(),'缺失本次构建的版本化文件：'+file);
}
// 设置与预览使用同一入口，旧 settings.html 只保留书签重定向。
const legacySettings=await readFile(join(out,'settings.html'),'utf8');
assert.ok(legacySettings.includes('url=./?view=settings'),'旧设置页应指向工作台内设置视图');
assert.ok(publishedHTML.includes('id="settings-view"'),'工作台缺少嵌入式设置区域');
assert.ok(publishedHTML.includes('data-settings-page'),'工作台设置控件未挂载');
assert.ok(publishedHTML.includes('href="./?view=settings"'),'左侧设置入口没有指向工作台内设置');
assert.ok(!publishedHTML.includes('id="settings-dialog"'),'首页不应再保留设置弹窗');
const entry=await readFile(join(out,`assets/app.${jsFingerprint}.js`),'utf8');
assert.ok(entry.includes("./react-workbench.js?v="+jsFingerprint),'主站未加载同版本 React 组件');
const {bundle,gzipBytes,rawBytes,totalRawBytes,totalGzipBytes,initialFiles,lazyChunks,files:workbenchFiles,
  fontBytes,firstScreenFontBytes}=readBudgetedAssets(out,{revision:jsFingerprint});
const preloads=Array.from(publishedHTML.matchAll(/<link rel="modulepreload" href="([^"]+)">/g),match=>match[1]);
assert.deepEqual(preloads.sort(),initialFiles.map(name=>'./'+name+'?v='+jsFingerprint).sort(),'预加载仅允许当前版本的首屏静态依赖');
assert.equal(lazyChunks.size,5,'按需模块必须独立重试，不可引入隐式的静态二次依赖');
const reactBundle=bundle.toString('utf8');
assert.ok(reactBundle.length>30_000,'React 组件 bundle 缺失或异常短');
assert.ok(!/from ['"]react(?:-dom)?(?:\/[^'"]+)?['"]/.test(reactBundle),'React 运行时不应依赖浏览器裸模块导入');
// 组件展厅在 sandbox iframe 中以经典脚本加载，必须是不含 import/export 的自包含 bundle。
const showcaseBundle=await readFile(join(out,'assets/showcase/workbench-system.js'),'utf8');
assert.ok(showcaseBundle.length>30_000,'组件展厅 bundle 缺失或异常短');
assert.ok(!/^\s*(?:import|export)\s/m.test(showcaseBundle),'组件展厅 bundle 不能是 ES module');
// 主站按需拆分：入口、静态共享块与动态导入块都绑定同一构建指纹；动态块不得进入首屏预算。
const chunkFiles=await readdir(join(out,'assets','chunks'));
for(const name of chunkFiles)assert.ok(workbenchFiles.has('assets/chunks/'+name),'发布物中的无关联分块：'+name);
assert.equal(chunkFiles.length,workbenchFiles.size-1,'工作台分块清单不完整');
for(const name of ['SettingsPanel','CompactSearchPanel','ProjectDialog','ParameterDock','AIContext']){
  assert.equal([...lazyChunks].filter(path=>path.startsWith('assets/chunks/'+name+'-')).length,1,'缺少按需块或被计入首屏：'+name);
}

assert.ok(entry.includes("mountWorkbench"),'主入口必须启动 React 工作台');
assert.ok(entry.includes("./react-workbench.js?v="+jsFingerprint),'React 组件版本必须与 HTML 一致');
const core=await readFile(join(out,'assets/core/workbench.js'),'utf8');
assert.match(core,new RegExp('from\\s*[\\\x27"][.]/icons[.]js[?]v='+jsFingerprint),'子模块没有使用同一版本标记');
const versionedCSS=await readFile(join(out,`assets/styles.${cssFingerprint}.css`),'utf8');
// 主站 CSS 已在构建期合并压缩：版本化产物不得残留 @import，且每个被内联的
// 组件样式都必须留下可辨识标记；源组件文件仍按原路径发布供旧入口兼容。
assert.ok(!versionedCSS.includes('@import'),'版本化主站 CSS 应已构建期合并，不得残留 @import');
const bundleSentinels={
  './fonts/975-yuan.css':'fonts/975yuan-400-latin.woff2',
  './ui/controls.css':'.search-field',
  './ui/dropdown.css':'.select-field--sort',
  './ui/project-row.css':'.project-item',
  './ui/dialog.css':'.project-dialog',
  './ui/preview-toolbar.css':'.topbar-project',
  './ui/directory-controls.css':'.project-panel',
  './ui/continuous-disclosure.css':'.ui-continuous-disclosure',
  './ui/layout-motion.css':'.ui-animated-tabs',
  './ui/workbench-visual.css':'.topbar-search-copy',
  './ui/workbench-motion.css':'.category-indicator',
  './ui/search-visual-refinement.css':'.command-palette-kind'
};
for(const [componentPath,sentinel] of Object.entries(bundleSentinels)){
  assert.ok(versionedCSS.includes(sentinel),'主站 CSS 合并产物缺少组件样式：'+componentPath);
  assert.ok((await stat(resolve(out,'assets',componentPath))).isFile(),'缺少 CSS 依赖：'+componentPath);
}
// 发布清单为紧凑序列化：解析结果必须与源清单逐字段一致，且字节数更小。
for(const manifestPath of ['content/assets.json','content/projects.json','content/categories.json','content/assets.index.json']){
  const published=await readFile(join(out,manifestPath),'utf8');
  const source=await readFile(join(ROOT,manifestPath),'utf8');
  assert.deepEqual(JSON.parse(published),JSON.parse(source),'发布清单与源清单解析结果不一致：'+manifestPath);
  assert.ok(published.length<source.length,'发布清单未紧凑序列化：'+manifestPath);
}
// 目录分层：索引只含列表与检索字段；16 个详情分片与索引可无损合并回完整 assets.json。
const indexRaw=await readFile(join(out,'content/assets.index.json'),'utf8');
const indexAssets=decodeAssetIndex(JSON.parse(indexRaw));
assert.equal(indexAssets.length,items.length,'目录索引条目数应与资产总数一致');
assert.deepEqual(JSON.parse(indexRaw),JSON.parse(indexManifest),'发布索引与权威条目生成结果不一致');
for(const asset of indexAssets){
  for(const field of ['description','reuseNotes','tuningPoints']){
    assert.ok(!Object.hasOwn(asset,field),'目录索引不应包含详情字段 '+field+'：'+asset.id);
  }
}
assert.equal(detailShards.length,16,'应生成 16 个详情分片');
const buckets=new Set();
let details=indexAssets;
let detailBytes=0;
for(const shard of detailShards){
  const published=await readFile(join(out,'content',shard.name),'utf8');
  const parsed=JSON.parse(published);
  assert.deepEqual(parsed,JSON.parse(shard.contents),'发布详情分片与权威条目生成结果不一致：'+shard.name);
  assert.match(shard.name,/^assets[.]detail-\d{2}[.]json$/);
  const bucket=Number(shard.name.slice('assets.detail-'.length,'assets.detail-'.length+2));
  buckets.add(bucket);
  const decoded=decodeAssetDetailShard(parsed,bucket);
  assert.ok(decoded.size>0,'详情分片不应为空：'+shard.name);
  assert.equal(published,shard.contents.trimEnd(),'详情分片未紧凑序列化：'+shard.name);
  detailBytes+=Buffer.byteLength(published);
  details=mergeAssetDetails(details,decoded);
}
for(let bucket=0;bucket<16;bucket++)assert.ok(buckets.has(bucket),'缺少详情分片桶：'+bucket);
const fullAssets=decodeAssetManifest(JSON.parse(await readFile(join(out,'content/assets.json'),'utf8')));
assert.equal(details.length,fullAssets.length,'索引与详情分片合并后的条目数不一致');
const mergedById=new Map(details.map(asset=>[asset.id,asset]));
for(const full of fullAssets)assert.deepEqual(mergedById.get(full.id),full,'索引与详情分片无法还原完整资产：'+full.id);
const firstScreenJson=readFirstScreenJsonBudget(out);
// 模块化业务代码通过 esbuild 打包并按需拆分，页面不再请求旧控制器。
assert.ok(!entry.includes('core/workbench-state.js'),'旧业务状态不应从主入口重复加载');
const workbenchState=await readFile(join(out,'assets/core/workbench-state.js'),'utf8');
assert.ok(workbenchState.includes('./preview.js?v='+jsFingerprint),'状态模块依赖未版本化');
assert.ok(!publishedHTML.includes('src="./assets/app.js"'),'入口还引用未版本化脚本');
// 已删除的原生控制器不应再出现在发布产物中。
for(const p of ['assets/ui/viewport-switcher.js','assets/ui/project-dialog.js','assets/ui/mobile-navigation.js','README.md','catalog/assets/warm-workbench.json','scripts/new-demo.mjs','tests/catalog.test.mjs','.github/workflows/deploy.yml']){
  try{await stat(join(out,p));throw Error('非站点文件被误发布：'+p);}
  catch(e){if(e.code!=='ENOENT')throw e;}
}
// 自托管网页字体必须完整，避免 GitHub Pages 上出现字体 404 或回退到 45MB 外链 TTF。
const fontDir=join(out,'assets/fonts');
const fontManifest=JSON.parse(await readFile(join(fontDir,'manifest.json'),'utf8'));
assert.equal(fontManifest.fonts.length,8,'应生成两档字重 × 四组 WOFF2 子集');
const fontStyles=await readFile(join(fontDir,'975-yuan.css'),'utf8');
assert.equal(createHash('sha256').update(fontStyles).digest('hex'),fontManifest.cssSha256,'字体样式与构建清单不一致');
const fontKeys=new Set();
let totalFontBytes=0;
let declaredInitialBytes=0;
for(const font of fontManifest.fonts){
  assert.match(font.file,/^975yuan-(400|700)-(latin|ui-core|ui-tail|common)[.]woff2$/);
  assert.equal(font.file,'975yuan-'+font.weight+'-'+font.group+'.woff2','字体文件与分组不一致');
  const file=join(fontDir,font.file);
  const bytes=await readFile(file);
  assert.equal(bytes.subarray(0,4).toString('ascii'),'wOF2','必须使用有效的 WOFF2 文件：'+font.file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),font.sha256,'字体内容与构建清单不一致：'+font.file);
  assert.equal(bytes.length,font.bytes,'字体大小与构建清单不一致：'+font.file);
  assert.ok(font.bytes>1000&&font.bytes<3_000_000,'子集体积异常：'+font.file);
  assert.ok(fontStyles.includes(font.file),'字体 CSS 未引用：'+font.file);
  assert.equal(font.initial,font.group==='latin'||font.group==='ui-core','字体清单首屏标记错误：'+font.file);
  fontKeys.add(font.weight+'/'+font.group);
  totalFontBytes+=bytes.length;
  if(font.initial)declaredInitialBytes+=bytes.length;
}
for(const weight of [400,700])for(const group of ['latin','ui-core','ui-tail','common']){
  assert.ok(fontKeys.has(weight+'/'+group),'字体清单缺少组合：'+weight+'/'+group);
}
assert.equal(totalFontBytes,fontBytes,'发布目录的 WOFF2 字节数与字体清单不一致');
assert.equal(declaredInitialBytes,firstScreenFontBytes,'首屏字体字节数与字体清单不一致');
assert.match(await readFile(join(fontDir,'OFL.txt'),'utf8'),/SIL OPEN FONT LICENSE/i,'缺少字体授权条款');
const entryCSS=await readFile(join(out,'assets/styles.css'),'utf8');
assert.ok(entryCSS.includes('fonts/975-yuan.css'),'主样式未引用 WOFF2 子集 CSS');
assert.ok(!entryCSS.includes('raw.githubusercontent.com/lxgw/975Yuan'),'不应继续引用外链 TTF');
// ZIP 只允许包含资产清单声明的文件，内容与独立入口必须一致。
runPythonOrThrow(['scripts/build-bundles.py','--verify'],{cwd:ROOT});
console.log(`静态产物完整性检查成功；主包初始 JS ${rawBytes} B（${initialFiles.length} 个首屏静态块，gzip ${gzipBytes} B；${chunkFiles.length} 个分块，其中 ${lazyChunks.size} 个按需块，全部 JS ${totalRawBytes} B、gzip ${totalGzipBytes} B，入口 ${bundle.length} B），首屏 WOFF2 ${firstScreenFontBytes} B，WOFF2 共 ${fontBytes} B，首屏目录 JSON gzip ${firstScreenJson.total} B，详情分片 16 个共 ${detailBytes} B。`);
