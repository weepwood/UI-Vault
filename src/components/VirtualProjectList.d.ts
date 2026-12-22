// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { ReactNode } from 'react';
export interface VirtualProjectListProps<T extends {
    id: string;
}> {
    jump?: {
        id: string;
    } | null | undefined;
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
}>({ items, jump, selectedId, scrollRoot, density, renderRow, grouped, sessionKey }: VirtualProjectListProps<T>): import("react").JSX.Element;
