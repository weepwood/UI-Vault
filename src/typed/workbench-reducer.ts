import {snapshotFilters} from '../../assets/core/filter-presets.js';
import {filterAssets} from '../../assets/core/catalog.js';
import {resolveVersionId} from '../../assets/core/asset-versions.js';
import {DEFAULT_SETTINGS} from '../../assets/core/settings.js';
import {setCatalogData,changeCatalogFilter,resetCatalogFilters,
  setCatalogQuery,setCatalogSort,setCatalogTag,setCatalogReuse,setCatalogFacet,clearCatalogFacets,setCatalogGroup,activateAsset,deactivateAsset,
  changePreviewMode,setCustomPreviewWidth} from '../../assets/core/workbench-state.js';
import type {WorkbenchAsset,WorkbenchCategory,WorkbenchFilters,WorkbenchProject,WorkbenchState,FacetKey,GroupMode,PreviewMode,SortMode} from '../../assets/core/workbench-state.js';

/** 工作台偏好：键与 assets/core/settings.js 的 DEFAULT_SETTINGS 一致，取值由设置面板校验。 */
export interface WorkbenchPreferences {preview:PreviewMode;[key:string]:unknown}
/** useWorkbench 的会话状态：目录筛选协议加上收藏、偏好、视图与加载状态。 */
export interface WorkbenchSession extends WorkbenchState {
 favorites:Set<string>;preferences:WorkbenchPreferences;
 missingAssetId:string|null;view:string;versionId:string;
 menuOpen:boolean;loading:boolean;error:string|null;catalogRevision:number;
}
export type WorkbenchAction=
 |{type:'catalog';assets:WorkbenchAsset[];categories:WorkbenchCategory[];projects:WorkbenchProject[];routeAsset?:string|null;routeVariant?:string|null}
 |{type:'retryCatalog'}
 |{type:'error';message:string}
 |{type:'filter';kind:string;value?:unknown}
 |{type:'reset'}
 |{type:'query';value:string}
 |{type:'sort';value:SortMode}
 |{type:'group';value:GroupMode}
 |{type:'preset';filters:Partial<WorkbenchFilters>}
 |{type:'tag';value:unknown}
 |{type:'reuse';value:string}
 |{type:'facet';key:FacetKey;value:unknown}
 |{type:'clearFacets'}
 |{type:'select';id:string}
 |{type:'version';id:string|null}
 |{type:'favorite';id:string;liked?:boolean}
 |{type:'syncFavorites';favorites:Set<string>}
 |{type:'preference';key:string;value:unknown}
 |{type:'preferences';values:WorkbenchPreferences}
 |{type:'resetPreferences'}
 |{type:'previewMode';value:unknown}
 |{type:'previewWidth';value:unknown}
 |{type:'view';value:string}
 |{type:'menu';value:boolean}
 |{type:'navigate';view:string;asset?:string|null;variant?:string|null};

// assets/core 尚未类型化：filterAssets 接受完整会话字段（分面可多选），JS 推断的参数类型偏窄。
const filterSession=filterAssets as unknown as (assets:WorkbenchAsset[],state:WorkbenchSession,favorites:Set<string>)=>WorkbenchAsset[];

