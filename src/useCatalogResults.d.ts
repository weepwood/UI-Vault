// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { WorkbenchSession } from './workbench-reducer.js';
export type Browse = NonNullable<ReturnType<typeof useCatalogResults>['browse']>;
export declare function createCatalogSelector(): (state: WorkbenchSession) => {
    ordered: import("./typed/workbench-types.js").Asset[];
    selectedFacets: {
        source: import("./typed/core/workbench-state.js").FacetValue;
        style: import("./typed/core/workbench-state.js").FacetValue;
        projectId: import("./typed/core/workbench-state.js").FacetValue;
        tag: import("./typed/core/workbench-state.js").FacetValue;
        technology: import("./typed/core/workbench-state.js").FacetValue;
    };
    hasFacets: boolean;
    matches: import("./typed/workbench-types.js").Asset[];
    scopeCounts: {
        curatedOnly: number;
        importedOnly: number;
    };
};
export declare function useCatalogResults(state: WorkbenchSession, selector?: ReturnType<typeof createCatalogSelector>): {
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
        clearJump(): void;
        locate(id: string): void;
        toggleAll(): void;
        heads: Map<string, import("./typed/core/catalog-consolidation.js").DirectoryHeading<import("./typed/workbench-types.js").Asset>>;
        parents: Map<string, string>;
    } | null;
    scopeCounts: {
        curatedOnly: number;
        importedOnly: number;
    };
};
