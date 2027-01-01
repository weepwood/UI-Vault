// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { WorkbenchSession } from './workbench-reducer.js';
import type { SortMode, GroupMode, FacetKey, WorkbenchFilters } from './typed/core/workbench-state.js';
import type { WorkbenchView, HistoryMode } from './typed/core/workbench-router.js';
import type { ExternalEvidenceRow } from './typed/core/preview-ready.js';
type NavigationOptions = {
    historyMode?: HistoryMode;
};
export { workbenchReducer } from './workbench-reducer.js';
import type { CatalogAssetDetail } from './typed/core/catalog-manifest.js';
import type { CatalogAsset } from './typed/core/catalog-types.js';
/**
 * 全工作台唯一 React 状态源：
 * Session + 过滤器 + 收藏 + 偏好 + 视图 + 移动导航。
 * 浏览器历史、持久化和主题是 Store 外部副作用，统一由 Hooks 执行。
 */
export declare function useWorkbench(): {
    state: WorkbenchSession;
    codeOpen: boolean;
    setCodeOpen: import("react").Dispatch<import("react").SetStateAction<boolean>>;
    filtered: CatalogAsset[];
    tags: string[];
    facets: import("./typed/core/catalog.js").CatalogFacetOptions;
    browse: {
        groups: import("./typed/core/catalog-consolidation.js").DirectoryHeading<CatalogAsset>[];
        sections: Map<string, import("./typed/core/catalog-consolidation.js").DirectoryHeading<CatalogAsset>[]>;
        expanded: Set<string>;
        allOpen: boolean;
        toggle: (id: string, open?: boolean) => void;
        jump: {
            id: string;
            index: {
                heads: Map<string, import("./typed/core/catalog-consolidation.js").DirectoryHeading<CatalogAsset>>;
                parents: Map<string, string>;
            };
        } | null;
        clearJump(): void;
        locate(id: string): void;
        toggleAll(): void;
        heads: Map<string, import("./typed/core/catalog-consolidation.js").DirectoryHeading<CatalogAsset>>;
        parents: Map<string, string>;
    } | null;
    scopeCounts: {
        curatedOnly: number;
        importedOnly: number;
    };
    filteredActive: boolean;
    detailReady: boolean;
    retryDetail: (() => void) | undefined;
    previewHealthSnapshot: {
        assets: Record<string, ExternalEvidenceRow>;
    } | null;
    notice: string;
    noticeRevision: number;
    notify: (message: string) => void;
    dispatch: import("react").ActionDispatch<[action: import("./workbench-reducer.js").WorkbenchAction]>;
    readFull: () => Promise<Map<string, CatalogAssetDetail>>;
    retryCatalog: () => void;
    openView: (view: WorkbenchView, { historyMode }?: NavigationOptions) => void;
    leaveSettings: () => void;
    selectAsset: (id: string, options?: NavigationOptions) => void;
    filter: (kind: string, value?: unknown) => void;
    changeSearch: (value: string) => void;
    changeSort: (value: SortMode) => void;
    changeTag: (value: unknown) => void;
    changeReuse: (value: string) => void;
    changeFacet: (key: FacetKey, value: unknown) => void;
    changeGroup: (value: GroupMode) => void;
    applyPreset: (filters: Partial<WorkbenchFilters>) => void;
    clearFacets: () => void;
    reset: () => void;
    favorite: (id?: string) => void;
    favoriteCount: number;
    importFavorites: (ids: readonly string[]) => Promise<{
        persisted: boolean;
        added: number;
        total: number;
    }>;
    clearFavorites: () => Promise<{
        cleared: number;
        persisted: boolean;
    }>;
    changePreference: (key: string, value: unknown) => void;
    resetPreferences: () => void;
    changePreview: (value: unknown) => void;
    changeCustomWidth: (value: unknown) => void;
    changeVersion: (id: string) => void;
    menu: (value: boolean) => void;
    copyText: (text: string, message: string) => Promise<boolean>;
    copyLink: () => void;
    copyCategoryLink: () => void;
    copySource: (id: string) => Promise<void>;
};
export declare function useFullText({ state, readFull, dispatch }: ReturnType<typeof useWorkbench>, paletteText: string): {
    ready: boolean;
    pending: boolean;
    retry: (() => void) | undefined;
};
