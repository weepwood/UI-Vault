import {parameterSchemaFor,normalizeParameters,normalizeStoredParameters} from './demo-parameters.js';
import type {CatalogAsset} from './catalog-types.js';
import type {ParameterValues} from './demo-parameters.js';

/** 参数预设：名称 + 规范化后的完整参数。 */
export interface ParameterPreset {name:string;values:ParameterValues}
export interface ImportedParameterPresets {items:ParameterPreset[];added:number;skipped:number}
/** localStorage 替身；传入 null 表示没有可用存储。 */
export type ParameterPresetStorage=Pick<Storage,'getItem'|'setItem'>|null|undefined;

const key=(asset:CatalogAsset):string=>'ui-vault:parameter-presets:v1:'+asset.id;
const nameOf=(name:unknown):string=>typeof name==='string'?name.trim().slice(0,40):'';
function checked(asset:CatalogAsset,items:unknown):ParameterPreset[]{
 const fields=parameterSchemaFor(asset);if(!fields||!Array.isArray(items))return [];
 const result:ParameterPreset[]=[],seen=new Set<string>();
 const list:unknown[]=items.slice(0,12);
 for(const item of list){try{
  // 列表项是未校验的存储/导入数据：按键读取到的 name / values 仍按 unknown 校验。
  const record=item as {name?:unknown;values?:unknown}|null|undefined;
  const name=nameOf(record?.name);if(!name||seen.has(name))continue;const values=normalizeStoredParameters(asset,record?.values);seen.add(name);result.push({name,values});}catch{continue;}}
 return result;
}
export function readParameterPresets(asset:CatalogAsset,storage?:ParameterPresetStorage):ParameterPreset[]{try{const target=storage===undefined?globalThis.localStorage:storage;return checked(asset,JSON.parse(target?.getItem(key(asset))||'[]'));}catch{return [];}}
export function saveParameterPresets(asset:CatalogAsset,items:unknown,storage?:ParameterPresetStorage):boolean{try{const target=storage===undefined?globalThis.localStorage:storage;if(!target)return false;target.setItem(key(asset),JSON.stringify(checked(asset,items)));return true;}catch{return false;}}
export function putParameterPreset(asset:CatalogAsset,items:unknown,name:unknown,values:unknown):ParameterPreset[]{
 name=nameOf(name);if(!name)throw Error('缺少名称');const fields=parameterSchemaFor(asset);if(!fields)throw Error('无效资产');
 const normalized=normalizeParameters(fields,values,{complete:true});
 // name 刚由 nameOf 规范为字符串；仅收窄已重新赋值的参数类型。
 return [{name:name as string,values:normalized},...checked(asset,items).filter(item=>item.name!==name)].slice(0,12);
}

export function exportParameterPresets(asset:CatalogAsset,items:unknown):string{if(!parameterSchemaFor(asset))throw Error('无效资产');return JSON.stringify({format:'ui-vault-parameter-presets',version:1,assetId:asset.id,items:checked(asset,items)},null,2)+'\n';}
export function importParameterPresets(asset:CatalogAsset,raw:unknown,existing:unknown=[]):ImportedParameterPresets{
 if(typeof raw!=='string'||raw.length>65536)throw Error('预设文件过大');
 // 导入文件中的 JSON 属于外部数据：仅按键读取，各字段在下方逐一校验。
 const data=JSON.parse(raw) as {format?:unknown;version?:unknown;assetId?:unknown;items?:unknown}|null|undefined;
 if(data?.format!=='ui-vault-parameter-presets'||data.version!==1||data.assetId!==asset.id||!Array.isArray(data.items)||data.items.length>12)throw Error('预设文件与资产不匹配');
 const incoming=checked(asset,data.items);if(incoming.length!==data.items.length)throw Error('预设字段无效或重复');
 const current=checked(asset,existing),names=new Set(current.map(item=>item.name));const added=incoming.filter(item=>!names.has(item.name)).slice(0,12-current.length);
 return {items:[...current,...added],added:added.length,skipped:incoming.length-added.length};
}
