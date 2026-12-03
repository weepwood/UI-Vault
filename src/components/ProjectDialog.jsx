import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {projectInfoMarkup} from '../../assets/core/workbench.js';
import {resolveAsset} from '../../assets/core/render.js';
import {Icon,WorkbenchSelect} from './WorkbenchSelect.jsx';
import {getSourceFiles,downloadSourceText} from '../../assets/core/source-files.js';
import {getRepositoryArchiveUrl,getStandaloneBundlePath,getFoundationProjectPath} from '../../assets/core/project-delivery.js';
import {assetReuseManifest} from '../../assets/core/reuse-manifest.js';
import {ProjectHealthPanel} from './ProjectHealthPanel.jsx';
import {DesignGuide} from './DesignGuide.jsx';
import {SourceCode} from './SourceCode.jsx';
import {RegistryBrowser} from './RegistryBrowser.jsx';
import {KnowledgeRecord} from './KnowledgeRecord.jsx';
import {DemoParameterPanel} from './DemoParameterPanel.jsx';
import {parameterSchemaFor} from '../../assets/core/demo-parameters.js';

function sourceLink(asset,file){
  if(!asset)return 'https://github.com/weepwood/UI-Vault';
  if(asset.source==='local'&&(file?.path||asset.code)){
    return 'https://github.com/weepwood/UI-Vault/blob/main/'+(file?.path||asset.code).split('/').map(encodeURIComponent).join('/');
  }
  return asset.sourceUrl||asset.url||asset.originRepo||'https://github.com/weepwood/UI-Vault';
}

function safeStrings(value){
  return Array.isArray(value)?value.filter(item=>typeof item==='string').slice(0,12):[];
}

// 原生 dialog 的默认高度随隐藏 pane 的内容变化；打开时锁定实际高度，避免标签切换导致整个弹窗跳动。
// 命令式修改传进来的 dialog 节点写在这里：节点是按引用修改的 DOM，而不是要改写的 props 值。
function lockDialogHeight(root){
  const height=root.getBoundingClientRect().height;
  if(height<=0)return;
  root.style.height=Math.ceil(height)+'px';
  root.dataset.stableHeight='true';
}

const TAB_MOTION_DURATION={pointer:280,touch:420,keyboard:200};
const TAB_MOTION_EASE='cubic-bezier(.32,.72,0,1)';
const TAB_MOTION_QUERY='(prefers-reduced-motion: reduce)';
function canMoveTabIndicator(){
  return !matchMedia(TAB_MOTION_QUERY).matches&&!matchMedia('(forced-colors: active)').matches&&
    document.documentElement.dataset.motion!=='reduced';
}

function useDialogTabIndicator(tab,open,assetId){
  const tabList=useRef(null),indicator=useRef(null),pending=useRef(null),active=useRef(null);

  useLayoutEffect(()=>{
    const list=tabList.current,marker=indicator.current;
    const request=pending.current;
    pending.current=null;
    active.current?.cancel();
    active.current=null;
    if(!list||!marker)return;
    delete list.dataset.indicatorMoving;
    if(!open||!request||request.tab!==tab||request.assetId!==assetId||
      typeof marker.animate!=='function'||!canMoveTabIndicator())return;
    const target=list.querySelector('[role="tab"][aria-selected="true"]')?.getBoundingClientRect();
    if(!target?.width)return;
    const origin=marker.getBoundingClientRect();
    const from=request.rect;
    // 静止时保留原按钮边框；移动时只画一条线。交接前后使用同一组边框坐标。
    const transform=box=>`translate(${box.left-origin.left}px,${box.bottom-origin.bottom}px) scaleX(${box.width})`;
    const animation=marker.animate([
      {transform:transform(from)},
      {transform:transform(target)}
    ],{duration:TAB_MOTION_DURATION[request.input],easing:TAB_MOTION_EASE,fill:'both'});
    active.current=animation;
    list.dataset.indicatorMoving='true';
    animation.onfinish=()=>{
      if(active.current!==animation)return;
      delete list.dataset.indicatorMoving;
      active.current=null;
      animation.cancel();
    };
  },[tab,open,assetId]);

  useEffect(()=>{
    if(!open)return;
    const list=tabList.current;
    if(!list)return;
    const settle=()=>{
      pending.current=null;
      active.current?.cancel();
      active.current=null;
      delete list.dataset.indicatorMoving;
    };
    const media=[matchMedia(TAB_MOTION_QUERY),matchMedia('(forced-colors: active)')];
    const onPreferenceChange=()=>{if(!canMoveTabIndicator())settle();};
    const observer=new MutationObserver(onPreferenceChange);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
    for(const query of media)query.addEventListener?.('change',onPreferenceChange);
    window.addEventListener('resize',settle);
    return ()=>{
      settle();
      observer.disconnect();
      for(const query of media)query.removeEventListener?.('change',onPreferenceChange);
      window.removeEventListener('resize',settle);
    };
  },[open]);

  function prepare(next,input){
    const list=tabList.current;
    if(!list||next===tab||!canMoveTabIndicator())return;
    const visibleIndicator=active.current?indicator.current:list.querySelector('[role="tab"][aria-selected="true"]');
    const rect=visibleIndicator?.getBoundingClientRect();
    if(rect?.width)pending.current={tab:next,assetId,input,rect};
  }
  return {tabList,indicator,prepare};
}

