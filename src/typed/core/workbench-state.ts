/**
 * UI-Vault 工作台唯一的会话状态模型。
 * 纯数据与纯状态转换放在这里；DOM、历史记录和 iframe 生命周期由 useWorkbench 与组件负责。
 * 保持现有扁平字段协议，与 filterAssets() 及浏览器收藏数据兼容。
 */
import { isPreviewMode, normalizeCustomWidth, DEFAULT_CUSTOM_WIDTH } from './preview.js';
import { isReuseFilter,FACET_KEYS,normalizeFacetSelection,facetSelection } from './catalog.js';
import {ELEMENT_CATEGORIES} from './element-categories.js';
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

/** 目录状态写入 URL 时使用的参数名；资产深链接的 asset/variant/view 与主题参数不受影响。 */
export const DIRECTORY_PARAMS=Object.freeze([
 ['query','q'],['category','category'],['tag','tag'],['style','style'],['technology','tech'],['source','source'],
 ['projectId','project'],['reuse','reuse'],['sort','sort'],['groupBy','group'],['favoritesOnly','fav'],
 ['importedOnly','imported'],['curatedOnly','curated']
] as const);

function sameFacetValue(left:FacetValue,right:FacetValue){
 const a=facetSelection(left),b=facetSelection(right);
 return a.length===b.length&&a.every((item,index)=>item===b[index]);
}

/** 允许显式 undefined 的目录筛选输入（URL 参数与路由部分字段）。 */
export type WorkbenchFilterInput=Partial<{[K in keyof WorkbenchFilters]:WorkbenchFilters[K]|undefined}>;

/** 合并并校验目录筛选；非法排序/分组/复用取值回落默认，项目耦合（sort=project → groupBy=project）保持一致。 */
export function normalizeDirectoryFilters(input:WorkbenchFilterInput={}):WorkbenchFilters{
 const sort:SortMode=hasValue(SORT_MODES,input.sort)?input.sort:'featured';
 const parsedGroup:GroupMode=hasValue(GROUP_MODES,input.groupBy)?input.groupBy:'none';
 const groupBy:GroupMode=sort==='project'?'project':parsedGroup;
 const reuseValue=typeof input.reuse==='string'?input.reuse.trim():'';
 const category=typeof input.category==='string'&&input.category.trim()?input.category.trim():'all';
 return {
  category,
  tag:normalizeFacetSelection(input.tag),
  style:normalizeFacetSelection(input.style),
  technology:normalizeFacetSelection(input.technology),
  source:normalizeFacetSelection(input.source),
  projectId:normalizeFacetSelection(input.projectId),
  reuse:isReuseFilter(reuseValue)?reuseValue:'',
  query:typeof input.query==='string'?input.query.slice(0,160):'',
  sort,
  groupBy,
  favoritesOnly:Boolean(input.favoritesOnly),
  importedOnly:Boolean(input.importedOnly),
  curatedOnly:Boolean(input.curatedOnly)
 };
}

/** 把目录筛选写回状态对象；返回是否有字段发生变化，供历史导航判断是否需要重选可见项目。 */
export function applyDirectoryFilters(state:WorkbenchState,filters:WorkbenchFilterInput):boolean{
 const next=normalizeDirectoryFilters(filters);
 // 历史导航时目录可能已就绪，失效分类与首次加载使用相同的回落规则。
 if(state.categories.length&&!state.categories.some(item=>item.id===next.category))next.category='all';
 let changed=false;
 if(state.category!==next.category){state.category=next.category;changed=true;}
 if(state.reuse!==next.reuse){state.reuse=next.reuse;changed=true;}
 if(state.query!==next.query){state.query=next.query;changed=true;}
 if(state.sort!==next.sort){state.sort=next.sort;changed=true;}
 if(state.groupBy!==next.groupBy){state.groupBy=next.groupBy;changed=true;}
 if(state.favoritesOnly!==next.favoritesOnly){state.favoritesOnly=next.favoritesOnly;changed=true;}
 if(state.importedOnly!==next.importedOnly){state.importedOnly=next.importedOnly;changed=true;}
 if(state.curatedOnly!==next.curatedOnly){state.curatedOnly=next.curatedOnly;changed=true;}
 if(!sameFacetValue(state.tag,next.tag)){state.tag=next.tag;changed=true;}
 if(!sameFacetValue(state.style,next.style)){state.style=next.style;changed=true;}
 if(!sameFacetValue(state.technology,next.technology)){state.technology=next.technology;changed=true;}
 if(!sameFacetValue(state.source,next.source)){state.source=next.source;changed=true;}
 if(!sameFacetValue(state.projectId,next.projectId)){state.projectId=next.projectId;changed=true;}
 return changed;
}

