// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { WorkbenchAsset } from '../assets/core/workbench-state.js';
import type { WorkbenchSession } from './workbench-reducer.js';
export declare function useCatalogResults(state: WorkbenchSession): {
    filtered: WorkbenchAsset[];
    tags: string[];
    facets: {
        tag: {
            value: string;
        }[];
    };
};
