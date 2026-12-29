// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { type ReactNode } from 'react';
import type { Asset, CopyText, Notify } from '../typed/workbench-types.js';
import { type SourceFile } from '../typed/core/source-files.js';
import { type getAssetCapabilities } from '../typed/core/project-delivery.js';
export declare function sourceLink(asset: Asset, file?: {
    path: string;
}): URL | undefined;
interface DeliveryProps {
    asset: Asset;
    selectedFile: SourceFile | undefined;
    source: {
        text: string;
        ready: boolean;
    };
    onCopyText: CopyText;
    notify: Notify;
}
export declare function SourceUsage({ asset, capabilities, selectedFile, source, version, detailReady, onCopyText, notify }: DeliveryProps & {
    capabilities: ReturnType<typeof getAssetCapabilities>;
    version: string;
    detailReady: boolean;
}): import("react").JSX.Element;
export declare function SourceDeliveryActions({ asset, selectedFile, source, onCopyText, notify, children }: DeliveryProps & {
    children: ReactNode;
}): import("react").JSX.Element;
export {};
