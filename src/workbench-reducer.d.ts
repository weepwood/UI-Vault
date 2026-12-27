// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { CatalogDetailMap } from './typed/core/catalog-manifest.js';
import type { WorkbenchAsset, WorkbenchCategory, WorkbenchFilters, WorkbenchProject, WorkbenchState, FacetKey, GroupMode, SortMode } from './typed/core/workbench-state.js';
/** 工作台偏好：键与 assets/core/settings.js 的 DEFAULT_SETTINGS 一致，取值由设置面板校验。 */
export type WorkbenchPreferences = import('./typed/core/settings.js').Settings;
/** useWorkbench 的会话状态：目录筛选协议加上收藏、偏好、视图与加载状态。 */
export interface WorkbenchSession extends WorkbenchState {
    favorites: Set<string>;
    preferences: WorkbenchPreferences;
    missingAssetId: string | null;
    view: string;
    versionId: string;
    menuOpen: boolean;
    loading: boolean;
    error: string | null;
    catalogRevision: number;
}
export type WorkbenchAction = {
    type: 'catalog';
    assets: WorkbenchAsset[];
    categories: WorkbenchCategory[];
    projects: WorkbenchProject[];
    routeAsset?: string | null;
    routeVariant?: string | null;
} | {
    type: 'details';
    details: CatalogDetailMap;
} | {
    type: 'retryCatalog';
} | {
    type: 'error';
    message: string;
} | {
    type: 'filter';
    kind: string;
    value?: unknown;
} | {
    type: 'reset';
} | {
    type: 'query';
    value: string;
} | {
    type: 'sort';
    value: SortMode;
} | {
    type: 'group';
    value: GroupMode;
} | {
    type: 'preset';
    filters: Partial<WorkbenchFilters>;
} | {
    type: 'tag';
    value: unknown;
} | {
    type: 'reuse';
    value: string;
} | {
    type: 'facet';
    key: FacetKey;
    value: unknown;
} | {
    type: 'clearFacets';
} | {
    type: 'select';
    id: string;
} | {
    type: 'version';
    id: string | null;
} | {
    type: 'favorite';
    id: string;
    liked?: boolean;
} | {
    type: 'syncFavorites';
    favorites: Set<string>;
} | {
    type: 'preference';
    key: string;
    value: unknown;
} | {
    type: 'preferences';
    values: WorkbenchPreferences;
} | {
    type: 'resetPreferences';
} | {
    type: 'previewMode';
    value: unknown;
} | {
    type: 'previewWidth';
    value: unknown;
} | {
    type: 'view';
    value: string;
} | {
    type: 'menu';
    value: boolean;
} | {
    type: 'navigate';
    view: string;
    asset?: string | null;
    variant?: string | null;
    filters?: WorkbenchFilters | undefined;
};
export declare function createWorkbenchReducer(selectVisible: (state: WorkbenchSession) => WorkbenchAsset[]): (current: WorkbenchSession, action: WorkbenchAction) => WorkbenchSession;
export declare const workbenchReducer: (current: WorkbenchSession, action: WorkbenchAction) => WorkbenchSession;
