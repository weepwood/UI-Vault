// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { WorkbenchSession } from './workbench-reducer.js';
export type Browse = NonNullable<ReturnType<typeof useCatalogResults>['browse']>;
export declare function useCatalogResults(state: WorkbenchSession): {
    filtered: import("./typed/workbench-types.js").Asset[];
    tags: string[];
    facets: import("./typed/core/catalog.js").CatalogFacetOptions;
    browse: {
        groups: import("./typed/core/catalog-consolidation.js").DirectoryHeading<import("./typed/workbench-types.js").Asset>[];
        sections: Map<string, import("./typed/core/catalog-consolidation.js").DirectoryHeading<import("./typed/workbench-types.js").Asset>[]>;
        expanded: Set<string>;
        allOpen: boolean;
        toggle: (id: string, open?: boolean) => void;
        jump: {
            id: string;
            index: {
                heads: Map<string, import("./typed/core/catalog-consolidation.js").DirectoryHeading<import("./typed/workbench-types.js").Asset>>;
                parents: Map<string, string>;
            };
        } | null;
        locate(id: string): void;
        toggleAll(): void;
        heads: Map<string, import("./typed/core/catalog-consolidation.js").DirectoryHeading<import("./typed/workbench-types.js").Asset>>;
        parents: Map<string, string>;
    } | null;
};
