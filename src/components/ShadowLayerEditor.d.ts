import type {ReactNode} from 'react';
import type {InputHTMLAttributes} from 'react';
import type {MaterialValues,MaterialKey,MaterialNumberKey} from './material-contract.js';
export function ShadowActions(props:{
 values:MaterialValues; disabled?:boolean; onPatch:(patch:Partial<MaterialValues>)=>void;
 onEditStart:(key:MaterialKey)=>void; onEditEnd:(key:MaterialKey)=>void;
 numberProps:(key:MaterialNumberKey)=>InputHTMLAttributes<HTMLInputElement>;
}):ReactNode;
