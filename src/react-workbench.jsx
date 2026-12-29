// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { snapshotRow } from '../assets/core/project-operations.js';
import { createRoot } from 'react-dom/client';
import { ProjectRow, ProjectList } from './components/ProjectList.jsx';
import { CategoryNavigation } from './components/CategoryNavigation.jsx';
import { RelatedComponents } from './components/RelatedComponents.jsx';
// React 单根通过 Portals 接管所有交互区域。
// ProjectRow、ProjectList、CategoryNavigation、SearchField 拆到 src/components/，
// 主站与组件展厅（demos/components/workbench-system/）共用同一实现。
export { ProjectRow, ProjectList, CategoryNavigation };
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useWorkbench, useFullText } from './useWorkbench.js';
import { useCommandPalette } from './useCommandPalette.js';
import { addCommandRecent, searchCommandAssets, suggestSearchQueries } from '../assets/core/global-search.js';
import { parseSearchQuery, EMPTY_PARSED_QUERY } from '../assets/core/search-query.js';
import { ListControls } from './components/ListControls.jsx';
import { QuickFilters } from './components/QuickFilters.jsx';
import { REUSE_FILTERS, categoryCounts, filterAssets } from '../assets/core/catalog.js';
import { createPortal } from 'react-dom';
import { Icon as UIIcon } from './components/WorkbenchSelect.jsx';
import { componentFamilyOf, relatedComponentAssets } from '../assets/core/component-families.js';
import { consolidatedThemeOf, relatedThemeAssets } from '../assets/core/catalog-consolidation.js';
import { selectAssetVersion } from '../assets/core/asset-versions.js';
import { projectById, projectAssetCount } from '../assets/core/projects.js';
import { PreviewToolbar } from './components/PreviewToolbar.jsx';
import { PreviewFrame } from './components/PreviewFrame.jsx';
import { isMotionDemo, parameterSchemaFor } from '../assets/core/demo-parameters.js';
import { installSelectMenus } from '../assets/core/select-menu.js';
import { closeDropdowns, trackDropdown } from '../assets/core/dropdown.js';
import { getExternalLinkNotice } from '../assets/core/external-link-message.js';
import { readNavCollapsed, saveNavCollapsed, NAV_COLLAPSED_KEY } from '../assets/core/sidebar-collapse.js';
import { usePreviewInfo } from './usePreviewInfo.js';
import { usePanelModule, DialogPending, PanelPending, trapSearchTab } from './components/PanelLoader.jsx';
import { loadSettingsPanel, loadSearchPanel, loadProjectDialog, loadSourcePanel, loadParameterDock, preloadPanel } from './panelModules.js';
const EMPTY_PALETTE_RESULTS = Object.freeze([]);
const EMPTY_PALETTE_SUGGESTIONS = Object.freeze([]);
// 关闭手机目录后，等主区解除 inert 再归还焦点。选择分类始终回到资产库。
function focusDirectoryToggle(settings, start = false) {
    requestAnimationFrame(() => document.getElementById(settings ? 'settings-menu-toggle' : start ? 'start-menu-toggle' : 'menu-toggle')?.focus({ preventScroll: true }));
}
function WorkbenchPortals({ nodes }) {
    const app = useWorkbench();
    useLayoutEffect(() => installSelectMenus(document, { beforeOpen: closeDropdowns, register: trackDropdown }), []);
    const { state, codeOpen, setCodeOpen, filtered, browse, facets, filteredActive, detailReady, retryDetail, previewHealthSnapshot, notice, noticeRevision, notify, openView, selectAsset, filter, changeSearch, changeSort, changeFacet, changeReuse, changeGroup, applyPreset, clearFacets, reset, favorite, favoriteCount, copyCategoryLink, importFavorites, clearFavorites, changePreference, resetPreferences, changePreview, changeCustomWidth, changeVersion, menu, copyText, copyLink, copySource, retryCatalog } = app;
    const [fullDirectory, setFullDirectory] = useState(false);
    const [mobile, setMobile] = useState(() => window.matchMedia('(max-width:760px)').matches);
    const [navCollapsed, setNavCollapsed] = useState(() => readNavCollapsed());
    // 与 state.query / filtered 完全隔离；不会引发第二栏重新筛选。
    // 图标栏进入完整宽度前不展示长文字，避免网格动画中汉字被压成竖排。
    const previousNav = useRef({ collapsed: navCollapsed, mobile });
    const menuOpen = mobile && state.menuOpen;
    const selected = state.active;
    const effectiveAsset = useMemo(() => selectAssetVersion(selected, state.versionId, state.projects), [selected, state.versionId, state.projects]);
    const [privateView, setPrivateView] = useState({ assetId: null, id: 'archive' });
    const activePrivateView = privateView.assetId === selected?.id ? selected?.privateViews?.find(v => v.id === privateView.id) : null;
    const previewAsset = activePrivateView && effectiveAsset ? { ...effectiveAsset, preview: activePrivateView.preview, privateLive: true } : effectiveAsset;
    const settingsActive = state.view === 'settings';
    const startActive = state.view === 'start';
    const settingsModule = usePanelModule(settingsActive, loadSettingsPanel);
    const SettingsPanel = settingsModule.value?.SettingsPanel;
    const pageInfo = usePreviewInfo(previewAsset);
    const previewAssetId = previewAsset?.source === 'external' ? previewAsset.id : null;
    const externalEvidence = useMemo(() => snapshotRow(previewHealthSnapshot, previewAssetId), [previewHealthSnapshot, previewAssetId]);
    const notLibrary = settingsActive;
    const liked = selected ? state.favorites.has(selected.id) : false;
    const knownAssetIds = useMemo(() => new Set(state.assets.map(asset => asset.id)), [state.assets]);
    const counts = useMemo(() => categoryCounts(state.assets), [state.assets]);
    // 弹层只在“当前项目 + 当前视图”这个上下文里有效：切换项目或进出设置/管理页时，
    // 渲染期就能判定为已关闭，不需要 effect 里回调 setState（避免级联渲染和残留一帧旧内容）。
    // 存储上一次的上下文键并就地重置，密钥变化后旧值被丢弃，回到同一项目不会自动弹回。
    const dialogKey = (selected?.id || '') + '|' + state.view;
    const [dialogState, setDialogState] = useState({ key: dialogKey, open: false });
    if (dialogState.key !== dialogKey)
        setDialogState({ key: dialogKey, open: false });
    const dialogOpen = dialogState.open;
    const pendingOpener = useRef(null);
    const takePendingOpener = useCallback(() => {
        const opener = pendingOpener.current;
        pendingOpener.current = null;
        return opener;
    }, []);
    useLayoutEffect(() => {
        if (!dialogOpen)
            return;
        const dialog = nodes.dialog;
        return () => {
            // 模块尚未接管就取消、切换项目或卸载时，清理占位并归还焦点。
            const opener = takePendingOpener();
            if (!opener)
                return;
            if (dialog.open)
                dialog.close();
            if (opener.isConnected)
                opener.focus({ preventScroll: true });
        };
    }, [dialogOpen, nodes.dialog, takePendingOpener]);
    const dialogModule = usePanelModule(dialogOpen, loadProjectDialog);
    const ProjectDialog = dialogModule.value?.ProjectDialog;
    const sourceActive = codeOpen && !notLibrary;
    const sourceModule = usePanelModule(sourceActive, loadSourcePanel);
    const SourceReader = sourceModule.value?.SourceReader;
    // 来源按生效版本确定，数量始终来自完整目录，与筛选和弹窗开关无关。
    const projectId = effectiveAsset?.projectId;
    const project = useMemo(() => projectById(state.projects, projectId), [state.projects, projectId]);
    const projectCount = useMemo(() => projectId ? projectAssetCount(state.assets, projectId) : 0, [state.assets, projectId]);
    const relatedComponents = useMemo(() => dialogOpen ? relatedComponentAssets(effectiveAsset, state.assets) : [], [dialogOpen, effectiveAsset, state.assets]);
    const relatedThemes = useMemo(() => dialogOpen ? relatedThemeAssets(effectiveAsset, state.assets) : [], [dialogOpen, effectiveAsset, state.assets]);
    // 进入指南时保留参数编辑进度，项目对话框则随视图退出。
    const dockKey = (selected?.id || '') + '|' + (startActive ? 'library' : state.view) + '|' + (effectiveAsset?.preview || '');
    const defaultDock = isMotionDemo(effectiveAsset);
    const [dockState, setDockState] = useState({ key: dockKey, open: defaultDock });
    if (dockState.key !== dockKey)
        setDockState({ key: dockKey, open: defaultDock });
    const parameters = parameterSchemaFor(effectiveAsset);
    const dockOpen = dockState.open && !notLibrary && Boolean(parameters);
    const dockModule = usePanelModule(dockOpen, loadParameterDock);
    const ParameterDock = dockModule.value?.ParameterDock;
    const closeDock = () => setDockState({ key: dockKey, open: false });
    const focusDock = useRef(false);
    const openDock = () => {
        setDialogOpen(false);
        setCodeOpen(false);
        focusDock.current = true;
        setDockState({ key: dockKey, open: true });
    };
    useLayoutEffect(() => {
        if (!dockOpen) {
            focusDock.current = false;
            return;
        }
        if (!ParameterDock || !focusDock.current)
            return;
        const frame = requestAnimationFrame(() => {
            document.getElementById('parameter-dock-title')?.focus({ preventScroll: true });
            focusDock.current = false;
        });
        return () => cancelAnimationFrame(frame);
    }, [ParameterDock, dockOpen, dockKey]);
    useLayoutEffect(() => {
        // 仅切换宿主可见性，预览和已打开的参数编辑器保留节点及交互状态。
        nodes.stage.toggleAttribute('hidden', startActive || codeOpen);
        nodes.source.toggleAttribute('hidden', startActive || !codeOpen);
        nodes.parameterDock.toggleAttribute('hidden', startActive || !dockOpen || codeOpen);
        nodes.topbar.toggleAttribute('hidden', startActive);
    }, [nodes, codeOpen, dockOpen, startActive]);
    useLayoutEffect(() => {
        if (dockOpen)
            nodes.parameterDock.scrollTo(0, 0);
    }, [nodes, dockOpen, dockKey]);
    const setDialogOpen = useCallback((value) => setDialogState({ key: dialogKey, open: Boolean(value) }), [dialogKey]);
    const cancelPendingDialog = useCallback(() => setDialogOpen(false), [setDialogOpen]);
    useEffect(() => {
        if (!dialogOpen || ProjectDialog)
            return;
        const onKey = (event) => {
            if (event.key === 'Escape' && !event.isComposing) {
                event.preventDefault();
                cancelPendingDialog();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [dialogOpen, ProjectDialog, cancelPendingDialog]);
    const onMenuToggle = useCallback(() => menu(!state.menuOpen), [menu, state.menuOpen]);
    useLayoutEffect(() => {
        for (const [id, assetId] of [['shortcut-components', 'workbench-components'], ['shortcut-recipe-lab', 'design-recipe-lab']]) {
            const link = document.getElementById(id);
            if (link) {
                if (!notLibrary && !startActive && selected?.id === assetId)
                    link.setAttribute('aria-current', 'page');
                else
                    link.removeAttribute('aria-current');
            }
        }
    }, [notLibrary, startActive, selected?.id]);
    const onSelect = useCallback((id, focusPreview = false) => {
        selectAsset(id);
        if (mobile || focusPreview)
            requestAnimationFrame(() => document.getElementById('preview-title')?.focus({ preventScroll: true }));
    }, [selectAsset, mobile]);
    // 两阶段展开：宽度动画期间文字保持透明且不换行，布局完成后再淡入。
    // 只监听主 grid 的 transitionend；减少动画设置或取消中断时直接恢复内容。
    useLayoutEffect(() => {
        const wasCollapsed = previousNav.current.collapsed;
        previousNav.current = { collapsed: navCollapsed, mobile };
        const opening = !mobile && wasCollapsed && !navCollapsed;
        nodes.shell.classList.toggle('is-nav-revealing', opening);
        nodes.shell.classList.toggle('is-nav-collapsed', !mobile && navCollapsed);
        nodes.collapseToggle.setAttribute('aria-expanded', String(mobile || !navCollapsed));
        const label = navCollapsed && !mobile ? '展开侧边栏' : '收起侧边栏';
        nodes.collapseToggle.setAttribute('aria-label', label);
        nodes.collapseToggle.setAttribute('title', label);
        if (!opening) {
            return () => nodes.shell.classList.remove('is-nav-revealing');
        }
        let done = false;
        const finish = () => {
            if (done)
                return;
            done = true;
            nodes.shell.classList.remove('is-nav-revealing');
        };
        const onEnd = (event) => {
            if (event.target === nodes.shell && event.propertyName === 'grid-template-columns')
                finish();
        };
        const toMs = (value) => value.trim().endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000;
        const css = getComputedStyle(nodes.shell);
        const times = css.transitionDuration.split(',').map(toMs);
        const delays = css.transitionDelay.split(',').map(toMs);
        const wait = Math.max(...times.map((time, i) => time + (delays[i % delays.length] || 0)), 0);
        if (wait <= 20) {
            finish();
            return;
        }
        nodes.shell.addEventListener('transitionend', onEnd);
        nodes.shell.addEventListener('transitioncancel', onEnd);
        const fallback = window.setTimeout(finish, wait + 100);
        return () => {
            window.clearTimeout(fallback);
            nodes.shell.removeEventListener('transitionend', onEnd);
            nodes.shell.removeEventListener('transitioncancel', onEnd);
            nodes.shell.classList.remove('is-nav-revealing');
        };
    }, [nodes, navCollapsed, mobile]);
    const closeDirectoryAndRestoreFocus = useCallback(() => {
        menu(false);
        focusDirectoryToggle(settingsActive, startActive);
    }, [menu, settingsActive, startActive]);
    const { searchMounted, compactSearchOpen, setCompactSearchOpen, compactSearchInputRef, searchInputMode, paletteQuery, setPaletteQuery, commandRecent, setCommandRecent, recentSearches, rememberSearch, pinyinIndex, openPalette, closePalette, finishSearchExit } = useCommandPalette({ nodes, mobile, menu, menuOpen, settingsActive, closeDirectoryAndRestoreFocus });
    const searchModule = usePanelModule(compactSearchOpen, loadSearchPanel);
    useEffect(() => {
        if (!startActive || menuOpen || searchMounted)
            return;
        const exit = (event) => {
            if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing)
                openView('library');
        };
        document.addEventListener('keydown', exit);
        return () => document.removeEventListener('keydown', exit);
    }, [startActive, menuOpen, searchMounted, openView]);
    // 加载完成时不要替换正在组词的输入框，否则浏览器会先提交拼音，再追加候选字。
    const [composing, setComposing] = useState(false);
    if (composing && !compactSearchOpen)
        setComposing(false);
    const CompactSearchPanel = composing ? undefined : searchModule.value?.CompactSearchPanel;
    // 组件未就绪时没有退场动画，退出后也要停止检索。快速重开会取消本次收尾。
    useEffect(() => {
        if (!searchMounted || compactSearchOpen || CompactSearchPanel)
            return;
        const frame = requestAnimationFrame(finishSearchExit);
        return () => cancelAnimationFrame(frame);
    }, [searchMounted, compactSearchOpen, CompactSearchPanel, finishSearchExit]);
    const [revealTarget, setRevealTarget] = useState(null);
    const paletteParsed = useMemo(() => searchMounted ? parseSearchQuery(paletteQuery, state.labels, state.assets.length ? state.assets : undefined) : EMPTY_PARSED_QUERY, [searchMounted, paletteQuery, state.labels, state.assets]);
    const fullText = useFullText(app, compactSearchOpen ? paletteParsed.text : '');
    // 目录链接和筛选方案也能携带查询。面板独立输入时不更改目录计数和预览。
    const directoryPending = Boolean(state.query.trim() && fullText.pending);
    const retryDirectory = state.query.trim() ? fullText.retry : undefined;
    const directoryStatus = directoryPending ? '正在检索全文…' : retryDirectory ? '全文加载失败，当前仅检索索引' : '';
    const paletteItems = useMemo(() => searchMounted ? searchCommandAssets(state.assets, paletteQuery, state.labels, {
        favorites: state.favorites, pinyin: pinyinIndex, parsed: paletteParsed, includeDetail: fullText.ready
    }) : EMPTY_PALETTE_RESULTS, [searchMounted, fullText.ready, state.assets, paletteQuery, state.labels, state.favorites, pinyinIndex, paletteParsed]);
    const paletteSuggestions = useMemo(() => searchMounted && !fullText.pending && paletteQuery.trim() && !state.loading && !state.error && !paletteItems.length
        ? suggestSearchQueries(state.assets, paletteQuery, state.labels, { favorites: state.favorites, pinyin: pinyinIndex, includeDetail: fullText.ready }, paletteParsed)
        : EMPTY_PALETTE_SUGGESTIONS, [searchMounted, fullText.ready, fullText.pending, paletteQuery, state.loading, state.error, paletteItems, paletteParsed, state.assets, state.labels, state.favorites, pinyinIndex]);
    // 在目录中定位：关闭面板、回到目录并清除会隐藏目标的查询/筛选，再选中并滚动到该行。
    const locatePaletteItem = useCallback((id) => {
        closePalette(false);
        if (state.view === 'settings')
            openView('library');
        if (state.query)
            changeSearch('');
        const visibleWithoutQuery = filterAssets(state.assets, {
            category: state.category, tag: state.tag, style: state.style, technology: state.technology, source: state.source,
            projectId: state.projectId, reuse: state.reuse, query: '', favoritesOnly: state.favoritesOnly,
            importedOnly: state.importedOnly, curatedOnly: state.curatedOnly, sort: state.sort, labels: state.labels
        }, state.favorites).some(item => item.id === id);
        if (!visibleWithoutQuery)
            reset();
        browse?.clearJump();
        selectAsset(id);
        if (mobile)
            menu(true);
        else
            setNavCollapsed(false);
        setRevealTarget({ id });
    }, [closePalette, state, openView, changeSearch, reset, browse, selectAsset, mobile, menu]);
    useEffect(() => {
        if (!revealTarget)
            return;
        const frame = requestAnimationFrame(() => setRevealTarget(null));
        return () => cancelAnimationFrame(frame);
    }, [revealTarget]);
    useEffect(() => {
        const onToggle = () => {
            setCompactSearchOpen(false);
            if (mobile) {
                menu(false);
                return;
            }
            setNavCollapsed(value => {
                const next = !value;
                saveNavCollapsed(next);
                return next;
            });
        };
        const onStorage = (event) => {
            if (event.key === NAV_COLLAPSED_KEY || event.key === null)
                setNavCollapsed(readNavCollapsed());
        };
        nodes.collapseToggle.addEventListener('click', onToggle);
        window.addEventListener('storage', onStorage);
        return () => {
            nodes.collapseToggle.removeEventListener('click', onToggle);
            window.removeEventListener('storage', onStorage);
        };
    }, [nodes, mobile, menu, setCompactSearchOpen]);
    useEffect(() => {
        const query = window.matchMedia('(max-width:760px)');
        const change = () => { setMobile(query.matches); if (!query.matches)
            menu(false); };
        query.addEventListener?.('change', change);
        return () => query.removeEventListener?.('change', change);
    }, [menu]);
    useLayoutEffect(() => {
        nodes.shell.classList.toggle('is-settings', settingsActive);
        // 挂载区显隐/inert 在 effect 内直接写 DOM 是既有设计（AGENTS.md 第 9-12 条），
        // 改成 state 渲染会重建 iframe；同块的 inert 与 settings.hidden 写法还被
        // tests/mobile-navigation.test.mjs、tests/settings-location.test.mjs 锁定。
        // eslint-disable-next-line react-hooks/immutability -- 只写 DOM 属性，不修改 React props
        nodes.settings.hidden = !settingsActive;
        nodes.skipLink.setAttribute('href', settingsActive ? '#settings-view' : startActive ? '#start-view' : '#main');
        nodes.skipLink.replaceChildren(settingsActive ? '跳转到工作台设置' : startActive ? '跳转到入门指南' : '跳转到预览工作区');
        nodes.skipLink.toggleAttribute('hidden', menuOpen);
        nodes.projectPanel.inert = notLibrary;
        nodes.rail.classList.toggle('is-open', menuOpen);
        nodes.shade.hidden = !menuOpen;
        nodes.main.inert = menuOpen || notLibrary;
        nodes.settings.inert = menuOpen || !settingsActive;
        nodes.rail.inert = mobile && !menuOpen;
        if (notLibrary || menuOpen)
            closeDropdowns();
    }, [nodes, settingsActive, startActive, notLibrary, menuOpen, mobile]);
    // 从手机目录或设置进入指南时，先解除主区 inert，再将焦点交给标题。
    useLayoutEffect(() => {
        const wasInside = nodes.start.contains(document.activeElement);
        nodes.main.classList.toggle('is-start', startActive);
        nodes.start.toggleAttribute('hidden', !startActive);
        if (startActive) {
            closeDropdowns();
            nodes.start.scrollTo(0, 0);
            document.getElementById('start-title')?.focus({ preventScroll: true });
        }
        else if (wasInside) {
            document.getElementById('preview-title')?.focus({ preventScroll: true });
        }
    }, [nodes, startActive]);
    useEffect(() => {
        if (!settingsActive || !SettingsPanel)
            return;
        const frame = requestAnimationFrame(() => document.getElementById('settings-title')?.focus({ preventScroll: true }));
        return () => cancelAnimationFrame(frame);
    }, [settingsActive, SettingsPanel]);
    useEffect(() => {
        if (menuOpen && !nodes.rail.contains(document.activeElement))
            nodes.dismiss.focus({ preventScroll: true });
    }, [nodes, menuOpen]);
    useEffect(() => {
        nodes.dismiss.addEventListener('click', closeDirectoryAndRestoreFocus);
        nodes.shade.addEventListener('click', closeDirectoryAndRestoreFocus);
        return () => {
            nodes.dismiss.removeEventListener('click', closeDirectoryAndRestoreFocus);
            nodes.shade.removeEventListener('click', closeDirectoryAndRestoreFocus);
        };
    }, [nodes, closeDirectoryAndRestoreFocus]);
    // 移除按钮随目录行卸载。记录所在位置，更新后优先聚焦同一位置，再回到上一行。
    const removalIndex = useRef(-1);
    const removeFavorite = useCallback((id) => {
        const buttons = nodes.gallery.querySelectorAll('[data-remove-favorite]');
        removalIndex.current = Array.from(buttons).findIndex(button => button === document.activeElement);
        favorite(id);
    }, [nodes.gallery, favorite]);
    useEffect(() => {
        const resetControl = nodes.reset;
        const emptyReset = nodes.emptyReset;
        const showFavorites = state.favoritesOnly && favoriteCount > 0;
        const handle = (event) => {
            if (state.loading)
                return;
            if (state.error) {
                retryCatalog();
                return;
            }
            if (event.currentTarget === emptyReset && showFavorites) {
                applyPreset({ favoritesOnly: true, sort: state.sort, groupBy: state.groupBy });
            }
            else
                reset();
            if (document.activeElement === event.currentTarget)
                nodes.directoryTools.querySelector('.directory-filter-toggle')?.focus({ preventScroll: true });
        };
        resetControl.addEventListener('click', handle);
        emptyReset.addEventListener('click', handle);
        // 复位按钮显隐与空状态文案在 effect 内直接同步（AGENTS.md 第 9-12 条）：
        // 这些是挂载区的原生 DOM 文本/显隐，改成 state 渲染会给纯展示文案多一次渲染并动到 iframe 宿主。
        resetControl.toggleAttribute('hidden', !filteredActive);
        // 目录还在加载时不显示空状态，否则首屏会先闪出“没有找到项目”。
        nodes.empty.toggleAttribute('hidden', state.loading || (filtered.length > 0 && !state.error));
        const action = state.error ? '重新加载' : showFavorites ? '查看全部收藏' : state.favoritesOnly ? '浏览全部资源' : '显示全部项目';
        const message = state.error || directoryStatus ||
            (showFavorites ? '当前条件下没有匹配的收藏。可查看全部 ' + favoriteCount + ' 项收藏。' :
                state.favoritesOnly ? '这里还没有收藏的项目。打开项目，点击预览顶栏的心形按钮即可收藏。' :
                    state.query.trim() ? '没有找到与“' + state.query.trim().slice(0, 36) + '”匹配的项目。请尝试减少关键词或清除筛选条件。' :
                        '没有找到符合当前条件的项目。');
        const summary = state.loading ? '正在加载项目目录…' : state.error ? '目录加载失败' : directoryStatus || (state.favoritesOnly ?
            '我的收藏共 ' + favoriteCount + ' 项，当前显示 ' + filtered.length + ' 项' : state.query.trim() ?
            '搜索“' + state.query.trim().slice(0, 36) + '”，找到 ' + filtered.length + ' 个项目' :
            '当前显示 ' + filtered.length + ' 个项目');
        if (emptyReset.textContent !== action)
            emptyReset.replaceChildren(action);
        if (nodes.emptyMessage.textContent !== message)
            nodes.emptyMessage.replaceChildren(message);
        if (nodes.resultsStatus.textContent !== summary)
            nodes.resultsStatus.replaceChildren(summary);
        if (removalIndex.current >= 0) {
            const buttons = nodes.gallery.querySelectorAll('[data-remove-favorite]');
            const target = buttons[Math.min(removalIndex.current, buttons.length - 1)] ||
                (nodes.empty.hidden ? nodes.directoryTools.querySelector('.directory-filter-toggle') : emptyReset);
            removalIndex.current = -1;
            target?.focus();
        }
        return () => {
            resetControl.removeEventListener('click', handle);
            emptyReset.removeEventListener('click', handle);
        };
    }, [nodes, reset, retryCatalog, applyPreset, filteredActive, filtered.length, state.loading, state.error, state.favoritesOnly, favoriteCount, state.sort, state.groupBy, state.query, directoryStatus]);
    useEffect(() => {
        if (!notice)
            return;
        nodes.toast.classList.add('show');
        const timer = setTimeout(() => nodes.toast.classList.remove('show'), 2600);
        return () => { clearTimeout(timer); nodes.toast.classList.remove('show'); };
    }, [notice, noticeRevision, nodes]);
    useEffect(() => {
        if (selected?.source !== 'external' || selected.externalLinkBridge !== true || !selected.siteUrl)
            return;
        const receive = (event) => {
            const frame = nodes.stage.querySelector('iframe[data-preview-frame="external"][data-external-link-bridge="true"]');
            const link = getExternalLinkNotice(event, frame, selected.siteUrl);
            if (!link)
                return;
            notify(`已点击 ${link.hostname} 链接；嵌入预览不会跳转，请点“在原站查看”。`);
        };
        window.addEventListener('message', receive);
        return () => window.removeEventListener('message', receive);
    }, [nodes.stage, notify, selected?.externalLinkBridge, selected?.id, selected?.siteUrl, selected?.source]);
    useEffect(() => {
        // 设置页状态行是 aria-live 区域，文案与 toast 同源，在 effect 内直接写入 DOM。
        // eslint-disable-next-line react-hooks/immutability -- 只写 DOM 文本，不修改 React props
        nodes.settingsStatus.textContent = notice;
    }, [notice, nodes]);
    useLayoutEffect(() => {
        nodes.stage.setAttribute('data-size', selected?.source === 'local' ? state.previewSize : 'fluid');
    }, [nodes, selected?.id, selected?.source, state.previewSize]);
    // 主工作区和目录栏不在同一个 grid 行内：以 Topbar 实际占用高度为准，
    // 而非猜测固定 px。浏览器缩放、字体偏好和窄屏换行后也能对齐分隔线。
    useLayoutEffect(() => {
        const header = nodes.topbar;
        const controls = nodes.listControls;
        const sync = (entry) => {
            const box = entry && "borderBoxSize" in entry ? entry.borderBoxSize : undefined;
            const height = (Array.isArray(box) ? box[0]?.blockSize : box?.blockSize) || header.offsetHeight;
            if (height > 0)
                controls.style.setProperty('--list-controls-height', height + 'px');
        };
        sync();
        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', sync);
            return () => {
                window.removeEventListener('resize', sync);
                controls.style.removeProperty('--list-controls-height');
            };
        }
        const observer = new ResizeObserver(entries => sync(entries[0]));
        observer.observe(header);
        return () => {
            observer.disconnect();
            controls.style.removeProperty('--list-controls-height');
        };
    }, [nodes]);
    return <>
    {compactSearchOpen && !CompactSearchPanel && createPortal(<div className="command-palette-overlay" data-search-open="true">
        <section className="command-palette-panel" role="dialog" aria-label="打开全局搜索" aria-modal="true" onKeyDown={trapSearchTab}>
          <div className="command-palette-field">
            <UIIcon name="search"/>
            <input id="pending-search-input" onCompositionStart={() => setComposing(true)} onCompositionEnd={event => { setPaletteQuery(event.currentTarget.value); setComposing(false); }} autoFocus aria-label="全局搜索项目" value={paletteQuery} maxLength={160} placeholder="搜索项目、设计风格或技术栈…" autoComplete="off" onChange={event => setPaletteQuery(event.target.value)}/>
          </div>
          <PanelPending name="搜索" failed={searchModule.failed} retry={searchModule.retry} close={() => closePalette(true)}/>
        </section>
      </div>, document.body)}
    {searchMounted && CompactSearchPanel && createPortal(<CompactSearchPanel inputRef={compactSearchInputRef} open={compactSearchOpen} motionInput={searchInputMode} onExitComplete={finishSearchExit} searchingDetails={fullText.pending} retrySearch={fullText.retry} value={paletteQuery} onChange={setPaletteQuery} queryText={paletteParsed.text} tokens={paletteParsed.tokens} suggestions={paletteSuggestions} recentSearches={recentSearches} favorites={state.favorites} items={paletteItems} labels={state.labels} loading={state.loading} recentIds={commandRecent} error={state.error} onRetry={retryCatalog} onToggleFavorite={favorite} onLocate={locatePaletteItem} onApplySearch={setPaletteQuery} onClose={closePalette} onChoose={id => {
                if (paletteQuery.trim())
                    rememberSearch(paletteQuery);
                setCommandRecent(ids => addCommandRecent(id, ids));
                closePalette(false);
                if (state.view === 'settings')
                    openView('library');
                onSelect(id, true);
            }}/>, document.body)}
    {createPortal(<QuickFilters state={state} favoriteCount={favoriteCount} onFilter={(key, value) => {
                // 指南和设置隐藏了选中态。返回已有的收藏范围时不反向关闭筛选。
                if (key === 'favoritesOnly' && state.favoritesOnly && state.view !== 'library')
                    openView('library');
                else
                    filter(key, value);
                if (mobile)
                    focusDirectoryToggle(false);
            }} onProject={id => { reset(); changeFacet("projectId", id); }}/>, nodes.quickFilters)}
    {createPortal(<CategoryNavigation categories={state.categories} counts={counts} current={state.category} settingsActive={notLibrary || startActive} onChange={id => {
                filter('category', id);
                if (mobile)
                    focusDirectoryToggle(false);
            }}/>, nodes.categories)}
    {createPortal(<ListControls state={state} browse={browse} facets={facets} onSort={changeSort} favoriteCount={favoriteCount} onCopyCategory={copyCategoryLink} onClearQuery={() => changeSearch('')} onSearchFavorites={event => {
                openPalette(event);
                setPaletteQuery('fav:1 ' + (state.category === 'all' ? '' : 'type:' + state.category + ' '));
            }} onFacet={changeFacet} onReuse={changeReuse} onClear={clearFacets} reuseFilters={REUSE_FILTERS} onGroup={changeGroup} onApplyPreset={applyPreset} fullDirectory={fullDirectory} onFullDirectory={setFullDirectory} count={filtered.length} searching={directoryPending} retrySearch={retryDirectory} toolsRoot={nodes.directoryTools} onDensity={value => changePreference('density', value)}/>, nodes.listControls)}
    {createPortal(<ProjectList items={filtered} browse={browse} labels={state.labels} onRemoveFavorite={state.favoritesOnly ? removeFavorite : undefined} selectedId={selected?.id} onSelect={onSelect} query={state.query} projects={state.projects} groupByProject={state.sort === 'project'} groupBy={state.groupBy} scrollRoot={nodes.directoryScroll} virtualize={!fullDirectory} density={state.preferences.density} loading={state.loading} reveal={revealTarget}/>, nodes.gallery)}
    {createPortal(<PreviewToolbar asset={selected} effectiveAsset={previewAsset} labels={state.labels} missingAssetId={state.missingAssetId} codeOpen={codeOpen} onCodeChange={setCodeOpen} loading={state.loading} error={state.error} searchStatus={directoryStatus} previewMode={state.previewSize} customWidth={state.customWidth} onChangePreview={changePreview} onCustomWidth={changeCustomWidth} stageElement={nodes.stage} versionId={state.versionId} onChangeVersion={changeVersion} privateViewId={activePrivateView?.id || 'archive'} onPrivateView={id => setPrivateView({ assetId: selected?.id, id })} liked={liked} onFavorite={() => favorite(selected?.id)} onInfo={() => { if (selected) {
            preloadPanel(loadProjectDialog);
            closeDock();
            setDialogOpen(true);
        } }} parametersOpen={dockOpen} onParameters={!codeOpen && parameters ? () => { if (dockOpen)
            closeDock();
        else
            openDock(); } : undefined} onMenu={onMenuToggle} menuOpen={menuOpen} onSearch={openPalette} searchOpen={compactSearchOpen} searchVisible={searchMounted} onCopyText={copyText} notify={notify} detailReady={detailReady}/>, nodes.topbar)}
    {createPortal(<PreviewFrame asset={previewAsset} key={previewAsset?.privateSnapshot ? previewAsset.preview : undefined} mode={state.previewSize} customWidth={state.customWidth} searchStatus={selected ? '' : directoryStatus} retrySearch={selected ? undefined : retryDirectory} onCustomWidth={changeCustomWidth} error={state.error} loading={state.loading} onRetryCatalog={retryCatalog} externalEvidence={externalEvidence} missingAssetId={state.missingAssetId} onSearch={openPalette}/>, nodes.stage)}
    {createPortal(effectiveAsset && (SourceReader
            ? <SourceReader key={effectiveAsset.id + ':' + state.versionId} asset={effectiveAsset} active={sourceActive} inline version={state.versionId} detailReady={detailReady} onCopyText={copyText} notify={notify}/>
            : sourceActive && <PanelPending name="源码" failed={sourceModule.failed} retry={sourceModule.retry} close={() => {
                    setCodeOpen(false);
                    document.getElementById('preview-tab')?.focus();
                }}/>), nodes.source)}
    {createPortal(dockOpen && effectiveAsset && (ParameterDock ? <ParameterDock dock={nodes.parameterDock} dockKey={dockKey} asset={effectiveAsset} assets={state.assets} defaultDock={defaultDock} onSelect={onSelect} notify={notify} onCopyText={copyText} onSource={() => setDialogState({ key: dialogKey, open: true, source: true })} onClose={() => { closeDock(); (document.getElementById('preview-parameters') || document.getElementById('preview-info'))?.focus({ preventScroll: true }); }}/> :
            <PanelPending name="实时参数" failed={dockModule.failed} retry={dockModule.retry} close={closeDock}/>), nodes.parameterDock)}
    {previewAsset && createPortal(<RelatedComponents key={previewAsset.id} asset={previewAsset} assets={state.assets} labels={state.labels} onSelect={id => {
                nodes.main.scrollTo(0, 0);
                onSelect(id, true);
            }}/>, nodes.main)}
    {createPortal(SettingsPanel ? <SettingsPanel visible={settingsActive} settings={state.preferences} onChange={changePreference} onReset={resetPreferences} onMenuToggle={onMenuToggle} menuOpen={menuOpen} favorites={state.favorites} knownAssetIds={knownAssetIds} onImportFavorites={importFavorites} onClearFavorites={clearFavorites}/> : settingsActive && <PanelPending name="设置" failed={settingsModule.failed} retry={settingsModule.retry} close={() => openView('library')}/>, nodes.settings)}
    {createPortal(<>
      {mobile && <button id="start-menu-toggle" type="button" aria-controls="library-rail" aria-expanded={menuOpen} onClick={onMenuToggle}>目录</button>}
      <button type="button" id="start-search" aria-haspopup="dialog" onClick={openPalette}>搜索组件</button>
      <button type="button" onClick={() => openView('library')}>返回工作台</button>
    </>, nodes.startActions)}
    {createPortal(<>
      <a id="start-open" className="sidebar-destination" href="./?view=start" aria-label="入门指南" title="入门指南" aria-current={startActive ? 'page' : undefined} onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                    return;
                event.preventDefault();
                openView('start');
                setDialogOpen(false);
                if (startActive)
                    requestAnimationFrame(() => document.getElementById('start-title')?.focus());
            }}><UIIcon name="book-open"/><span>入门指南</span></a>
      <a id="settings-open" className="sidebar-destination sidebar-settings" href="./?view=settings" aria-label="打开工作台设置" title="设置" aria-current={settingsActive ? 'page' : undefined} onPointerEnter={() => preloadPanel(loadSettingsPanel)} onFocus={() => preloadPanel(loadSettingsPanel)} onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                    return;
                event.preventDefault();
                menu(false);
                openView('settings');
                if (settingsActive)
                    requestAnimationFrame(() => document.getElementById('settings-title')?.focus({ preventScroll: true }));
                setDialogOpen(false);
            }}>
      <UIIcon name="settings"/><span>设置</span>
    </a></>, nodes.sidebarDestinations)}
    {createPortal(notice, nodes.toast)}
    {dialogOpen && !ProjectDialog && createPortal(<DialogPending name="项目说明" root={nodes.dialog} opener={pendingOpener} failed={dialogModule.failed} retry={dialogModule.retry} close={cancelPendingDialog}/>, nodes.dialog)}
    {ProjectDialog && dialogModule.value && <ProjectDialog root={nodes.dialog} takePendingOpener={takePendingOpener} AIContextPanel={dialogModule.value.AIContextPanel} pageInfo={pageInfo} asset={effectiveAsset} versionId={state.versionId} labels={state.labels} showcaseAssets={dialogOpen ? state.assets : []} project={project} projectAssetCount={projectCount} componentFamily={componentFamilyOf(effectiveAsset)} relatedComponents={relatedComponents} consolidatedTheme={consolidatedThemeOf(effectiveAsset)} relatedThemes={relatedThemes} open={dialogOpen} openSource={dialogState.source} dockOpen={dockOpen} onOpenChange={setDialogOpen} onCopySource={copySource} onCopyLink={copyLink} onCopyText={copyText} notify={notify} detailReady={detailReady} retryDetail={retryDetail} onRelatedAsset={id => { setDialogOpen(false); onSelect(id); }} onEditParameters={openDock}/>}
  </>;
}
/**
 * 单个 React 根统管所有动态工作台控件，以 Portals 保留原有 HTML 布局容器。
 * React 只清理明确列出的挂载区域，不触碰独立 Demo 的 HTML 文件。
 */
