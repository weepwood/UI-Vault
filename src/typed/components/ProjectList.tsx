import type {Asset,Project,Labels,Choose,GroupMode} from '../workbench-types.js';
interface RowProps {
 onRemoveFavorite?:Choose|undefined;
 group?:import('../core/catalog-consolidation.js').DirectoryHeading<Asset>|undefined;
 child?:boolean;expanded?:boolean;onToggle?:(id:string)=>void;
 labels:Labels;onSelect:Choose;query?:string|undefined}
interface ListProps extends RowProps {
 browse?:import('../useCatalogResults.js').Browse|null;
  items:Asset[];selectedId:string|undefined;loading?:boolean;projects?:Project[];groupByProject?:boolean;
  groupBy?:GroupMode;scrollRoot?:HTMLElement|undefined;virtualize?:boolean;density?:string;
  /** 从命令面板「在目录中定位」跳转时的一次性滚动/聚焦目标。 */
  reveal?:{id:string}|null|undefined;
}
type Group={id:string;name?:string;project?:Project|null;items:Asset[]};
type GroupProps=Omit<RowProps,'group'> & Pick<ListProps,'selectedId'|'scrollRoot'|'virtualize'|'reveal'> & {density:string};
import {parameterSchemaFor} from '../core/demo-parameters.js';
import React from 'react';
import {consolidatedThemeOf} from '../core/catalog-consolidation.js';
import {getAssetDeliveryLabel} from '../core/project-delivery.js';
import {projectEmoji,projectRowSubtitle} from '../core/workbench.js';
import {highlightSearchText,searchMatchDetail} from '../core/catalog.js';
import {groupAssetsByProject,groupCatalogAssets} from '../core/projects.js';
import {Icon} from './Icon.jsx';
import {VirtualProjectList} from './VirtualProjectList.jsx';
import {groupedVirtualRows} from '../core/virtual-window.js';

// 项目目录条目：主站目录与组件展厅共用同一实现。

function SearchHighlight({value,query}:{value:string;query:string}){
  return <>{highlightSearchText(value,query).map((part,i)=>
    part.matched?<mark key={i} className="search-match">{part.text}</mark>:part.text)}</>;
}
export function ProjectRow({asset,labels,selected,onSelect,onRemoveFavorite,query='',position,setSize,group,expanded,child,onToggle}:RowProps & {asset:Asset;selected:boolean;position?:number;setSize?:number}){
  const delivery=getAssetDeliveryLabel(asset);
  const tunable=Boolean(parameterSchemaFor(asset));
  const theme=consolidatedThemeOf(asset);
  const representative=theme?.primary===asset.id;
  const prefix=group&&!asset.title.startsWith(group.name)?group.name+' · ':'';
  const detail=(group||child)&&(asset.title.split(' · ').slice(1).join(' · ')||asset.subtitle);
  const match=query.trim()?searchMatchDetail(asset,query,labels):null;
  return <article className={'project-item'+(selected?' is-selected':'')} role="listitem" data-id={asset.id} data-similar-child={child||undefined} aria-posinset={position} aria-setsize={setSize}>
    <button className="project-row" type="button" data-open={asset.id}
      title={group||child?prefix+asset.title:undefined} aria-current={selected} aria-label={'预览 '+asset.title+'，'+delivery+(tunable?'，可调参数':'')+(representative?'，含同主题实现':'')} onClick={()=>onSelect(asset.id)}>
      <span className="project-row-icon project-row-emoji" aria-hidden="true">{projectEmoji(asset.id)}</span>
      <span className="project-row-copy">
        <span className="project-row-title">{prefix}<SearchHighlight value={asset.title} query={query}/></span>
        <span className="project-row-subtitle asset-delivery-line">
          <span className="asset-delivery-label" data-delivery={delivery}>{delivery}</span>
          {tunable&&<span className="motion-available">可调</span>}
          <span className="asset-delivery-context">{match
          ?<><span className="search-match-label">{match.label}</span> · <SearchHighlight value={match.text} query={query}/></>
          :detail?detail:representative?'同主题实现 · '+projectRowSubtitle(asset,labels):projectRowSubtitle(asset,labels)}</span>
        </span>
      </span>
    </button>
    {onRemoveFavorite&&<button type="button" className="project-unfavorite" data-remove-favorite={asset.id}
      aria-label={'取消收藏 '+asset.title} title="取消收藏" onClick={()=>onRemoveFavorite(asset.id)}>
      <Icon name="x"/>
    </button>}
    {group&&<button type="button" className="similar-toggle" aria-expanded={expanded}
      aria-label={(expanded?'收起':'展开')+group.name+'，共 '+group.count+' 项'}
      title={group.name+' · '+group.count+' 项，收起时保留当前项和收藏'}
      onClick={()=>onToggle?.(asset.id)}>
      {group.count}<Icon name="chevron-down"/>
    </button>}
  </article>;
}

