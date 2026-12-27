// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { ReactNode } from 'react';
import type { Asset, CopyText, Notify } from '../typed/workbench-types.js';
import { type SourceFile } from '../typed/core/source-files.js';
export declare function SourceDeliveryActions({ asset, selectedFile, source, isCurrent, onCopyText, notify, children }: {
    asset: Asset | null | undefined;
    selectedFile: SourceFile | undefined;
    source: {
        text: string;
        ready: boolean;
    };
    isCurrent: boolean;
    onCopyText: CopyText;
    notify: Notify;
    children: ReactNode;
}): import("react").JSX.Element;