function workbenchNodes() {
    const $ = (selector) => document.querySelector(selector);
    const nodes = {
        shell: $('.app-shell'), skipLink: $('.skip-link'), rail: $('#library-rail'), main: $('#main'),
        projectPanel: $('#project-panel'), shade: $('#mobile-shade'),
        quickFilters: $('.quick-filters'), categories: $('#category-nav'),
        listControls: $('.list-controls'), directoryTools: $('#directory-tools'), directoryScroll: $('.project-scroll'), gallery: $('#gallery'),
        topbar: $('.topbar'), stage: $('#preview-stage'), source: $('#preview-source'), parameterDock: $('#parameter-dock'), settings: $('#settings-view'),
        start: $('#start-view'), startActions: $('#start-actions'), sidebarDestinations: $('.sidebar-footer'), collapseToggle: $('#nav-collapse-toggle'),
        dialog: $('#project-dialog'),
        toast: $('#toast'), reset: $('#reset-filters'), empty: $('#empty'),
        emptyReset: $('#clear-filters'), emptyMessage: $('#empty-message'),
        resultsStatus: $('#results-status'), settingsStatus: $('#settings-status'), dismiss: $('#sidebar-dismiss')
    };
    const missing = Object.entries(nodes).filter(([, el]) => !el).map(([key]) => key);
    if (missing.length)
        throw Error('React 工作台缺少挂载节点：' + missing.join(', '));
    return nodes;
}
export function mountWorkbench() {
    const nodes = workbenchNodes();
    for (const key of ['quickFilters', 'categories', 'listControls', 'directoryTools', 'gallery',
        'topbar', 'stage', 'source', 'parameterDock', 'settings', 'sidebarDestinations', 'dialog', 'toast']) {
        nodes[key].replaceChildren();
    }
    const mount = document.createElement('div');
    mount.id = 'react-workbench-root';
    mount.hidden = true;
    document.body.append(mount);
    const root = createRoot(mount);
    root.render(<WorkbenchPortals nodes={nodes}/>);
    return () => {
        root.unmount();
        mount.remove();
    };
}