const MemoProjectRow=React.memo(ProjectRow);

// 原生 details 的 open 属性需要真实受控状态，defaultOpen 不是该元素的标准属性。
function AssetProjectGroup({group,labels,selectedId,onSelect,onRemoveFavorite,query,scrollRoot,virtualize,density,reveal}:GroupProps & {group:Group}){
  const [expanded,setExpanded]=React.useState(true);
  const [lastReveal,setLastReveal]=React.useState(reveal);
  if(reveal&&lastReveal!==reveal){
    setLastReveal(reveal);
    setExpanded(true);
  }
  const name=group.name||group.project?.name||'未归组';
  return <details className="asset-project-group" data-group-id={group.id} open={expanded}
    onToggle={event=>setExpanded(event.currentTarget.open)}>
    <summary className="asset-project-summary" aria-label={name+'，'+group.items.length+' 条资源'}>
      <span className="asset-project-name">{name}</span>
      <span className="asset-project-count">{group.items.length}</span>
    </summary>
    <div className="asset-project-items" role="list" aria-label={name+' 的资源'}>
      {expanded&&(virtualize&&scrollRoot&&group.items.length>120
        ?<VirtualProjectList jump={reveal} items={group.items} selectedId={selectedId} scrollRoot={scrollRoot} density={density} grouped
          renderRow={(asset,index)=><MemoProjectRow asset={asset} labels={labels} selected={asset.id===selectedId}
            onSelect={onSelect} onRemoveFavorite={onRemoveFavorite} query={query} position={index+1} setSize={group.items.length}/>}/>
        :group.items.map(asset=><MemoProjectRow key={asset.id} asset={asset} labels={labels}
          selected={asset.id===selectedId} onSelect={onSelect} onRemoveFavorite={onRemoveFavorite} query={query}/>))}
    </div>
  </details>;
}
// 单个窗口处理超大多分组目录；小目录沿用原生 details 和已有视觉基线。
function GroupedWindow({groups,labels,selectedId,onSelect,onRemoveFavorite,query,scrollRoot,density,grouping,reveal}:GroupProps & {groups:Group[];scrollRoot:HTMLElement;grouping:string}){
  const [collapsed,setCollapsed]=React.useState(()=>new Set<string>());
  const [lastReveal,setLastReveal]=React.useState(reveal);
  if(reveal&&lastReveal!==reveal){
    setLastReveal(reveal);
    const target=groups.find(group=>group.items.some(item=>item.id===reveal.id));
    if(target&&collapsed.has(target.id)){
      const next=new Set(collapsed);
      next.delete(target.id);
      setCollapsed(next);
    }
  }
  const jump=React.useMemo(()=>reveal?{id:'asset:'+reveal.id}:null,[reveal]);
  const rows=React.useMemo(()=>groupedVirtualRows<Asset,Group>(groups,collapsed),[groups,collapsed]);
  return <VirtualProjectList jump={jump} items={rows} selectedId={'asset:'+selectedId} scrollRoot={scrollRoot} density={density} sessionKey={query?'':'group-'+grouping}
    renderRow={row=>row.kind==='group'
      ?<div role="listitem" className="virtual-group-heading"><button type="button" className="asset-project-summary"
          aria-expanded={!collapsed.has(row.group.id)} aria-label={(row.group.name||row.group.project?.name||'未归组')+'，'+row.group.items.length+' 条资源'}
          data-virtual-group={row.group.id} onClick={()=>setCollapsed(previous=>{
            const next=new Set(previous);
            if(next.has(row.group.id))next.delete(row.group.id);else next.add(row.group.id);
            return next;
          })}><span className="asset-project-name">{row.group.name||row.group.project?.name||'未归组'}</span>
          <span className="asset-project-count">{row.group.items.length}</span></button></div>
      :<MemoProjectRow asset={row.asset} labels={labels} selected={row.asset.id===selectedId} onSelect={onSelect} onRemoveFavorite={onRemoveFavorite} query={query}/>}/>;
}
const SKELETON_ROWS=[0,1,2,3,4,5,6];

