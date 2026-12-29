import type {WorkbenchSession} from './workbench-reducer.js';
import type {FacetKey,WorkbenchAsset} from './core/workbench-state.js';
export type Browse=NonNullable<ReturnType<typeof useCatalogResults>['browse']>;
import {useEffect,useMemo,useState} from 'react';
import {directoryGroups,directoryRows} from './core/catalog-consolidation.js';
import {hasAssetDetail} from './core/catalog-manifest.js';
import {filterAssets,catalogFacetOptions,createCatalogFacetMatcher,facetSelection} from './core/catalog.js';

// 两层输入都是固定字段的快照，数组、标签表和收藏集合随 reducer 更新替换引用。
function sameInputs<T extends object>(a:T,b:T){
  for(const key in a)if(!Object.is(a[key],b[key]))return false;
  return true;
}

// 每层只保留当前工作台最近一次输入和结果，避免持有整个会话或历史查询。
function memoizeLast<Input extends object,Output>(compute:(input:Input)=>Output){
  let last:{input:Input;output:Output}|undefined;
  return (input:Input)=>{
    if(last&&sameInputs(input,last.input))return last.output;
    const output=compute(input);
    last={input,output};
    return output;
  };
}

type Scope=Pick<WorkbenchSession,'assets'|'labels'|'category'|'reuse'|'query'|'sort'|'favoritesOnly'|'importedOnly'|'curatedOnly'>
  & {favorites:Set<string>|undefined};
type Facets=Pick<WorkbenchSession,FacetKey>;

// chooseVisible 和目录共用未折叠结果。只有基础范围改变时才重新评分排序。
export function createCatalogSelector(){
  const rank=memoizeLast(({assets,favorites,...filters}:Scope)=>filterAssets(assets,{...filters,includeDetail:Boolean(filters.query)&&assets.every(hasAssetDetail)},favorites));
  const match=memoizeLast(({ordered,...selectedFacets}:Facets & {ordered:WorkbenchAsset[]})=>{
    const hasFacets=Object.values(selectedFacets).some(value=>facetSelection(value).length);
    const matches=hasFacets?ordered.filter(createCatalogFacetMatcher(selectedFacets)):ordered;
    return {ordered,selectedFacets,hasFacets,matches};
  });
  return (state:WorkbenchSession)=>{
    const {assets,favorites,labels,category,tag,reuse,query,sort,style,technology,source,projectId,
      favoritesOnly,importedOnly,curatedOnly}=state;
    // 非收藏视图只需在 directoryRows 中保留已收藏的折叠项。
    const ordered=rank({assets,labels,category,reuse,query,sort,favoritesOnly,importedOnly,curatedOnly,
      favorites:favoritesOnly?favorites:undefined});
    return match({ordered,tag,style,technology,source,projectId});
  };
}

export function useCatalogResults(state:WorkbenchSession,selector?:ReturnType<typeof createCatalogSelector>){
  const select=useMemo(()=>selector??createCatalogSelector(),[selector]);
  const {ordered,selectedFacets,hasFacets,matches}=select(state);
  const {favorites,query,sort,reuse,favoritesOnly,importedOnly,curatedOnly}=state;
  // 明确的搜索、收藏、分面和分组都保留完整命中，只有浏览时才归并。
  const compact=!query?.trim()&&!favoritesOnly&&!importedOnly&&!curatedOnly&&!reuse&&
    (!state.groupBy||state.groupBy==='none')&&sort==='featured'&&
    !hasFacets;
  const index=useMemo(()=>directoryGroups(compact?matches:[]),[compact,matches]);
  const [expanded,setExpanded]=useState(()=>new Set<string>());
  const [jump,setJump]=useState<{id:string;index:typeof index}|null>(null);
  // 定位只投递一次。切换完整列表或跨过虚拟化阈值时，不重放旧跳转并抢占焦点。
  useEffect(()=>{
    if(!jump)return;
    const frame=requestAnimationFrame(()=>setJump(current=>current===jump?null:current));
    return ()=>cancelAnimationFrame(frame);
  },[jump]);
  const activeId=state.active&&index.parents.has(state.active.id)?state.active.id:null;
  const filtered=useMemo(()=>directoryRows(matches,index,{activeId,favorites,expanded}),
    [matches,index,activeId,favorites,expanded]);
  const browse=useMemo(()=>{
    if(!index.heads.size)return null;
    const groups=[...index.heads.values()].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
    const sections=new Map<string,typeof groups>();
    for(const group of groups){
      if(!sections.has(group.section))sections.set(group.section,[]);
      sections.get(group.section)!.push(group);
    }
    const allOpen=groups.every(group=>expanded.has(group.id));
    function toggle(id:string,open?:boolean){
      setExpanded(previous=>{
        const next=new Set(previous);
        if(open??!next.has(id))next.add(id);
        else next.delete(id);
        return next;
      });
    }
    return {...index,groups,sections,expanded,allOpen,toggle,jump:jump?.index===index?jump:null,
      clearJump(){setJump(null);},
      locate(id:string){toggle(id,true);setJump({id,index});},
      toggleAll(){setExpanded(allOpen?new Set():new Set(index.heads.keys()));}
    };
  },[index,expanded,jump]);
  const facets=useMemo(()=>catalogFacetOptions(ordered,selectedFacets),[ordered,selectedFacets]);
  const tags=useMemo(()=>facets.tag.map(item=>item.value),[facets.tag]);
  return {filtered,tags,facets,browse};
}
