import {useMemo} from 'react';
import type {Asset,Action,CopyText,Notify} from '../workbench-types.js';
import {Icon as UIIcon} from './WorkbenchSelect.jsx';
import {DemoParameterPanel} from './DemoParameterPanel.jsx';
export {DemoParameterPanel};
import {ParameterDockResize} from './ParameterDockResize.jsx';
import {motionOptionsFor} from '../core/motion-playground.js';

// 参数面板首屏不挂载：首次打开实时参数或源码入口时才按需加载整套参数编辑器与动效选项。
export function ParameterDock({dock,dockKey,asset,assets,defaultDock,onSelect,onClose,onSource,notify,onCopyText}:{
  dock:HTMLElement;dockKey:string;asset:Asset;assets:readonly Asset[];defaultDock:boolean;
  onSelect:(id:string)=>void;onClose:Action;onSource:Action;notify:Notify;onCopyText:CopyText;
}){
  const motionOptions=useMemo(()=>defaultDock?motionOptionsFor(assets):[],[defaultDock,assets]);
  return <div className="parameter-dock-inner">
    <div className="parameter-dock-header"><ParameterDockResize dock={dock}/><strong id="parameter-dock-title" tabIndex={-1}>{defaultDock?'实时参数':'实时参数 · '+asset.title}</strong>
      {defaultDock&&<select className="motion-switch" aria-label="切换可调组件" value={asset.id} onChange={event=>onSelect(event.target.value)}>
        {motionOptions.map(([group,items])=><optgroup key={group} label={group}>
          {items.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
        </optgroup>)}
      </select>}
      {defaultDock&&<button type="button" className="motion-source" onClick={onSource}><UIIcon name="code-xml"/>源码</button>}<button type="button" aria-label="关闭实时参数" onClick={onClose}><UIIcon name="x"/></button></div>
    <DemoParameterPanel key={dockKey} asset={asset} notify={notify} liveEditing onCopy={onCopyText}/>
  </div>;
}
