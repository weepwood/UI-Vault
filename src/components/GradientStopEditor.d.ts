import type {InputHTMLAttributes,ReactNode} from 'react';
import type {MaterialValues,MaterialKey,MaterialNumberKey} from './material-contract.js';
export interface MaterialEditorProps {
 values:MaterialValues; disabled?:boolean; onPatch:(patch:Partial<MaterialValues>)=>void;
 onEditStart:(key:MaterialKey)=>void; onEditEnd:(key:MaterialKey)=>void;
 numberProps:(key:MaterialNumberKey)=>InputHTMLAttributes<HTMLInputElement>;
}
export function GradientStopEditor(props:MaterialEditorProps&{
 onStart:(key:'gradientMidPosition'|'gradientMid2Position')=>void;
 onMove:(key:'gradientMidPosition'|'gradientMid2Position',value:number)=>void;
 onEnd:()=>void;
}):ReactNode;
