import React from 'react';
export {GradientStopEditor} from './GradientStopEditor.jsx';
export {ShadowActions} from './ShadowLayerEditor.jsx';
const CURVES=Object.freeze([
  {label:'线性',points:[0,0,100,100]},
  {label:'缓入',points:[42,0,100,100]},
  {label:'缓出',points:[0,0,58,100]},
  {label:'缓入缓出',points:[42,0,58,100]},
  {label:'柔和',points:[20,80,20,100]}
]);
export function CurvePresets({values,disabled,onPatch}){
  return <React.Fragment><div className="material-action-row"><strong>曲线预设</strong>{CURVES.map(({label,points})=><button type="button" key={label} aria-pressed={points.every((n,i)=>n===values[['curveX1','curveY1','curveX2','curveY2'][i]])} disabled={disabled} onClick={()=>onPatch(Object.fromEntries(['curveX1','curveY1','curveX2','curveY2'].map((key,i)=>[key,points[i]])))}>{label}</button>)}</div></React.Fragment>;
}
