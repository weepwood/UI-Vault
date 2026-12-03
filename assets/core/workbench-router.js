/**
 * 工作台 URL 单一职责：项目深链接、设置视图和浏览器历史。
 * 不操作 DOM，也不改变 iframe；路由状态变化由 app.js 决定如何呈现。
 */
export function createWorkbenchRouter(host=window){
  if(!host?.location||!host?.history)throw new TypeError('路由需要 location 与 history');
  const read=()=>{
    const url=new URL(host.location.href);
    return {asset:url.searchParams.get('asset'),variant:url.searchParams.get('variant')||'original',view:url.searchParams.get('view')==='settings'?'settings':'library'};
  };
  const assetURL=(id,variant='original')=>{
    const url=new URL(host.location.href);
    if(url.searchParams.get('view')==='operations')url.searchParams.delete('view');
    if(id)url.searchParams.set('asset',id);
    else url.searchParams.delete('asset');
    if(id&&variant&&variant!=='original')url.searchParams.set('variant',variant);
    else url.searchParams.delete('variant');
    url.hash='';
    return url;
  };
  const variantURL=id=>{
    const url=new URL(host.location.href);
    if(id&&id!=='original')url.searchParams.set('variant',id);
    else url.searchParams.delete('variant');
    return url;
  };
  const viewURL=mode=>{
    const url=new URL(host.location.href);
    if(mode==='settings')url.searchParams.set('view',mode);
    else url.searchParams.delete('view');
    return url;
  };
  function navigate(url,historyMode,state){
    if(!historyMode)return false;
    if(historyMode!=='push'&&historyMode!=='replace')throw new RangeError('不支持的历史记录操作');
    if(url.href===host.location.href)return false;
    host.history[historyMode+'State']({...host.history.state,...state},'',url);
    return true;
  }
  function setAsset(id,historyMode=null,variant='original'){
    return navigate(assetURL(id,variant),historyMode,{asset:id,variant});
  }
  function setVariant(id,historyMode=null){
    return navigate(variantURL(id),historyMode,{variant:id});
  }
  function setView(mode,historyMode=null){
    if(!['settings','library'].includes(mode))throw new RangeError('未知视图');
    return navigate(viewURL(mode),historyMode,{view:mode});
  }
  function subscribe(listener){
    if(typeof listener!=='function')throw new TypeError('路由监听器必须是函数');
    const handle=()=>listener(read());
    host.addEventListener('popstate',handle);
    return ()=>host.removeEventListener('popstate',handle);
  }
  return {read,assetURL,viewURL,setAsset,setVariant,setView,subscribe};
}
