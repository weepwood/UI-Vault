// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Notify } from '../typed/workbench-types.js';
import type { CompositionBundle } from '../typed/core/knowledge-composition.js';
import type { KnowledgeIndex } from '../typed/core/knowledge-search.js';
type PrivateRef = Pick<NonNullable<Asset['privateProfile']>['composition'][number], 'asset' | 'snapshot' | 'revision'>;
export declare function DesignPlan({ composition, index, assets, onRestore, notify }: {
    composition: CompositionBundle;
    index: KnowledgeIndex;
    assets: Asset[];
    notify: Notify;
    onRestore: (keys: string[], context: string, refs?: PrivateRef[]) => void;
}): import("react").JSX.Element;
export {};
