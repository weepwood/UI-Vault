// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { snapshotFilters } from '../assets/core/filter-presets.js';
import { filterAssets } from '../assets/core/catalog.js';
import { resolveVersionId } from '../assets/core/asset-versions.js';
import { mergeAssetDetails, hasAssetDetail } from '../assets/core/catalog-manifest.js';
import { DEFAULT_SETTINGS } from '../assets/core/settings.js';
import { setCatalogData, changeCatalogFilter, resetCatalogFilters, setCatalogQuery, setCatalogSort, setCatalogTag, setCatalogReuse, setCatalogFacet, clearCatalogFacets, setCatalogGroup, activateAsset, deactivateAsset, changePreviewMode, setCustomPreviewWidth, applyDirectoryFilters } from '../assets/core/workbench-state.js';
function showMissingAsset(next, id) {
    deactivateAsset(next);
    next.missingAssetId = id;
    next.versionId = 'original';
    return next;
}
export function createWorkbenchReducer(selectVisible) {
    const chooseVisible = (next, preferred) => {
        if (next.missingAssetId != null)
            return next; // 筛选、跨页收藏同步不应悄悄改写失效链接。
        const previousId = next.active?.id;
        const visible = selectVisible(next);
        if (!visible.length) {
            deactivateAsset(next);
            next.versionId = 'original';
            return next;
        }
        const currentActive = next.active;
        const desired = (preferred && visible.find(item => item.id === preferred)) ||
            (currentActive && visible.find(item => item.id === currentActive.id)) || visible[0];
        activateAsset(next, desired ?? null, next.previewSize);
        if (previousId !== next.active?.id)
            next.versionId = 'original';
        return next;
    };
    return (current, action) => reduceWorkbench(current, action, chooseVisible);
}
// 兼容独立调用。工作台实例注入与目录共享的筛选结果，不把缓存放进会话。
export const workbenchReducer = createWorkbenchReducer(state => filterAssets(state.assets, { ...state, includeDetail: Boolean(state.query) && state.assets.every(hasAssetDetail) }, state.favorites));
function reduceWorkbench(current, action, chooseVisible) {
    const next = { ...current };
    switch (action.type) {
        case 'catalog': {
            setCatalogData(next, action.assets, action.categories, action.projects);
            next.loading = false;
            next.error = null;
            // 分享链接可能带有已下线或拼错的分类，目录到达后回落为全部而不是显示空结果。
            if (next.category !== 'all' && !next.categories.some(category => category.id === next.category))
                next.category = 'all';
            const linked = action.assets.find(a => a.id === action.routeAsset);
            if (action.routeAsset != null && !linked)
                return showMissingAsset(next, action.routeAsset);
            next.missingAssetId = null;
            if (linked)
                activateAsset(next, linked, next.previewSize);
            else {
                const preferred = action.assets.find(a => a.source === 'local' && a.curated === true) ||
                    action.assets.find(a => a.source === 'local') || action.assets[0];
                chooseVisible(next, preferred?.id);
            }
            next.versionId = resolveVersionId(next.active, action.routeVariant);
            return next;
        }
        case 'details': {
            // 详情分片到达后只替换正文发生变化的条目；当前选中项必须指向合并后的记录。
            const assets = mergeAssetDetails(next.assets, action.details);
            if (assets === next.assets)
                return current;
            const activeId = next.active?.id;
            next.assets = assets;
            // 仅正文命中的目录链接，首屏索引还选不出项目。等全文就绪再按最新筛选补选，
            // 不覆盖显式选择、版本或失效链接（chooseVisible 保留 missingAssetId）。
            if (!next.active && next.query.trim() && assets.every(hasAssetDetail))
                return chooseVisible(next);
            next.active = assets.find(asset => asset.id === activeId) || next.active;
            return next;
        }
        case 'retryCatalog':
            if (current.loading || !current.error)
                return current;
            return { ...next, loading: true, error: null, catalogRevision: current.catalogRevision + 1 };
        case 'error': return { ...next, loading: false, error: action.message };
        case 'filter':
            changeCatalogFilter(next, action.kind, action.value);
            return chooseVisible(next);
        case 'reset':
            resetCatalogFilters(next);
            return chooseVisible(next);
        // 只更新搜索列表，不因每次键入/删字反复卸载正在运行的 iframe。
        // 用户点击结果时再切换预览，保持 WebGPU 等重型 Demo 的连续运行。
        case 'query': {
            setCatalogQuery(next, action.value);
            // 无结果的查询链接没有活动预览。移除搜索条件后，恢复首个可见项。
            return !next.active && !next.query.trim() ? chooseVisible(next) : next;
        }
        case 'sort':
            setCatalogSort(next, action.value);
            return next;
        case 'group':
            setCatalogGroup(next, action.value);
            return next;
        case 'preset':
            applyDirectoryFilters(next, snapshotFilters(action.filters));
            return chooseVisible(next);
        case 'tag':
            setCatalogTag(next, action.value);
            return chooseVisible(next);
        case 'reuse':
            setCatalogReuse(next, action.value);
            return chooseVisible(next);
        case 'facet':
            setCatalogFacet(next, action.key, action.value);
            return chooseVisible(next);
        case 'clearFacets':
            clearCatalogFacets(next);
            return chooseVisible(next);
        case 'select': {
            const asset = next.assets.find(a => a.id === action.id);
            if (asset) {
                next.missingAssetId = null;
                const oldId = next.active?.id;
                activateAsset(next, asset, next.previewSize);
                if (oldId !== next.active?.id)
                    next.versionId = 'original';
            }
            return next;
        }
        case 'version':
            next.versionId = resolveVersionId(next.active, action.id);
            return next;
        case 'favorite': {
            const favorites = new Set(current.favorites);
            if (action.liked ?? !favorites.has(action.id))
                favorites.add(action.id);
            else
                favorites.delete(action.id);
            next.favorites = favorites;
            // 全局搜索或资产深链可预览目录外的项目。移除另一行时保持该预览和版本。
            const removed = next.active?.id === action.id && !favorites.has(action.id);
            return next.favoritesOnly && (!next.active || removed) ? chooseVisible(next) : next;
        }
        case 'syncFavorites': {
            const { favorites } = action;
            // 导出按加入顺序生成，另一页清空再导入同一批 ID 时也要同步顺序。
            const previous = current.favorites.values();
            if (current.favorites.size === favorites.size && [...favorites].every(id => previous.next().value === id))
                return current;
            next.favorites = favorites;
            const previousActive = current.active;
            const removed = previousActive !== null && current.favorites.has(previousActive.id) && !favorites.has(previousActive.id);
            return next.favoritesOnly && (!next.active || removed) ? chooseVisible(next) : next;
        }
        case 'preference': {
            next.preferences = { ...current.preferences, [action.key]: action.value };
            // 默认尺寸也要在外部资源或空目录下更新，供下一个本地预览使用。
            if (action.key === 'preview')
                changePreviewMode(next, action.value);
            return next;
        }
        case 'preferences': {
            if (Object.keys(DEFAULT_SETTINGS).every(key => current.preferences[key] === action.values[key]))
                return current;
            next.preferences = action.values;
            // Theme/font sync must not overwrite the session's explicit preview choice.
            if (current.preferences.preview !== action.values.preview)
                changePreviewMode(next, action.values.preview);
            return next;
        }
        case 'resetPreferences': {
            next.preferences = { ...DEFAULT_SETTINGS };
            changePreviewMode(next, next.preferences.preview);
            return next;
        }
        case 'previewMode':
            if (next.active?.source !== 'local')
                return current;
            return changePreviewMode(next, action.value) ? next : current;
        case 'previewWidth':
            if (next.active?.source !== 'local')
                return current;
            if (next.previewSize === 'custom' && next.customWidth === Number(action.value))
                return current;
            setCustomPreviewWidth(next, action.value);
            return next;
        case 'view': return { ...next, view: action.value, menuOpen: false };
        case 'menu': return { ...next, menuOpen: Boolean(action.value) };
        case 'navigate': {
            next.view = action.view;
            next.menuOpen = false;
            // 前进/后退会恢复该历史条目的目录状态；筛选变化时只在没有深链接资产的情况下重选可见项。
            const filtersChanged = action.filters ? applyDirectoryFilters(next, action.filters) : false;
            const asset = next.assets.find(a => a.id === action.asset);
            if (!next.loading && !next.error && action.asset != null && !asset)
                return showMissingAsset(next, action.asset);
            next.missingAssetId = null;
            if (asset)
                activateAsset(next, asset, next.previewSize);
            // 从无匹配项的目录通过全局搜索选中资产再后退时，筛选值可能完全相同。
            else if (action.asset === null || current.missingAssetId != null || filtersChanged)
                chooseVisible(next);
            next.versionId = resolveVersionId(next.active, action.variant);
            return next;
        }
        default: return current;
    }
}
