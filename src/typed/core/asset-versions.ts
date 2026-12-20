import type {CatalogAsset} from './catalog-types.js';

// 版本仅覆盖当前资产的预览和资料；主目录 ID、收藏与分类保持不变。
export function resolveVersionId(asset:CatalogAsset|null|undefined,id:unknown):string{
  if(!asset||typeof id!=='string'||!Array.isArray(asset.versions)||!asset.versions.some(v=>v.id===id))return 'original';
  return id;
}
export function selectAssetVersion(asset:CatalogAsset|null|undefined,id:unknown):CatalogAsset|null|undefined{
  if(!asset||resolveVersionId(asset,id)==='original')return asset;
  const version=asset.versions?.find(v=>v.id===id);
  // 版本对象由上一行按已登记 ID 查得，必然存在；运行时有意写入 bundleFiles:undefined / publish:undefined
  // 以覆盖展开的原始值，exactOptionalPropertyTypes 不允许在字面量中显式写 undefined，故整体按 CatalogAsset 返回。
  const selected:Record<string,unknown>={...asset,
    preview:version?.preview,code:version?.code,
    subtitle:version?.label,
    description:version?.description||asset.description,
    sourceFiles:[{path:version?.code??'',label:version?.label+' HTML 源码'}],
    designGuidePath:version?.designGuidePath||asset.designGuidePath,
    originRepo:version?.originRepo||asset.originRepo,
    originName:'ctlsim / landfolio',originDemoUrl:'https://ctlsim.github.io/landfolio/',
    sourceUrl:version?.sourceUrl||asset.sourceUrl,
    license:version?.license||asset.license,
    projectId:version?.projectId||asset.projectId,
    // 对话框必须显示版本对应的源码；不能误下载原始版本的独立包。
    copyable:false,
    bundleFiles:undefined,
    publish:undefined
  };
  return selected as CatalogAsset; // 见上
}