/** 从 URL 查询参数读取目录状态；缺少或非法参数回落默认，旧链接的未知参数被忽略。 */
export function readDirectoryFilters(params:URLSearchParams):WorkbenchFilters{
 const truthy=(name:string)=>{const value=params.get(name);return value==='1'||value==='true'||value==='on';};
 return normalizeDirectoryFilters({
  category:params.get('category')??undefined,
  tag:params.getAll('tag'),
  style:params.getAll('style'),
  technology:params.getAll('tech'),
  source:params.getAll('source'),
  projectId:params.getAll('project'),
  reuse:params.get('reuse')??undefined,
  query:params.get('q')??undefined,
  sort:(params.get('sort')??undefined) as SortMode|undefined,
  groupBy:(params.get('group')??undefined) as GroupMode|undefined,
  favoritesOnly:truthy('fav'),
  importedOnly:truthy('imported'),
  curatedOnly:truthy('curated')
 });
}

/** 将目录状态写入 URL 查询参数（只改动目录相关键，保留 asset/variant/view/theme 等既有参数）。 */
export function writeDirectoryFilters(url:URL,filters:WorkbenchFilterInput):URL{
 const next=normalizeDirectoryFilters(filters);
 for(const [,name] of DIRECTORY_PARAMS)url.searchParams.delete(name);
 const query=next.query.trim();
 if(query)url.searchParams.set('q',query);
 if(next.category!=='all')url.searchParams.set('category',next.category);
 const append=(name:string,value:FacetValue)=>{for(const item of facetSelection(value))url.searchParams.append(name,item);};
 append('tag',next.tag);append('style',next.style);append('tech',next.technology);
 append('source',next.source);append('project',next.projectId);
 if(next.reuse)url.searchParams.set('reuse',next.reuse);
 if(next.sort!=='featured')url.searchParams.set('sort',next.sort);
 if(next.groupBy!=='none')url.searchParams.set('group',next.groupBy);
 if(next.favoritesOnly)url.searchParams.set('fav','1');
 if(next.importedOnly)url.searchParams.set('imported','1');
 if(next.curatedOnly)url.searchParams.set('curated','1');
 return url;
}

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
  // 类型仍用于旧链接、分组和 type: 搜索，左栏只展示基础元素。
  state.categories=[...categories,...ELEMENT_CATEGORIES];
  state.labels={all:'全部资源',...Object.fromEntries(state.categories.map(item=>[item.id,item.label]))};
  return state;
}

/** 分类、收藏、来源和分面取交集。「全部」清空范围，保留用户选择的排序和分组。 */
export function changeCatalogFilter(state:WorkbenchState,kind:unknown,value?:unknown){
  if(kind==='category'){
    state.category=String(value);
    if(state.category==='all'){
      clearCatalogFacets(state);
      state.favoritesOnly=false;
      state.query='';
    }
  }else if(hasValue(FILTER_MODES,kind)){
    state[kind]=!state[kind];
  }else{
    throw new RangeError('未知目录筛选：'+kind);
  }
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
  state.curatedOnly=state.importedOnly=false;
  return state;
}
export function setCatalogReuse(state:WorkbenchState,reuse:string){
  if(reuse!==''&&!isReuseFilter(reuse))throw new RangeError('未知复用条件：'+reuse);
  state.reuse=reuse;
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
