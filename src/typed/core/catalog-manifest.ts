import type {AssetVersion,CatalogAsset} from './catalog-types.js';

// 资产清单（content/assets.json）的驻留编码与解码。
//
// 清单格式 v2（第 154 轮字符串去重）：生成文件不再是资产数组，而是
// {"format":"ui-vault-assets/2","strings":[...],"assets":[...]} 信封。
// 高重复的长字符串字段（见 INTERN_FIELDS）在 assets 中以 strings 的
// 下标（数字）表示，其余字段与 v1（裸数组）逐字段一致。源数据
// catalog/assets/*.json 不做任何去重，去重只发生在生成与解码两层。
//
// decodeAssetManifest 同时接受 v1 裸数组（原样返回），以便历史发布
// 快照与测试夹具继续可读；新写入一律由 formatManifest 生成 v2。
export const MANIFEST_FORMAT='ui-vault-assets/2';
// 顶层资产对象中参与驻留的字段（均为可选或必填的字符串字段）。
export const INTERN_FIELDS=['license','originRepo','originDemoUrl','originName','projectId','sourceUrl','siteUrl'];
// versions[] 子对象中参与驻留的字段。
export const INTERN_VERSION_FIELDS=['license','originRepo','sourceUrl','projectId'];

/** 驻留后的资产记录：INTERN_FIELDS 中的字符串字段被替换为 strings 下标。 */
export type InternedAsset=Record<string,unknown>;
export interface EncodedAssetManifest {format:string;strings:string[];assets:InternedAsset[]}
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

export function encodeAssetManifest(items:CatalogAsset[]):EncodedAssetManifest{
  const strings:string[]=[],indexes=new Map<string,number>();
  const intern=(value:string)=>{
    let index=indexes.get(value);
    if(index===undefined){index=strings.length;strings.push(value);indexes.set(value,index);}
    return index;
  };
  return {format:MANIFEST_FORMAT,strings,assets:items.map(item=>internItem(item,intern))};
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

export function decodeAssetManifest(parsed:unknown):CatalogAsset[]{
  if(isList(parsed)) return parsed as CatalogAsset[]; // v1 裸数组按约定即资产记录，原样返回。
  const input=isRecord(parsed)?parsed:null;
  if(input?.format===MANIFEST_FORMAT&&
    isList(input.strings)&&isStringList(input.strings)&&
    isList(input.assets))
    return input.assets.map(item=>resolveItem(item,input.strings as string[])); // 同一条件中已由 isStringList 校验，闭包内不保留属性收窄
  throw Error('未知的资产清单格式：应为资产数组或 '+MANIFEST_FORMAT+' 信封');
}