function showMissingAsset(next:WorkbenchSession,id:string){
 deactivateAsset(next);
 next.missingAssetId=id;
 next.versionId='original';
 return next;
}
function chooseVisible(next:WorkbenchSession,preferred:string|null|undefined=null){
 if(next.missingAssetId!=null)return next; // 筛选、跨页收藏同步不应悄悄改写失效链接。
 const previousId=next.active?.id;
 const visible=filterSession(next.assets,next,next.favorites);
 if(!visible.length){deactivateAsset(next);next.versionId='original';return next;}
 const currentActive=next.active;
 const desired=(preferred&&visible.find(item=>item.id===preferred))||
 (currentActive&&visible.find(item=>item.id===currentActive.id))||visible[0];
 activateAsset(next,desired??null,next.previewSize);
 if(previousId!==next.active?.id)next.versionId='original';
 return next;
}
export function workbenchReducer(current:WorkbenchSession,action:WorkbenchAction):WorkbenchSession{
 const next={...current};
 switch(action.type){
  case 'catalog':{
   setCatalogData(next,action.assets,action.categories,action.projects);
   next.loading=false;next.error=null;
   const linked=action.assets.find(a=>a.id===action.routeAsset);
   if(action.routeAsset!=null&&!linked)return showMissingAsset(next,action.routeAsset);
   next.missingAssetId=null;
   if(linked)activateAsset(next,linked,next.previewSize);
   else{
    const preferred=action.assets.find(a=>a.source==='local'&&a.curated===true)||
     action.assets.find(a=>a.source==='local')||action.assets[0];
    chooseVisible(next,preferred?.id);
   }
   next.versionId=resolveVersionId(next.active,action.routeVariant);
   return next;
  }
  case 'retryCatalog':
   if(current.loading||!current.error)return current;
   return {...next,loading:true,error:null,catalogRevision:current.catalogRevision+1};
  case 'error':return {...next,loading:false,error:action.message};
  case 'filter':changeCatalogFilter(next,action.kind,action.value);return chooseVisible(next);
  case 'reset':resetCatalogFilters(next);return chooseVisible(next);
  // 只更新搜索列表，不因每次键入/删字反复卸载正在运行的 iframe。
  // 用户点击结果时再切换预览，保持 WebGPU 等重型 Demo 的连续运行。
  case 'query':setCatalogQuery(next,action.value);return next;
  case 'sort':setCatalogSort(next,action.value);return next;
  case 'group':setCatalogGroup(next,action.value);return next;
  case 'preset':Object.assign(next,snapshotFilters(action.filters));return chooseVisible(next);
  case 'tag':setCatalogTag(next,action.value);return chooseVisible(next);
  case 'reuse':setCatalogReuse(next,action.value);return chooseVisible(next);
  case 'facet':setCatalogFacet(next,action.key,action.value);return chooseVisible(next);
  case 'clearFacets':clearCatalogFacets(next);return chooseVisible(next);
  case 'select':{
   const asset=next.assets.find(a=>a.id===action.id);
   if(asset){
    next.missingAssetId=null;
    const oldId=next.active?.id;
    activateAsset(next,asset,next.previewSize);
    if(oldId!==next.active?.id)next.versionId='original';
   }
   return next;
  }
  case 'version':next.versionId=resolveVersionId(next.active,action.id);return next;
  case 'favorite':{
   const favorites=new Set(current.favorites);
   if(action.liked??!favorites.has(action.id))favorites.add(action.id);else favorites.delete(action.id);
   next.favorites=favorites;
   return next.favoritesOnly?chooseVisible(next):next;
  }
  case 'syncFavorites':{
   const {favorites}=action;
   if(current.favorites.size===favorites.size&&[...favorites].every(id=>current.favorites.has(id)))return current;
   next.favorites=favorites;
   const previousActive=current.active;
   const removed=previousActive!==null&&current.favorites.has(previousActive.id)&&!favorites.has(previousActive.id);
   return next.favoritesOnly&&(!next.active||removed)?chooseVisible(next):next;
  }
  case 'preference':{
   next.preferences={...current.preferences,[action.key]:action.value};
   if(action.key==='preview'&&next.active?.source==='local')changePreviewMode(next,action.value);
   return next;
  }
  case 'preferences':{
   if(Object.keys(DEFAULT_SETTINGS).every(key=>current.preferences[key]===action.values[key]))return current;
   next.preferences=action.values;
   // Theme/font sync must not overwrite the session's explicit preview choice.
   if(current.preferences.preview!==action.values.preview&&next.active?.source==='local')
    changePreviewMode(next,action.values.preview);
   return next;
  }
  case 'resetPreferences':{
   next.preferences={...DEFAULT_SETTINGS};
   if(next.active?.source==='local')changePreviewMode(next,next.preferences.preview);
   return next;
  }
  case 'previewMode':
   if(next.active?.source!=='local')return current;
   return changePreviewMode(next,action.value)?next:current;
  case 'previewWidth':
   if(next.active?.source!=='local')return current;
   if(next.previewSize==='custom'&&next.customWidth===Number(action.value))return current;
   setCustomPreviewWidth(next,action.value);
   return next;
  case 'view':return {...next,view:action.value,menuOpen:false};
  case 'menu':return {...next,menuOpen:Boolean(action.value)};
  case 'navigate':{
   next.view=action.view;
   next.menuOpen=false;
   const asset=next.assets.find(a=>a.id===action.asset);
   if(!next.loading&&!next.error&&action.asset!=null&&!asset)return showMissingAsset(next,action.asset);
   next.missingAssetId=null;
   if(asset)activateAsset(next,asset,next.previewSize);
   else if(current.missingAssetId!=null)chooseVisible(next);
   next.versionId=resolveVersionId(next.active,action.variant);
   return next;
  }
  default:return current;
 }
}
