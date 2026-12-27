import {filterAssets,searchMatchDetail,normalizeSearchText,popularTags} from './catalog.js';
import type {CatalogAsset,CatalogLabels} from './catalog-types.js';
import {parseSearchQuery,matchesSearchTokens,replaceSearchToken} from './search-query.js';
import type {ParsedSearchQuery} from './search-query.js';
import type {PinyinIndex} from './search-pinyin.js';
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

// 最近搜索：只记录执行过选择的查询，最多 5 条；存储不可用时保持会话内可用。
export const SEARCH_RECENT_KEY='ui-vault:search-recent:v1';
export const MAX_RECENT_SEARCHES=5;
export function readRecentSearches(storage?:CommandStorage):string[]{
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    const value=JSON.parse(target?.getItem(SEARCH_RECENT_KEY)||'[]');
    return Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'&&Boolean(item.trim())).slice(0,MAX_RECENT_SEARCHES):[];
  }catch{return [];}
}
export function addRecentSearch(query:unknown,previous:readonly string[],storage?:CommandStorage):string[]{
  const text=String(query??'').replace(/\s+/g,' ').trim().slice(0,160);
  if(!text)return [...previous].slice(0,MAX_RECENT_SEARCHES);
  const next=[text,...previous.filter(value=>value!==text)].slice(0,MAX_RECENT_SEARCHES);
  try{const target=storage===undefined?globalThis.localStorage:storage;target?.setItem(SEARCH_RECENT_KEY,JSON.stringify(next));}catch{}
  return next;
}

export interface CommandSearchOptions {
  /** 收藏集合，用于 fav: 语法；缺省视为空集合。 */
  favorites?:ReadonlySet<string>|undefined;
  /** 按需加载的离线拼音索引；缺省只用元数据匹配。 */
  pinyin?:PinyinIndex|null|undefined;
  /** 调用方已解析的查询，避免重复解析。 */
  parsed?:ParsedSearchQuery|undefined;
  /** 是否让简介/复用说明等按需详情参与检索；缺省 true 保持完整清单行为。 */
  includeDetail?:boolean|undefined;
}

