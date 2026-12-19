import React from 'react';
export {GradientStopEditor} from './GradientStopEditor.jsx';
export {ShadowActions} from './ShadowLayerEditor.jsx';
export type CurveKey='curveX1'|'curveY1'|'curveX2'|'curveY2';
export interface CurvePresetValues {curveX1?:number;curveY1?:number;curveX2?:number;curveY2?:number}
export interface CurvePresetsProps {values:CurvePresetValues;disabled?:boolean;onPatch:(patch:Record<CurveKey,number>)=>void}
const CURVES:readonly {label:string;points:readonly [number,number,number,number]}[]=Object.freeze([
 {label:'线性',points:[0,0,100,100]},
 {label:'缓入',points:[42,0,100,100]},
 {label:'缓出',points:[0,0,58,100]},
 {label:'缓入缓出',points:[42,0,58,100]},
 {label:'柔和',points:[20,80,20,100]}
]);
const CURVE_KEYS:readonly CurveKey[]=['curveX1','curveY1','curveX2','curveY2'];
export function CurvePresets({values,disabled,onPatch}:CurvePresetsProps):React.ReactElement{
 return <React.Fragment><div className="material-action-row"><strong>曲线预设</strong>{CURVES.map(({label,points})=><button type="button" key={label} aria-pressed={points.every((n,i)=>{const k=CURVE_KEYS[i];return k!==undefined&&n===values[k];})} disabled={disabled} onClick={()=>onPatch({curveX1:points[0],curveY1:points[1],curveX2:points[2],curveY2:points[3]})}>{label}</button>)}</div></React.Fragment>;
}
