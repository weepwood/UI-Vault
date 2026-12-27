import {getSourceFiles,safeSourcePath} from './source-files.js';
import type {SourceAsset} from './source-files.js';

function isArchive(asset:SourceAsset):boolean{
  return Boolean(asset?.privateSnapshot||String(asset?.id||'').startsWith('private-'));
}

// 外部仓库保持独立；仅对明确的 GitHub 仓库地址提供整仓下载快照。
export function getRepositoryArchiveUrl(asset:SourceAsset):string|null{
  if(asset?.source!=='external')return null;
  const source=asset.originRepo||asset.url;
  if(typeof source!=='string')return null;
  try{
    const u=new URL(source);
    if(u.protocol!=='https:'||u.hostname!=='github.com'||u.username||u.password||u.port)return null;
    const parts=u.pathname.split('/').filter(Boolean);
    if(parts.length<2)return null;
    const owner=parts[0]??'',repo=(parts[1]??'').replace(/\.git$/,'');
    if(!/^[A-Za-z0-9-]{1,39}$/.test(owner)||!/^[A-Za-z0-9._-]{1,100}$/.test(repo))return null;
    return 'https://api.github.com/repos/'+owner+'/'+repo+'/zipball';
  }catch{return null;}
}
export function getStandaloneBundlePath(asset:SourceAsset):string|null{
  if(asset?.source!=='local'||isArchive(asset)||!Array.isArray(asset.bundleFiles)||!asset.bundleFiles.length)return null;
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(asset.id||''))return null;
  return 'downloads/'+asset.id+'.zip';
}

// 独立工程仅限已审查的 Foundation 自有源码；不是任意 sourceFiles 的归档。
export function getFoundationProjectPath(asset:SourceAsset):string|null{
  return asset?.source==='local'&&asset.id==='ui-foundation-kit'&&asset.preview==='demos/experiments/ui-foundation-kit/index.html'?'downloads/ui-foundation-kit-project.zip':null;
}

// 交付标签描述能取得的文件，不代表安装或兼容性认证。
const DELIVERY_LABELS=Object.freeze({
  standalone:'可独立交付', source:'源码参考', reference:'仅参考', private:'本地档案'
});
export type PreviewKind='local'|'external'|'reference'|'archive';
export function getAssetCapabilities(asset:SourceAsset){
  const archive=isArchive(asset);
  const externalReference=!archive&&asset?.source==='external';
  const previewKind:PreviewKind=archive?'archive':asset?.source==='local'?'local':
    externalReference&&asset.siteUrl?'external':'reference';
  const singleFile=!archive&&asset?.source==='local'&&asset.copyable===true&&typeof asset.code==='string'&&
    asset.code.endsWith('.html')&&safeSourcePath(asset.code,undefined);
  const standaloneBundle=getStandaloneBundlePath(asset)!==null;
  const browsableSources=getSourceFiles(asset);
  const deliveryLabel=archive?DELIVERY_LABELS.private:
    singleFile||standaloneBundle?DELIVERY_LABELS.standalone:
    browsableSources.length?DELIVERY_LABELS.source:DELIVERY_LABELS.reference;
  return {singleFile,standaloneBundle,browsableSources,externalReference,previewKind,deliveryLabel};
}
export function getAssetDeliveryLabel(asset:SourceAsset):string{
  return getAssetCapabilities(asset).deliveryLabel;
}
