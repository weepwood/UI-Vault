// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { createWorkbenchState, hasActiveCatalogFilters, applyDirectoryFilters } from '../assets/core/workbench-state.js';
import { createWorkbenchReducer } from './workbench-reducer.js';
export { workbenchReducer } from './workbench-reducer.js';
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { validateRuntimeCatalog } from '../assets/core/catalog.js';
import { decodeAssetDetailShard, decodeAssetIndex, decodeAssetManifest, detailShardOf, detailShardPath, hasAssetDetail } from '../assets/core/catalog-manifest.js';
import { createCatalogSelector, useCatalogResults } from './useCatalogResults.js';
import { createFavoritesStore, FAVORITES_KEY } from '../assets/core/favorites.js';
import { getSingleFilePath, readSourceText, writePreparedClipboard } from '../assets/core/source-files.js';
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
 * 首屏优先拉取不含正文的目录索引（content/assets.index.json）；
 * 静态宿主尚未生成索引时退回完整 content/assets.json，兼容旧部署与离线副本。
 */
async function fetchCatalog(signal) {
    try {
        const index = decodeAssetIndex(await fetchJSON('content/assets.index.json', signal));
        validateRuntimeCatalog(index, [], [], { index: true });
        return { index };
    }
    catch (error) {
        if (signal.aborted)
            throw error;
        // 仅索引访问或校验失败时回退，项目和分类清单仍由外层统一校验。
        return { manifest: await fetchJSON('content/assets.json', signal) };
    }
}
// 即使宿主不理会 abort 也要结束等待，并忽略其迟到的回包。
function detailRequest(path) {
    const controller = new AbortController();
    let cancel = () => { };
    const deadline = new Promise((_, reject) => {
        cancel = () => { controller.abort(); reject(Error('详情请求已取消或超时')); };
    });
    const timer = window.setTimeout(cancel, 10000);
    const promise = Promise.race([fetchJSON(path, controller.signal), deadline]).finally(() => window.clearTimeout(timer));
    return { promise, cancel };
}
// 首次全文检索与分片失败回退复用同一个在途请求。整批校验成功后仅采纳说明字段。
function createFullDetailLoader() {
    let pending;
    function read(assets) {
        if (pending)
            return pending.promise;
        const request = detailRequest('content/assets.json');
        const promise = request.promise.then(raw => {
            const full = decodeAssetManifest(raw);
            validateRuntimeCatalog(full, [], []);
            const details = new Map();
            for (const { id, description, reuseNotes, tuningPoints } of full) {
                if (!description)
                    throw Error('完整清单缺少正文');
                const detail = { description };
                if (reuseNotes)
                    detail.reuseNotes = reuseNotes;
                if (tuningPoints)
                    detail.tuningPoints = tuningPoints;
                details.set(id, detail);
            }
            if (details.size !== assets.length || assets.some(item => !details.has(item.id)))
                throw Error('索引与完整清单不匹配');
            return details;
        }).catch(error => {
            if (pending?.cancel === request.cancel)
                pending = undefined;
            throw error;
        });
        pending = { promise, cancel: request.cancel };
        return promise;
    }
    return { read, clear() { pending?.cancel(); pending = undefined; } };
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
    // 视图选择仅在本次工作台内有效，不写入分享链接或设置。
    const [codeOpen, setCodeOpen] = useState(false);
    if (codeOpen && !state.active)
        setCodeOpen(false);
    const [notice, setNotice] = useReducer((_old, next) => next, '');
    const [noticeRevision, setNoticeRevision] = useState(0);
    const [previewHealthSnapshot, setPreviewHealthSnapshot] = useState(null);
    const previousSettings = useRef({ preferences: state.preferences, mode: state.previewSize, width: state.customWidth });
    const syncedSettings = useRef(state.preferences);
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
            fetchCatalog(controller.signal),
            fetchJSON('content/categories.json', controller.signal),
            fetchJSON('content/projects.json', controller.signal)
        ]).then(([source, categories, projects]) => {
            if (controller.signal.aborted)
                return;
            validating = true;
            const assets = source.index ?? decodeAssetManifest(source.manifest);
            // 索引记录已严格验证。完整清单始终需要正文，分类与项目也必须通过校验。
            validateRuntimeCatalog(source.index ? [] : assets, categories, projects);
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
    // 分片不影响预览。只合并关联当前请求的说明字段；损坏或缺失时尝试一次完整清单。
    const [fullLoader] = useState(createFullDetailLoader);
    useEffect(() => () => fullLoader.clear(), [fullLoader, state.catalogRevision]);
    const readFull = useCallback(() => fullLoader.read(state.assets), [fullLoader, state.assets]);
    const [detailRevision, setDetailRevision] = useState(0);
    const [failedDetail, setFailedDetail] = useState(null);
    const retryDetail = failedDetail && state.active === failedDetail ? () => {
        setFailedDetail(null);
        setDetailRevision(value => value + 1);
    } : undefined;
    useEffect(() => {
        const active = state.active;
        if (state.loading || state.error || !active || hasAssetDetail(active))
            return;
        const id = active.id;
        let disposed = false;
        const bucket = detailShardOf(id);
        const request = detailRequest(detailShardPath(bucket));
        const hydrate = async () => {
            try {
                const details = decodeAssetDetailShard(await request.promise, bucket);
                if (!details.has(id))
                    throw Error('详情分片缺少当前资产');
                if (!disposed)
                    dispatch({ type: 'details', details });
            }
            catch {
                if (disposed)
                    return;
                try {
                    const details = await readFull();
                    if (disposed)
                        return;
                    dispatch({ type: 'details', details });
                }
                catch {
                    if (disposed)
                        return;
                    setFailedDetail(active);
                    notify('资产详情加载失败，请在项目说明中重试');
                }
            }
        };
        void hydrate();
        return () => { disposed = true; request.cancel(); };
    }, [state.loading, state.error, state.active, detailRevision, notify, readFull]);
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
    // 仅本页的操作需要写入。切换资产、跨页同步或清空存储时，不回写默认值或过期偏好。
    useEffect(() => {
        const previous = previousSettings.current;
        const preferences = state.preferences, mode = state.previewSize, width = state.customWidth;
        previousSettings.current = { preferences, mode, width };
        const changed = previous.preferences !== preferences;
        if (changed && preferences === syncedSettings.current)
            return;
        if (previous.mode !== mode || previous.width !== width)
            saveViewportSession({ mode, width });
        if (!changed)
            return;
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(preferences));
        }
        // 存储异常提示用微任务回报，不在 effect 体内同步 setState。
        catch {
            queueMicrotask(() => notify('当前浏览器无法保存设置，刷新后可能恢复默认值'));
        }
    }, [state.preferences, state.previewSize, state.customWidth, notify]);
    useEffect(() => {
        const sync = () => {
            const values = loadSettings();
            syncedSettings.current = values;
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
    // 存储可能保留另一份目录的 ID。只统计当前能访问的收藏，不改写备份。
    const favoriteCount = useMemo(() => state.assets.reduce((n, item) => n + Number(state.favorites.has(item.id)), 0), [state.assets, state.favorites]);
    const detailReady = hasAssetDetail(state.active);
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
        if (state.view === 'start')
            dispatch({ type: 'view', value: 'library' });
        dispatch({ type: 'select', id });
        dispatch({ type: 'menu', value: false });
    }, [state.active?.id, state.versionId, state.view]);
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
    const copyCategoryLink = useCallback(() => {
        if (state.categories.some(item => item.id === state.category))
            void copyText(router.categoryURL(state.category).href, '分类链接已复制');
    }, [state.categories, state.category, copyText]);
    const copySource = useCallback(async (id) => {
        const original = state.assets.find(a => a.id === id);
        const asset = selectAssetVersion(original, id === state.active?.id ? state.versionId : 'original');
        const path = getSingleFilePath(asset);
        if (!path)
            return;
        sourceCopyRequest.current?.abort();
        const controller = new AbortController();
        sourceCopyRequest.current = controller;
        try {
            await writePreparedClipboard(readSourceText(path, { assetId: id, signal: controller.signal }), { signal: controller.signal });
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
    return { state, codeOpen, setCodeOpen, filtered, tags, facets, browse, filteredActive, detailReady, retryDetail, previewHealthSnapshot, notice, noticeRevision, notify,
        dispatch, readFull, retryCatalog, openView, leaveSettings, selectAsset, filter, changeSearch, changeSort, changeTag, changeReuse, changeFacet, changeGroup, applyPreset, clearFacets, reset,
        favorite, favoriteCount, importFavorites, clearFavorites, changePreference, resetPreferences, changePreview, changeCustomWidth, changeVersion, menu, copyText, copyLink, copyCategoryLink, copySource };
}
// 普通浏览与纯筛选不读取全文。不以已浏览分片做部分检索，避免访问历史影响命中。
export function useFullText({ state, readFull, dispatch }, paletteText) {
    const ready = useMemo(() => state.assets.every(hasAssetDetail), [state.assets]);
    const needed = Boolean(!state.loading && !state.error && !ready && (state.query.trim() || paletteText.trim()));
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        if (!needed || failed)
            return;
        let disposed = false;
        void readFull().then(details => {
            if (!disposed)
                dispatch({ type: 'details', details });
        }, () => { if (!disposed)
            setFailed(true); });
        return () => { disposed = true; };
    }, [needed, failed, readFull, dispatch]);
    return { ready, pending: needed && !failed, retry: needed && failed ? () => setFailed(false) : undefined };
}
