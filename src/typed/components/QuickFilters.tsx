import type {WorkbenchSession} from '../workbench-reducer.js';
import {facetSelection} from '../core/catalog.js';
import {Icon as UIIcon} from './WorkbenchSelect.jsx';

export interface QuickFiltersProps {
 favoriteCount?:number;
 state:WorkbenchSession;onFilter:(key:string,value?:string)=>void;onProject:(id:string)=>void;
}
export function QuickFilters({state,onFilter,onProject,favoriteCount=state.favorites.size}:QuickFiltersProps){
  const options:{key:string;value?:string;label:string;icon:string;count:number;selected:boolean}[]=[
    {key:'category',value:'all',label:'全部资源',icon:'layout-grid',
      count:state.assets.length,selected:state.category==='all'&&!state.favoritesOnly&&!state.importedOnly&&!state.curatedOnly&&!facetSelection(state.projectId).length},
    {key:'curatedOnly',label:'手工精调',icon:'sliders-horizontal',
      count:state.assets.filter(a=>a.curated===true).length,selected:state.curatedOnly},
    {key:'favoritesOnly',label:'我的收藏',icon:'heart',
      count:favoriteCount,selected:state.favoritesOnly},
    {key:'importedOnly',label:'跨仓资源',icon:'git-branch',
      count:state.assets.filter(a=>a.originRepo).length,selected:state.importedOnly}
  ];
  const countIds:Record<string,string>={category:'total-count',curatedOnly:'curated-count',favoritesOnly:'favorite-count',importedOnly:'imported-count'};
  const dataAttrs:Record<string,Record<string,string>>={
    category:{'data-category':'all'},curatedOnly:{'data-curated':'toggle'},
    favoritesOnly:{'data-favorites':'toggle'},importedOnly:{'data-imported':'toggle'}
  };
  return <>{options.map(item=><button type="button" key={item.key}
    className={'filter-button'+(state.view==='library'&&item.selected?' is-active':'')}
    {...dataAttrs[item.key]}
    aria-pressed={state.view==='library'&&item.selected}
    aria-label={item.label} title={item.label}
    aria-description={item.key==='favoritesOnly'&&!state.loading?favoriteCount+' 项收藏，可按分类筛选':undefined}
    onClick={()=>item.key==='category'&&facetSelection(state.projectId).length?onProject(''):onFilter(item.key,item.value)}>
    <UIIcon name={item.icon}/><span>{item.label}</span>
    <span className="filter-count" id={countIds[item.key]}>{state.loading?'—':item.count}</span>
  </button>)}{state.projects.some(p=>p.privateSnapshot)&&<div className="private-project-nav"><span className="private-project-heading">真实项目</span>{state.projects.filter(p=>p.privateSnapshot).map(p=><button key={p.id} type="button" className={'filter-button'+(facetSelection(state.projectId).includes(p.id)?' is-active':'')} aria-pressed={facetSelection(state.projectId).includes(p.id)} aria-label={'筛选真实项目 '+p.name} title={p.name} onClick={()=>onProject(p.id)}><UIIcon name="folder"/><span>{p.name.replace(' · 本地项目','')}</span><span className="filter-count">{state.assets.filter(a=>a.projectId===p.id).length}</span></button>)}</div>}</>;
}
