// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Notify, CopyText } from '../typed/workbench-types.js';
interface AIProps {
    asset: Asset;
    version: string;
    notify: Notify;
    onCopyText: CopyText;
    detailReady?: boolean;
}
export declare function AIQuickCopy({ asset, version, notify, onCopyText, detailReady }: AIProps): import("react").JSX.Element;
export declare function AIContextPanel({ asset, version, onCopyText, notify, detailReady }: AIProps): import("react").JSX.Element;
export {};
