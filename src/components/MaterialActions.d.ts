// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
export { GradientStopEditor } from './GradientStopEditor.jsx';
export { ShadowActions } from './ShadowLayerEditor.jsx';
export type CurveKey = 'curveX1' | 'curveY1' | 'curveX2' | 'curveY2';
export interface CurvePresetValues {
    curveX1?: number;
    curveY1?: number;
    curveX2?: number;
    curveY2?: number;
}
export interface CurvePresetsProps {
    values: CurvePresetValues;
    disabled?: boolean;
    onPatch: (patch: Record<CurveKey, number>) => void;
}
export declare function CurvePresets({ values, disabled, onPatch }: CurvePresetsProps): React.ReactElement;
