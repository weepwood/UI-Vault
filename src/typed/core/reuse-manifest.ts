import {getRepositoryArchiveUrl,getStandaloneBundlePath} from './project-delivery.js';
import {getSingleFilePath,getSourceFiles,isPrivateSourceAsset,safeSourcePath} from './source-files.js';
import {reuseLevelOf} from './catalog.js';
import type {CatalogAsset} from './catalog-types.js';
import type {ReuseLevelId} from './catalog.js';

export interface AssetReuseManifest {
 format:string;version:number;id:string;title:string;projectId:string|null;technologies:unknown[];license:string;
 reuseLevel:ReuseLevelId;mode:string;preview:string|null;sourceFiles:{path:string;name:string;language:string}[];
 singleFile:string|null;standaloneZip:string|null;repository:string|null;repositoryArchive:string|null;notes:unknown[];licenseNotice:string;notice:string;
}

const https=(value:unknown):string|null=>{
  try{const url=new URL(String(value));return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}
};
export function assetReuseManifest(asset:CatalogAsset|null|undefined):AssetReuseManifest{
  if(!asset||typeof asset.id!=='string')throw new TypeError('缺少资产');
  const local=asset.source==='local',archive=isPrivateSourceAsset(asset);
  const bundle=getStandaloneBundlePath(asset),singleFile=getSingleFilePath(asset);
  const mode=archive?'private-source-evidence':local?(bundle?'standalone-zip':singleFile?'single-html':'source-reference'):'external-reference';
  return {format:'ui-vault-asset-reuse',version:1,id:asset.id,title:asset.title,projectId:asset.projectId||null,
    technologies:Array.isArray(asset.technologies)?[...asset.technologies]:[],license:asset.license||'未核实',
    reuseLevel:reuseLevelOf(asset),mode,
    preview:archive?null:local?(safeSourcePath(asset.preview,undefined)?asset.preview:null):https(asset.siteUrl),
    sourceFiles:getSourceFiles(asset).map(({path,name,language})=>({path,name,language})),
    singleFile,standaloneZip:bundle,repository:archive?null:local?https(asset.sourceUrl):https(asset.originRepo||asset.url),
    repositoryArchive:getRepositoryArchiveUrl(asset),
    notes:Array.isArray(asset.reuseNotes)?[...asset.reuseNotes]:[],
    licenseNotice:'许可字段为资产登记说明，不是法律审核结果；第三方素材和代码须分别核实。',
    notice:'路径以 UI-Vault 站点根目录为准；源码清单不是完整工程，外部仓库快照不等于独立组件，须核实上游许可证及依赖。'};
}