function PageInfoPanel({info,asset}){
  if(!info)return <div className="page-info-empty"><strong>{asset?.title||'当前页面'}</strong><p>此页面暂未提供额外的组件说明。可在预览中查看交互与视觉效果。</p></div>;
  const pattern=info.pattern&&typeof info.pattern==='object'?info.pattern:{};
  const summary=pattern.summary||info.summary;
  const facts=[['类别',pattern.category],['平台',pattern.platform],['密度',pattern.density],['布局',pattern.layout],['设计体系',pattern.status]].filter(([,value])=>typeof value==='string'&&value.trim());
  const lists=[['视觉特征',pattern.characteristics],['交互方式',pattern.interactions],['适用场景',pattern.suitableFor],['设计注意',pattern.cautions]]
    .map(([title,items])=>[title,safeStrings(items)]).filter(([,items])=>items.length);
  const sections=Array.isArray(info.sections)?info.sections.slice(0,10):[];
  const sources=Array.isArray(pattern.sources)?pattern.sources:info.links||[];
  const palette=Array.isArray(info.palette)?info.palette.filter(color=>typeof color==='string'&&/^#[\da-f]{3,8}$/i.test(color)).slice(0,10):[];
  return <div className="page-info-content">
    <div className="page-info-intro"><span className="page-info-eyebrow">页面信息</span><h3>{pattern.name||asset?.title||'组件说明'}</h3>{summary&&<p>{summary}</p>}</div>
    {!!facts.length&&<dl className="page-info-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    {!!lists.length&&<div className="page-info-groups">{lists.map(([title,items])=><section className="page-info-group" key={title}><h4>{title}</h4><ul>{items.map((item,index)=><li key={index}>{item}</li>)}</ul></section>)}</div>}
    {!!sections.length&&<div className="page-info-groups">{sections.map((section,index)=><section className="page-info-group" key={index}><h4>{section.title||'补充说明'}</h4>{safeStrings(section.paragraphs).map((item,i)=><p key={'p'+i}>{item}</p>)}{safeStrings(section.items).length>0&&<ul>{safeStrings(section.items).map((item,i)=><li key={i}>{item}</li>)}</ul>}{typeof section.code==='string'&&<pre><code>{section.code}</code></pre>}</section>)}</div>}
    {!!palette.length&&<section className="page-info-palette"><h4>常用颜色</h4><div>{palette.map(color=><span key={color} title={color}><i style={{backgroundColor:color}}/>{color}</span>)}</div></section>}
    {!!sources.length&&<section className="page-info-sources"><h4>相关链接</h4><div>{sources.slice(0,8).map((link,index)=>{
      const href=typeof link==='string'?link:link?.url;
      const label=typeof link==='string'?link:link?.label||link?.kind||href;
      if(typeof href!=='string'||!/^https:\/\//i.test(href))return null;
      return <a key={index} href={href} target="_blank" rel="noopener noreferrer">{label}</a>;
    })}</div></section>}
    {safeStrings(info.notices).map((notice,index)=><p className="page-info-notice" key={index}>{notice}</p>)}
  </div>;
}
/**
 * ProjectDialog 的标签页、异步源码、焦点、Escape 和复制逻辑全由 React 管理。
 * 保留 <dialog id="project-dialog"> 原生顶层语义，状态切换不触碰 iframe。
 */
export function ProjectDialog({root,asset,versionId="original",labels,project=null,projectAssetCount=0,projectHealthSnapshot=null,open,onOpenChange,onCopySource,onCopyLink,onCopyText,notify,onEditParameters,onRelatedAsset}){
  const [tab,setTab]=useState('overview');
  const [filePath,setFilePath]=useState('');
  const [wrapSource,setWrapSource]=useState(false);
  const [highlightSource,setHighlightSource]=useState(false);
  const [registryOpen,setRegistryOpen]=useState(false);
  const [sourceToolsOpen,setSourceToolsOpen]=useState(false);
  const [knowledgeOpen,setKnowledgeOpen]=useState(false);
  const knowledgeDisclosure=useRef(null);
  const routeFocusToKnowledge=useRef(false);
  useLayoutEffect(()=>{
    if(!open){routeFocusToKnowledge.current=false;return;}
    if(tab!=='page-info'||!knowledgeOpen||!routeFocusToKnowledge.current)return;
    routeFocusToKnowledge.current=false;
    knowledgeDisclosure.current?.focus();
  },[open,tab,knowledgeOpen]);
  // 只保存“真正取回（或失败）的源码”；加载占位与未打开时的提示由下面的 source 在渲染期派生。
  const [loadedSource,setSource]=useState({id:null,path:null,text:'',status:'',ready:false});
  const [pageInfo,setPageInfo]=useState({id:null,info:null});
  const assetId=asset?.id,assetSource=asset?.source,assetPreview=asset?.preview;
  const {tabList,indicator,prepare:prepareTabIndicator}=useDialogTabIndicator(tab,open,assetId);
  const files=getSourceFiles(asset);
  const selectedFile=files.find(file=>file.path===filePath)||files[0];
  // 源码面板的显示状态按“资产 + 文件”派生：已取回的同一文件一直复用（来回切换标签不闪加载态、
  // 也不重复请求）；本次打开源码标签但尚未取回时显示加载占位；其余情况显示对应来源的提示占位。
  const sourceIntended=Boolean(assetId)&&assetSource==='local'&&Boolean(selectedFile)&&open&&tab==='source';
  const sourceFetched=loadedSource.id===assetId&&loadedSource.path===selectedFile?.path;
  // 外部项目与未登记文件各有专门的说明文案：这两类不会发起请求，文案必须由来源决定，不能退回通用提示。
  const sourcePlaceholder=assetId&&assetSource!=='local'
    ?{id:assetId,path:null,text:'此项目的源代码保存在原始仓库中，请通过 GitHub 源码链接查看。',status:'外部项目 · 不复制第三方源代码',ready:false}
    :assetId&&!selectedFile
      ?{id:assetId,path:null,text:asset?.privateSnapshot?'真实历史源码在主预览区的「历史与源码」中。':'此多文件项目尚未登记可直接查看的源码文件，请在 GitHub 查看完整实现。',status:'尚未登记可下载文件',ready:false}
      :{id:null,path:null,text:'选择“源代码”查看项目实现。',status:'选择源码标签后加载',ready:false};
  const source=sourceFetched?loadedSource:sourceIntended
    ?{id:assetId,path:selectedFile.path,text:'正在加载本地源码…',status:'正在读取 '+selectedFile.name,ready:false}
    :sourcePlaceholder;
  const savedFocus=useRef(null);
  const sourceTab=useRef(null);
  const lastTabPointer=useRef('pointer');
  // 切换资产必须同步丢弃上一次的标签页、源码与页面信息：若改成渲染期派生，
  // 再次打开同一资产时会命中旧内容而不再重新请求源码（现有测试也锁定了这个 effect 形态）。
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(()=>{setTab('overview');setRegistryOpen(false);setKnowledgeOpen(false);setSourceToolsOpen(false);setFilePath('');setSource({id:null,path:null,text:'',status:'',ready:false});setPageInfo({id:null,info:null});},[assetId,assetPreview]);
  useEffect(()=>{
    if(!root)return;
    if(open&&assetId){
      savedFocus.current=document.activeElement;
      if(!root.open){
        root.showModal();
        lockDialogHeight(root);
      }
    }else if(root.open)root.close();
  },[root,open,assetId]);
  useEffect(()=>{
    if(!root)return;
    const close=()=>{
      root.style.removeProperty('height');
      delete root.dataset.stableHeight;
      onOpenChange(false);
      const target=savedFocus.current;
      if(target?.isConnected&&!target.disabled&&!target.closest?.('[inert]'))target.focus?.({preventScroll:true});
      savedFocus.current=null;
    };
    const outer=event=>{
      if(event.target!==root)return;
      const rect=root.getBoundingClientRect();
      if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)
        onOpenChange(false);
    };
    root.addEventListener('close',close);
    root.addEventListener('click',outer);
    return ()=>{root.removeEventListener('close',close);root.removeEventListener('click',outer);};
  },[root,onOpenChange]);
  useEffect(()=>{
    if(!open||tab!=='source'||!asset)return;
    // 外部项目与尚未登记文件的 Demo 都不发请求；这两种情况的占位文案由上面的 source 派生，
    // 因此不需要在 effect 里同步写一次状态。
    if(asset.source!=='local'){
      return;
    }
    if(!selectedFile){
      return;
    }
    const path=selectedFile.path;
    // 仅在文件发生变化或尚未成功加载时请求。来回切换说明与源码时复用已显示内容，避免先闪出加载态。
    if(source.id===asset.id&&source.path===path&&source.ready)return;
    const controller=new AbortController();
    fetch(resolveAsset(path),{cache:'no-cache',signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw Error('HTTP '+response.status);
        return response.text();
      })
      .then(code=>{
        if(!controller.signal.aborted)setSource({id:asset.id,path,text:code,status:selectedFile.language+' · '+code.split('\n').length+' 行',ready:true});
      })
      .catch(error=>{
        if(controller.signal.aborted)return;
        console.warn('UI-Vault 源码加载失败:',error);
        setSource({id:asset.id,path,text:'无法加载此源码文件，请通过 GitHub 查看。',status:'源码加载失败',ready:false});
      });
    return ()=>controller.abort();
    // source 的 id/path/ready 只用于判断“同一资产的同一文件是否已加载完成”，
    // 把它们写进依赖会让本 effect 自己写入的结果再次把它唤醒（重复请求同一文件），
    // 所以这里故意只依赖请求键：资产、标签页与文件路径。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[asset?.id,open,tab,selectedFile?.path]);
  useEffect(()=>{
    if(!assetId||assetSource!=='local')return;
    const receive=event=>{
      const frame=document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
      if(!frame||event.source!==frame.contentWindow||event.data?.type!=='ui-vault:page-info')return;
      try{
        const expected=new URL(resolveAsset(assetPreview),document.baseURI).pathname;
        if(event.data.path!==expected)return;
      }catch{return;}
      if(event.data.info&&typeof event.data.info==='object')setPageInfo({id:assetId,info:event.data.info});
    };
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[assetId,assetPreview,assetSource]);
  useEffect(()=>{
    if(!open||tab!=='page-info'||!assetId||assetSource!=='local')return;
    const frame=document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
    frame?.contentWindow?.postMessage({type:'ui-vault:request-page-info'},'*');
  },[open,tab,assetId,assetSource]);
  if(!root)return null;
  function infoClick(event){
    const copy=event.target.closest('[data-copy]');
    if(copy){onCopySource(copy.dataset.copy);return;}
    if(event.target.closest('[data-copy-link]'))onCopyLink();
  }
  function activateTab(next,input){
    prepareTabIndicator(next,input);
    setTab(next);
  }
  function tabInput(event,fallback='pointer'){
    const {pointerType,detail}=event.nativeEvent;
    return detail===0?'keyboard':pointerType==='touch'?'touch':pointerType?'pointer':fallback;
  }
  function clickTab(event){
    activateTab(event.currentTarget.dataset.infoTab,tabInput(event,lastTabPointer.current));
  }
  function tabKeys(event){
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    const tabs=asset?.designGuidePath?['overview','source','page-info','design-guide']:['overview','source','page-info'];
    const index=tabs.indexOf(tab);
    const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
    activateTab(next,'keyboard');
    document.getElementById('tab-'+next)?.focus();
  }
  const registryAvailable=['ui-foundation-kit','workbench-components'].includes(asset?.id);
  const registryActive=registryOpen&&registryAvailable;
  const kind=asset?(labels[asset.type]||asset.type)+' · '+
    (asset.privateSnapshot?'本地源码档案':asset.source==='local'?'本地 Demo':asset.siteUrl?'在线预览':'外部项目'):'项目资料';
  const isCurrent=source.id===asset?.id&&source.path===selectedFile?.path;
  // 独立交付文件通过静态白名单生成；外部仓库由 GitHub 提供整仓快照。
  const standaloneBundle=getStandaloneBundlePath(asset);
  const foundationProject=getFoundationProjectPath(asset);
  const repositoryArchive=getRepositoryArchiveUrl(asset);
  function downloadReuseManifest(){
    if(!asset)return;
    try{downloadSourceText(JSON.stringify(assetReuseManifest(asset),null,2)+'\n',asset.id+'-reuse.json');notify('复用清单已下载');}
    catch{notify('复用清单下载失败');}
  }
  function downloadCurrent(){
    if(!isCurrent||!source.ready||!selectedFile)return;
    try{const name=downloadSourceText(source.text,selectedFile.name);notify('已下载 '+name);}
    catch{notify('下载失败，请通过 GitHub 查看并保存文件');}
  }
  return createPortal(<div className="dialog-shell">
    <header className="dialog-header">
      <div className="dialog-heading">
        <span className="dialog-kind" id="dialog-kind">{kind}</span>
        <h2 id="dialog-title">{asset?.title||'项目说明与源码'}</h2>
      </div>
      <button type="button" id="dialog-close" className="dialog-close" aria-label="关闭项目说明"
        onClick={()=>onOpenChange(false)}><Icon name="x"/></button>
    </header>
    <div className="dialog-tabs" ref={tabList} role="tablist" aria-label="项目资料类型" onKeyDown={tabKeys}
      onPointerDownCapture={event=>{lastTabPointer.current=event.pointerType==='touch'?'touch':'pointer';}}>
      <button id="tab-overview" type="button" role="tab" data-info-tab="overview"
        aria-selected={String(tab==='overview')} aria-controls="dialog-overview"
        tabIndex={tab==='overview'?0:-1} onClick={clickTab}>
        <Icon name="book-open"/><span>项目说明</span>
      </button>
      <button id="tab-source" type="button" role="tab" data-info-tab="source"
        aria-selected={String(tab==='source')} aria-controls="dialog-source"
        tabIndex={tab==='source'?0:-1} ref={sourceTab} onClick={clickTab}>
        <Icon name="code-xml"/><span>源代码</span>
      </button>
      <button id="tab-page-info" type="button" role="tab" data-info-tab="page-info"
        aria-selected={String(tab==='page-info')} aria-controls="dialog-page-info"
        tabIndex={tab==='page-info'?0:-1} onClick={clickTab}>
        <Icon name="info"/><span>页面信息</span>
      </button>
      {asset?.designGuidePath&&<button id="tab-design-guide" type="button" role="tab" data-info-tab="design-guide"
        aria-selected={String(tab==='design-guide')} aria-controls="dialog-design-guide"
        tabIndex={tab==='design-guide'?0:-1} onClick={clickTab}>
        <Icon name="file-text"/><span>Design.md</span>
      </button>}
      <span className="dialog-tab-indicator" ref={indicator} aria-hidden="true"/>
    </div>
    <section id="dialog-overview" className="dialog-pane" role="tabpanel"
      aria-labelledby="tab-overview" tabIndex={0} hidden={tab!=='overview'}>
      {asset&&!asset.privateSnapshot&&<div className="knowledge-entry knowledge-entry--shortcut">
        <button type="button" aria-controls="project-knowledge-entry" onClick={event=>{
          routeFocusToKnowledge.current=true;
          setKnowledgeOpen(true);
          activateTab('page-info',tabInput(event));
        }}>复用与 AI 接入</button>
        <span>查看许可声明、交付方式与当前版本的 AI 接入清单</span>
      </div>}
      <div id="project-info" className="project-info" onClick={infoClick}
        dangerouslySetInnerHTML={{__html:asset?projectInfoMarkup(asset,labels):''}}/>
      {asset?.relatedAssets?.length>0&&<section className="project-info"><h3>同类设计研究</h3><p>参考候选，不表示实现等价或已通过复用验证。</p><div className="project-links">{asset.relatedAssets.map(r=><button key={r.id} type="button" onClick={()=>onRelatedAsset?.(r.id)}>{r.title} · {r.relationship}</button>)}</div></section>}
    </section>
    <section id="dialog-source" className={'dialog-pane dialog-source-pane'+(registryActive?' registry-source-pane':'')} role="tabpanel"
      aria-labelledby="tab-source" tabIndex={0} hidden={tab!=='source'}>
      {!registryActive&&<button type="button" className="source-compact-toggle" aria-expanded={sourceToolsOpen} aria-controls="source-delivery-tools" onClick={()=>setSourceToolsOpen(value=>!value)}>{sourceToolsOpen?'收起交付工具':'交付与阅读工具'}<Icon name="chevron-down"/></button>}
      <div id="source-delivery-tools" className="source-delivery-tools" data-expanded={sourceToolsOpen||registryActive}>
      <div className="source-actions" hidden={registryActive}>
        <div className="source-file-controls">
          {files.length>1
            ?<WorkbenchSelect id="source-file-select" label="选择源码文件" icon="file-code"
              value={selectedFile?.path||''} onChange={setFilePath}
              options={files.map(file=>({value:file.path,label:file.label}))}/>
            :selectedFile?<span className="source-file-label">{selectedFile.name}</span>:null}
          <span id="source-status" role="status">{isCurrent?source.status:'选择源码标签后加载'}</span>
        </div>
        <div className="source-buttons" role="group" aria-label="当前资源交付操作">
          <button type="button" id="source-copy" disabled={!isCurrent||!source.ready}
            onClick={()=>onCopyText(source.text,'项目源码已复制')}>
            <Icon name="copy"/><span>复制源码</span>
          </button>
          <button type="button" id="source-download" disabled={!isCurrent||!source.ready}
            onClick={downloadCurrent}>
            <Icon name="download"/><span>下载文件</span>
          </button>
          {standaloneBundle&&<a id="source-bundle" href={resolveAsset(standaloneBundle)}
            download={asset.id+'.zip'} className="source-standalone-action" title="仅包含该 Demo 已审核的独立文件">
            <Icon name="download"/><span>下载独立演示 ZIP</span>
          </a>}
          {foundationProject&&<a id="source-foundation-project" href={resolveAsset(foundationProject)} download="ui-foundation-kit-project.zip" className="source-standalone-action" title="含 Token、CSS、构建脚本、框架适配器和许可；不含 node_modules"><Icon name="download"/><span>下载 Foundation 源码工程</span></a>}
          {repositoryArchive&&<a id="source-repo-archive" href={repositoryArchive}
            target="_blank" rel="noopener noreferrer"
            title="GitHub 仓库快照；若当前资源属于仓库子目录，压缩包将包含完整仓库">
            <Icon name="download"/><span>下载完整仓库 ZIP</span>
          </a>}
          <a id="source-repo" hidden={asset?.privateSnapshot} className="source-upstream-action" href={sourceLink(asset,selectedFile)} target="_blank" rel="noopener noreferrer">
            <Icon name="external-link"/><span>GitHub 源码</span>
          </a>
        </div>
      </div>
      <p className="source-delivery-note" role="note" hidden={registryActive}>
        {asset?.privateSnapshot?'历史源码、版本哈希及变更证据位于主预览区。没有独立交付包。':foundationProject?'Foundation 源码工程包含可离线构建的 Token/CSS、静态演示与 React/Vue/GPUI 适配源码及说明。Vue 示例包含 npm 锁文件，使用 npm ci 安装；本包不含 node_modules。':asset?.source==='external'
          ?'外部项目仍在原仓库独立维护。仓库 ZIP 是完整源码快照，不保证仅包含当前演示，也不代表已获得商业复用许可。'
          :standaloneBundle
            ?'独立演示 ZIP 只包含该页面需要的已登记静态文件，可脱离 UI-Vault 工作台使用。'
            :asset?.copyable===true
              ?'该 Demo 是可独立保存的单文件页面；如需复用，请保留源码中的来源与许可证说明。'
              :'当前项目尚未登记可独立交付的完整文件包。请通过 GitHub 查阅依赖和构建方式，避免仅复制 HTML 导致功能缺失。'}
      </p>
      <div className="source-delivery-note source-manifest-actions"><button type="button" id="source-reuse-manifest" hidden={registryActive} onClick={downloadReuseManifest} disabled={!asset}>导出复用清单 JSON</button>{registryAvailable&&<button type="button" aria-expanded={registryOpen} onClick={event=>{event.currentTarget.closest('.dialog-source-pane').scrollTop=0;setRegistryOpen(value=>!value);}}>{registryOpen?'返回源码':asset?.id==='workbench-components'?'浏览通用 Foundation Registry':'浏览 Foundation Registry'}</button>}</div>
      {registryActive&&asset?.id==='workbench-components'&&<p className="source-delivery-note">当前浏览的是通用 Foundation 组件及 Token 安装入口，不是 SearchField / WorkbenchSelect 的独立安装包。返回源码可查看真实工作台实现与接入说明。</p>}
      {!registryActive&&selectedFile&&<div className="source-reader-tools"><span className="source-current-path" title={selectedFile.path}>{selectedFile.path}</span><label className="source-wrap-toggle"><input type="checkbox" checked={wrapSource} onChange={event=>setWrapSource(event.target.checked)}/> 自动换行</label><label className="source-wrap-toggle"><input type="checkbox" checked={highlightSource} onChange={event=>setHighlightSource(event.target.checked)}/> 语法高亮</label></div>}
      </div>
      {registryActive?open&&tab==='source'&&<RegistryBrowser onCopyText={onCopyText}/>:<>
      <div className="source-reader-layout">
      {files.length>1&&<details className="source-file-browser" key={asset?.id+':'+asset?.preview}><summary>源码文件目录 · {files.length} 项</summary><ul aria-label="已登记源码文件">{files.map(file=><li key={file.path}><button type="button" onClick={()=>setFilePath(file.path)} aria-pressed={file.path===selectedFile?.path}><Icon name="file-code"/><span>{file.name}</span><small>{file.path.slice(0,file.path.lastIndexOf('/'))}</small></button></li>)}</ul></details>}
      <pre tabIndex={0} aria-label="源码阅读区" className={'source-view'+(wrapSource?' source-view-wrap':'')}><SourceCode text={isCurrent?source.text:'选择“源代码”查看项目实现。'} language={selectedFile?.language} enabled={Boolean(highlightSource&&open&&tab==='source'&&isCurrent&&source.ready)}/></pre>
      </div></>}
    </section>
    <section id="dialog-page-info" className="dialog-pane page-info-pane" role="tabpanel"
      aria-labelledby="tab-page-info" tabIndex={0} hidden={tab!=='page-info'}>
      {project&&<section className="project-source-card" aria-label="所属来源项目">
        <div className="project-source-card-title">
          <span>所属项目</span>
          <strong>{project.name}</strong>
          <span>{projectAssetCount} 条资产</span>
        </div>
        <a hidden={project.privateSnapshot} href={project.repository} target="_blank" rel="noopener noreferrer"
          title="打开完整来源仓库，不改变当前预览"><Icon name="external-link"/>查看仓库</a>
      </section>}
      <ProjectHealthPanel project={project} snapshot={projectHealthSnapshot}/>
      {open&&tab==='page-info'&&parameterSchemaFor(asset)&&onEditParameters&&<button className="parameter-dock-launch" type="button" onClick={onEditParameters}><Icon name="sliders-horizontal"/> 在预览旁实时编辑</button>}
      {open&&tab==='page-info'&&parameterSchemaFor(asset)&&<DemoParameterPanel key={asset.id+':'+asset.preview} asset={asset} notify={notify}/>}
      <PageInfoPanel info={pageInfo.id===asset?.id?pageInfo.info:null} asset={asset}/>
      {asset&&!asset.privateSnapshot&&<div className="knowledge-entry" id="project-knowledge-entry"><button type="button" ref={knowledgeDisclosure} aria-expanded={knowledgeOpen} onClick={()=>setKnowledgeOpen(value=>!value)}>{knowledgeOpen?'收起 AI 复用证据':'查看 AI 复用证据'}</button>{open&&tab==='page-info'&&knowledgeOpen&&<KnowledgeRecord key={asset.id+':'+versionId} asset={asset} version={versionId} notify={notify} onCopyText={onCopyText}
        onOpenSource={path=>{if(!files.some(file=>file.path===path))return;setFilePath(path);setRegistryOpen(false);setTab('source');sourceTab.current?.focus();}}
        onOpenGuide={asset.designGuidePath?()=>{setTab('design-guide');root.querySelector('#tab-design-guide')?.focus();}:undefined}
        onOpenRegistry={registryAvailable?()=>{setRegistryOpen(true);setTab('source');sourceTab.current?.focus();}:undefined}/>}</div>}
    </section>
    {asset?.designGuidePath&&<section id="dialog-design-guide" className="dialog-pane design-guide-pane" role="tabpanel"
      aria-labelledby="tab-design-guide" tabIndex={0} hidden={tab!=='design-guide'}>
      {tab==='design-guide'&&<DesignGuide asset={asset} onCopyText={onCopyText} notify={notify}/>}
    </section>}
  </div>,root);
}
