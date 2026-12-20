// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { WorkbenchSession } from './workbench-reducer.js';
export declare function useCatalogResults(state: WorkbenchSession): {
    filtered: import("./typed/workbench-types.js").Asset[];
    tags: string[];
    facets: import("./typed/core/catalog.js").CatalogFacetOptions;
};