// 全局 Palette 只读取目录元数据并计算结果：不能修改目录筛选或预览状态。
// 支持 type:/theme:/project:/tag:/fav: 语法 token（与字面查询取交集）与拼音首字母/全拼补充匹配。
export function searchCommandAssets(assets:readonly CatalogAsset[],query:unknown,labels:CatalogLabels={},options:CommandSearchOptions={}):CatalogAsset[]{
  const parsed=options.parsed??parseSearchQuery(query,labels,assets);
  const candidates=parsed.tokens.length
    ?assets.filter(asset=>matchesSearchTokens(asset,parsed.tokens,options.favorites))
    :assets;
  return filterAssets(candidates,{
    category:'all',tag:'',favoritesOnly:false,importedOnly:false,curatedOnly:false,
    sort:'featured',query:parsed.text,labels,pinyin:options.pinyin??null,includeDetail:options.includeDetail??true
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

function editDistanceWithin(a:string,b:string,max:number):number{
  if(a===b)return 0;
  if(Math.abs(a.length-b.length)>max)return max+1;
  let previous=Array.from({length:b.length+1},(_,index)=>index);
  for(let i=1;i<=a.length;i++){
    const current=[i];
    let rowMin=i;
    for(let j=1;j<=b.length;j++){
      const cost=a[i-1]===b[j-1]?0:1;
      const value=Math.min((previous[j]??0)+1,(current[j-1]??0)+1,(previous[j-1]??0)+cost);
      current.push(value);
      if(value<rowMin)rowMin=value;
    }
    if(rowMin>max)return max+1;
    previous=current;
  }
  return previous[b.length]??max+1;
}

function suggestionVocabulary(assets:readonly CatalogAsset[]):string[]{
  const terms=new Set<string>();
  for(const asset of assets){
    if(asset.projectId)terms.add(asset.projectId);
    for(const segment of asset.title.split(/[\s·/|,，、]+/)){
      if(segment.length>=2&&segment.length<=16)terms.add(segment);
    }
    for(const tag of asset.tags||[])if(tag.trim())terms.add(tag.trim());
    for(const technology of asset.technologies||[])if(technology.trim())terms.add(technology.trim());
  }
  return [...terms];
}

/**
 * 空结果纠错：返回最多 3 个确定能搜到内容的改写查询。
 * 依次尝试：自由词的近似别名/前缀 → 移除限定 token → 热门标签。
 */
export function suggestSearchQueries(assets:readonly CatalogAsset[],query:unknown,labels:CatalogLabels={},options:Omit<CommandSearchOptions,'parsed'>={},emptyResult?:ParsedSearchQuery):string[]{
  const original=String(query??'').normalize('NFKC').replace(/\s+/g,' ').trim();
  if(!original||!assets.length)return [];
  const run=(value:string)=>searchCommandAssets(assets,value,labels,{favorites:options.favorites,pinyin:options.pinyin,includeDetail:options.includeDetail});
  // 面板已经得到空结果和解析值，无需对原词再次检索。
  if(!emptyResult&&run(original).length)return [];
  const parsed=emptyResult??parseSearchQuery(original,labels,assets);
  const rawWords=original.split(' ').slice(0,8);
  const tokenRaws=new Set(parsed.tokens.map(token=>token.raw));
  const candidates:string[]=[];
  const add=(value:string)=>{
    const text=value.replace(/\s+/g,' ').trim();
    if(text&&text!==original&&!candidates.includes(text))candidates.push(text);
  };
  const vocabulary=suggestionVocabulary(assets).map(term=>({term,target:normalizeSearchText(term)}));
  for(const rawWord of rawWords){
    if(tokenRaws.has(rawWord))continue;
    const word=normalizeSearchText(rawWord);
    if(!word)continue;
    // 未识别的 key:value 先尝试只按冒号后的值做字面搜索。
    const colon=rawWord.indexOf(':');
    if(colon>0&&colon<rawWord.length-1)add(replaceSearchToken(original,rawWord,rawWord.slice(colon+1)));
    const threshold=word.length<=4?1:2;
    const near:{term:string;distance:number}[]=[];
    for(const {term,target} of vocabulary){
      if(!target||target===word)continue;
      const distance=editDistanceWithin(word,target,threshold);
      if(distance<=threshold)near.push({term,distance});
    }
    near.sort((a,b)=>a.distance-b.distance||a.term.length-b.term.length||a.term.localeCompare(b.term,'zh-CN'));
    for(const item of near.slice(0,2))add(replaceSearchToken(original,rawWord,item.term));
    const chars=[...word];
    const prefix=chars.slice(0,Math.max(2,Math.ceil(chars.length/2))).join('');
    if(chars.length>=3&&vocabulary.some(item=>item.target.startsWith(prefix)))add(replaceSearchToken(original,rawWord,prefix));
  }
  for(const token of parsed.tokens.slice(0,8))add(replaceSearchToken(original,token.raw,''));
  if(parsed.tokens.length)add(parsed.text);
  const resolved:string[]=[];
  // 限制长查询的纠错成本。热门标签直接来自本次目录，单个合法 token 天然可命中，
  // 不为每个标签重新构造词表、排序全部结果。
  for(const candidate of candidates.slice(0,6)){
    if(run(candidate).length){
      resolved.push(candidate);
      if(resolved.length>=3)break;
    }
  }
  if(resolved.length<3)for(const tag of popularTags(assets,3)){
    const normalized=tag.normalize('NFKC');
    const candidate='tag:'+normalized;
    if(!/\s/u.test(normalized)&&normalizeSearchText(normalized)&&candidate!==original&&!resolved.includes(candidate))resolved.push(candidate);
    if(resolved.length===3)break;
  }
  return resolved;
}
