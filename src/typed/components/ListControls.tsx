import type {Action,Choose,FacetKey,GroupMode,SortMode,WorkbenchFilters,Project} from '../workbench-types.js';
import type {WorkbenchSession} from '../workbench-reducer.js';
import type {CatalogFacetOptions,ReuseFilter} from '../core/catalog.js';
import {useState} from 'react';
import {createPortal} from 'react-dom';
import {facetSelection,normalizeFacetSelection} from '../core/catalog.js';
import {isElementCategory} from '../core/element-categories.js';
import {groupStyleOptions} from '../core/style-taxonomy.js';
import {readFilterPresets,putFilterPreset,writeFilterPresets,exportFilterPresets,importFilterPresets} from '../core/filter-presets.js';
import {WorkbenchSelect,Icon as UIIcon} from './WorkbenchSelect.jsx';
import {useDirectoryDisclosure} from '../useDirectoryDisclosure.js';

const sortOptions=[
  {value:'featured',label:'精选优先'},{value:'newest',label:'最新添加'},{value:'az',label:'名称排序'}
];
const groupOptions=[
  {value:'none',label:'不分组'},{value:'project',label:'按来源项目'},{value:'category',label:'按资源类别'},
  {value:'style',label:'按主要风格'},{value:'technology',label:'按主要技术栈'},
  {value:'source',label:'按资源形式'},{value:'reuse',label:'按复用主组'}
];
const scopes=[
  {key:'curatedOnly',label:'手工精调',id:'curated'},
  {key:'importedOnly',label:'跨仓资源',id:'imported'}
] as const;
type ScopeKey=typeof scopes[number]['key'];
const facetFields=[
  {key:'tag',id:'tag-filter',label:'内容类型',empty:'全部内容'},
  {key:'style',id:'style-filter',label:'视觉风格',empty:'全部风格'},
  {key:'technology',id:'technology-filter',label:'技术栈',empty:'全部技术'},
  {key:'source',id:'source-filter',label:'资源形式',empty:'全部形式'},
  {key:'projectId',id:'project-filter',label:'来源项目',empty:'全部项目'}
] as const;
function facetLabel(key:FacetKey,value:string,projects:Project[]){
  if(key==='source')return ({local:'本地演示',external:'外部参考'})[value]||value;
  if(key==='projectId')return projects.find(project=>project.id===value)?.name||value;
  return value;
}
export function ListControls({state,browse,facets,scopeCounts,onScope,onSort,onFacet,onReuse,onClear,onGroup,onApplyPreset,fullDirectory,onFullDirectory,reuseFilters,count,searching,retrySearch,toolsRoot,onDensity,
  favoriteCount=0,onSearchFavorites,onCopyCategory,onClearQuery}:{
 scopeCounts:Record<ScopeKey,number>;onScope:(key:ScopeKey)=>void;
 favoriteCount?:number;onSearchFavorites?:React.MouseEventHandler<HTMLButtonElement>;onCopyCategory?:Action;onClearQuery?:Action;
 browse?:import('../useCatalogResults.js').Browse|null; state:WorkbenchSession;facets:CatalogFacetOptions;onSort:(value:SortMode)=>void;onFacet:(key:FacetKey,value:unknown)=>void;
 onReuse:Choose;onClear:Action;onGroup:(value:GroupMode)=>void;onApplyPreset:(filters:WorkbenchFilters)=>void;
 fullDirectory:boolean;onFullDirectory:(value:boolean)=>void;reuseFilters:readonly ReuseFilter[];count:number;searching?:boolean;retrySearch?:Action|undefined;toolsRoot:HTMLElement;onDensity:Choose
}){
  const [expanded,setExpanded]=useState(false);
  const [presets,setPresets]=useState(()=>readFilterPresets());
  const [presetName,setPresetName]=useState('');
  const [presetChoice,setPresetChoice]=useState('');
  const [presetStatus,setPresetStatus]=useState('');
  const group=state.sort==='project'?'project':state.groupBy||'none';
  function savePreset(){
    try{
      const next=putFilterPreset(presets,presetName,state);
      setPresets(next);
      setPresetChoice(next[0]!.name);
      setPresetName('');
      setPresetStatus(writeFilterPresets(next)?'方案已保存':'浏览器存储不可用，仅本次会话保留');
    }catch(error){setPresetStatus((error instanceof Error?error.message:String(error)));}
  }
  function deletePreset(){
    if(!presetChoice)return;
    const next=presets.filter(item=>item.name!==presetChoice);
    setPresets(next);setPresetChoice('');
    setPresetStatus(writeFilterPresets(next)?'方案已删除':'浏览器存储不可用，删除仅本次会话生效');
  }
  const {trigger:filterTrigger,panel:filterPanel,prepare:prepareFilterMotion}=useDirectoryDisclosure(expanded,toolsRoot);
  const selected=facetFields.flatMap(field=>facetSelection(state[field.key]).map(value=>({...field,value})));
  function removeFacet(key:FacetKey,value:string){onFacet(key,normalizeFacetSelection(facetSelection(state[key]).filter(item=>item!==value)));}
  function addFacet(key:FacetKey,value:string){onFacet(key,value?normalizeFacetSelection([...facetSelection(state[key]),value]):'');}
  async function restorePresets(event:React.ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0];
    event.target.value='';
    if(!file)return;
    try{
      if(file.size>256*1024)throw new RangeError('方案文件不得超过 256 KB');
      const restored=importFilterPresets(await file.text(),presets);
      setPresets(restored.presets);
      const saved=writeFilterPresets(restored.presets);
      setPresetStatus('导入 '+restored.added+' 项，保留同名 '+restored.skipped+' 项'+(saved?'':'；仅本次会话保留'));
    }catch(error){setPresetStatus('导入失败：'+(error instanceof Error?error.message:String(error)));}
  }
  function downloadPresets(){
    const url=URL.createObjectURL(new Blob([exportFilterPresets(presets)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='ui-vault-filter-presets.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  // 筛选芯片或清除按钮会被卸载，不能把键盘焦点留在已移除的节点。
  const applyFilterRemoval=(event:React.MouseEvent,remove:Action)=>{
    const hadFocus=document.activeElement===event.currentTarget;
    remove();
    if(hadFocus)filterTrigger.current?.focus({preventScroll:true});
  };
  const closeFiltersOnEscape=(event:React.KeyboardEvent)=>{
    if(!expanded||event.key!=='Escape'||event.nativeEvent?.isComposing||event.keyCode===229)return;
    // First Escape belongs to the expanded filter, not to the mobile directory behind it.
    event.stopPropagation();
    prepareFilterMotion('keyboard');
    filterTrigger.current?.focus({preventScroll:true});
    setExpanded(false);
  };
  const activeScopes=scopes.filter(scope=>state[scope.key]);
  const activeCount=selected.length+activeScopes.length+Number(Boolean(state.reuse));
  const reuseOptions=reuseFilters.filter(filter=>!filter.legacy||filter.id===state.reuse);
  const reuseLabel=reuseOptions.find(filter=>filter.id===state.reuse)?.label||state.reuse;
  const category=state.categories?.find(item=>item.id===state.category);
  const favorites=state.favoritesOnly;
  const query=state.query?.trim();
  const title=favorites?'我的收藏'+(category?' · '+category.label:''):category?.label||'项目目录';
  const result=favorites&&count!==favoriteCount?count+' / '+favoriteCount:count;
  return <>
    <div className="section-row project-controls-heading">
      <span className="project-controls-label"><span className="directory-title" title={title}>{title}</span>
        <span className="result-count">
          <span id="results-count" aria-label={favorites?'匹配收藏数 / 收藏总数':'当前项目数量'}>
            {state.loading?'—':searching?'检索中…':retrySearch?'仅索引 '+count:result}
          </span>
          {category&&isElementCategory(category.id)&&!favorites&&!state.loading&&!searching&&!retrySearch&&' 个样式'}
        </span>
        {retrySearch&&<button type="button" className="text-reset" onClick={()=>{
          filterTrigger.current?.focus({preventScroll:true});
          retrySearch();
        }}>重试全文</button>}
      </span>
    </div>
    {createPortal(<>
      <div className="list-controls-filters">
        <WorkbenchSelect id="sort" label="项目排序" value={state.sort==='project'?'featured':state.sort} onChange={value=>onSort(value as SortMode)}
          options={sortOptions} icon="arrow-up-down"
          icons={{featured:'layers',newest:'calendar-days',az:'arrow-up-down'}} className="select-field--sort"/>
        <button type="button" ref={filterTrigger} className="directory-filter-toggle"
          aria-controls="directory-facets" aria-expanded={expanded} data-active={activeCount>0}
          onKeyDown={closeFiltersOnEscape}
          onClick={event=>{
            const {detail,pointerType,sourceCapabilities}=event.nativeEvent as MouseEvent & {pointerType?:string;sourceCapabilities?:{firesTouchEvents:boolean}};
            prepareFilterMotion(detail===0?'keyboard':pointerType==='touch'||sourceCapabilities?.firesTouchEvents?'touch':'pointer');
            setExpanded(value=>!value);
          }}>
          <UIIcon name="sliders-horizontal"/><span>筛选{activeCount?' · '+activeCount:''}</span>
        </button>
      </div>
      {(category||favorites&&favoriteCount>0||query)&&<div className="directory-scope">
        {favorites&&favoriteCount>0&&<button type="button" id="favorites-search" onClick={onSearchFavorites}
          title={category?'搜索此分类中的收藏':'搜索全部收藏'}><UIIcon name="search"/>搜索收藏</button>}
        {category&&<button type="button" id="copy-category-link" onClick={onCopyCategory}
          aria-label={'复制分类链接：'+category.label} title="仅复制分类，不含项目和个人筛选"><UIIcon name="copy"/>复制分类链接</button>}
        {query&&onClearQuery&&<button type="button" className="directory-query" aria-label={'移除搜索条件：'+query}
          onClick={event=>applyFilterRemoval(event,onClearQuery)}><span>搜索“{query}”</span><UIIcon name="x"/></button>}
      </div>}
      {browse&&<div className="directory-similar">
        <select aria-label="跳至同类实现" value="" onChange={event=>browse.locate(event.target.value)}>
          <option value="" disabled>同类索引 · {browse.groups.length} 组</option>
          {[...browse.sections].map(([section,entries])=><optgroup key={section} label={section}>
            {entries.map(item=><option key={item.id} value={item.id}>{item.name}（{item.count}）</option>)}
          </optgroup>)}
        </select>
        <button type="button" onClick={browse.toggleAll}>{browse.allOpen?'全部收起':'全部展开'}</button>
      </div>}
      {group!=='none'&&<div className="directory-group-status"><UIIcon name="folder"/><span>{groupOptions.find(option=>option.value===group)?.label}</span><button type="button" onClick={()=>onGroup('none')} aria-label="取消分组"><UIIcon name="x"/></button></div>}
      {presets.length>0&&<div className="directory-preset-quick">
        <select aria-label="常用筛选方案" id="directory-preset" value={presetChoice} onChange={event=>{
          const name=event.target.value;setPresetChoice(name);
          const preset=presets.find(item=>item.name===name);if(preset)onApplyPreset(preset.filters);
        }}>
          <option value="">常用方案</option>
          {presets.map(preset=><option key={preset.name} value={preset.name}>{preset.name}</option>)}
        </select>
        <button type="button" disabled={!presetChoice} onClick={()=>{const preset=presets.find(item=>item.name===presetChoice);if(preset)onApplyPreset(preset.filters);}}>应用</button>
      </div>}
      {activeCount>0&&<div className="directory-active-filters" aria-label="已选筛选">
        {activeScopes.map(({key,label})=><button type="button" key={key} onClick={event=>applyFilterRemoval(event,()=>onScope(key))}
          aria-label={'移除筛选：'+label}>{label}<UIIcon name="x"/></button>)}
        {state.reuse&&<button type="button" onClick={event=>applyFilterRemoval(event,()=>onReuse(''))} aria-label={'移除筛选：'+reuseLabel} title={'移除'+reuseLabel}>{reuseLabel}<UIIcon name="x"/></button>}
        {selected.map(field=><button type="button" key={field.key+':'+field.value} onClick={event=>applyFilterRemoval(event,()=>removeFacet(field.key,field.value))}
          aria-label={'移除筛选：'+facetLabel(field.key,field.value,state.projects)} title={'移除'+facetLabel(field.key,field.value,state.projects)}>
          <span>{facetLabel(field.key,field.value,state.projects)}</span><UIIcon name="x"/></button>)}
        <button type="button" className="directory-clear" onClick={event=>applyFilterRemoval(event,onClear)}>清除</button>
      </div>}
      <div id="directory-facets" ref={filterPanel} className="directory-facets" hidden={!expanded} inert={!expanded}
        aria-hidden={!expanded||undefined}
        onKeyDown={closeFiltersOnEscape}>
        <div className="directory-facet-heading"><strong>筛选资产</strong><span>{activeCount} 项已选</span></div>
        <div className="directory-scopes">
          {scopes.map(({key,id,label})=><button type="button" key={key} className="filter-button" title={label} aria-label={label}
            data-curated={id==='curated'?'toggle':undefined} data-imported={id==='imported'?'toggle':undefined}
            aria-pressed={state[key]} aria-describedby={id+'-count'} onClick={()=>onScope(key)}>
            {label}<span className="filter-count" id={id+'-count'}>{scopeCounts[key]}</span>
          </button>)}
        </div>
        {facetFields.map(field=><label className="directory-facet-field" key={field.key} htmlFor={field.id}>
          <span>{field.label}</span>
          <select id={field.id} value={facetSelection(state[field.key])[0]||''} onChange={event=>addFacet(field.key,event.target.value)}>
            <option value="">{field.empty}</option>
            {field.key==='style'?groupStyleOptions(facets.style||[]).map(group=><optgroup key={group.label} label={group.label}>
              {group.items.map(option=><option key={option.value} value={option.value}
                disabled={facetSelection(state[field.key]).slice(1).includes(option.value)}>{option.value}（{option.count}）</option>)}
            </optgroup>):(facets[field.key]||[]).map(option=><option key={option.value} value={option.value}
              disabled={facetSelection(state[field.key]).slice(1).includes(option.value)}>
              {facetLabel(field.key,option.value,state.projects)}（{option.count}）
            </option>)}
          </select>
          {facetSelection(state[field.key]).length>0&&<span className="directory-preset-hint">已选 {facetSelection(state[field.key]).length} 项</span>}
        </label>)}
        <label className="directory-facet-field" htmlFor="reuse-filter"><span>复用条件</span>
          <select id="reuse-filter" aria-label="按复用条件筛选" value={state.reuse} onChange={event=>onReuse(event.target.value)}>
            <option value="">全部复用</option>
            {reuseOptions.map(filter=><option key={filter.id} value={filter.id}>{filter.label}</option>)}
          </select>
        </label>
        <button type="button" className="directory-clear directory-reset" onClick={event=>applyFilterRemoval(event,onClear)} disabled={!activeCount}>清除筛选条件</button>
        <div className="directory-facet-heading"><strong>列表显示</strong><span>{count} 项</span></div>
        {onDensity&&<div className="directory-density-control" role="group" aria-label="目录密度">{([['comfortable','舒适'],['compact','紧凑']] as const).map(([value,label])=><button key={value} type="button" aria-pressed={state.preferences.density===value} onClick={()=>onDensity(value)}>{label}</button>)}</div>}
        <label className="directory-facet-field" htmlFor="directory-group"><span>结果分组</span>
          <select id="directory-group" value={group} onChange={event=>onGroup(event.target.value as GroupMode)}>
            {groupOptions.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <details className="directory-management"><summary>筛选方案与列表设置</summary><div className="directory-preset-editor">
          <label htmlFor="directory-preset-name">保存当前筛选方案</label>
          <div className="directory-preset-quick">
            <input id="directory-preset-name" maxLength={40} placeholder="方案名称" value={presetName} onChange={event=>setPresetName(event.target.value)}/>
            <button type="button" onClick={savePreset} disabled={!presetName.trim()}>保存</button>
          </div>
          <span className="directory-preset-hint">同名方案将更新，最多 20 个，仅保存在本机。</span>
          {presetChoice&&<button className="directory-clear directory-reset" type="button" onClick={deletePreset}>删除所选方案</button>}
          <div className="directory-backup-actions">
            <button type="button" onClick={downloadPresets} disabled={!presets.length}>导出 JSON</button>
            <label className="directory-import-label">导入 JSON<input type="file" accept=".json,application/json" onChange={restorePresets}/></label>
          </div>
          <span className="directory-preset-hint" role="status">{presetStatus}</span>
        </div>
        <label className="directory-full-list"><input type="checkbox" checked={fullDirectory} onChange={event=>onFullDirectory(event.target.checked)}/> 完整列表（关闭虚拟滚动）</label></details>
      </div>
    </>,toolsRoot)}
  </>;
}
