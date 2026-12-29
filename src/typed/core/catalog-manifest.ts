import type {AssetVersion,CatalogAsset} from './catalog-types.js';

// 资产清单（content/assets.json）与首屏索引（content/assets.index.json）的驻留编码与解码。
//
// 清单格式 v2（第 154 轮字符串去重）：生成文件不再是资产数组，而是
// {"format":"ui-vault-assets/2","strings":[...],"assets":[...]} 信封。
// 高重复的长字符串字段（见 INTERN_FIELDS）在 assets 中以 strings 的
// 下标（数字）表示，其余字段与 v1（裸数组）逐字段一致。源数据
// catalog/assets/*.json 不做任何去重，去重只发生在生成与解码两层。
//
// 目录分层（Phase 1）：列表与条件筛选只需轻量元数据，详情正文（DETAIL_FIELDS）
// 移入按 detailShardOf(id) 分桶的 content/assets.detail-NN.json，
// 选中资产后按需拉取。索引沿用同一驻留信封，format 为 INDEX_FORMAT；
// 完整 assets.json 保留为单文件回退与离线脚本的权威来源。
export const MANIFEST_FORMAT='ui-vault-assets/2';
export const INDEX_FORMAT='ui-vault-assets-index/2';
export const DETAIL_SHARD_FORMAT='ui-vault-asset-detail/1';
export const DETAIL_SHARD_COUNT=16;
// 顶层资产对象中参与驻留的字段（均为可选或必填的字符串字段）。
export const INTERN_FIELDS=['license','originRepo','originDemoUrl','originName','projectId','sourceUrl','siteUrl'];
// versions[] 子对象中参与驻留的字段。
export const INTERN_VERSION_FIELDS=['license','originRepo','sourceUrl','projectId'];
// 详情展示、AI 上下文与全文检索需要的长文本字段，不进入首屏索引。
export const DETAIL_FIELDS=['description','reuseNotes','tuningPoints'] as const;

/** 驻留后的资产记录：INTERN_FIELDS 中的字符串字段被替换为 strings 下标。 */
export type InternedAsset=Record<string,unknown>;
export interface EncodedAssetManifest {format:string;strings:string[];assets:InternedAsset[]}
export interface CatalogAssetDetail {description:string;reuseNotes?:string[];tuningPoints?:string[]}
export type CatalogDetailMap=Map<string,CatalogAssetDetail>;
const isList=(value:unknown):value is unknown[]=>Array.isArray(value);
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const isStringList=(list:unknown[]):list is string[]=>list.every(value=>typeof value==='string');

function internItem(item:CatalogAsset,intern:(value:string)=>number):InternedAsset{
  const copy:InternedAsset={...item};
  for(const key of INTERN_FIELDS) if(typeof copy[key]==='string') copy[key]=intern(copy[key]);
  if(Array.isArray(copy.versions)) copy.versions=(copy.versions as AssetVersion[]).map(version=>{
    const vcopy:InternedAsset={...version};
    for(const key of INTERN_VERSION_FIELDS) if(typeof vcopy[key]==='string') vcopy[key]=intern(vcopy[key]);
    return vcopy;
  });
  return copy;
}

function encodeEnvelope(format:string,items:CatalogAsset[]):EncodedAssetManifest{
  const strings:string[]=[],indexes=new Map<string,number>();
  const intern=(value:string)=>{
    let index=indexes.get(value);
    if(index===undefined){index=strings.length;strings.push(value);indexes.set(value,index);}
    return index;
  };
  return {format,strings,assets:items.map(item=>internItem(item,intern))};
}

export function encodeAssetManifest(items:CatalogAsset[]):EncodedAssetManifest{
  return encodeEnvelope(MANIFEST_FORMAT,items);
}

/** 去掉详情字段，生成列表与检索用的索引记录。 */
export function stripAssetDetail(item:CatalogAsset):CatalogAsset{
  const copy={...item};
  for(const key of DETAIL_FIELDS) delete copy[key];
  return copy;
}

export function encodeAssetIndex(items:CatalogAsset[]):EncodedAssetManifest{
  return encodeEnvelope(INDEX_FORMAT,items.map(stripAssetDetail));
}

