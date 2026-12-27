// 面板与弹窗动效的共享参数：按输入方式与展开/收起阶段取时长，统一曲线与降级判断。
// 仅被浏览器端组件调用；纯函数可在 Node 测试中直接验证。
export type PanelMotionInput='pointer'|'touch'|'keyboard';
export type PanelMotionPhase='open'|'close';
export type PanelMotionKind='search'|'directory'|'viewport';
export interface PanelMotionTable {
  open:Record<PanelMotionInput,number>;
  close:Record<PanelMotionInput,number>;
}

export const PANEL_MOTION_EASE:Record<PanelMotionPhase,string>={
  open:'cubic-bezier(.2,.8,.2,1)',
  close:'cubic-bezier(.4,0,1,1)'
};

export const PANEL_MOTION:Record<PanelMotionKind,PanelMotionTable>={
  search:{
    open:{pointer:200,touch:320,keyboard:160},
    close:{pointer:150,touch:220,keyboard:120}
  },
  directory:{
    open:{pointer:200,touch:300,keyboard:160},
    close:{pointer:140,touch:200,keyboard:100}
  },
  viewport:{
    open:{pointer:180,touch:280,keyboard:150},
    close:{pointer:130,touch:190,keyboard:100}
  }
};

/** 项目说明弹窗只做退场淡出与 4px 下移，时长独立于输入方式。 */
export const DIALOG_CLOSE_DURATION=140;

export function panelMotionDuration(kind:PanelMotionKind,phase:PanelMotionPhase,input:PanelMotionInput|null|undefined):number{
  const table=PANEL_MOTION[kind][phase];
  return table[input??'keyboard']??table.keyboard;
}

/** 系统减少动效、应用内减少动画与强制颜色都跳过过渡，直接显示或隐藏。 */
export function panelMotionReduced():boolean{
  return matchMedia('(prefers-reduced-motion: reduce)').matches||
    document.documentElement.dataset.motion==='reduced'||
    matchMedia('(forced-colors: active)').matches;
}

/**
 * 订阅系统与页面级的动效偏好变化，以及窗口尺寸变化。
 * 偏好变化由调用方决定是否降级；窗口变化直接终止进行中的形变，避免锚点错位。
 */
export function watchPanelMotion(onPreferenceChange:()=>void,onResize:()=>void):()=>void{
  const queries=[matchMedia('(prefers-reduced-motion: reduce)'),matchMedia('(forced-colors: active)')];
  const observer=new MutationObserver(onPreferenceChange);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  for(const query of queries)query.addEventListener?.('change',onPreferenceChange);
  window.addEventListener('resize',onResize);
  return ()=>{
    observer.disconnect();
    for(const query of queries)query.removeEventListener?.('change',onPreferenceChange);
    window.removeEventListener('resize',onResize);
  };
}

/**
 * 触发按钮中心相对面板左上角的坐标，用作 transform-origin：
 * 面板缩放时始终从触发点方向展开与收回，不覆盖锚点按钮。
 */
export function panelOrigin(panel:{left:number;top:number},anchor:{left:number;top:number;width:number;height:number}):string{
  return `${anchor.left+anchor.width/2-panel.left}px ${anchor.top+anchor.height/2-panel.top}px`;
}
