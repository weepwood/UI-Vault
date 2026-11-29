import type {ButtonHTMLAttributes,ReactElement} from 'react';
import type {ButtonPresentation} from '../shared/primitive-contract.js';
export type UiButtonProps=Omit<ButtonHTMLAttributes<HTMLButtonElement>,keyof ButtonPresentation>&ButtonPresentation;
export declare function UiButton(props:UiButtonProps):ReactElement;