export function ProjectList({items,browse,labels,selectedId,onSelect,onRemoveFavorite,query='',loading=false,projects=[],groupByProject=false,groupBy='none',scrollRoot,virtualize=false,density='comfortable',reveal=null}:ListProps){
  const grouping=groupByProject?'project':groupBy;
  const groups=React.useMemo(()=>grouping==='none'?[]:grouping==='project'?groupAssetsByProject(items,projects):groupCatalogAssets(items,grouping,{projects,labels}),[items,grouping,projects,labels]);
  const jump=reveal??browse?.jump;
  const windowed=virtualize&&scrollRoot&&items.length>120;
  // 等工作台父层移除搜索遮罩和移动抽屉的 inert。尚未挂载的虚拟行由对应窗口定位。
  React.useEffect(()=>{
    if(!jump||!scrollRoot||(windowed&&grouping==='none'))return;
    const button=scrollRoot.querySelector<HTMLElement>('[data-open="'+CSS.escape(jump.id)+'"]');
    button?.scrollIntoView({block:'nearest'});
    button?.focus({preventScroll:true});
  },[jump,windowed,scrollRoot,grouping]);
  function similarProps(asset:Asset){
    if(!browse)return {};
    return {group:browse.heads.get(asset.id),expanded:browse.expanded.has(asset.id),
      child:browse.parents.has(asset.id),onToggle:browse.toggle};
  }
  // 目录首次加载时显示占位行，避免列表先空白、再整体跳出。
  if(loading)return <>{SKELETON_ROWS.map(index=><div key={index} className="project-skeleton" aria-hidden="true">
    <span className="project-skeleton-icon"/>
    <span className="project-skeleton-lines"><span/><span/></span>
  </div>)}</>;
  if(grouping!=='none'){
    if(virtualize&&scrollRoot&&items.length>=1000&&groups.length>=8)return <GroupedWindow reveal={reveal} key={grouping} grouping={grouping} groups={groups} labels={labels} selectedId={selectedId} onSelect={onSelect} onRemoveFavorite={onRemoveFavorite} query={query} scrollRoot={scrollRoot} density={density}/>;
    return <>{groups.map(group=>
      <AssetProjectGroup reveal={reveal&&group.items.some(item=>item.id===reveal.id)?reveal:null} key={grouping+':'+group.id} group={group} labels={labels}
        selectedId={selectedId} onSelect={onSelect} onRemoveFavorite={onRemoveFavorite} query={query}
        scrollRoot={scrollRoot} virtualize={virtualize} density={density}/>)}</>;
  }
  if(windowed)return <VirtualProjectList jump={jump}
    items={items} selectedId={selectedId} scrollRoot={scrollRoot} density={density} sessionKey={query?'':'flat'}
    renderRow={(asset,index)=><MemoProjectRow asset={asset} labels={labels} selected={asset.id===selectedId}
      onSelect={onSelect} onRemoveFavorite={onRemoveFavorite} query={query} position={index+1} setSize={items.length} {...similarProps(asset)}/>}/>;
  return <>{items.map(asset=><MemoProjectRow key={asset.id} asset={asset} labels={labels} {...similarProps(asset)}
    selected={asset.id===selectedId} onSelect={onSelect} onRemoveFavorite={onRemoveFavorite} query={query}/>)}</>;
}
