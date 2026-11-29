import type {InputHTMLAttributes,ReactElement} from 'react';
export type UiSwitchProps=Omit<InputHTMLAttributes<HTMLInputElement>,'type'|'role'>;
export declare function UiSwitch(props:UiSwitchProps):ReactElement;
