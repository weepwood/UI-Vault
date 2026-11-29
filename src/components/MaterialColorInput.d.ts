// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
export interface HexColorInputProps {
    color: string;
    disabled?: boolean;
    label?: string;
    onCommit: (color: string) => void;
}
export declare function HexColorInput({ color, disabled, onCommit, label }: HexColorInputProps): React.JSX.Element;
