// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Notify, CopyText, Action } from '../typed/workbench-types.js';
export declare function KnowledgeRecord({ asset, version, notify, onCopyText, onOpenSource, onOpenGuide, onOpenRegistry }: {
    asset: Asset;
    version: string;
    notify: Notify;
    onCopyText: CopyText;
    onOpenSource: (path: string) => void;
    onOpenGuide: Action;
    onOpenRegistry: Action;
}): import("react").JSX.Element;
