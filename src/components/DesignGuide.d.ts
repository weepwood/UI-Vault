// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import type { SourceAsset } from '../typed/core/source-files.js';
export declare function MarkdownGuide({ text }: {
    text: unknown;
}): React.JSX.Element;
export interface DesignGuideProps {
    asset: SourceAsset;
    onCopyText: (text: string, label: string) => void;
    notify: (message: string) => void;
}
export declare function DesignGuide({ asset, onCopyText, notify }: DesignGuideProps): React.JSX.Element;
