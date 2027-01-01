// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Action, Choose, FacetKey, GroupMode, SortMode, WorkbenchFilters } from '../typed/workbench-types.js';
import type { WorkbenchSession } from '../workbench-reducer.js';
import type { CatalogFacetOptions, ReuseFilter } from '../typed/core/catalog.js';
declare const scopes: readonly [{
    readonly key: "curatedOnly";
    readonly label: "手工精调";
    readonly id: "curated";
}, {
    readonly key: "importedOnly";
    readonly label: "跨仓资源";
    readonly id: "imported";
}];
type ScopeKey = typeof scopes[number]['key'];
export declare function ListControls({ state, browse, facets, scopeCounts, onScope, onSort, onFacet, onReuse, onClear, onGroup, onApplyPreset, fullDirectory, onFullDirectory, reuseFilters, count, searching, retrySearch, toolsRoot, onDensity, favoriteCount, onSearchFavorites, onCopyCategory, onClearQuery }: {
    scopeCounts: Record<ScopeKey, number>;
    onScope: (key: ScopeKey) => void;
    favoriteCount?: number;
    onSearchFavorites?: React.MouseEventHandler<HTMLButtonElement>;
    onCopyCategory?: Action;
    onClearQuery?: Action;
    browse?: import('../useCatalogResults.js').Browse | null;
    state: WorkbenchSession;
    facets: CatalogFacetOptions;
    onSort: (value: SortMode) => void;
    onFacet: (key: FacetKey, value: unknown) => void;
    onReuse: Choose;
    onClear: Action;
    onGroup: (value: GroupMode) => void;
    onApplyPreset: (filters: WorkbenchFilters) => void;
    fullDirectory: boolean;
    onFullDirectory: (value: boolean) => void;
    reuseFilters: readonly ReuseFilter[];
    count: number;
    searching?: boolean;
    retrySearch?: Action | undefined;
    toolsRoot: HTMLElement;
    onDensity: Choose;
}): import("react").JSX.Element;
export {};
