// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import { type NumberFieldRange } from './number-field.js';
export interface NumberFieldProps extends NumberFieldRange {
    value: number;
    label: string;
    unit?: string;
    disabled?: boolean;
    onCommit: (value: number) => void;
}
/** The host owns committed values; incomplete drafts and scrub previews stay local. */
export declare function NumberField({ value, label, unit, min, max, step, disabled, onCommit }: NumberFieldProps): React.JSX.Element;
