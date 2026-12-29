import {loadSearchPanel,loadProjectDialog,loadParameterDock,preloadPanel} from '../panelModules.js';
import type {Asset,Labels,PreviewMode,Choose,Action,CopyText,Notify} from '../workbench-types.js';
import {useState} from 'react';
import {tabKeys} from './PanelLoader.jsx';
import {AIQuickCopy} from './AIQuickCopy.jsx';
import {ViewportSwitcher} from './ViewportSwitcher.jsx';
export {ViewportSwitcher}; // 兼容工作台组件展厅既有导入路径
import {Icon,WorkbenchSelect} from './WorkbenchSelect.jsx';
import {githubSourceLink} from '../core/github-source-link.js';
export function PreviewToolbar({asset,effectiveAsset=asset,missingAssetId,loading,error,searchStatus,labels,previewMode,customWidth,onChangePreview,onCustomWidth,stageElement,versionId='original',onChangeVersion,privateViewId,onPrivateView,liked,onFavorite,codeOpen,onCodeChange,
  onInfo,onMenu,menuOpen,onSearch,searchOpen=false,searchVisible=searchOpen,onParameters,parametersOpen=false,onCopyText,notify,detailReady=true}:{
 asset:Asset|null;effectiveAsset?:Asset|null|undefined;missingAssetId:string|null;loading?:boolean;error?:string|null;searchStatus?:string;labels:Labels;previewMode:PreviewMode;customWidth:number;
 onChangePreview:Choose;onCustomWidth:(width:number)=>void;stageElement:HTMLElement;versionId?:string;onChangeVersion:Choose;
 privateViewId:string;onPrivateView:Choose;liked:boolean;onFavorite:Action;onInfo:Action;onMenu:Action;menuOpen:boolean;
 codeOpen:boolean;onCodeChange:(open:boolean)=>void;
 onSearch:Action;searchOpen?:boolean;searchVisible?:boolean;onParameters?:Action|undefined;parametersOpen?:boolean;onCopyText:CopyText;notify:Notify;detailReady?:boolean
}){
  // 每次点击收藏都换一个 key，让心形图标重新挂载并播放一次轻跳；切换项目不会改变它。
  const [favoritePulse,setFavoritePulse]=useState(0);
  const kind=asset?(labels[asset.type]||asset.type)+' · '+
    (asset.privateSnapshot?'本地源码档案':asset.source==='local'?'本站 Demo':asset.siteUrl?'在线站点':'外部资源'):'项目目录';
  const title=asset?asset.title:loading?'正在加载项目目录…':error?'目录加载失败':
    missingAssetId!=null?'未找到项目':searchStatus||'没有匹配的项目';
  const subtitle=asset?(asset.subtitle||asset.description):loading?'':error||
    (missingAssetId!=null?'请检查项目链接，或从目录重新选择。':searchStatus?'':'清除筛选条件以继续浏览。');
  const openUrl=effectiveAsset&&(effectiveAsset.source==='local'?
    new URL(effectiveAsset.preview!,document.baseURI).href:effectiveAsset.siteUrl||effectiveAsset.url||effectiveAsset.originRepo);
  // 本地 Demo 也可能登记来源站点，但工具栏实际打开的是当前版本的独立预览。
  const openLabel=effectiveAsset?.source==='external'&&effectiveAsset.siteUrl?'在原站查看':'单独打开';
  const sourceUrl=githubSourceLink(effectiveAsset);
  const versions=Array.isArray(asset?.versions)?asset.versions:[];
  const versionOptions=[{value:'original',label:'V1 · 原版'},...versions.map((v,i)=>({value:v.id,label:'V'+(i+2)+' · '+v.label}))];
  return <>
    <div className="topbar-project">
      <button id="menu-toggle" className="menu-toggle" type="button"
        aria-label={menuOpen?'关闭项目目录':'打开项目目录'} aria-expanded={menuOpen}
        aria-controls="library-rail" onClick={onMenu}><Icon name="menu"/></button>
      <div className="project-identity">
        <span className="topbar-kind" id="preview-kind">{asset||loading||error?kind:'选择项目'}</span>
        <h1 id="preview-title" tabIndex={-1}>{title}</h1>
        <span className="topbar-subtitle" id="preview-subtitle">{subtitle}</span>
      </div>
      <div className="preview-tabs" role="tablist" aria-label="项目视图" onKeyDown={tabKeys}>
        <button type="button" role="tab" id="preview-tab" aria-controls="preview-stage"
          aria-selected={!codeOpen} tabIndex={codeOpen?-1:0} onClick={()=>onCodeChange(false)}>预览</button>
        <button type="button" role="tab" id="code-tab" aria-controls="preview-source" disabled={!asset}
          aria-selected={codeOpen} tabIndex={codeOpen?0:-1} onClick={()=>onCodeChange(true)}>源码</button>
      </div>
    </div>
    <div className="topbar-tools">
      <ViewportSwitcher mode={previewMode} customWidth={customWidth} onChange={onChangePreview}
        onCustomWidth={onCustomWidth} stageElement={stageElement} visible={!codeOpen&&asset?.source==='local'}/>
      {!!asset?.privateViews?.length&&<WorkbenchSelect id="private-view" label="选择资产预览" value={privateViewId||'archive'} onChange={onPrivateView} options={[{value:'archive',label:'历史与源码'},...asset.privateViews.map(v=>({value:v.id,label:v.label||v.id}))]} icon="layers" className="select-field--version"/>}
      {versions.length>0&&<WorkbenchSelect id="asset-version" label="切换设计版本" value={versionId}
        onChange={onChangeVersion} options={versionOptions} icon="layers" className="select-field--version"/>}
      <button id="preview-search" className="topbar-search-action" type="button"
        aria-label="打开全局搜索" title="搜索项目 · Ctrl/⌘ K"
        aria-controls="compact-search-dialog" aria-haspopup="dialog" aria-expanded={searchOpen}
        data-search-visible={searchVisible?'true':'false'}
        onPointerEnter={()=>preloadPanel(loadSearchPanel)} onFocus={()=>preloadPanel(loadSearchPanel)} onClick={onSearch}><Icon name="search"/><span className="topbar-search-copy" aria-hidden="true">搜索</span></button>
      {onParameters&&<button type="button" id="preview-parameters" className="square-action parameter-toolbar-action" aria-label="实时参数" title="实时参数" aria-controls="parameter-dock" aria-expanded={parametersOpen} onPointerEnter={()=>preloadPanel(loadParameterDock)} onFocus={()=>preloadPanel(loadParameterDock)} onClick={onParameters}><Icon name="sliders-horizontal"/></button>}
      <span className="topbar-separator" aria-hidden="true"/>
      <div className="topbar-actions">
        {onCopyText&&effectiveAsset&&!effectiveAsset.privateSnapshot&&<AIQuickCopy key={effectiveAsset.id+":"+effectiveAsset.preview+":"+versionId} asset={effectiveAsset} version={versionId} onCopyText={onCopyText} notify={notify} detailReady={detailReady}/>}
        <button type="button" id="preview-info" className="info-action" aria-label="项目说明 / 源码" aria-haspopup="dialog"
          aria-controls="project-dialog" disabled={!asset} onPointerEnter={()=>preloadPanel(loadProjectDialog)} onFocus={()=>preloadPanel(loadProjectDialog)} onClick={onInfo}>
          <Icon name="book-open"/><span>项目说明 / 源码</span>
        </button>
        <button type="button" id="preview-favorite" className="square-action"
          aria-label={(liked?'取消收藏 ':'收藏 ')+(asset?.title||'当前项目')}
          aria-pressed={liked} disabled={!asset}
          onClick={()=>{onFavorite();setFavoritePulse(count=>count+1);}}>
          <Icon key={favoritePulse} name="heart" className={favoritePulse?'ui-icon is-pulsing':'ui-icon'}/>
        </button>
        <a id="preview-github" className="square-action" href={sourceUrl||undefined}
          target="_blank" rel="noopener noreferrer" hidden={!sourceUrl}
          aria-label={asset?.source==='local'?'在 GitHub 查看本仓库源码':'打开原始 GitHub 项目'}
          title={asset?.source==='local'?'在 GitHub 查看源码':'打开原始 GitHub 项目'}>
          <Icon name="github"/>
        </a>
        <a id="preview-open" className="open-action" href={openUrl||'https://github.com/weepwood/UI-Vault'}
          target="_blank" rel="noopener noreferrer" hidden={!openUrl}
          aria-label={openLabel+' '+(asset?.title||'项目')}
          title={openLabel}>
          <Icon name="external-link"/><span>{openLabel}</span>
        </a>
      </div>
    </div>
  </>;
}
