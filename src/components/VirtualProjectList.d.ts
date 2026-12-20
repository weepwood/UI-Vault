// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { ReactNode } from 'react';
export interface VirtualProjectListProps<T extends {
    id: string;
}> {
    items: readonly T[];
    selectedId: string | null | undefined;
    scrollRoot: HTMLElement;
    density: string;
    renderRow: (item: T, index: number) => ReactNode;
    grouped?: boolean;
    sessionKey?: string;
}
export declare function VirtualProjectList<T extends {
    id: string;
}>({ items, selectedId, scrollRoot, density, renderRow, grouped, sessionKey }: VirtualProjectListProps<T>): import("react").JSX.Element;
