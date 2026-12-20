import type React from 'react';
export interface MaterialEditorProps {
 values:MaterialValues; disabled?:boolean; onPatch:(patch:Partial<MaterialValues>)=>void;
 onEditStart:(key:MaterialKey)=>void; onEditEnd:(key:MaterialKey)=>void;
 numberProps:(key:MaterialNumberKey)=>React.InputHTMLAttributes<HTMLInputElement>;
}
export interface MaterialValues {
 surface:string; gradient:boolean; gradientEnd:string; gradientAngle:number;
 gradientMid:boolean; gradientMidColor:string; gradientMidPosition:number;
 gradientMid2:boolean; gradientMid2Color:string; gradientMid2Position:number;
 shadowColor:string; shadowOpacity:number; shadowBlur:number; shadowY:number;
 shadow2Color:string; shadow2Opacity:number; shadow2Blur:number;
 shadow2X:number; shadow2Y:number; shadow2Spread:number; shadowReversed:boolean;
}
export type MaterialKey=keyof MaterialValues;
export type MaterialNumberKey={ [K in MaterialKey]:MaterialValues[K] extends number?K:never }[MaterialKey];
export interface MaterialField { key:MaterialKey; label:string; type:'color'|'boolean'|'number'; default:string|number|boolean; min?:number; max?:number; step?:number; unit?:string }
import {WARM_LAYOUT_FIELDS,normalizeParameters,warmLayoutCssValues} from '../core/demo-parameters.js';
type LegacyField=Omit<MaterialField,'key'>&{key:string;group?:string};
const legacyFields=WARM_LAYOUT_FIELDS as readonly LegacyField[];
const expectedKinds={
 surface:'color',gradient:'boolean',gradientEnd:'color',gradientAngle:'number',
 gradientMid:'boolean',gradientMidColor:'color',gradientMidPosition:'number',
 gradientMid2:'boolean',gradientMid2Color:'color',gradientMid2Position:'number',
 shadowColor:'color',shadowOpacity:'number',shadowBlur:'number',shadowY:'number',
 shadow2Color:'color',shadow2Opacity:'number',shadow2Blur:'number',
 shadow2X:'number',shadow2Y:'number',shadow2Spread:'number',shadowReversed:'boolean'
} satisfies {[K in MaterialKey]:MaterialValues[K] extends string?'color':MaterialValues[K] extends number?'number':'boolean'};
const fields=legacyFields.filter(f=>f.key==='surface'||f.group==='表面渐变'||f.group==='阴影');
if(fields.length!==Object.keys(expectedKinds).length||new Set(fields.map(f=>f.key)).size!==fields.length||
 fields.some(f=>!Object.hasOwn(expectedKinds,f.key)||expectedKinds[f.key as MaterialKey]!==f.type))
 throw Error('材质参数表与类型契约不一致');
export const MATERIAL_FIELDS:readonly MaterialField[]=Object.freeze(fields as MaterialField[]);
const defaults=Object.fromEntries(MATERIAL_FIELDS.map(f=>[f.key,f.default]));
export const MATERIAL_DEFAULTS:Readonly<MaterialValues>=Object.freeze(normalizeMaterial(defaults));
const warmDefaults=Object.freeze(Object.fromEntries(legacyFields.map(f=>[f.key,f.default])));
export function normalizeMaterial(values:unknown,options?:{complete?:true}):MaterialValues;
export function normalizeMaterial(values:unknown,options:{complete:false}):Partial<MaterialValues>;
export function normalizeMaterial(values:unknown,{complete=true}:{complete?:boolean}={}):Partial<MaterialValues>{
 // Legacy validator checks every key and value, and completeness when requested.
 return normalizeParameters(MATERIAL_FIELDS as import("../core/demo-parameters.js").ParameterSchema,values,{complete}) as Partial<MaterialValues>;
}
export function materialStyle(values:MaterialValues):{backgroundColor:string;backgroundImage:string;boxShadow:string}{
 const normalized=normalizeMaterial(values);
 const css=warmLayoutCssValues({...warmDefaults,...normalized}) as Record<string,string>;
 const backgroundImage=css['--warm-card-gradient'],boxShadow=css['--warm-card-shadow'];
 if(typeof backgroundImage!=='string'||typeof boxShadow!=='string')throw Error('材质 CSS 生成契约不完整');
 return {backgroundColor:normalized.surface,backgroundImage,boxShadow};
}
