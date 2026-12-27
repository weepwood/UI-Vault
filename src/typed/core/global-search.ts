import {filterAssets,searchMatchDetail} from './catalog.js';
import type {CatalogAsset,CatalogLabels} from './catalog-types.js';
import {parameterSchemaFor} from './demo-parameters.js';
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

const RECOMMENDATION_LIMIT=12;
// items 已按检索相关性或精选顺序排列。键盘导航与各组共用同一显示顺序。
export function deriveCommandResults(items:readonly CatalogAsset[],query:string,recentIds:readonly string[],limit:number){
  if(query.trim()){
    const flat=items.slice(0,limit);
    return {groups:[{label:'搜索结果',items:flat}],flat,showPlayground:false};
  }
  const recent=new Set(recentIds);
  const found=new Map<string,CatalogAsset>();
  const recommendations:CatalogAsset[]=[];
  let showPlayground=false;
  for(const item of items){
    if(!showPlayground&&parameterSchemaFor(item))showPlayground=true;
    const id=item.id;
    if(recent.has(id)){
      if(!found.has(id))found.set(id,item);
    }else if(recommendations.length<RECOMMENDATION_LIMIT)recommendations.push(item);
    // 可调组件可能在推荐范围以外，三个条件都满足才能停止。
    if(showPlayground&&found.size===recent.size&&recommendations.length===RECOMMENDATION_LIMIT)break;
  }
  const recentItems=recentIds.map(id=>found.get(id)).filter(item=>item!==undefined);
  const groups=[
    ...(recentItems.length?[{label:'最近打开',items:recentItems}]:[]),
    {label:'推荐项目',items:recommendations}
  ];
  return {groups,flat:recentItems.concat(recommendations),showPlayground};
}

export function commandResultContext(item:CatalogAsset,query:string,labels:CatalogLabels):string{
  const trimmed=query.trim();
  const fields=trimmed==='实时调参'&&parameterSchemaFor(item);
  if(fields)return fields.slice(0,3).map(field=>field.label.split(' · ')[0]).join(' / ');
  const matched=trimmed?searchMatchDetail(item,query,labels):null;
  return matched?matched.label+' · '+matched.text:item.subtitle||item.description||item.projectId||'UI Vault';
}
