// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { createWorkbenchState, hasActiveCatalogFilters, applyDirectoryFilters } from '../assets/core/workbench-state.js';
import { createWorkbenchReducer } from './workbench-reducer.js';
export { workbenchReducer } from './workbench-reducer.js';
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { validateRuntimeCatalog } from '../assets/core/catalog.js';
import { decodeAssetManifest } from '../assets/core/catalog-manifest.js';
import { createCatalogSelector, useCatalogResults } from './useCatalogResults.js';
import { createFavoritesStore, FAVORITES_KEY } from '../assets/core/favorites.js';
import { safeSourcePath, readSourceText, writePreparedClipboard } from '../assets/core/source-files.js';
import { resolveAsset } from '../assets/core/render.js';
import { resolveVersionId, selectAssetVersion } from '../assets/core/asset-versions.js';
import { createWorkbenchRouter } from '../assets/core/workbench-router.js';
import { readViewportSession, saveViewportSession } from '../assets/core/viewport-session.js';
import { loadSettings, applySettings, SETTINGS_KEY } from '../assets/core/settings.js';
const router = createWorkbenchRouter(window);
function initial(favoritesStore) {
    const session = createWorkbenchState();
    const route = router.read();
    applyDirectoryFilters(session, route.filters);
    const preferences = loadSettings();
    const viewport = readViewportSession();
    return { ...session, favorites: favoritesStore.snapshot(), preferences, missingAssetId: null,
        previewSize: viewport?.mode || preferences.preview, customWidth: viewport?.width || session.customWidth,
        view: route.view, versionId: 'original', menuOpen: false, loading: true, error: null, catalogRevision: 0 };
}
async function fetchJSON(path, signal) {
    const response = await fetch(resolveAsset(path), { cache: 'no-cache', redirect: 'error', signal });
    if (!response.ok)
        throw Error('请求失败：' + path + ' · HTTP ' + response.status);
    return response.json();
}
/**
 * 全工作台唯一 React 状态源：
 * Session + 过滤器 + 收藏 + 偏好 + 视图 + 移动导航。
 * 浏览器历史、持久化和主题是 Store 外部副作用，统一由 Hooks 执行。
 */
