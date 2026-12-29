import { readFile, realpath, stat } from 'node:fs/promises';
import {assetSchema,checkMetadataShape} from './metadata-schema.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, resolve, sep } from 'node:path';
import {SOURCE_EXTENSIONS,safeSourcePath} from '../../assets/core/source-files.js';
import {encodeAssetManifest,encodeAssetIndex,DETAIL_FIELDS,DETAIL_SHARD_FORMAT,DETAIL_SHARD_COUNT,detailShardOf,detailShardPath} from '../../assets/core/catalog-manifest.js';
import {PREVIEW_CAPABILITIES} from '../../assets/core/preview-policy.js';
import {isCatalogDemoPath,isCatalogHttps,isCatalogPath} from '../../assets/core/catalog-runtime-validation.js';
import {inspectProjects,canonicalGitHubRepository} from './projects.mjs';
import {normalizeEol} from './text.mjs';
import {unknownTags} from './tag-taxonomy.mjs';
import {readMetadataDirectory,readMetadataJson} from './metadata-source.mjs';
import {buildSearchPinyinIndex} from './search-pinyin.mjs';
import {replaceCatalogManifests} from './catalog-write.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const ENTRY_DIR = join(ROOT, 'catalog', 'assets');
export const MANIFEST_PATH = join(ROOT, 'content', 'assets.json');
export const CATEGORY_PATH = join(ROOT, 'content', 'categories.json');
export const SLUG = new RegExp(assetSchema.properties.id.pattern);
export const COVERS = new Set(assetSchema.properties.cover.enum);

const isText = value => typeof value === 'string' && value.trim().length > 0;
const isStrings = value => Array.isArray(value) && value.length > 0 && value.every(isText);
export {normalizeEol};
// 生成清单为紧凑 JSON：权威元数据在 catalog/assets/<id>.json 逐条维护，
// content/assets.json 只供主站首屏加载，不手改；紧凑格式控制清单体积预算。
// 体积结构处理（第 148 轮）：生成时省略可由消费端口径无损还原的默认字段——
// tuningGuide 为统一指南 docs/CURATED-LABS.md 时省略（主站不消费该字段，
// 权威值保留在 catalog 源文件与 Schema 校验中）；curationStage 为初始阶段
// draft 时省略（主站各消费点均以 draft 文案为缺省回退）。其余字段逐字段保留，
// 不改资产 ID、路径与源数据语义。
// 体积结构处理（第 154 轮，fa 定夺的字符串去重）：清单改为 v2 信封格式，
// license 等高重复长字符串在生成时驻留为共享字典下标，源数据不去重；
// 编码/解码与字段清单见 assets/core/catalog-manifest.js，全部消费端在
// 解析后先经 decodeAssetManifest 还原（解码器同时接受 v1 裸数组）。
const MANIFEST_OMIT_DEFAULTS = [['tuningGuide','docs/CURATED-LABS.md'],['curationStage','draft']];
const prepareItems = items => [...items].sort((a,b)=>a.id.localeCompare(b.id,'en')).map(item=>{
  const copy={...item};
  for(const [key,standard] of MANIFEST_OMIT_DEFAULTS) if(copy[key]===standard) delete copy[key];
  return copy;
});
export const formatManifest = items => JSON.stringify(encodeAssetManifest(prepareItems(items)))+'\n';
// 目录数据分层（Phase 1）：首屏只下发列表与检索字段的索引；正文详情按稳定哈希分桶，
// 选中资产时按分片拉取。完整 assets.json 保留为单文件回退与离线脚本的权威来源。
export const formatAssetIndex = items => JSON.stringify(encodeAssetIndex(prepareItems(items)))+'\n';
export const formatAssetDetailShards = items => {
  const buckets = Array.from({length: DETAIL_SHARD_COUNT}, () => Object.create(null));
  for(const item of prepareItems(items)){
    const detail={};
    for(const key of DETAIL_FIELDS) if(item[key]!==undefined) detail[key]=item[key];
    buckets[detailShardOf(item.id)][item.id]=detail;
  }
  return buckets.map((assets,bucket)=>({
    name: detailShardPath(bucket).slice('content/'.length),
    contents: JSON.stringify({format:DETAIL_SHARD_FORMAT,bucket,assets})+'\n'
  }));
};

