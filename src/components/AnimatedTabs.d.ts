// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
export interface AnimatedTabItem {
    value: string;
    label: React.ReactNode;
    content: React.ReactNode;
    disabled?: boolean;
}
export interface AnimatedTabsProps {
    items: readonly AnimatedTabItem[];
    value: string;
    onValueChange: (value: string) => void;
    label: string;
    disabled?: boolean;
    duration?: number;
    /** Use manual for panels with expensive work: focus moves without selecting. */
    activationMode?: 'automatic' | 'manual';
}
/** A visual-only FLIP indicator; Radix owns tab semantics, focus and keyboard navigation. */
export declare function AnimatedTabs({ items, value, onValueChange, label, disabled, duration, activationMode }: AnimatedTabsProps): React.JSX.Element;
