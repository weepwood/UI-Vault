/**
 * UI-Vault 工作台唯一的会话状态模型。
 * 纯数据与纯状态转换放在这里；DOM、历史记录和 iframe 生命周期由 useWorkbench 与组件负责。
 * 保持现有扁平字段协议，与 filterAssets() 及浏览器收藏数据兼容。
 */
import { isPreviewMode, normalizeCustomWidth, DEFAULT_CUSTOM_WIDTH } from '../../../assets/core/preview.js';
import { REUSE_LEVELS,FACET_KEYS,normalizeFacetSelection,facetSelection } from '../../../assets/core/catalog.js';
import type {CatalogAsset,CatalogCategory,CatalogProject} from './catalog-types.js';

export type FacetValue=string|string[];
export type FacetKey='tag'|'style'|'technology'|'source'|'projectId';
export type FilterMode='favoritesOnly'|'importedOnly'|'curatedOnly';
export type SortMode='featured'|'newest'|'az'|'project';
export type GroupMode='none'|'project'|'category'|'style'|'technology'|'source'|'reuse';
export type PreviewMode='fluid'|'mobile'|'tablet'|'desktop'|'custom';
export type WorkbenchAsset=CatalogAsset;
export type WorkbenchCategory=CatalogCategory;
export type WorkbenchProject=CatalogProject;
export interface WorkbenchFilters {
 category:string;tag:FacetValue;style:FacetValue;technology:FacetValue;source:FacetValue;projectId:FacetValue;
 reuse:string;query:string;sort:SortMode;groupBy:GroupMode;favoritesOnly:boolean;importedOnly:boolean;curatedOnly:boolean;
}
export interface WorkbenchState extends WorkbenchFilters {
 assets:WorkbenchAsset[];projects:WorkbenchProject[];categories:WorkbenchCategory[];labels:Record<string,string>;
 active:WorkbenchAsset|null;previewSize:PreviewMode;customWidth:number;
}
function hasValue<T extends string>(list:readonly T[],value:unknown):value is T{
 return typeof value==='string'&&(list as readonly string[]).includes(value);
}
const facetKeys=FACET_KEYS as readonly FacetKey[];
const REUSE_IDS=new Set(REUSE_LEVELS.map(level=>level.id));

export const DEFAULT_FILTERS:Readonly<WorkbenchFilters>=Object.freeze({
  category:'all',
  tag:'',
  style:'',
  technology:'',
  source:'',
  projectId:'',
  reuse:'',
  query:'',
  sort:'featured',
  groupBy:'none',
  favoritesOnly:false,
  importedOnly:false,
  curatedOnly:false
});
export const FILTER_MODES:readonly FilterMode[]=Object.freeze(['favoritesOnly','importedOnly','curatedOnly']);
export const SORT_MODES:readonly SortMode[]=Object.freeze(['featured','newest','az','project']);
export const GROUP_MODES:readonly GroupMode[]=Object.freeze(['none','project','category','style','technology','source','reuse']);

/** @returns {object} 会话状态对象，字段兼容 core/catalog.js 的筛选协议。 */
export function createWorkbenchState():WorkbenchState{
  return {
    assets:[],
    projects:[],
    categories:[],
    labels:{all:'全部资源'},
    ...DEFAULT_FILTERS,
    active:null,
    previewSize:'fluid',
    customWidth:DEFAULT_CUSTOM_WIDTH
  };
}

/** 目录源数据只更新本地会话，不改变筛选、预览及收藏状态。 */
export function setCatalogData(state:WorkbenchState,assets:WorkbenchAsset[],categories:WorkbenchCategory[],projects:WorkbenchProject[]=[]){
  state.assets=assets;
  state.projects=projects;
  state.categories=categories;
  state.labels={all:'全部资源',...Object.fromEntries(categories.map(item=>[item.id,item.label]))};
  return state;
}

/** 切换分类/快捷筛选时保留搜索和排序；不同快捷筛选互斥。 */
export function changeCatalogFilter(state:WorkbenchState,kind:unknown,value?:unknown){
  if(kind==='category'){
    state.category=String(value);
    for(const key of FILTER_MODES)state[key]=false;
  }else if(hasValue(FILTER_MODES,kind)){
    state[kind]=!state[kind];
    state.category='all';
    for(const key of FILTER_MODES)if(key!==kind)state[key]=false;
  }else{
    throw new RangeError('未知目录筛选：'+kind);
  }
  state.tag='';
  return state;
}
export function resetCatalogFilters(state:WorkbenchState){
  Object.assign(state,DEFAULT_FILTERS);
  return state;
}
export function setCatalogQuery(state:WorkbenchState,query:unknown){
  state.query=String(query);
  return state;
}
export function setCatalogSort(state:WorkbenchState,sort:unknown){
  if(!hasValue(SORT_MODES,sort))throw new RangeError('未知排序模式：'+sort);
  state.sort=sort;
  if(sort==='project')state.groupBy='project';
  return state;
}
export function setCatalogGroup(state:WorkbenchState,group:unknown){
  if(!hasValue(GROUP_MODES,group))throw new RangeError('未知分组模式：'+group);
  state.groupBy=group;
  if(state.sort==='project')state.sort='featured';
  return state;
}
export function setCatalogTag(state:WorkbenchState,tag:unknown){
  state.tag=String(tag);
  return state;
}
export function setCatalogFacet(state:WorkbenchState,key:unknown,value:unknown){
  if(!hasValue(facetKeys,key))throw new RangeError('未知目录分面：'+key);
  state[key]=normalizeFacetSelection(value);
  return state;
}
export function clearCatalogFacets(state:WorkbenchState){
  for(const key of facetKeys)state[key]='';
  state.reuse='';
  return state;
}
export function setCatalogReuse(state:WorkbenchState,reuse:string){
  if(reuse&&!REUSE_IDS.has(reuse))throw new RangeError('未知复用程度：'+reuse);
  state.reuse=String(reuse);
  return state;
}
export function hasActiveCatalogFilters(state:WorkbenchState){
  return state.category!=='all'||state.favoritesOnly||state.importedOnly||state.curatedOnly||
    facetKeys.some(key=>facetSelection(state[key]).length>0)||Boolean(state.reuse)||Boolean(state.query.trim())||state.sort!=='featured'||(state.groupBy||'none')!=='none';
}

/** 同一个项目再次选中不能重新初始化预览，避免 iframe 被无意义地卸载。 */
export function activateAsset(state:WorkbenchState,asset:WorkbenchAsset|null,defaultPreview:unknown='fluid'){
  if(!asset||state.active?.id===asset.id)return false;
  state.active=asset;
  state.previewSize=isPreviewMode(defaultPreview)?defaultPreview as PreviewMode:'fluid';
  return true;
}
export function deactivateAsset(state:WorkbenchState){
  state.active=null;
}
export function changePreviewMode(state:WorkbenchState,mode:unknown){
  if(!isPreviewMode(mode))return false;
  state.previewSize=mode as PreviewMode;
  return true;
}
export function setCustomPreviewWidth(state:WorkbenchState,width:unknown){
  state.customWidth=normalizeCustomWidth(width);
  state.previewSize='custom';
  return state;
}
