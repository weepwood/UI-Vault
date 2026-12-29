import {DEFAULT_FILTERS,FILTER_MODES,GROUP_MODES,SORT_MODES} from './workbench-state.js';
import {isReuseFilter,FACET_KEYS,normalizeFacetSelection,facetSelection} from './catalog.js';
import type {WorkbenchFilters} from './workbench-state.js';

export type FilterPresetStorage=Pick<Storage,'getItem'|'setItem'>|null|undefined;
export interface FilterPreset {name:string;filters:WorkbenchFilters}
export interface ImportedFilterPresets {presets:FilterPreset[];added:number;skipped:number}
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null;

export const FILTER_PRESET_KEY='ui-vault:directory-presets:v1';
export const MAX_FILTER_PRESETS=20;
const cleanString=(value:unknown,max=200)=>typeof value==='string'?value.trim().slice(0,max):'';
export function snapshotFilters(input:unknown={}):WorkbenchFilters{
  const result:WorkbenchFilters={...DEFAULT_FILTERS};
  // 循环按键写入：键来自 DEFAULT_FILTERS，各分支写入的值形态与 WorkbenchFilters 一致。
  const target:Partial<Record<keyof WorkbenchFilters,unknown>>=result;
  const source=isRecord(input)?input:{};
  for(const [key,value] of Object.entries(DEFAULT_FILTERS) as [keyof WorkbenchFilters,WorkbenchFilters[keyof WorkbenchFilters]][]){
    if((FACET_KEYS as readonly string[]).includes(key))target[key]=normalizeFacetSelection(facetSelection(source[key]).map(item=>cleanString(item)));
    else if(typeof value==='boolean')target[key]=source[key]===true;
    else if(typeof source[key]==='string')target[key]=cleanString(source[key],key==='query'?160:200);
  }
  result.category=result.category||'all';
  if(!SORT_MODES.includes(result.sort))result.sort='featured';
  if(!GROUP_MODES.includes(result.groupBy))result.groupBy='none';
  if(result.sort==='project'){result.sort='featured';result.groupBy='project';}
  result.source=normalizeFacetSelection(facetSelection(result.source).filter(value=>['local','external'].includes(value)));
  // 读取、应用和导入都保留原始主组 ID，只有新选的能力使用新值。
  if(!isReuseFilter(result.reuse))result.reuse='';
  const mode=FILTER_MODES.find(key=>result[key]);
  if(mode){
    if(mode!=='favoritesOnly')result.category='all';
    for(const key of FILTER_MODES)result[key]=key===mode;
  }
  return result;
}
function normalizePresets(raw:unknown):FilterPreset[]{
  if(!Array.isArray(raw))return [];
  const unique=new Map<string,FilterPreset>();
  const items:unknown[]=raw;
  for(const item of items.slice(0,MAX_FILTER_PRESETS)){
    const entry=isRecord(item)?item:null;
    const name=cleanString(entry?.name,40);
    const filters=entry?.filters;
    if(name&&isRecord(filters)&&!Array.isArray(filters))unique.set(name,{name,filters:snapshotFilters(filters)});
  }
  return [...unique.values()];
}
export function readFilterPresets(storage?:FilterPresetStorage):FilterPreset[]{
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    return normalizePresets(JSON.parse(target?.getItem(FILTER_PRESET_KEY)||'[]'));
  }
  catch{return [];}
}
export function putFilterPreset(presets:readonly FilterPreset[],inputName:unknown,filters:unknown):FilterPreset[]{
  const name=cleanString(inputName,40);
  if(!name)throw new RangeError('请输入方案名称');
  if(!presets.some(item=>item.name===name)&&presets.length>=MAX_FILTER_PRESETS)throw new RangeError('最多保存 20 个方案');
  return [{name,filters:snapshotFilters(filters)},...presets.filter(item=>item.name!==name)];
}
export function writeFilterPresets(presets:readonly FilterPreset[],storage?:FilterPresetStorage):boolean{
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    if(!target)return false;
    target.setItem(FILTER_PRESET_KEY,JSON.stringify(normalizePresets(presets)));
    return true;
  }catch{return false;}
}

export const PRESET_BACKUP_FORMAT='ui-vault-directory-presets';
export function exportFilterPresets(presets:readonly FilterPreset[]):string{
  return JSON.stringify({format:PRESET_BACKUP_FORMAT,version:1,presets:normalizePresets(presets)},null,2)+'\n';
}
// 不覆盖同名本地方案，不截断超额方案；失败不修改原数组。
export function importFilterPresets(text:unknown,current:readonly FilterPreset[]):ImportedFilterPresets{
  if(typeof text!=='string'||text.length>256*1024)throw new RangeError('方案文件不得超过 256 KB');
  const parsed:unknown=JSON.parse(text);
  const raw=isRecord(parsed)?parsed:null;
  if(!raw||raw.format!==PRESET_BACKUP_FORMAT||raw.version!==1||!Array.isArray(raw.presets)||raw.presets.length>MAX_FILTER_PRESETS)throw new TypeError('不支持的方案备份格式');
  const names=new Set<string>(),incoming:FilterPreset[]=[];
  const entries:unknown[]=raw.presets;
  for(const item of entries){
    const entry=isRecord(item)?item:null;
    if(!entry||typeof entry.name!=='string'||!entry.name.trim()||entry.name.trim().length>40||
      !entry.filters||typeof entry.filters!=='object'||Array.isArray(entry.filters))throw new TypeError('方案记录格式错误');
    const name=entry.name.trim();
    if(names.has(name))throw new TypeError('备份包含重复方案名称');
    names.add(name);incoming.push({name,filters:snapshotFilters(entry.filters)});
  }
  const existing=new Set(current.map(item=>item.name));
  const additions=incoming.filter(item=>!existing.has(item.name));
  if(current.length+additions.length>MAX_FILTER_PRESETS)throw new RangeError('合并后超过 20 个方案，请先删除不需要的方案');
  return {presets:[...current,...additions],added:additions.length,skipped:incoming.length-additions.length};
}
