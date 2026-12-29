import { copyFile, lstat, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve, sep, extname } from 'node:path';
import { ROOT, inspectCatalog, safeRelativePath } from './lib/catalog.mjs';
import {runPythonOrThrow} from './lib/python.mjs';
import {SOURCE_EXTENSIONS} from '../assets/core/source-files.js';
import {bundleCssImports,minifyCss} from './lib/css-revision.mjs';
import {moduleReferences} from './lib/module-graph.mjs';
import {workbenchGraph,workbenchEntry} from './lib/workbench-chunks.mjs';
import {withStagedOutput} from './lib/build-output.mjs';
import {EXCLUDED_CORE_MODULES} from './lib/public-assets.mjs';
import {createOfflinePreviewSnapshot} from '../assets/core/project-operations.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';

const {errors,items,manifest,pinyinManifest,indexManifest,detailShards}=await inspectCatalog();
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
if(items.some(a=>a.privateSnapshot||a.id.startsWith('private-')||a.preview?.startsWith('demos/private-registry/')))throw Error('公开构建拒绝私有资产');
const allowed=new Set(['.html','.js','.mjs','.css','.json','.svg','.png','.jpg','.jpeg','.webp','.avif','.gif','.woff2','.woff','.ttf','.otf','.wasm','.webm','.mp4','.txt','.md']);
const webAssets=new Set(['.js','.mjs','.css','.json','.svg','.png','.jpg','.jpeg','.webp','.avif','.gif','.woff2','.wasm','.txt']);
const tokenAssets=new Set(['.json','.css']);

const destination=resolve(ROOT,'dist');
await withStagedOutput(destination,buildStaticSite);
console.log('已更新发布目录：'+destination);

