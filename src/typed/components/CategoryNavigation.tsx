import {useLayoutEffect,useRef} from 'react';
import type {MouseEvent as ReactMouseEvent} from 'react';
import {Icon} from './Icon.jsx';
import type {CatalogCategory} from '../core/catalog-types.js';

// 资源分类导航：主站侧栏与组件展厅共用同一实现。
const categoryIcons:Record<string,string>={'design-style':'layers',style:'palette',component:'component',effect:'zap',layout:'panels-top-left',demo:'play',resource:'book-open',reference:'bookmark'};

function categoryFrames(from:DOMRect,to:DOMRect):Keyframe[]{
  // 以目标中心为原点。沿竖轴前缘先行，长距离只拉伸部分行高，避免扫过整片目录。
  const pose=(y:number,xScale:number,yScale:number):Keyframe=>({transform:`translateY(${y}px) scale(${xScale},${yScale})`});
  const dy=from.top-to.top+(from.height-to.height)/2;
  const stretch=Math.min(.46,Math.abs(dy)/to.height*.3);
  return [pose(dy,from.width/to.width,from.height/to.height),
    pose(dy*.5,1-stretch*.16,1+stretch),pose(0,1,1)];
}

interface IndicatorIntent {id:string;keyboard:boolean;from:DOMRect}

function useCategoryIndicator(current:string,settingsActive:boolean|undefined){
  const marker=useRef<HTMLSpanElement>(null),pending=useRef<IndicatorIntent|null>(null),active=useRef<{stop:()=>void}|null>(null);
  useLayoutEffect(()=>{
    const node=marker.current,list=node?.parentElement,win=node?.ownerDocument.defaultView;
    // 挂载后 marker 必然存在；守卫只为收窄类型，不改变 list.id!=='category-nav' 时的提前返回。
    if(!node||!list||!win||list.id!=='category-nav')return;
    const settle=()=>{pending.current=null;active.current?.stop();};
    const media=win.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
    const observer=new win.MutationObserver(settle);
    observer.observe(node.ownerDocument.documentElement,{attributes:true,attributeFilter:['data-motion','data-density','data-theme']});
    const shell=list.closest('.app-shell');
    if(shell)observer.observe(shell,{attributes:true,attributeFilter:['class']});
    media.addEventListener('change',settle);
    win.addEventListener('resize',settle);
    return ()=>{
      observer.disconnect();
      media.removeEventListener('change',settle);
      win.removeEventListener('resize',settle);
      settle();
    };
  },[]);

  useLayoutEffect(()=>{
    const node=marker.current,list=node?.parentElement,win=node?.ownerDocument.defaultView;
    const intent=pending.current;
    pending.current=null;
    active.current?.stop();
    if(!node||!list||!win||!intent||intent.id!==current||settingsActive)return;
    const target=list.querySelector('.nav-button.is-active');
    if(!target||!win.getComputedStyle(list).getPropertyValue('--category-glide').trim())return;
    const to=target.getBoundingClientRect(),from=intent.from;
    if(!to.width||!to.height||!from.width||!from.height||Math.abs(to.left-from.left+(to.width-from.width)/2)>1)return;
    // 读取真实选中样式，移动时仅底板替代背景；按钮、文字、焦点和热区均不位移。
    list.setAttribute('data-category-motion','measure');
    const style=win.getComputedStyle(target),bounds=list.getBoundingClientRect();
    const duration=parseFloat(style.getPropertyValue(intent.keyboard?'--motion-base':'--motion-slow'))||(intent.keyboard?160:220);
    Object.assign(node.style,{top:(to.top-bounds.top-list.clientTop)+'px',left:(to.left-bounds.left-list.clientLeft)+'px',
      width:to.width+'px',height:to.height+'px',background:style.background,border:style.border,
      borderRadius:style.borderRadius,boxShadow:style.boxShadow});
    node.hidden=false;
    const animation=node.animate(categoryFrames(from,to),{duration,easing:'cubic-bezier(.32,.72,0,1)',fill:'both'});
    list.setAttribute('data-category-motion','moving');
    const stop=()=>{
      if(active.current?.stop!==stop)return;
      active.current=null;
      animation.cancel();
      node.hidden=true;
      // 恢复真实底色后再允许 hover 过渡，避免落位时第二次淡入。
      list.setAttribute('data-category-motion','land');
      void win.getComputedStyle(target).backgroundColor;
      list.removeAttribute('data-category-motion');
    };
    active.current={stop};
    animation.onfinish=animation.oncancel=stop;
  },[current,settingsActive]);

  function prepare(id:string,event:ReactMouseEvent<HTMLButtonElement>){
    const node=marker.current;
    if(id===current||settingsActive||node?.parentElement?.id!=='category-nav'||typeof node.animate!=='function')return;
    const previous=active.current?node:node.parentElement?.querySelector('.nav-button.is-active');
    if(previous)pending.current={id,keyboard:event.detail===0,from:previous.getBoundingClientRect()};
  }
  return {marker,prepare};
}

export interface CategoryNavigationProps {
 categories:readonly CatalogCategory[];current:string;settingsActive?:boolean;onChange:(id:string)=>void;
 counts?:ReadonlyMap<string,number>;
}
export function CategoryNavigation({categories,current,settingsActive,onChange,counts}:CategoryNavigationProps){
  const {marker,prepare}=useCategoryIndicator(current,settingsActive);
  return <><span ref={marker} className="category-indicator" aria-hidden="true" hidden/>
    {categories.map(({id,label,icon})=>{
      const active=!settingsActive&&current===id;
      const count=counts?.get(id)??0;
      return <button key={id} type="button" className={'nav-button'+(active?' is-active':'')}
        data-category={id} aria-pressed={active} aria-label={label} title={label}
        aria-description={counts?count+' 项资源':undefined}
        onClick={event=>{prepare(id,event);onChange(id);}}>
        <span className="nav-index" aria-hidden="true"><Icon name={typeof icon==='string'?icon:categoryIcons[id]||'layout-grid'}/></span>
        <span>{label}</span>
        {counts&&<span className="filter-count">{count}</span>}
      </button>;
    })}</>;
}
