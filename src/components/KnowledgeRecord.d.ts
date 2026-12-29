// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Notify, CopyText, Action } from '../typed/workbench-types.js';
type KnowledgeRecordProps = {
    asset: Asset;
    version: string;
    notify: Notify;
    onCopyText: CopyText;
    onOpenSource: (path: string) => void;
    onOpenGuide: Action;
    onOpenRegistry: Action;
};
export declare function KnowledgeRecord(props: KnowledgeRecordProps): import("react").JSX.Element;
export {};
