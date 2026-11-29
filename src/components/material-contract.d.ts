// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type React from 'react';
export interface MaterialEditorProps {
    values: MaterialValues;
    disabled?: boolean;
    onPatch: (patch: Partial<MaterialValues>) => void;
    onEditStart: (key: MaterialKey) => void;
    onEditEnd: (key: MaterialKey) => void;
    numberProps: (key: MaterialNumberKey) => React.InputHTMLAttributes<HTMLInputElement>;
}
export interface MaterialValues {
    surface: string;
    gradient: boolean;
    gradientEnd: string;
    gradientAngle: number;
    gradientMid: boolean;
    gradientMidColor: string;
    gradientMidPosition: number;
    gradientMid2: boolean;
    gradientMid2Color: string;
    gradientMid2Position: number;
    shadowColor: string;
    shadowOpacity: number;
    shadowBlur: number;
    shadowY: number;
    shadow2Color: string;
    shadow2Opacity: number;
    shadow2Blur: number;
    shadow2X: number;
    shadow2Y: number;
    shadow2Spread: number;
    shadowReversed: boolean;
}
export type MaterialKey = keyof MaterialValues;
export type MaterialNumberKey = {
    [K in MaterialKey]: MaterialValues[K] extends number ? K : never;
}[MaterialKey];
export interface MaterialField {
    key: MaterialKey;
    label: string;
    type: 'color' | 'boolean' | 'number';
    default: string | number | boolean;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
}
export declare const MATERIAL_FIELDS: readonly MaterialField[];
export declare const MATERIAL_DEFAULTS: Readonly<MaterialValues>;
export declare function normalizeMaterial(values: unknown, options?: {
    complete?: true;
}): MaterialValues;
export declare function normalizeMaterial(values: unknown, options: {
    complete: false;
}): Partial<MaterialValues>;
export declare function materialStyle(values: MaterialValues): {
    backgroundColor: string;
    backgroundImage: string;
    boxShadow: string;
};