/** FNV-1a 16 桶：构建脚本与浏览器必须得到同一分片号。 */
export function detailShardOf(id:string):number{
  let hash=2166136261;
  for(let i=0;i<id.length;i++){hash^=id.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return (hash>>>0)%DETAIL_SHARD_COUNT;
}

export function detailShardPath(bucket:number):string{
  return 'content/assets.detail-'+String(bucket).padStart(2,'0')+'.json';
}

function resolveItem(item:unknown,strings:string[]):CatalogAsset{
  const copy:InternedAsset={...(item as InternedAsset)}; // 信封内条目即 JSON 资产对象；驻留字段逐个校验下标，其余字段按清单约定原样保留。
  for(const key of INTERN_FIELDS){
    const value=copy[key];
    if(typeof value==='number'){
      if(!Number.isInteger(value)||value<0||value>=strings.length) throw Error('资产清单驻留下标无效：'+key);
      copy[key]=strings[value]??'';
    }
  }
  if(Array.isArray(copy.versions)) copy.versions=(copy.versions as InternedAsset[]).map(version=>{
    const vcopy:InternedAsset={...version};
    for(const key of INTERN_VERSION_FIELDS){
      const value=vcopy[key];
      if(typeof value==='number'){
        if(!Number.isInteger(value)||value<0||value>=strings.length) throw Error('资产清单驻留下标无效：versions.'+key);
        vcopy[key]=strings[value]??'';
      }
    }
    return vcopy;
  });
  return copy as CatalogAsset; // 解码后的记录按约定即 CatalogAsset；原始字段未逐个校验，与 v1 裸数组一致。
}

function decodeEnvelope(parsed:unknown,format:string):CatalogAsset[]|null{
  const input=isRecord(parsed)?parsed:null;
  if(input?.format===format&&isList(input.strings)&&isStringList(input.strings)&&isList(input.assets))
    return input.assets.map(item=>resolveItem(item,input.strings as string[])); // 同一条件中已由 isStringList 校验，闭包内不保留属性收窄
  return null;
}

export function decodeAssetManifest(parsed:unknown):CatalogAsset[]{
  if(isList(parsed)) return parsed as CatalogAsset[]; // v1 裸数组按约定即资产记录，原样返回。
  const assets=decodeEnvelope(parsed,MANIFEST_FORMAT);
  if(assets) return assets;
  throw Error('未知的资产清单格式：应为资产数组或 '+MANIFEST_FORMAT+' 信封');
}

export function decodeAssetIndex(parsed:unknown):CatalogAsset[]{
  const assets=decodeEnvelope(parsed,INDEX_FORMAT);
  if(assets) return assets;
  throw Error('未知的资产索引格式：应为 '+INDEX_FORMAT+' 信封');
}

/** 详情分片是不可信外部 JSON：只接受匹配桶号、逐条带非空描述与本字段校验的映射。 */
export function decodeAssetDetailShard(parsed:unknown,bucket:number):CatalogDetailMap{
  if(!isRecord(parsed)||parsed.format!==DETAIL_SHARD_FORMAT||parsed.bucket!==bucket||!isRecord(parsed.assets))
    throw Error('资产详情分片格式不正确');
  const result:CatalogDetailMap=new Map();
  for(const [id,value] of Object.entries(parsed.assets)){
    if(!id||detailShardOf(id)!==bucket||!isRecord(value)||typeof value.description!=='string'||!value.description.trim())throw Error('资产详情分片条目无效');
    const detail:CatalogAssetDetail={description:value.description};
    for(const key of ['reuseNotes','tuningPoints'] as const){
      const notes=value[key];
      if(notes===undefined)continue;
      if(!Array.isArray(notes)||!notes.every(item=>typeof item==='string'&&item.trim()))throw Error('资产详情分片字段无效：'+key);
      detail[key]=notes as string[];
    }
    result.set(id,detail);
  }
  return result;
}

/** 索引记录尚未按需加载详情时没有字符串简介；完整清单与已合并记录始终为 true。 */
export function hasAssetDetail(asset:Pick<CatalogAsset,'description'>|null|undefined):boolean{
  return typeof asset?.description==='string'&&Boolean(asset.description.trim());
}

function sameList(left:readonly string[]|undefined,right:readonly string[]|undefined):boolean{
  if(left===right)return true;
  if(!left||!right||left.length!==right.length)return false;
  return left.every((value,index)=>value===right[index]);
}

/** 把按需加载的详情合并回索引资产；仅替换正文确实变化的条目，保持其他引用稳定（重复合并幂等）。 */
export function mergeAssetDetails(assets:readonly CatalogAsset[],details:ReadonlyMap<string,CatalogAssetDetail>):CatalogAsset[]{
  if(!details.size)return assets as CatalogAsset[];
  let changed=false;
  const merged=assets.map(asset=>{
    const detail=details.get(asset.id);
    if(!detail)return asset;
    const descriptionChanged=asset.description!==detail.description;
    const notesChanged=!sameList(asset.reuseNotes,detail.reuseNotes);
    const tuningChanged=!sameList(asset.tuningPoints,detail.tuningPoints);
    if(!descriptionChanged&&!notesChanged&&!tuningChanged)return asset;
    changed=true;
    const mergedAsset:CatalogAsset={...asset,description:detail.description};
    // 分片和完整清单都提供整条正文，缺省的可选字段不能沿用旧快照。
    if(detail.reuseNotes===undefined)delete mergedAsset.reuseNotes;
    else if(notesChanged)mergedAsset.reuseNotes=detail.reuseNotes;
    if(detail.tuningPoints===undefined)delete mergedAsset.tuningPoints;
    else if(tuningChanged)mergedAsset.tuningPoints=detail.tuningPoints;
    return mergedAsset;
  });
  return changed?merged:assets as CatalogAsset[];
}
