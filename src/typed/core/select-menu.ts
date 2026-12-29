// 保留 select 的标签、表单、约束校验和受控值。弹层在打开时才创建，所有选项来自当前 DOM。
// 单文件示例由 scripts/lib/select-embeds.mjs 内嵌此函数。不要引入外部运行依赖。
const selector='select:not([multiple],[hidden],[aria-hidden="true"],[data-native-picker]):is(:not([size]),[size="1"],[size="0"])';
const arrow=(up:boolean)=>`url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="#778290" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'+(up?' transform="rotate(180 12 12)"':'')+'/></svg>'
)}")`;
const css=`
${selector}{
  -webkit-appearance:none!important;appearance:none!important;box-sizing:border-box;
  background-image:${arrow(false)}!important;background-size:16px 16px!important;
  background-repeat:no-repeat!important;background-position:right 10px center!important;
  padding-inline-end:34px!important;text-overflow:ellipsis;min-width:0;max-width:100%;touch-action:manipulation
}
${selector}:enabled{cursor:pointer}
${selector}:dir(rtl){background-position:left 10px center!important}
${selector}[data-uv-open]{background-image:${arrow(true)}!important;border-color:var(--accent,#497392)}
${selector}[data-uv-open]:focus-visible{outline:2px solid var(--focus,var(--accent,#497392));outline-offset:2px}
[data-uv-menu]{
  all:initial;display:block;position:fixed;inset:auto;box-sizing:border-box;z-index:2147483647;
  padding:5px;margin:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;
  background:var(--uv-paper);color:var(--uv-ink);border:1px solid var(--uv-line);
  border-radius:10px;box-shadow:0 12px 36px #0f172a20,0 2px 7px #0f172a12;
  font:400 14px/1.45 system-ui,sans-serif;text-align:start;user-select:none;
  --uv-paper:#fff;--uv-ink:#242b34;--uv-line:#d9dee5;--uv-hover:#eef1f5;--uv-picked:#e1ebfa;
}
[data-uv-menu][data-dark]{
  color-scheme:dark;--uv-paper:#22262d;--uv-ink:#f3f5f8;--uv-line:#474e57;--uv-hover:#353b45;--uv-picked:#354a65;
}
[data-uv-menu] [role=option],[data-uv-menu] [data-uv-label]{
  all:unset;box-sizing:border-box;display:flex;align-items:center;min-height:36px;
  border-radius:6px;padding:7px 10px;gap:10px;overflow-wrap:anywhere;cursor:pointer
}
[data-uv-menu] [data-uv-label]{cursor:default;font-weight:600;font-size:12px;min-height:28px;opacity:.75;padding-block:6px}
[data-uv-menu] [aria-selected=true]{font-weight:600;background:var(--uv-picked)}
[data-uv-menu] [aria-selected=true]::after{content:"";flex:none;margin-inline-start:auto;width:9px;height:5px;border:solid currentColor;border-width:0 0 2px 2px;transform:translateY(-1px) rotate(-45deg)}
[data-uv-menu] [aria-disabled=true]{opacity:.55;cursor:not-allowed}
[data-uv-menu] [data-current]{background:var(--uv-hover)}
[data-uv-menu][data-keyboard] [data-current]{outline:2px solid var(--uv-accent,currentColor);outline-offset:-2px}
@supports (color:color-mix(in srgb,red,blue)){
  [data-uv-menu] [aria-selected=true]{background:color-mix(in srgb,var(--uv-accent,#5181c4) 16%,var(--uv-paper))}
}
@media(any-pointer:coarse){[data-uv-menu] [role=option]{min-height:44px}}
@media(forced-colors:active){
  [data-uv-menu]{border-color:CanvasText}
  [data-uv-menu] [data-current]{background:Highlight;color:HighlightText;forced-color-adjust:none}
  [data-uv-menu] [aria-disabled=true]{color:GrayText;opacity:1}
}
`;

