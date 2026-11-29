// Generated from canonical TypeScript by npm run types:sync; do not edit.
export type FacetValue = string | string[];
export type FacetKey = 'tag' | 'style' | 'technology' | 'source' | 'projectId';
export type FilterMode = 'favoritesOnly' | 'importedOnly' | 'curatedOnly';
export type SortMode = 'featured' | 'newest' | 'az' | 'project';
export type GroupMode = 'none' | 'project' | 'category' | 'style' | 'technology' | 'source' | 'reuse';
export type PreviewMode = 'fluid' | 'mobile' | 'tablet' | 'desktop' | 'custom';
export interface WorkbenchAsset {
    id: string;
    [key: string]: unknown;
}
export interface WorkbenchCategory {
    id: string;
    label: string;
    [key: string]: unknown;
}
export interface WorkbenchProject {
    id: string;
    [key: string]: unknown;
}
export interface WorkbenchFilters {
    category: string;
    tag: FacetValue;
    style: FacetValue;
    technology: FacetValue;
    source: FacetValue;
    projectId: FacetValue;
    reuse: string;
    query: string;
    sort: SortMode;
    groupBy: GroupMode;
    favoritesOnly: boolean;
    importedOnly: boolean;
    curatedOnly: boolean;
}
export interface WorkbenchState extends WorkbenchFilters {
    assets: WorkbenchAsset[];
    projects: WorkbenchProject[];
    categories: WorkbenchCategory[];
    labels: Record<string, string>;
    active: WorkbenchAsset | null;
    previewSize: PreviewMode;
    customWidth: number;
}
export declare const DEFAULT_FILTERS: Readonly<WorkbenchFilters>;
export declare const FILTER_MODES: readonly FilterMode[];
export declare const SORT_MODES: readonly SortMode[];
export declare const GROUP_MODES: readonly GroupMode[];
/** @returns {object} 会话状态对象，字段兼容 core/catalog.js 的筛选协议。 */
export declare function createWorkbenchState(): WorkbenchState;
/** 目录源数据只更新本地会话，不改变筛选、预览及收藏状态。 */
export declare function setCatalogData(state: WorkbenchState, assets: WorkbenchAsset[], categories: WorkbenchCategory[], projects?: WorkbenchProject[]): WorkbenchState;
/** 切换分类/快捷筛选时保留搜索和排序；不同快捷筛选互斥。 */
export declare function changeCatalogFilter(state: WorkbenchState, kind: unknown, value?: unknown): WorkbenchState;
export declare function resetCatalogFilters(state: WorkbenchState): WorkbenchState;
export declare function setCatalogQuery(state: WorkbenchState, query: unknown): WorkbenchState;
export declare function setCatalogSort(state: WorkbenchState, sort: unknown): WorkbenchState;
export declare function setCatalogGroup(state: WorkbenchState, group: unknown): WorkbenchState;
export declare function setCatalogTag(state: WorkbenchState, tag: unknown): WorkbenchState;
export declare function setCatalogFacet(state: WorkbenchState, key: unknown, value: unknown): WorkbenchState;
export declare function clearCatalogFacets(state: WorkbenchState): WorkbenchState;
export declare function setCatalogReuse(state: WorkbenchState, reuse: string): WorkbenchState;
export declare function hasActiveCatalogFilters(state: WorkbenchState): boolean;
/** 同一个项目再次选中不能重新初始化预览，避免 iframe 被无意义地卸载。 */
export declare function activateAsset(state: WorkbenchState, asset: WorkbenchAsset | null, defaultPreview?: unknown): boolean;
export declare function deactivateAsset(state: WorkbenchState): void;
export declare function changePreviewMode(state: WorkbenchState, mode: unknown): boolean;
export declare function setCustomPreviewWidth(state: WorkbenchState, width: unknown): WorkbenchState;
