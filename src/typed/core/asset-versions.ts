import type {AssetVersion,CatalogAsset,CatalogProject} from './catalog-types.js';

function findVersion(asset:CatalogAsset|null|undefined,id:unknown){
  if(typeof id!=='string'||id==='original'||!Array.isArray(asset?.versions))return;
  return asset.versions.find(v=>v.id===id);
}
export function resolveVersionId(asset:CatalogAsset|null|undefined,id:unknown):string{
  return findVersion(asset,id)?.id??'original';
}

function demoUrl(value:string|undefined){
  if(typeof value!=='string'||!value.startsWith('https://'))return;
  try{
    const url=new URL(value);
    if(!url.username&&!url.password)return value;
  }catch{return;}
}

function versionCredit(asset:CatalogAsset,version:AssetVersion,projects:readonly CatalogProject[]){
  // AI 会再次选择已生效的版本。只在项目和仓库都一致时沿用明确的署名和展示地址。
  const sameSource=version.projectId&&version.projectId===asset.projectId&&version.originRepo&&version.originRepo===asset.originRepo;
  const originName=sameSource?asset.originName:undefined;
  const originDemoUrl=sameSource?demoUrl(asset.originDemoUrl):undefined;
  // 仅 Landfolio 已核实项目主页就是展示页。项目名与原署名不同，旧调用方也可能没有项目表。
  if(version.projectId!=='ref-ctlsim-landfolio'||version.originRepo!=='https://github.com/ctlsim/landfolio'){
    return {originName,originDemoUrl};
  }
  const project=projects.find(p=>p.id===version.projectId&&p.repository===version.originRepo&&!p.privateSnapshot);
  return {
    originName:originName||'ctlsim / landfolio',
    originDemoUrl:originDemoUrl||demoUrl(project?.homepage)||'https://ctlsim.github.io/landfolio/'
  };
}

// 版本仅覆盖当前资产的预览和资料；主目录 ID、收藏与分类保持不变。
export function selectAssetVersion(asset:CatalogAsset|null|undefined,id:unknown,projects:readonly CatalogProject[]=[]):CatalogAsset|null|undefined{
  const version=findVersion(asset,id);
  if(!asset||!version)return asset;
  // 显式写入 undefined 覆盖展开的原始值。exactOptionalPropertyTypes 不允许在字面量中显式写 undefined。
  const selected:Record<string,unknown>={...asset,
    preview:version.preview,code:version.code,
    subtitle:version.label,
    description:version.description||asset.description,
    sourceFiles:[{path:version.code??'',label:version.label+' HTML 源码'}],
    designGuidePath:version.designGuidePath||asset.designGuidePath,
    originRepo:version.originRepo||asset.originRepo,
    ...versionCredit(asset,version,projects),
    sourceUrl:version.sourceUrl||asset.sourceUrl,
    license:version.license||asset.license,
    projectId:version.projectId||asset.projectId,
    // 对话框必须显示版本对应的源码；不能误下载原始版本的独立包。
    copyable:false,
    bundleFiles:undefined,
    publish:undefined
  };
  return selected as CatalogAsset; // 见上
}