type MenuHooks={beforeOpen?:()=>void;register?:(item:{close:()=>void})=>()=>void};
export function installSelectMenus(doc:Document,hooks:MenuHooks={}):()=>void{
  if(!doc.defaultView||!doc.head||doc.querySelector('style[data-uv-select]'))return ()=>{};
  const win=doc.defaultView;
  const style=doc.createElement('style');
  style.dataset.uvSelect='';
  style.textContent=css;
  doc.head.append(style);
  const lifetime=new win.AbortController();
  const capture={capture:true,signal:lifetime.signal};
  let active:HTMLSelectElement|null=null,menu:HTMLDivElement|null=null;
  let highlighted=-1,serial=0,prefix='',typedAt=0;
  let entries:{item:HTMLOptionElement;row:HTMLDivElement}[]=[];
  let release:(()=>void)|undefined;
  const previous=new Map<string,string|null>();
  const enabled=(node:EventTarget|null):node is HTMLSelectElement=>
    node instanceof win.HTMLSelectElement&&node.matches(selector)&&!node.matches(':disabled');
  function close(){
    release?.();release=undefined;
    menu?.remove();
    active?.removeAttribute('data-uv-open');
    for(const [name,value] of previous){
      if(value===null)active?.removeAttribute(name);
      else active?.setAttribute(name,value);
    }
    previous.clear();
    active=null;menu=null;entries=[];highlighted=-1;prefix='';
  }
  function highlight(index:number,scroll=true){
    const entry=entries[index];
    if(!entry||!menu||!active||entry.item.matches(':disabled'))return;
    entries[highlighted]?.row.removeAttribute('data-current');
    highlighted=index;
    const row=entry.row;
    row.dataset.current='';
    active.setAttribute('aria-activedescendant',row.id);
    if(!scroll)return;
    const bottom=row.offsetTop+row.offsetHeight;
    if(row.offsetTop<menu.scrollTop)menu.scrollTop=row.offsetTop;
    else if(bottom>menu.scrollTop+menu.clientHeight)menu.scrollTop=bottom-menu.clientHeight;
  }
  function choose(index:number){
    const target=active,item=entries[index]?.item;
    if(!enabled(target)||!item||item.closest('select')!==target||item.matches(':disabled'))return;
    close();
    target.focus({preventScroll:true});
    if(item.selected)return;
    target.selectedIndex=item.index;
    target.dispatchEvent(new win.Event('input',{bubbles:true}));
    target.dispatchEvent(new win.Event('change',{bubbles:true}));
  }
  function open(target:HTMLSelectElement){
    close();hooks.beforeOpen?.();
    target.focus({preventScroll:true});
    if(!target.isConnected||!enabled(target))return;
    const popup=doc.createElement('div');
    popup.dataset.uvMenu='';
    popup.id='uv-choices-'+(++serial);
    popup.setAttribute('role','listbox');
    const label=target.getAttribute('aria-label')||target.labels?.[0]?.innerText.trim()||target.title||'可选项';
    const labelledBy=target.getAttribute('aria-labelledby');
    if(labelledBy)popup.setAttribute('aria-labelledby',labelledBy);
    else popup.setAttribute('aria-label',label);
    const computed=win.getComputedStyle(target);
    const accent=computed.getPropertyValue('--accent').trim();
    if(accent&&win.CSS?.supports('color',accent))popup.style.setProperty('--uv-accent',accent);
    popup.style.direction=computed.direction;
    popup.style.fontFamily=computed.fontFamily;
    popup.style.fontSize=Math.min(16,Math.max(13,parseFloat(computed.fontSize)||14))+'px';
    const [r=0,g=0,b=0]=computed.color.match(/[\d.]+/g)?.map(Number)??[];
    popup.toggleAttribute('data-dark',.2126*r+.7152*g+.0722*b>156);
    let lastGroup:HTMLOptGroupElement|null=null;
    for(const item of target.options){
      const group=item.closest('optgroup');
      if(group?.hidden||item.hidden||(item.disabled&&!item.value&&item.selected))continue;
      if(group&&group!==lastGroup){
        const title=doc.createElement('div');
        title.dataset.uvLabel='';title.textContent=group.label;popup.append(title);
      }
      lastGroup=group;
      const row=doc.createElement('div');
      row.id=popup.id+'-'+item.index;
      row.textContent=item.label||'—';
      row.setAttribute('role','option');
      row.setAttribute('aria-selected',String(item.selected));
      if(group)row.setAttribute('aria-label',group.label+'，'+row.textContent);
      if(item.matches(':disabled'))row.setAttribute('aria-disabled','true');
      row.dataset.index=String(entries.length);
      popup.append(row);
      entries.push({item,row});
    }
    const first=entries.findIndex(e=>!e.item.matches(':disabled'));
    if(first<0){entries=[];return;}
    active=target;menu=popup;
    for(const name of ['aria-expanded','aria-controls','aria-activedescendant'])previous.set(name,target.getAttribute(name));
    const canFloat=typeof popup.showPopover==='function';
    if(canFloat)popup.setAttribute('popover','manual');
    // 保持弹层属于当前对话框，让设置了 aria-modal 的页面也能读到选项。
    const container=target.closest(canFloat?'dialog[open],[role="dialog"],[role="alertdialog"]':'dialog[open]')||doc.body;
    container.append(popup);
    if(canFloat)try{popup.showPopover();}catch{popup.removeAttribute('popover');}
    target.dataset.uvOpen='';
    target.setAttribute('aria-expanded','true');
    target.setAttribute('aria-controls',popup.id);
    const rect=target.getBoundingClientRect(),view=win.visualViewport;
    const edge=8,gap=5,top=(view?.offsetTop??0)+edge,left=(view?.offsetLeft??0)+edge;
    const right=left+(view?.width||win.innerWidth)-edge*2,bottom=top+(view?.height||win.innerHeight)-edge*2;
    const width=Math.min(Math.max(rect.width,200),Math.max(1,right-left));
    popup.style.width=width+'px';
    const below=bottom-rect.bottom-gap,above=rect.top-top-gap;
    const up=below<Math.min(popup.scrollHeight+2,324)&&above>below;
    const room=up?above:below;
    popup.style.maxHeight=Math.max(1,Math.min(324,room<56?bottom-top:room))+'px';
    const x=computed.direction==='rtl'?rect.right-width:rect.left;
    popup.style.left=Math.max(left,Math.min(right-width,x))+'px';
    const y=up?rect.top-gap-popup.offsetHeight:rect.bottom+gap;
    popup.style.top=Math.max(top,Math.min(bottom-popup.offsetHeight,y))+'px';
    const selected=entries.findIndex(e=>e.item.selected&&!e.item.matches(':disabled'));
    highlight(selected<0?first:selected);
    const stop=hooks.register?.({close});
    const observer=new win.MutationObserver(()=>{
      if(target!==active)return;
      if(!target.isConnected||!enabled(target)||!target.getClientRects().length||!popup.isConnected)close();
    });
    observer.observe(doc.body,{childList:true,subtree:true});
    observer.observe(target,{attributes:true,attributeFilter:['disabled','hidden','aria-hidden']});
    const optionsObserver=new win.MutationObserver(close);
    optionsObserver.observe(target,{childList:true,subtree:true,attributes:true,characterData:true,attributeFilter:['label','value','hidden','disabled','selected']});
    const events=new win.AbortController(),signal=events.signal;
    release=()=>{events.abort();observer.disconnect();optionsObserver.disconnect();stop?.();};
    const indexOf=(event:Event)=>event.target instanceof win.Element?Number(event.target.closest<HTMLElement>('[role=option]')?.dataset.index):-1;
    popup.addEventListener('mousedown',e=>e.preventDefault(),{signal});
    popup.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||!e.movementX&&!e.movementY)return;
      popup.removeAttribute('data-keyboard');
      highlight(indexOf(e),false);
    },{signal});
    popup.addEventListener('click',e=>{e.stopPropagation();choose(indexOf(e));},{signal});
    const moved=(e:Event)=>{
      if(e.target===popup)return;
      const now=target.getBoundingClientRect();
      if(Math.abs(now.top-rect.top)>1||Math.abs(now.left-rect.left)>1||!now.height)close();
    };
    doc.addEventListener('scroll',moved,{capture:true,passive:true,signal});
    view?.addEventListener('resize',close,{signal});
    view?.addEventListener('scroll',close,{signal});
    target.addEventListener('blur',close,{signal});
    target.addEventListener('change',close,{signal});
    target.form?.addEventListener('reset',close,{signal});
    target.closest('dialog')?.addEventListener('close',close,{signal});
    if(!win.matchMedia?.('(prefers-reduced-motion:reduce)').matches&&!doc.documentElement.matches('[data-motion=reduce]')){
      popup.animate?.([{opacity:0,transform:'translateY('+(up?3:-3)+'px)'},{opacity:1,transform:'none'}],{duration:130,easing:'ease-out'});
    }
  }
  function toggle(target:HTMLSelectElement){if(active===target)close();else open(target);}
  // 触屏只在轻点结束时接管选择，保留纵向滚动与双指缩放。
  let tap:{target:HTMLSelectElement;x:number;y:number}|undefined;
  doc.addEventListener('touchstart',event=>{
    const point=event.touches[0];
    tap=event.touches.length===1&&point&&enabled(event.target)
      ?{target:event.target,x:point.clientX,y:point.clientY}:undefined;
  },{...capture,passive:true});
  doc.addEventListener('touchcancel',()=>{tap=undefined;},capture);
  doc.addEventListener('touchend',event=>{
    const start=tap,point=event.changedTouches[0];
    tap=undefined;
    if(!start||!point||!event.cancelable||event.target!==start.target||!enabled(start.target))return;
    if(Math.hypot(start.x-point.clientX,start.y-point.clientY)>8)return;
    event.preventDefault();
    toggle(start.target);
  },{...capture,passive:false});
  doc.addEventListener('pointerdown',event=>{
    if(menu&&!event.composedPath().includes(menu)&&event.target!==active)close();
    if(event.pointerType!=='touch'&&enabled(event.target)&&event.button===0)event.preventDefault();
  },capture);
  doc.addEventListener('mousedown',event=>{
    if(enabled(event.target)&&event.button===0)event.preventDefault();
  },capture);
  doc.addEventListener('click',event=>{
    if(!enabled(event.target))return;
    event.preventDefault();toggle(event.target);
  },capture);
  doc.addEventListener('keydown',event=>{
    if(!enabled(event.target)||event.isComposing||event.ctrlKey||event.metaKey)return;
    const select=event.target,key=event.key;
    if(key==='Tab'){close();return;}
    if(key==='Escape'&&active!==select)return;
    const typed=key.length===1&&key!==' '&&!event.altKey;
    if(!typed&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown','Enter',' ','Escape','F4'].includes(key))return;
    event.preventDefault();event.stopPropagation();
    if(key==='Escape'||active&&(key==='F4'||event.altKey&&key==='ArrowUp')){close();return;}
    const wasOpen=active===select;
    if(!wasOpen)open(select);
    if(!active)return;
    menu?.setAttribute('data-keyboard','');
    if(key==='Enter'||key===' '||key==='F4'){if(wasOpen&&!event.repeat)choose(highlighted);return;}
    if(!wasOpen&&(key.startsWith('Arrow')||key.startsWith('Page')))return;
    const available=entries.map((_,i)=>i).filter(i=>!entries[i]!.item.matches(':disabled'));
    const current=available.indexOf(highlighted);
    if(typed){
      const now=Date.now(),c=key.toLocaleLowerCase();
      prefix=now-typedAt>650||prefix===c?c:prefix+c;typedAt=now;
      for(let i=1;i<=available.length;i++){
        const index=available[(current+i)%available.length]!;
        if(entries[index]!.item.label.trim().toLocaleLowerCase().startsWith(prefix)){highlight(index);break;}
      }
      return;
    }
    const delta=key==='PageDown'?6:key==='PageUp'?-6:key==='ArrowUp'||key==='ArrowLeft'?-1:1;
    const next=key==='Home'?0:key==='End'?available.length-1:Math.max(0,Math.min(current+delta,available.length-1));
    highlight(available[next]!);
  },capture);
  win.addEventListener('resize',close,{signal:lifetime.signal});
  win.addEventListener('blur',close,{signal:lifetime.signal});
  win.addEventListener('pagehide',close,{signal:lifetime.signal});
  return ()=>{close();lifetime.abort();style.remove();};
}