export function useWorkbench() {
    const [favoritesStore] = useState(() => createFavoritesStore());
    const [{ selectCatalog, workbenchReducer }] = useState(() => {
        const selectCatalog = createCatalogSelector();
        return { selectCatalog, workbenchReducer: createWorkbenchReducer(next => selectCatalog(next).matches) };
    });
    const [state, dispatch] = useReducer(workbenchReducer, favoritesStore, initial);
    const [notice, setNotice] = useReducer((_old, next) => next, '');
    const [noticeRevision, setNoticeRevision] = useState(0);
    const [previewHealthSnapshot, setPreviewHealthSnapshot] = useState(null);
    const previousSettings = useRef(state.preferences);
    const sourceCopyRequest = useRef(null);
    useLayoutEffect(() => () => sourceCopyRequest.current?.abort(), [state.active?.id, state.versionId, state.view]);
    const notify = useCallback((message) => {
        setNotice(message);
        setNoticeRevision(revision => revision + 1);
    }, []);
    useEffect(() => {
        const controller = new AbortController();
        let validating = false;
        // 超时立即结束本轮，迟到的响应和中止产生的异常都不能覆盖下一轮。
        const timeout = setTimeout(() => {
            controller.abort();
            dispatch({ type: 'error', message: '项目目录加载超时，请重试。' });
        }, 20000);
        Promise.all([
            fetchJSON('content/assets.json', controller.signal),
            fetchJSON('content/categories.json', controller.signal),
            fetchJSON('content/projects.json', controller.signal)
        ]).then(([manifest, categories, projects]) => {
            if (controller.signal.aborted)
                return;
            validating = true;
            const assets = decodeAssetManifest(manifest);
            validateRuntimeCatalog(assets, categories, projects);
            const { asset, variant } = router.read();
            dispatch({ type: 'catalog', assets, categories, projects, routeAsset: asset, routeVariant: variant });
        }).catch(error => {
            if (controller.signal.aborted)
                return;
            controller.abort();
            console.error('UI-Vault React 工作台：', error);
            const message = validating || error instanceof SyntaxError
                ? '项目目录数据格式不正确，请重新加载。'
                : '项目目录请求失败，请检查网络连接后重试。';
            dispatch({ type: 'error', message });
        }).finally(() => clearTimeout(timeout));
        return () => { clearTimeout(timeout); controller.abort(); };
    }, [state.catalogRevision]);
    const retryCatalog = useCallback(() => dispatch({ type: 'retryCatalog' }), []);
    // 预览响应头与 Project 代码/部署状态独立采样；失败不阻断工作台运行。
    useEffect(() => {
        if (state.loading || state.error)
            return;
        const controller = new AbortController();
        fetchJSON('content/preview-health.json', controller.signal)
            .then(data => { if (data?.version === 1 && data.assets && typeof data.assets === 'object')
            setPreviewHealthSnapshot(data); })
            .catch(() => { });
        return () => controller.abort();
    }, [state.loading, state.error]);
    useEffect(() => router.subscribe(route => dispatch({ type: 'navigate', ...route })), []);
    // 目录状态随输入/筛选同步到 URL，只替换当前历史条目；选中资产仍由 setAsset 推送独立条目。
    useEffect(() => {
        router.setDirectory({
            category: state.category, tag: state.tag, style: state.style, technology: state.technology, source: state.source, projectId: state.projectId,
            reuse: state.reuse, query: state.query, sort: state.sort, groupBy: state.groupBy,
            favoritesOnly: state.favoritesOnly, importedOnly: state.importedOnly, curatedOnly: state.curatedOnly
        }, 'replace');
    }, [state.category, state.tag, state.style, state.technology, state.source, state.projectId, state.reuse, state.query, state.sort, state.groupBy,
        state.favoritesOnly, state.importedOnly, state.curatedOnly]);
    useEffect(() => {
        // versionId 也必须进依赖：router.navigate 在 href 相同时直接返回 false，
        // 因此版本没写进 URL 时（首次加载、切换项目归位 V1）这里才会真正补一次 replace。
        if (!state.loading && !state.error && state.missingAssetId == null)
            router.setAsset(state.active?.id || null, 'replace', state.versionId);
    }, [state.active?.id, state.loading, state.error, state.versionId, state.missingAssetId]);
    const syncFavorites = useCallback(() => {
        dispatch({ type: 'syncFavorites', favorites: favoritesStore.snapshot() });
    }, [favoritesStore]);
    useEffect(() => {
        const onStorage = (event) => { if (event.key === FAVORITES_KEY || event.key === null)
            syncFavorites(); };
        window.addEventListener('storage', onStorage);
        window.addEventListener('pageshow', syncFavorites);
        syncFavorites(); // 补齐从首次读取到监听器挂载之间的变更。
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('pageshow', syncFavorites);
        };
    }, [syncFavorites]);
    useLayoutEffect(() => { applySettings(state.preferences); }, [state.preferences]);
    // 在固定与自定义视口之间切换时记住上次选择；不污染设置面板的默认预设。
    useEffect(() => {
        if (state.loading || state.active?.source !== 'local')
            return;
        saveViewportSession({ mode: state.previewSize, width: state.customWidth });
    }, [state.loading, state.active?.source, state.previewSize, state.customWidth]);
    useEffect(() => {
        if (previousSettings.current === state.preferences)
            return;
        previousSettings.current = state.preferences;
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.preferences));
        }
        // 存储异常提示用微任务回报，不在 effect 体内同步 setState。
        catch {
            queueMicrotask(() => notify('当前浏览器无法保存设置，刷新后可能恢复默认值'));
        }
    }, [state.preferences, notify]);
    useEffect(() => {
        const sync = () => {
            const values = loadSettings();
            dispatch({ type: 'preferences', values });
        };
        const onStorage = (event) => { if (event.key === SETTINGS_KEY || event.key === null)
            sync(); };
        const media = matchMedia('(prefers-color-scheme: dark)');
        const onMedia = () => { if (state.preferences.theme === 'system')
            applySettings(state.preferences); };
        window.addEventListener('storage', onStorage);
        window.addEventListener('pageshow', sync);
        media.addEventListener?.('change', onMedia);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('pageshow', sync);
            media.removeEventListener?.('change', onMedia);
        };
    }, [state.preferences]);
    const { filtered, tags, facets, browse } = useCatalogResults(state, selectCatalog);
    const filteredActive = hasActiveCatalogFilters(state);
    const openView = useCallback((view, { historyMode = 'push' } = {}) => {
        router.setView(view, historyMode);
        dispatch({ type: 'view', value: view });
    }, []);
    const leaveSettings = useCallback(() => { if (state.view !== 'library')
        openView('library'); }, [openView, state.view]);
    const selectAsset = useCallback((id, options = {}) => {
        // 重复选择当前风格时保留 V2/V3，切换到其它风格才回到原版 V1。
        const version = id === state.active?.id ? state.versionId : 'original';
        router.setAsset(id, options.historyMode || 'push', version);
        dispatch({ type: 'select', id });
        dispatch({ type: 'menu', value: false });
    }, [state.active?.id, state.versionId]);
    const filter = useCallback((kind, value) => {
        leaveSettings();
        dispatch({ type: 'filter', kind, value });
        dispatch({ type: 'menu', value: false });
    }, [leaveSettings]);
    const changeSearch = useCallback((value) => { leaveSettings(); dispatch({ type: 'query', value }); }, [leaveSettings]);
    const changeSort = useCallback((value) => { leaveSettings(); dispatch({ type: 'sort', value }); }, [leaveSettings]);
    const changeTag = useCallback((value) => { leaveSettings(); dispatch({ type: 'tag', value }); }, [leaveSettings]);
    const changeReuse = useCallback((value) => { leaveSettings(); dispatch({ type: 'reuse', value }); }, [leaveSettings]);
    const changeFacet = useCallback((key, value) => { leaveSettings(); dispatch({ type: 'facet', key, value }); }, [leaveSettings]);
    const changeGroup = useCallback((value) => { leaveSettings(); dispatch({ type: 'group', value }); }, [leaveSettings]);
    const applyPreset = useCallback((filters) => { leaveSettings(); dispatch({ type: 'preset', filters }); }, [leaveSettings]);
    const clearFacets = useCallback(() => { leaveSettings(); dispatch({ type: 'clearFacets' }); }, [leaveSettings]);
    const reset = useCallback(() => { leaveSettings(); dispatch({ type: 'reset' }); }, [leaveSettings]);
    const favorite = useCallback((id) => {
        if (!id)
            return;
        const liked = !state.favorites.has(id);
        notify(liked ? '已加入收藏' : '已从收藏中移除');
        dispatch({ type: 'favorite', id, liked });
        void favoritesStore.saveFavoritesChange(id, liked).then(saved => {
            syncFavorites();
            if (!saved)
                notify('无法持久保存收藏，本次会话仍可使用');
        });
    }, [state.favorites, favoritesStore, syncFavorites, notify]);
    const changePreference = useCallback((key, value) => {
        dispatch({ type: 'preference', key, value });
    }, []);
    const importFavorites = useCallback(async (ids) => {
        try {
            return await favoritesStore.importFavorites(ids);
        }
        finally {
            syncFavorites();
        }
    }, [favoritesStore, syncFavorites]);
    const clearFavorites = useCallback(async () => {
        try {
            const persisted = await favoritesStore.setFavorites([], state.favorites);
            return { cleared: state.favorites.size, persisted };
        }
        finally {
            syncFavorites();
        }
    }, [favoritesStore, syncFavorites, state.favorites]);
    const resetPreferences = useCallback(() => {
        dispatch({ type: 'resetPreferences' });
        notify('已恢复默认设置');
    }, [notify]);
    const changePreview = useCallback((value) => dispatch({ type: 'previewMode', value }), []);
    const changeCustomWidth = useCallback((value) => dispatch({ type: 'previewWidth', value }), []);
    const changeVersion = useCallback((id) => {
        const next = resolveVersionId(state.active, id);
        if (next === state.versionId)
            return;
        router.setVariant(next, 'push');
        dispatch({ type: 'version', id: next });
    }, [state.active, state.versionId]);
    const menu = useCallback((value) => dispatch({ type: 'menu', value }), []);
    const copyText = useCallback(async (text, message) => {
        try {
            await navigator.clipboard.writeText(text);
            notify(message);
            return true;
        }
        catch {
            notify('复制失败，请检查浏览器剪贴板权限');
            return false;
        }
    }, [notify]);
    const copyLink = useCallback(() => {
        if (state.active)
            void copyText(router.assetURL(state.active.id, state.versionId).href, '项目链接已复制');
    }, [state.active, state.versionId, copyText]);
    const copySource = useCallback(async (id) => {
        const original = state.assets.find(a => a.id === id);
        const asset = selectAssetVersion(original, id === state.active?.id ? state.versionId : 'original');
        if (!asset || asset.source !== 'local' || asset.privateSnapshot || asset.copyable !== true || !safeSourcePath(asset.code, asset.id))
            return;
        sourceCopyRequest.current?.abort();
        const controller = new AbortController();
        sourceCopyRequest.current = controller;
        try {
            await writePreparedClipboard(readSourceText(asset.code, { assetId: asset.id, signal: controller.signal }), { signal: controller.signal });
            if (!controller.signal.aborted)
                notify('单文件 Demo 源码已复制');
        }
        catch {
            if (!controller.signal.aborted) {
                controller.abort();
                notify('源码复制失败，请打开源码标签后复制或下载');
            }
        }
        finally {
            if (sourceCopyRequest.current === controller)
                sourceCopyRequest.current = null;
        }
    }, [state.assets, state.active?.id, state.versionId, notify]);
    return { state, filtered, tags, facets, browse, filteredActive, previewHealthSnapshot, notice, noticeRevision, notify,
        dispatch, retryCatalog, openView, leaveSettings, selectAsset, filter, changeSearch, changeSort, changeTag, changeReuse, changeFacet, changeGroup, applyPreset, clearFacets, reset,
        favorite, importFavorites, clearFavorites, changePreference, resetPreferences, changePreview, changeCustomWidth, changeVersion, menu, copyText, copyLink, copySource };
}
