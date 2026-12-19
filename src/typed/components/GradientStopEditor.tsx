import React from 'react';
import {HexColorInput} from './MaterialColorInput.jsx';
export type {MaterialEditorProps} from './material-contract.js';
import type {MaterialEditorProps} from './material-contract.js';
type PositionKey='gradientMidPosition'|'gradientMid2Position';
type ColorKey='surface'|'gradientMidColor'|'gradientMid2Color'|'gradientEnd';
export interface GradientEditorProps extends MaterialEditorProps {
 onStart:(key:PositionKey)=>void; onMove:(key:PositionKey,value:number)=>void; onEnd:()=>void;
}
export function GradientStopEditor({values,disabled=false,onPatch,onStart,onMove,onEnd,onEditStart,onEditEnd,numberProps}:GradientEditorProps){
  const ref=React.useRef<HTMLDivElement>(null),active=React.useRef<{key:PositionKey;id:number}|null>(null);
  const [selected,setSelected]=React.useState<ColorKey>('surface');
  const allMiddle:{key:PositionKey;label:string;color:string;position:number;enabled:boolean}[]=[{key:'gradientMidPosition',label:'第一中色标',color:values.gradientMidColor,position:values.gradientMidPosition,enabled:values.gradientMid},{key:'gradientMid2Position',label:'第二中色标',color:values.gradientMid2Color,position:values.gradientMid2Position,enabled:values.gradientMid2}];
  const middle=allMiddle.filter(s=>s.enabled);
  const first:{key:ColorKey;label:string;color:string;position:number}={key:'surface',label:'起始色标',color:values.surface,position:0};
  const stops:{key:ColorKey;label:string;color:string;position:number}[]=[first,...middle.map(stop=>({...stop,key:(stop.key==='gradientMidPosition'?'gradientMidColor':'gradientMid2Color') as ColorKey})),{key:'gradientEnd',label:'结束色标',color:values.gradientEnd,position:100}];
  const chosen=stops.find(stop=>stop.key===selected)||first;
  const sorted=[...middle].sort((a,b)=>a.position-b.position);
  const background='linear-gradient(90deg, '+[values.surface,...sorted.map(s=>s.color+' '+s.position+'%'),values.gradientEnd].join(', ')+')';
  React.useLayoutEffect(()=>{
    const current=active.current;
    if(current&&(disabled||!values.gradient||!(current.key==='gradientMidPosition'?values.gradientMid:values.gradientMid2))){
      active.current=null;onEnd();
    }
  },[disabled,values.gradient,values.gradientMid,values.gradientMid2,onEnd]);
  function start(event:React.PointerEvent<HTMLButtonElement>,key:PositionKey){
    if(disabled||!values.gradient||event.button!==0||!event.isPrimary||active.current)return;
    event.preventDefault();setSelected(key==='gradientMidPosition'?'gradientMidColor':'gradientMid2Color');event.currentTarget.focus({preventScroll:true});event.currentTarget.setPointerCapture(event.pointerId);active.current={key,id:event.pointerId};onStart(key);
  }
  function move(event:React.PointerEvent<HTMLButtonElement>){
    if(disabled||active.current?.id!==event.pointerId)return;
    const rect=ref.current?.getBoundingClientRect();if(!rect?.width)return;
    onMove(active.current.key,Math.max(0,Math.min(100,Math.round((event.clientX-rect.left)/rect.width*100))));
  }
  function end(event:React.PointerEvent<HTMLButtonElement>){if(active.current?.id!==event.pointerId)return;active.current=null;onEnd();}
  return <div className="material-stop-editor"><div className="material-action-title"><strong>渐变色标</strong><button type="button" disabled={disabled} aria-pressed={values.gradient} onClick={()=>onPatch({gradient:!values.gradient})}>{values.gradient?'关闭渐变':'快速启用渐变'}</button></div>
    <div className="material-stop-track" ref={ref} style={{background:values.gradient?background:values.surface}}>
      <span className="material-stop-end" style={{left:'0%',backgroundColor:values.surface}}/>
      <span className="material-stop-end" style={{left:'100%',backgroundColor:values.gradientEnd}}/>
      {middle.map((stop,index)=><button type="button" key={stop.key} data-gradient-stop={stop.key} className="material-stop-handle" role="slider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stop.position} aria-valuetext={stop.position+'%'} aria-label={stop.label} title={stop.label+' '+stop.position+'%'} data-selected={chosen.key===(stop.key==='gradientMidPosition'?'gradientMidColor':'gradientMid2Color')} onFocus={()=>setSelected(stop.key==='gradientMidPosition'?'gradientMidColor':'gradientMid2Color')} disabled={disabled||!values.gradient} style={{left:stop.position+'%',backgroundColor:stop.color,top:15+index*9}} onPointerDown={event=>start(event,stop.key)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={event=>{const delta: number|undefined=({ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1} as Record<string,number>)[event.key];if(!delta&&!['Home','End'].includes(event.key))return;event.preventDefault();onMove(stop.key,event.key==='Home'?0:event.key==='End'?100:Math.max(0,Math.min(100,stop.position+(delta??0)*(event.shiftKey?10:1))));}}/>)}
    </div>
    {values.gradient&&<div className="material-stop-selection"><div className="material-stop-options" aria-label="选择渐变色标">{stops.map(stop=><button type="button" key={stop.key} disabled={disabled} aria-pressed={chosen.key===stop.key} onClick={()=>setSelected(stop.key)}><i style={{backgroundColor:stop.color}} aria-hidden="true"/>{stop.label} {stop.position}%</button>)}</div><div className="material-selected-color">{chosen.label}<input type="color" aria-label="当前色标颜色" disabled={disabled} value={chosen.color} onFocus={()=>onEditStart(chosen.key)} onBlur={()=>onEditEnd(chosen.key)} onChange={e=>onPatch({[chosen.key]:e.target.value})}/><HexColorInput key={chosen.key} color={chosen.color} disabled={disabled} onCommit={color=>onPatch({[chosen.key]:color})}/>{chosen.key==='gradientMidColor'||chosen.key==='gradientMid2Color'?<label className="material-stop-position">位置 <input aria-label="当前色标位置" {...numberProps(chosen.key==='gradientMidColor'?'gradientMidPosition':'gradientMid2Position')}/>%</label>:null}</div></div>}
    {values.gradient&&<div className="material-angle-tools"><strong>渐变方向</strong><span className="material-angle-indicator" aria-hidden="true" style={{transform:`rotate(${values.gradientAngle}deg)`}}>↑</span><output>{values.gradientAngle}°</output>{[0,45,90,135,180,270].map(angle=><button type="button" key={angle} disabled={disabled} aria-label={`渐变方向 ${angle} 度`} aria-pressed={values.gradientAngle===angle} onClick={()=>onPatch({gradientAngle:angle})}>{angle}°</button>)}</div>}
    <div className="material-action-row material-stop-actions">{([["gradientMid","第一中色标"],["gradientMid2","第二中色标"]] as const).map(([key,label])=><button type="button" key={key} aria-pressed={values[key]} disabled={disabled||!values.gradient} onClick={()=>onPatch({[key]:!values[key]})}>{values[key]?"移除 ":"添加 "}{label}</button>)}</div>
  </div>;
}
