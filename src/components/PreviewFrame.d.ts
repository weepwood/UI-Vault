// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, PreviewMode, Action } from '../typed/workbench-types.js';
declare function PreviewContent({ asset, mode, customWidth, onCustomWidth, error, loading, onRetryCatalog, searchStatus, retrySearch, externalEvidence, missingAssetId, onSearch }: {
    asset: Asset | null | undefined;
    mode: PreviewMode;
    customWidth?: number;
    onCustomWidth?: (width: number) => void;
    error?: string | null;
    onRetryCatalog?: Action;
    searchStatus?: string;
    retrySearch?: Action | undefined;
    loading?: boolean;
    externalEvidence?: import("../typed/core/project-operations.js").PreviewSnapshotRow | null | undefined;
    missingAssetId?: string | null;
    onSearch?: Action;
}): import("react").JSX.Element;
export declare const PreviewFrame: import("react").MemoExoticComponent<typeof PreviewContent>;
export {};
