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
}
/** A visual-only FLIP indicator; Radix owns tab semantics, focus and keyboard navigation. */
export declare function AnimatedTabs({ items, value, onValueChange, label, disabled, duration }: AnimatedTabsProps): React.JSX.Element;