export function checkCategories(categories) {
  const errors=[];
  if(!Array.isArray(categories) || !categories.length) return ['content/categories.json: / 分类配置必须是非空数组'];
  const seen = new Set();
  for(const [index,item] of categories.entries()){
    const label='content/categories.json: /'+index;
    if(!item||typeof item!=='object'||Array.isArray(item)){errors.push(label+' 应为对象');continue;}
    if(typeof item.id!=='string'||!SLUG.test(item.id)||item.id==='all')errors.push(label+'/id 分类 ID 格式错误或使用了保留 ID');
    else if(seen.has(item.id))errors.push(label+'/id 重复的分类：'+item.id);
    else seen.add(item.id);
    if(!isText(item.label))errors.push(label+'/label 分类缺少非空名称');
    if(!isText(item.symbol))errors.push(label+'/symbol 分类缺少非空符号');
  }
  return errors;
}
const safeSourceFilePath=(path,id)=>safeSourcePath(path,id);
export function checkEntry(entry, categories, fileName='') {
  const where=fileName?'catalog/assets/'+fileName:typeof entry?.id==='string'?entry.id:'未知资产';
  const errors=checkMetadataShape('asset',entry,where);
  if(errors.length){
    if(entry?.curated===true&&entry.source!=='local')errors.push(where+': /curated 手工精选必须是本仓库可运行的 local Demo');
    return errors;
  }
  if(!SLUG.test(entry.id ?? '')||entry.id.startsWith('private-')) errors.push(where+': id 必须为英文小写 slug');
  if(fileName && entry.id+'.json' !== fileName) errors.push(where+': 文件名必须与 id 一致');
  if(!isText(entry.title) || !isText(entry.description)) errors.push(where+': 标题与描述不可为空');
  if(Array.isArray(categories)&&categories.length&&!categories.some(x=>x?.id===entry.type)) errors.push(where+': 未注册的资产分类 '+String(entry.type));
  if(!Array.isArray(entry.tags) || !entry.tags.every(isText)) errors.push(where+': tags 必须是字符串数组（元素非空，允许为空数组）');
  if(!isStrings(entry.technologies)) errors.push(where+': technologies 必须是非空字符串数组');
  else if(new Set(entry.technologies.map(value=>value.trim().toLowerCase())).size!==entry.technologies.length)errors.push(where+': technologies 存在大小写或空白重复');
  const unknown=unknownTags(entry.tags);
  if(unknown.length) errors.push(where+': 标签不在受控词表：'+unknown.join('、')+'（词表见 catalog/tag-vocabulary.json；历史标签映射见 catalog/tag-migrations.json，新词先扩充词表）');
  if(!isText(entry.license)) errors.push(where+': 必须明确授权信息');
  if(typeof entry.featured !== 'boolean') errors.push(where+': featured 应为布尔值');
  if(typeof entry.created !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.created) ||
    Number.isNaN(Date.parse(entry.created)) || new Date(entry.created).toISOString().slice(0,10)!==entry.created) errors.push(where+': 无效创建日期');
  if(entry.cover !== undefined && !COVERS.has(entry.cover)) errors.push(where+': 未知的预设封面 '+entry.cover);
  if(entry.coverImage !== undefined && !safeRelativePath(entry.coverImage,'media/')) errors.push(where+': coverImage 必须是 media/ 下的安全相对路径');
  if(entry.designGuidePath!==undefined && (entry.source!=='local'||!safeRelativePath(entry.designGuidePath,'demos/')||!entry.designGuidePath.endsWith('.md'))) errors.push(where+': designGuidePath 必须是 demos/ 下的本地 Markdown 文件');
  if(entry.versions!==undefined){
    if(entry.source!=='local'||entry.type!=='design-style'||!Array.isArray(entry.versions)||entry.versions.length<1||entry.versions.length>20)
      errors.push(where+': versions 只允许 1–20 个本地设计风格版本');
    else{
      const seenIds=new Set(),seenFiles=new Set([entry.preview]);
      for(const version of entry.versions){
        if(!version||typeof version!=='object'||Array.isArray(version)){
          errors.push(where+': versions 包含无效版本');continue;
        }
        const keys=['id','label','preview','code','designGuidePath','description','originRepo','sourceUrl','license','projectId'];
        if(Object.keys(version).some(key=>!keys.includes(key))||keys.some(key=>!Object.hasOwn(version,key)))
          errors.push(where+': 版本字段不完整或包含未登记字段');
        if(!SLUG.test(version.id??'')||version.id==='original'||seenIds.has(version.id))errors.push(where+': 重复或无效版本 ID '+version.id);
        seenIds.add(version.id);
        if(!isText(version.label)||version.label.length>100||!isText(version.description)||version.description.length>500)
          errors.push(where+': 版本标签或说明无效');
        if(!safeRelativePath(version.preview,'demos/')||!version.preview.endsWith('.html')||version.code!==version.preview||seenFiles.has(version.preview))
          errors.push(where+': 版本必须登记独立的本地 HTML');
        seenFiles.add(version.preview);
        if(!safeRelativePath(version.designGuidePath,'demos/')||!version.designGuidePath.endsWith('.md'))
          errors.push(where+': 版本必须登记本地 Markdown');
        for(const key of ['originRepo','sourceUrl']){
          if(!isCatalogHttps(version[key]))errors.push(where+': 版本的 '+key+' 必须为不含凭据的有效 HTTPS 链接');
        }
        if(!isText(version.license)||!SLUG.test(version.projectId??''))errors.push(where+': 版本缺少许可或来源项目 ID');
      }
    }
  }
  if(entry.projectId!==undefined&&(!isText(entry.projectId)||!SLUG.test(entry.projectId)))errors.push(where+': projectId 必须为注册项目的 ID');
  if(entry.copyable !== undefined && typeof entry.copyable !== 'boolean') errors.push(where+': copyable 应为布尔值');
  if(entry.copyable===true&&(
    entry.source!=='local'||entry.preview!==entry.code||!entry.code?.endsWith('.html')||
    (entry.publish?.length||0)>0||(entry.sourceFiles?.length||0)>0))
    errors.push(where+': copyable 只允许无需附加发布文件、预览与源码相同的单文件 HTML Demo');
  if(entry.previewCapabilities!==undefined){
    const value=entry.previewCapabilities;
    if(!Array.isArray(value)||value.length>4||new Set(value).size!==value.length||
      !value.every(cap=>PREVIEW_CAPABILITIES.includes(cap)))
      errors.push(where+': previewCapabilities 只能使用不重复的受限权限枚举');
    else{
      if(value.includes('popups')&&entry.source==='external'&&!entry.siteUrl)
        errors.push(where+': 外部站点 popups 权限需要 siteUrl');
      if((value.includes('webgpu')||value.includes('fullscreen'))&&entry.source!=='local')
        errors.push(where+': webgpu/fullscreen 只允许本地预览');
      if(entry.source==='external'&&!entry.siteUrl)
        errors.push(where+': 外部站点权限需要 siteUrl');
    }
  }
  if(entry.externalLinkBridge !== undefined && typeof entry.externalLinkBridge !== 'boolean')
    errors.push(where+': externalLinkBridge 应为布尔值');
  if(entry.externalLinkBridge===true && (entry.source!=='external'||!entry.siteUrl))
    errors.push(where+': externalLinkBridge 仅适用于有 siteUrl 的外部站点');
  if(entry.publish!==undefined&&(entry.source!=='local'||!entry.publish.every(path=>safeRelativePath(path,'demos/'))))
    errors.push(where+': publish 只允许本地资产登记 demos/ 下的安全相对路径');
  if(entry.bundleFiles!==undefined){
    const paths=entry.bundleFiles;
    const directory=typeof entry.preview==='string'?entry.preview.slice(0,entry.preview.lastIndexOf('/')+1):'';
    const published=new Set(Array.isArray(entry.publish)?entry.publish:[]);
    if(entry.source!=='local'||!Array.isArray(paths)||paths.length<1||paths.length>50||
      (entry.copyable===true?paths.length!==1:paths.length<2)||
      new Set(paths).size!==paths.length||!paths.includes(entry.preview)||
      !paths.every(path=>safeRelativePath(path,'demos/')&&path.startsWith(directory)&&
        path!==directory&&['.html','.css','.js','.mjs','.json','.svg','.png','.jpg','.jpeg','.webp','.avif','.woff','.woff2','.txt']
          .includes(extname(path).toLowerCase())&&
        (path===entry.preview||published.has(path))))
      errors.push(where+': bundleFiles 必须是已发布、与入口同目录的自包含 Demo 文件白名单，不允许跨项目依赖');
  }
  if(entry.sourceFiles!==undefined){
    if(entry.source!=='local'||!Array.isArray(entry.sourceFiles)||!entry.sourceFiles.length||entry.sourceFiles.length>50){
      errors.push(where+': sourceFiles 仅供本地资产使用，必须包含 1–50 个源码文件');
    }else{
      const seen=new Set();
      for(const file of entry.sourceFiles){
        if(!file||typeof file!=='object'||Array.isArray(file)||
          !safeSourceFilePath(file.path,entry.id)||!SOURCE_EXTENSIONS.includes(extname(file.path).toLowerCase())){
          errors.push(where+': sourceFiles 含无效路径或不支持的源码扩展名');
          continue;
        }
        if(file.label!==undefined&&(!isText(file.label)||file.label.length>80))
          errors.push(where+': sourceFiles.label 必须为 1–80 字符');
        if(seen.has(file.path))errors.push(where+': sourceFiles 包含重复文件 '+file.path);
        seen.add(file.path);
      }
    }
  }
  for(const key of ['originRepo','originDemoUrl','sourceUrl','siteUrl']){
    if(entry[key]===undefined)continue;
    if(!isCatalogHttps(entry[key]))errors.push(where+': '+key+' 必须为不含凭据的有效 HTTPS 地址');
  }
  if(entry.originName!==undefined && (!isText(entry.originName) || entry.originName.length>100))
    errors.push(where+': originName 必须为 1–100 字的来源项目名称');
  if(entry.originDemoUrl && (!entry.originRepo || !entry.originName))
    errors.push(where+': originDemoUrl 需要同时提供 originRepo 和 originName');
  if(entry.curated!==undefined && typeof entry.curated!=='boolean')errors.push(where+': curated 必须是布尔值');
  if(entry.curated){
    if(entry.source!=='local')errors.push(where+': 手工精选必须是本仓库可运行的 local Demo');
    if(!assetSchema.properties.curationStage.enum.includes(entry.curationStage))errors.push(where+': 未知的手工精调状态');
    if(!safeRelativePath(entry.tuningGuide,'docs/'))errors.push(where+': tuningGuide 必须是 docs/ 下的安全相对路径');
    if(!Array.isArray(entry.tuningPoints)||entry.tuningPoints.length<1||entry.tuningPoints.length>8||
      !entry.tuningPoints.every(x=>isText(x)&&x.length<=200))errors.push(where+': tuningPoints 必须是 1–8 条具体精调目标');
  }
  if(entry.reuseNotes!==undefined && (!Array.isArray(entry.reuseNotes) || entry.reuseNotes.length>8 ||
    !entry.reuseNotes.every(x=>isText(x)&&x.length<=400))) errors.push(where+': reuseNotes 必须是最多 8 条非空文字');

  if(entry.source==='local') {
    if(!safeRelativePath(entry.preview,'demos/')) errors.push(where+': preview 必须指向 demos/ 下的文件');
    if(!safeRelativePath(entry.code,'demos/')) errors.push(where+': code 必须指向 demos/ 下的文件');
    if(entry.url!==undefined) errors.push(where+': 本地资产不应包含外部来源 url');
  } else if(entry.source==='external') {
    if(!isCatalogHttps(entry.url))errors.push(where+': 外部项目必须有不含凭据的 HTTPS url');
    if(entry.preview!==undefined || entry.code!==undefined || entry.copyable===true) errors.push(where+': 外部条目不能被标为本地 Demo 或可复制源码');
  } else errors.push(where+': source 必须是 local 或 external');
  return errors;
}
export function safeRelativePath(value,prefix) {
  if(prefix==='demos/')return isCatalogDemoPath(value);
  if(prefix==='media/')return isCatalogPath(value,prefix);
  if(typeof value !== 'string' || value.toLowerCase().startsWith('demos/private-registry/') || !value.startsWith(prefix) || value.includes('\\') || value.includes('?') || value.includes('#')) return false;
  const parts=value.split('/');
  return parts.every(x=>x!=='' && !x.startsWith('.') && x!=='.' && x!=='..' && /^[a-zA-Z0-9_\-./]+$/.test(x));
}
async function safeExistingFile(rel) {
  const target=resolve(ROOT,rel);
  if(!target.startsWith(ROOT+sep)) return false;
  try {
    const [base,real,info]=await Promise.all([realpath(ROOT),realpath(target),stat(target)]);
    return real===resolve(base,rel) && info.isFile();
  } catch { return false; }
}
export async function loadSource() {
  const [categories,assets]=await Promise.all([
    readMetadataJson(ROOT,'content/categories.json'),
    readMetadataDirectory(ROOT,'catalog/assets')
  ]);
  return {categories:categories.value,entries:assets.entries,
    errors:[...(categories.error?[categories.error]:checkCategories(categories.value)),...assets.errors]};
}
export async function inspectCatalog({checkGenerated=true}={}) {
  const [source,projectsResult]=await Promise.all([loadSource(),inspectProjects({checkGenerated})]);
  const errors=[...source.errors,...projectsResult.errors];
  const projectsById=new Map(projectsResult.projects.map(p=>[p.id,p]));
  const ids=new Set(),items=[],localPreviewPaths=new Map();
  for(const {fileName,entry,path} of source.entries) {
    const problems=checkEntry(entry,source.categories,fileName);
    if(problems.length){errors.push(...problems);continue;}
    const project=projectsById.get(entry.projectId);
    if(!entry.projectId||(!project&&projectsResult.sourceValid))errors.push(path+': /projectId 必须指向已注册 Project');
    if(project){
      const original=entry.originRepo||(entry.source==='external'?entry.url:null);
      const candidate=canonicalGitHubRepository(original);
      // 本地 Demo 可以来自上游研究项目，但不能把来源仓库绑定到错误的 Project。
      if(candidate&&candidate.toLowerCase()!==project.repository.toLowerCase())
        errors.push(path+': projectId 与来源仓库不一致：'+entry.projectId);
    }
    if(ids.has(entry.id)) errors.push(path+': 重复的资产 ID '+entry.id);
    ids.add(entry.id);
    items.push(entry);
    if(entry.source==='local') {
      if(localPreviewPaths.has(entry.preview))errors.push(path+': 本地预览地址重复 '+localPreviewPaths.get(entry.preview));
      localPreviewPaths.set(entry.preview,entry.id);
      for(const [index,v] of (entry.versions||[]).entries()){
        const versionProject=projectsById.get(v.projectId),location=path+': /versions/'+index;
        if(!versionProject&&projectsResult.sourceValid)errors.push(location+'/projectId 版本 projectId 未登记 '+v.projectId);
        else if(versionProject&&canonicalGitHubRepository(v.originRepo)?.toLowerCase()!==versionProject.repository.toLowerCase())
          errors.push(location+'/originRepo 版本来源仓库和 projectId 不一致');
        if(v?.preview&&safeRelativePath(v.preview,'demos/')){
          if(!(await safeExistingFile(v.preview)))errors.push(path+': 缺少版本 HTML '+v.preview);
          if(localPreviewPaths.has(v.preview))errors.push(location+': 版本 HTML 被重复引用 '+v.preview+' ('+localPreviewPaths.get(v.preview)+')');
          localPreviewPaths.set(v.preview,entry.id+'/'+v.id);
        }
        if(v?.designGuidePath&&safeRelativePath(v.designGuidePath,'demos/')&&!(await safeExistingFile(v.designGuidePath)))
          errors.push(path+': 缺少版本设计指南 '+v.designGuidePath);
      }
      for(const key of ['preview','code']) {
        if(safeRelativePath(entry[key],'demos/') && !(await safeExistingFile(entry[key]))) errors.push(path+': 缺少 '+key+' 源文件 '+entry[key]);
      }
      if(entry.designGuidePath&&safeRelativePath(entry.designGuidePath,'demos/')&&!(await safeExistingFile(entry.designGuidePath)))errors.push(path+': 缺少设计指南 '+entry.designGuidePath);
      for(const file of entry.sourceFiles||[]){
        if(safeSourceFilePath(file?.path,entry.id)&&!(await safeExistingFile(file.path)))errors.push(path+': 缺少源码文件 '+file.path);
      }
      for(const file of entry.publish||[]){
        if(!(await safeExistingFile(file)))errors.push(path+': publish 缺少可发布的普通文件 '+file);
      }
      for(const file of entry.bundleFiles||[]){
        if(safeRelativePath(file,'demos/')&&!(await safeExistingFile(file)))errors.push(path+': 独立演示包缺少文件 '+file);
      }
    }
    if(entry.coverImage && safeRelativePath(entry.coverImage,'media/') && !(await safeExistingFile(entry.coverImage))) errors.push(path+': 找不到封面图片 '+entry.coverImage);
    if(entry.curated && safeRelativePath(entry.tuningGuide,'docs/') && !(await safeExistingFile(entry.tuningGuide)))errors.push(path+': 找不到精调指南 '+entry.tuningGuide);
  }
  const manifest=formatManifest(items);
  const pinyinManifest=errors.length?'':JSON.stringify(buildSearchPinyinIndex(items))+'\n';
  const indexManifest=formatAssetIndex(items);
  const detailShards=formatAssetDetailShards(items);
  if(checkGenerated&&errors.length===0) {
    for(const [name,expected] of [['search-pinyin.json',pinyinManifest],['assets.json',manifest],['assets.index.json',indexManifest]]) {
      try {
        const actual=normalizeEol(await readFile(join(ROOT,'content',name),'utf8'));
        if(actual!==expected) errors.push('content/'+name+' 与独立资产元数据不同步：请运行 node scripts/catalog.mjs sync');
      } catch { errors.push('缺少 content/'+name+'：请运行 node scripts/catalog.mjs sync'); }
    }
    for(const shard of detailShards) {
      try {
        const actual=normalizeEol(await readFile(join(ROOT,'content',shard.name),'utf8'));
        if(actual!==shard.contents) errors.push('content/'+shard.name+' 与独立资产元数据不同步：请运行 node scripts/catalog.mjs sync');
      } catch { errors.push('缺少 content/'+shard.name+'：请运行 node scripts/catalog.mjs sync'); }
    }
  }
  return {errors,items,pinyinManifest,categories:source.categories,projects:projectsResult.projects,projectManifest:projectsResult.manifest,manifest,indexManifest,detailShards};
}
// Validate both source sets before writing either generated manifest.
export async function syncCatalogManifests() {
  const result=await inspectCatalog({checkGenerated:false});
  if(result.errors.length)throw Error(result.errors.join('\n'));
  await replaceCatalogManifests(join(ROOT,'content'),[
    {name:'search-pinyin.json',contents:result.pinyinManifest},
    {name:'projects.json',contents:result.projectManifest},
    {name:'assets.json',contents:result.manifest},
    {name:'assets.index.json',contents:result.indexManifest},
    ...result.detailShards.map(shard=>({name:shard.name,contents:shard.contents}))
  ]);
  return {projects:result.projects.length,assets:result.items.length};
}
