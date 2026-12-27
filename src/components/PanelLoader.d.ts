// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { KeyboardEvent, RefObject } from 'react';
import type { Action } from '../typed/workbench-types.js';
export declare function usePanelModule<T>(active: boolean, load: () => Promise<T>): {
    value: T | null;
    failed: boolean;
    retry: () => void;
};
interface PendingProps {
    name: string;
    failed: boolean;
    retry: Action;
    close: Action;
}
export declare function PanelPending({ name, failed, retry, close }: PendingProps): import("react").JSX.Element;
export declare function DialogPending({ root, opener, ...props }: PendingProps & {
    root: HTMLDialogElement;
    opener: RefObject<HTMLElement | null>;
}): import("react").JSX.Element;
export declare function trapSearchTab(event: KeyboardEvent): void;
export declare function tabKeys(event: KeyboardEvent): void;
export {};
