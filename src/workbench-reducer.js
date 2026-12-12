import {snapshotFilters} from '../assets/core/filter-presets.js';
import {filterAssets} from '../assets/core/catalog.js';
import {resolveVersionId} from '../assets/core/asset-versions.js';
import {DEFAULT_SETTINGS} from '../assets/core/settings.js';
import {setCatalogData,changeCatalogFilter,resetCatalogFilters,
  setCatalogQuery,setCatalogSort,setCatalogTag,setCatalogReuse,setCatalogFacet,clearCatalogFacets,setCatalogGroup,activateAsset,deactivateAsset,
  changePreviewMode,setCustomPreviewWidth} from '../assets/core/workbench-state.js';

function chooseVisible(next,preferred=null){
  const previousId=next.active?.id;
  const visible=filterAssets(next.assets,next,next.favorites);
  if(!visible.length){deactivateAsset(next);next.versionId='original';return next;}
  const desired=(preferred&&visible.find(item=>item.id===preferred))||
    (next.active&&visible.find(item=>item.id===next.active.id))||visible[0];
  activateAsset(next,desired,next.previewSize);
  if(previousId!==next.active?.id)next.versionId='original';
  return next;
}
export function workbenchReducer(current,action){
  const next={...current};
  switch(action.type){
    case 'catalog':{
      setCatalogData(next,action.assets,action.categories,action.projects);
      next.loading=false;next.error=null;
      const preferred=action.routeAsset&&action.assets.find(a=>a.id===action.routeAsset)||
        action.assets.find(a=>a.source==='local'&&a.curated===true)||
        action.assets.find(a=>a.source==='local')||action.assets[0];
      if(preferred)activateAsset(next,preferred,next.previewSize);
      chooseVisible(next);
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
        const oldId=next.active?.id;
        activateAsset(next,asset,next.previewSize);
        if(oldId!==next.active?.id)next.versionId='original';
      }
      return next;
    }
    case 'version':next.versionId=resolveVersionId(next.active,action.id);return next;
    case 'favorite':{
      const favorites=new Set(current.favorites);
      if(favorites.has(action.id))favorites.delete(action.id);else favorites.add(action.id);
      next.favorites=favorites;
      return next.favoritesOnly?chooseVisible(next):next;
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
      if(asset)activateAsset(next,asset,next.previewSize);
      next.versionId=resolveVersionId(next.active,action.variant);
      return next;
    }
    default:return current;
  }
}
