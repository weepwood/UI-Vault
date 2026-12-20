// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Labels, Action, Choose } from '../typed/workbench-types.js';
import React from 'react';
declare const SEARCH_MOTION_DURATION: {
    pointer: number;
    touch: number;
    keyboard: number;
};
export declare function CompactSearchPanel({ inputRef, value, onChange, items, labels, loading, error, onRetry, recentIds, onChoose, onClose, open, motionInput, onExitComplete }: {
    inputRef: React.RefObject<HTMLInputElement | null>;
    value: string;
    onChange: Choose;
    items: readonly Asset[];
    labels: Labels;
    loading: boolean;
    error: string | null;
    onRetry: Action;
    recentIds?: readonly string[];
    onChoose: Choose;
    onClose: (restore?: boolean) => void;
    open?: boolean;
    motionInput: React.RefObject<keyof typeof SEARCH_MOTION_DURATION>;
    onExitComplete: Action;
}): React.JSX.Element;
export {};
