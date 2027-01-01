// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { CatalogAsset, CatalogCategory, CatalogProject } from '../../src/typed/core/catalog-types.js';
export type FacetValue = string | string[];
export type FacetKey = 'tag' | 'style' | 'technology' | 'source' | 'projectId';
export type FilterMode = 'favoritesOnly' | 'importedOnly' | 'curatedOnly';
export type SortMode = 'featured' | 'newest' | 'az' | 'project';
export type GroupMode = 'none' | 'project' | 'category' | 'style' | 'technology' | 'source' | 'reuse';
export type PreviewMode = 'fluid' | 'mobile' | 'tablet' | 'desktop' | 'custom';
export type WorkbenchAsset = CatalogAsset;
export type WorkbenchCategory = CatalogCategory;
export type WorkbenchProject = CatalogProject;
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
/** 目录状态写入 URL 时使用的参数名；资产深链接的 asset/variant/view 与主题参数不受影响。 */
export declare const DIRECTORY_PARAMS: readonly [readonly ["query", "q"], readonly ["category", "category"], readonly ["tag", "tag"], readonly ["style", "style"], readonly ["technology", "tech"], readonly ["source", "source"], readonly ["projectId", "project"], readonly ["reuse", "reuse"], readonly ["sort", "sort"], readonly ["groupBy", "group"], readonly ["favoritesOnly", "fav"], readonly ["importedOnly", "imported"], readonly ["curatedOnly", "curated"]];
/** 允许显式 undefined 的目录筛选输入（URL 参数与路由部分字段）。 */
export type WorkbenchFilterInput = Partial<{
    [K in keyof WorkbenchFilters]: WorkbenchFilters[K] | undefined;
}>;
/** 合并并校验目录筛选；非法排序/分组/复用取值回落默认，项目耦合（sort=project → groupBy=project）保持一致。 */
export declare function normalizeDirectoryFilters(input?: WorkbenchFilterInput): WorkbenchFilters;
/** 把目录筛选写回状态对象；返回是否有字段发生变化，供历史导航判断是否需要重选可见项目。 */
export declare function applyDirectoryFilters(state: WorkbenchState, filters: WorkbenchFilterInput): boolean;
/** 从 URL 查询参数读取目录状态；缺少或非法参数回落默认，旧链接的未知参数被忽略。 */
export declare function readDirectoryFilters(params: URLSearchParams): WorkbenchFilters;
/** 将目录状态写入 URL 查询参数（只改动目录相关键，保留 asset/variant/view/theme 等既有参数）。 */
export declare function writeDirectoryFilters(url: URL, filters: WorkbenchFilterInput): URL;
/** @returns {object} 会话状态对象，字段兼容 core/catalog.js 的筛选协议。 */
export declare function createWorkbenchState(): WorkbenchState;
/** 目录源数据只更新本地会话，不改变筛选、预览及收藏状态。 */
export declare function setCatalogData(state: WorkbenchState, assets: WorkbenchAsset[], categories: WorkbenchCategory[], projects?: WorkbenchProject[]): WorkbenchState;
/** 分类、收藏、来源和分面取交集。「全部」清空范围，保留用户选择的排序和分组。 */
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
