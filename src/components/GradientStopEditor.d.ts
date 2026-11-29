// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
export type { MaterialEditorProps } from './material-contract.js';
import type { MaterialEditorProps } from './material-contract.js';
type PositionKey = 'gradientMidPosition' | 'gradientMid2Position';
export interface GradientEditorProps extends MaterialEditorProps {
    onStart: (key: PositionKey) => void;
    onMove: (key: PositionKey, value: number) => void;
    onEnd: () => void;
}
export declare function GradientStopEditor({ values, disabled, onPatch, onStart, onMove, onEnd, onEditStart, onEditEnd, numberProps }: GradientEditorProps): React.JSX.Element;
