import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {MouseEvent as ReactMouseEvent} from 'react';
import {readCommandRecent} from './core/global-search.js';

// 全局搜索命令面板的开关、焦点归还与快捷键。弹层是 body portal，
// 隔离背景时不卸载底下的预览 iframe。
/** 命令面板用到的挂载节点；dialog 只读取 open 状态。 */
export interface CommandPaletteNodes {shell:HTMLElement;skipLink:HTMLElement;dialog:{readonly open:boolean}}
export interface CommandPaletteOptions {
 nodes:CommandPaletteNodes;mobile:boolean;menu:(value:boolean)=>void;menuOpen:boolean;settingsActive:boolean;
 closeDirectoryAndRestoreFocus:()=>void;
}
type SearchInput='pointer'|'touch'|'keyboard';

export function useCommandPalette({nodes,mobile,menu,menuOpen,settingsActive,closeDirectoryAndRestoreFocus}:CommandPaletteOptions){
  const [compactSearchOpen,setCompactSearchOpen]=useState(false);
  const [searchMounted,setSearchMounted]=useState(false);
  const searchInputMode=useRef<SearchInput>('keyboard');
  const searchFocusFrame=useRef(0);
  const [paletteQuery,setPaletteQuery]=useState('');
  const [commandRecent,setCommandRecent]=useState(()=>readCommandRecent());
  const compactSearchInputRef=useRef<HTMLInputElement|null>(null);
  const searchReturnFocus=useRef<HTMLElement|null>(null);
  // 命令面板是 body portal，隔离背景时不卸载底下的预览 iframe。
  useLayoutEffect(()=>{
    if(!compactSearchOpen)return;
    const background=[nodes.shell,nodes.skipLink];
    const states=background.map(node=>node.hasAttribute('inert'));
    background.forEach(node=>node.setAttribute('inert',''));
    return ()=>background.forEach((node,index)=>node.toggleAttribute('inert',states[index]));
  },[nodes,compactSearchOpen]);
  const openPalette=useCallback((event?:ReactMouseEvent<HTMLElement>)=>{
    cancelAnimationFrame(searchFocusFrame.current);
    // Chromium 的 MouseEvent 带有 pointerType / sourceCapabilities，标准类型里没有声明。
    const native=event?.nativeEvent as (MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents:boolean}})|undefined;
    const mode=!native||native.detail===0?'keyboard':
      native.pointerType==='touch'||native.sourceCapabilities?.firesTouchEvents?'touch':'pointer';
    searchInputMode.current=mode;
    searchReturnFocus.current=document.activeElement as HTMLElement|null;
    setPaletteQuery('');
    setSearchMounted(true);
    setCompactSearchOpen(true);
    if(mobile)menu(false);
  },[mobile,menu]);
  const closePalette=useCallback((restoreFocus=false)=>{
    setCompactSearchOpen(false);
    cancelAnimationFrame(searchFocusFrame.current);
    if(restoreFocus)searchFocusFrame.current=requestAnimationFrame(()=>{
      const previous=searchReturnFocus.current;
      const fallback=document.getElementById(settingsActive?'settings-title':'preview-search');
      if(previous?.isConnected&&!previous.closest('[inert],[hidden]')&&previous.getClientRects().length){
        previous.focus({preventScroll:true});
        if(document.activeElement===previous&&previous!==document.body)return;
      }
      fallback?.focus({preventScroll:true});
    });
  },[settingsActive]);
  const finishSearchExit=useCallback(()=>setSearchMounted(false),[]);
  useEffect(()=>()=>cancelAnimationFrame(searchFocusFrame.current),[]);
  useEffect(()=>{
    const onKey=(event:KeyboardEvent)=>{
      // 项目说明是原生模态框，快捷键不应在它下方开启另一层面板。
      if(event.defaultPrevented||event.isComposing||event.keyCode===229||nodes.dialog.open)return;
      // 快捷键也可能直接派发到 document，只有元素才能查找所属控件。
      const target=event.target instanceof Element?event.target:null;
      if(event.key==='Escape'&&compactSearchOpen){
        if(target?.closest('#compact-search-dialog'))return; // 弹窗内部：先清空，再退出。
        event.preventDefault();
        closePalette(true);
        return;
      }
      if(event.key==='Escape'&&menuOpen){
        event.preventDefault();
        closeDirectoryAndRestoreFocus();
        return;
      }
      const editable=Boolean(target?.closest('input,textarea,select,[contenteditable="true"]'));
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
        event.preventDefault();
        if(compactSearchOpen){
          compactSearchInputRef.current?.focus({preventScroll:true});
          compactSearchInputRef.current?.select();
        }else openPalette();
      }else if(!editable&&event.key==='/'&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
        event.preventDefault();
        if(compactSearchOpen)compactSearchInputRef.current?.focus({preventScroll:true});
        else openPalette();
      }
    };
    document.addEventListener('keydown',onKey);
    return ()=>document.removeEventListener('keydown',onKey);
  },[nodes,menuOpen,compactSearchOpen,closePalette,openPalette,closeDirectoryAndRestoreFocus]);
  return {searchMounted,compactSearchOpen,setCompactSearchOpen,compactSearchInputRef,searchInputMode,
    paletteQuery,setPaletteQuery,commandRecent,setCommandRecent,openPalette,closePalette,finishSearchExit};
}