async function buildStaticSite(out){
  const versionedAssets=[];
  const base=await realpath(ROOT);

  async function copy(rel,{sourceFile=false}={}) {
    if(rel.toLowerCase().startsWith('demos/private-registry/'))throw new Error('禁止发布私有资产：'+rel);
    // 若将来有显式登记与排除清单冲突，要求复核，不能悄悄漏掉登记源码。
    if(EXCLUDED_CORE_MODULES.includes(rel))throw new Error('公开登记与历史模块排除清单冲突：'+rel);
    if(rel.split('/').some(p=>!p || p.startsWith('.') || p==='..'))throw new Error('不安全的发布路径：'+rel);
    const from=resolve(ROOT,rel),to=resolve(out,rel);
    if(!from.startsWith(ROOT+sep) || !to.startsWith(out+sep))throw new Error('越界的发布路径：'+rel);
    const info=await lstat(from);
    if(!info.isFile()||info.isSymbolicLink())throw new Error('仅允许发布普通文件：'+rel);
    const real=await realpath(from);
    if(!real.startsWith(base+sep)||real!==resolve(base,rel))throw new Error('发布路径越界或包含符号链接：'+rel);
    if(!allowed.has(extname(rel).toLowerCase())&&!(sourceFile&&SOURCE_EXTENSIONS.includes(extname(rel).toLowerCase())))
      throw new Error('发布了不允许的文件类型：'+rel);
    await mkdir(dirname(to),{recursive:true});
    await copyFile(from,to);
  }
  async function copyTree(relativeDir,extensions) {
    const dir=resolve(ROOT,relativeDir);
    let files;
    try{files=await readdir(dir,{withFileTypes:true});}
    catch(e){if(e.code==='ENOENT')return;throw e;}
    for(const file of files){
      // Finder 的目录元数据从不发布，其他隐藏项和同名链接仍须拒绝。
      if(file.name==='.DS_Store'&&file.isFile())continue;
      if(file.name.startsWith('.'))throw new Error('公开资源目录包含隐藏文件：'+relativeDir+'/'+file.name);
      const rel=relativeDir+'/'+file.name;
      // Internal TypeScript declaration, colocated for compiler resolution only.
      if(rel==='assets/core/workbench-state.d.ts'&&file.isFile())continue;
      if(EXCLUDED_CORE_MODULES.includes(rel)&&file.isFile())continue;
      // 忽略目录里的历史分块与无关文件，工作台分块只按实际依赖清单发布。
      if(rel==='assets/chunks'&&file.isDirectory())continue;
      if(file.isDirectory())await copyTree(rel,extensions);
      else if(file.isFile() && extensions.has(extname(file.name).toLowerCase())){
        await copy(rel);
        if(relativeDir==='assets'||relativeDir.startsWith('assets/'))versionedAssets.push(rel);
      }
      else throw new Error('公开资源目录包含不允许发布的文件：'+rel);
    }
  }
  for(const rel of ['index.html','settings.html','favicon.svg','content/assets.json','content/projects.json','content/categories.json'])await copy(rel);
  // 发布清单用紧凑序列化：解析结果与源文件逐字段一致，仅去掉排版空白，
  // 降低首屏传输与解析体积；源文件保持可读格式与 Git 友好性不变。
  for(const rel of ['content/assets.json','content/projects.json','content/categories.json']){
    const target=resolve(out,rel);
    await writeFile(target,JSON.stringify(JSON.parse(await readFile(target,'utf8'))),'utf8');
  }
  // 拼音索引从权威条目即时生成并写入发布目录，不依赖工作区中可能过期的生成文件。
  await writeFile(resolve(out,'content/search-pinyin.json'),pinyinManifest.trimEnd(),'utf8');
  await writeFile(resolve(out,'content/assets.index.json'),indexManifest.trimEnd(),'utf8');
  for(const shard of detailShards)await writeFile(resolve(out,'content',shard.name),shard.contents.trimEnd(),'utf8');
  const {files,initial}=workbenchGraph(ROOT);
  await copyTree('assets',webAssets);
  for(const rel of files.keys()){
    if(rel===workbenchEntry)continue;
    await copy(rel);
    versionedAssets.push(rel);
  }
  await copyTree('content/tokens',tokenAssets);
  const included=new Set();
  const sourceFilePaths=new Set();
  for(const a of items) {
    if(a.source==='local'){
      included.add(a.preview);
      if(a.copyable!==false)included.add(a.code);
      if(a.designGuidePath)included.add(a.designGuidePath);
      for(const version of a.versions||[]){
        included.add(version.preview);included.add(version.code);included.add(version.designGuidePath);
      }
      for(const source of a.sourceFiles||[]){included.add(source.path);sourceFilePaths.add(source.path);}
      if(a.publish!==undefined){
        if(!Array.isArray(a.publish)||!a.publish.every(p=>safeRelativePath(p,'demos/')))throw new Error(a.id+' 的 publish 列表无效');
        a.publish.forEach(p=>included.add(p));
      }
    }
    if(a.coverImage)included.add(a.coverImage);
  }
  for(const file of included)await copy(file,{sourceFile:sourceFilePaths.has(file)});
  console.log('构建完成：只发布 '+included.size+' 个声明的 Demo/封面资源及展厅公共文件。');


  /*
   * GitHub Pages 与浏览器可能在部署后的短时间内缓存不同时间的 HTML/JS/CSS。
   * 对每次构建生成相同的内容指纹，使 HTML、样式、入口模块与 ES module 依赖版本一致。
   * 保留 dist/assets/app.js 及 styles.css 供旧入口兼容；新入口一律使用指纹文件名。
   */
  // 主站 CSS 在构建期合并并压缩：把 styles.css 登记的相对 @import 依次内联到
  // 原位置（级联顺序不变），消除串行请求瀑布；源文件组织保持不变。
  // 合并产物参与指纹计算，合并/压缩逻辑变化也会刷新版本，避免缓存旧样式。
  const entryStylesSource=await readFile(resolve(out,'assets/styles.css'),'utf8');
  const importPaths=[...entryStylesSource.matchAll(/@import\s+url\(\s*["'](\.\/[^"'?#\s]+\.css)["']\s*\)/g)].map(m=>m[1]);
  const importContents=new Map();
  for(const importPath of importPaths){
    const relative='assets/'+importPath.slice(2);
    if(!versionedAssets.includes(relative))throw new Error('主站 CSS 引用未登记的发布文件：'+importPath);
    importContents.set(importPath,await readFile(resolve(out,relative),'utf8'));
  }
  const bundledStyles=minifyCss(bundleCssImports(entryStylesSource,importContents));
  if(bundledStyles.includes('@import'))throw new Error('主站 CSS 合并后仍残留 @import，拒绝发布');
  const hash=createHash('sha256');
  for(const relative of ['index.html','settings.html',...versionedAssets.sort()]){
    hash.update(relative+'\0');
    hash.update(await readFile(resolve(out,relative)));
  }
  hash.update('assets/styles.bundle\0');
  hash.update(bundledStyles);
  const assetRevision=hash.digest('hex').slice(0,16);
  // 主站只有一个交互入口；settings.html 为旧地址兼容跳转页。
  const htmlPath=resolve(out,'index.html');
  let html=await readFile(htmlPath,'utf8');
  if(!html.includes('href="./assets/styles.css"')||!html.includes('src="./assets/app.js"')){
    throw new Error('入口 HTML 缺少可版本化的 CSS/JS 资源引用');
  }
  html=html.replace('href="./assets/styles.css"',`href="./assets/styles.${assetRevision}.css"`);
  html=html.replace('src="./assets/app.js"',`src="./assets/app.${assetRevision}.js"`);
  // 在解析 HTML 时并行取静态依赖，不让浏览器逐层发现模块。按需面板不生成预加载标签。
  const preloads=[...initial].map(file=>'<link rel="modulepreload" href="./'+file+'?v='+assetRevision+'">');
  html=html.replace('</head>',preloads.join('\n  ')+'\n</head>');
  await writeFile(htmlPath,html,'utf8');
  await writeFile(resolve(out,`assets/styles.${assetRevision}.css`),bundledStyles,'utf8');

  // 保持依赖图中的所有 JS 模块使用本次构建的相同指纹；源仓库代码保持原样。
  function withRevision(file,source){
    // 展示用代码字符串和注释可能也含 import(...)，只改语法树确认的实际模块引用。
    if(!source.includes('./')||!/\b(?:import|export)\b/.test(source))return source;
    const refs=moduleReferences(file,source,{dynamic:true,allSpecifiers:true,positions:'specifier'});
    let updated=source;
    for(const {kind,specifier,start,end} of refs.reverse()){
      if(!['import','export','dynamic'].includes(kind)||!specifier)continue;
      const match=specifier.match(/^(\.\.?\/[^?#]+\.m?js)(\?retry=)?$/);
      if(!match)continue;
      const versioned=match[1]+'?v='+assetRevision+(match[2]?'&retry=':'');
      updated=updated.slice(0,start)+JSON.stringify(versioned)+updated.slice(end);
    }
    return updated;
  }
  for(const relative of versionedAssets.filter(path=>/\.(?:js|mjs)$/.test(path))){
    const source=await readFile(resolve(out,relative),'utf8');
    const updated=withRevision(relative,source);
    if(relative==='assets/app.js'){
      await writeFile(resolve(out,`assets/app.${assetRevision}.js`),updated,'utf8');
    }else if(updated!==source){
      await writeFile(resolve(out,relative),updated,'utf8');
    }
  }
  console.log('静态入口已同步版本化：'+assetRevision+'（HTML / CSS / JS 模块）');
  // 仅对显式审查通过的本地 Demo 生成独立 ZIP，不打包整个仓库或外部依赖。
  const pythonOptions={cwd:ROOT,env:{...process.env,UI_VAULT_BUILD_DIST:out}};
  runPythonOrThrow(['scripts/build-bundles.py','--build'],pythonOptions);
  // Retain only the offline preview evidence consumed by PreviewFrame.
  for(const [name,snapshot] of [
    ['preview-health',createOfflinePreviewSnapshot(decodeAssetManifest(JSON.parse(manifest)))]
  ]){
    await writeFile(resolve(out,'content',name+'.json'),JSON.stringify(snapshot),'utf8');
  }
}
