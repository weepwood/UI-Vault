// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, CopyText, Notify } from '../typed/workbench-types.js';
export declare function SourceReader({ asset, active, inline, version, detailReady, onCopyText, notify }: {
    asset: Asset;
    active: boolean;
    inline?: boolean;
    version?: string;
    detailReady?: boolean;
    onCopyText: CopyText;
    notify: Notify;
}): false | import("react").JSX.Element;
