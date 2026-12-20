// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Notify, CopyText } from '../typed/workbench-types.js';
interface AIProps {
    asset: Asset;
    version: string;
    notify: Notify;
    onCopyText: CopyText;
}
export declare function AIQuickCopy({ asset, version, notify, onCopyText }: AIProps): import("react").JSX.Element;
export declare function AIContextPanel({ asset, version, onCopyText, notify }: AIProps): import("react").JSX.Element;
export {};
