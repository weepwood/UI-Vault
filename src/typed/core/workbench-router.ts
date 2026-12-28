/**
 * 工作台 URL 单一职责：项目深链接、设置视图、目录状态和浏览器历史。
 * 不操作 DOM，也不改变 iframe；路由状态变化由 app.js 决定如何呈现。
 */
import {normalizeDirectoryFilters,readDirectoryFilters,writeDirectoryFilters} from './workbench-state.js';
import type {WorkbenchFilters,WorkbenchFilterInput} from './workbench-state.js';
export type WorkbenchView='settings'|'library'|'start';
export interface WorkbenchRoute {asset:string|null;variant:string;view:WorkbenchView;filters:WorkbenchFilters}
export type HistoryMode='push'|'replace'|null;
/** 历史条目里随路由保存的状态；键与 app.js 读取的约定一致。 */
export type HistoryState=Record<string,unknown>;
export interface RouterHost {
  location:{href:string};
  history:{state:HistoryState|null|undefined;pushState(data:unknown,title:string,url?:string|URL|null):void;replaceState(data:unknown,title:string,url?:string|URL|null):void};
  addEventListener(type:'popstate',listener:()=>void):void;
  removeEventListener(type:'popstate',listener:()=>void):void;
}
export interface WorkbenchRouter {
  read:()=>WorkbenchRoute;
  assetURL:(id?:string|null,variant?:string)=>URL;
  viewURL:(mode:string)=>URL;
  directoryURL:(filters:WorkbenchFilterInput)=>URL;
  categoryURL:(id:string)=>URL;
  setAsset:(id?:string|null,historyMode?:HistoryMode,variant?:string)=>boolean;
  setVariant:(id:string,historyMode?:HistoryMode)=>boolean;
  setView:(mode:string,historyMode?:HistoryMode)=>boolean;
  setDirectory:(filters:WorkbenchFilterInput,historyMode?:HistoryMode)=>boolean;
  subscribe:(listener:(route:WorkbenchRoute)=>void)=>()=>void;
}
export function createWorkbenchRouter(host:RouterHost=window):WorkbenchRouter {
  if(!host?.location||!host?.history)throw new TypeError('路由需要 location 与 history');
  const read=():WorkbenchRoute=>{
    const url=new URL(host.location.href);
    const view=url.searchParams.get('view');
    return {
      asset:url.searchParams.get('asset'),
      variant:url.searchParams.get('variant')||'original',
      view:view==='settings'||view==='start'?view:'library',
      filters:readDirectoryFilters(url.searchParams)
    };
  };
  const assetURL=(id?:string|null,variant='original'):URL=>{
    const url=new URL(host.location.href);
    if(url.searchParams.get('view')==='operations')url.searchParams.delete('view');
    if(id)url.searchParams.set('asset',id);
    else url.searchParams.delete('asset');
    if(id&&variant&&variant!=='original')url.searchParams.set('variant',variant);
    else url.searchParams.delete('variant');
    url.hash='';
    return url;
  };
  const variantURL=(id?:string|null):URL=>{
    const url=new URL(host.location.href);
    if(id&&id!=='original')url.searchParams.set('variant',id);
    else url.searchParams.delete('variant');
    return url;
  };
  const viewURL=(mode:string):URL=>{
    const url=new URL(host.location.href);
    if(mode==='settings'||mode==='start')url.searchParams.set('view',mode);
    else url.searchParams.delete('view');
    return url;
  };
  const directoryURL=(filters:WorkbenchFilterInput):URL=>writeDirectoryFilters(new URL(host.location.href),filters);
  // 分享分类只带站点路径和分类。当前项目、指南、收藏、查询及私有筛选留在原页。
  function categoryURL(id:string):URL {
    const url=new URL(host.location.href);
    url.search='';
    url.hash='';
    return writeDirectoryFilters(url,{category:id});
  }
  function navigate(url:URL,historyMode:HistoryMode,state:HistoryState):boolean {
    if(!historyMode)return false;
    if(historyMode!=='push'&&historyMode!=='replace')throw new RangeError('不支持的历史记录操作');
    if(url.href===host.location.href)return false;
    const entry={...host.history.state,...state};
    // 与 `host.history[historyMode+'State'](...)` 等价，只是拆成两个字段以便类型收窄。
    if(historyMode==='push')host.history.pushState(entry,'',url);else host.history.replaceState(entry,'',url);
    return true;
  }
  function setAsset(id?:string|null,historyMode:HistoryMode=null,variant='original'):boolean {
    const url=assetURL(id,variant);
    // 初始化的 replace 保留指南深链接，用户选项目时一步回到工作台。
    if(historyMode==='push'&&url.searchParams.get('view')==='start'){
      url.searchParams.delete('view');
      return navigate(url,historyMode,{asset:id,variant,view:'library'});
    }
    return navigate(url,historyMode,{asset:id,variant});
  }
  function setVariant(id:string,historyMode:HistoryMode=null):boolean {
    return navigate(variantURL(id),historyMode,{variant:id});
  }
  function setView(mode:string,historyMode:HistoryMode=null):boolean {
    if(!['settings','library','start'].includes(mode))throw new RangeError('未知视图');
    return navigate(viewURL(mode),historyMode,{view:mode});
  }
  /** 目录筛选默认使用 replaceState，避免每次输入/筛选都产生历史条目；选中资产仍由 setAsset 推送。 */
  function setDirectory(filters:WorkbenchFilterInput,historyMode:HistoryMode='replace'):boolean {
    return navigate(directoryURL(filters),historyMode,{filters:normalizeDirectoryFilters(filters)});
  }
  function subscribe(listener:(route:WorkbenchRoute)=>void):()=>void {
    if(typeof listener!=='function')throw new TypeError('路由监听器必须是函数');
    const handle=()=>listener(read());
    host.addEventListener('popstate',handle);
    return ()=>host.removeEventListener('popstate',handle);
  }
  return {read,assetURL,viewURL,directoryURL,categoryURL,setAsset,setVariant,setView,setDirectory,subscribe};
}
