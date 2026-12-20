import {filterAssets} from './catalog.js';
import type {CatalogAsset,CatalogLabels} from './catalog-types.js';
export type CommandStorage=Storage|null|undefined;

export const COMMAND_RECENT_KEY='ui-vault:command-palette-recent:v1';
export function readCommandRecent(storage?:CommandStorage):string[]{
  try{
    const target=storage===undefined?globalThis.sessionStorage:storage;
    const value=JSON.parse(target?.getItem(COMMAND_RECENT_KEY)||'[]');
    return Array.isArray(value)?value.filter(id=>typeof id==='string').slice(0,6):[];
  }catch{return [];}
}
export function addCommandRecent(id:string,previous:readonly string[],storage?:CommandStorage):string[]{
  const next=[id,...previous.filter(value=>value!==id)].slice(0,6);
  try{const target=storage===undefined?globalThis.sessionStorage:storage;target?.setItem(COMMAND_RECENT_KEY,JSON.stringify(next));}catch{}
  return next;
}
// 全局 Palette 只读取目录元数据并计算结果：不能修改目录筛选或预览状态。
export function searchCommandAssets(assets:readonly CatalogAsset[],query:unknown,labels:CatalogLabels={}):CatalogAsset[]{
  return filterAssets(assets,{
    category:'all',tag:'',favoritesOnly:false,importedOnly:false,curatedOnly:false,
    sort:'featured',query:String(query),labels
  });
}
