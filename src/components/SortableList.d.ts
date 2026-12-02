// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import './dnd-kit-react19.js';
export interface SortableItem {
    id: string;
    label: string;
    content?: React.ReactNode;
}
export interface SortableListProps {
    items: readonly SortableItem[];
    onReorder: (ids: string[]) => void;
    label: string;
    disabled?: boolean;
    /** Also offer click/tap controls that do not require dragging. */
    showMoveButtons?: boolean;
}
export declare function reorderIds(ids: readonly string[], active: string, over: string): string[];
/** Controlled single-column ordering. dnd-kit owns drag sensors and collisions. */
export declare function SortableList({ items, onReorder, label, disabled, showMoveButtons }: SortableListProps): React.JSX.Element;
