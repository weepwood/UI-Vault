// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { readCommandRecent, readRecentSearches, addRecentSearch } from '../assets/core/global-search.js';
import { decodePinyinIndex } from '../assets/core/search-pinyin.js';
import { loadSearchPanel, preloadPanel } from './panelModules.js';
import { resolveAsset } from '../assets/core/render.js';
export function useCommandPalette({ nodes, mobile, menu, menuOpen, settingsActive, closeDirectoryAndRestoreFocus }) {
    const [compactSearchOpen, setCompactSearchOpen] = useState(false);
    const [searchMounted, setSearchMounted] = useState(false);
    const searchInputMode = useRef('keyboard');
    const searchFocusFrame = useRef(0);
    const [paletteQuery, setPaletteQuery] = useState('');
    const [commandRecent, setCommandRecent] = useState(() => readCommandRecent());
    const [recentSearches, setRecentSearches] = useState(() => readRecentSearches());
    const [pinyinIndex, setPinyinIndex] = useState(null);
    const compactSearchInputRef = useRef(null);
    const searchReturnFocus = useRef(null);
    // 拼音索引只在命令面板首次打开时按需加载，失败时静默退回普通元数据搜索。
    useEffect(() => {
        if (!searchMounted || pinyinIndex)
            return;
        const controller = new AbortController();
        fetch(resolveAsset('content/search-pinyin.json'), { cache: 'no-cache', redirect: 'error', signal: controller.signal })
            .then(response => response.ok ? response.json() : null)
            .then(data => { const decoded = decodePinyinIndex(data); if (decoded && !controller.signal.aborted)
            setPinyinIndex(decoded); })
            .catch(() => { });
        return () => controller.abort();
    }, [searchMounted, pinyinIndex]);
    const rememberSearch = useCallback((query) => {
        setRecentSearches(previous => {
            const next = addRecentSearch(query, previous);
            return next.length === previous.length && next.every((item, index) => item === previous[index]) ? previous : next;
        });
    }, []);
    // 命令面板是 body portal，隔离背景时不卸载底下的预览 iframe。
    useLayoutEffect(() => {
        if (!compactSearchOpen)
            return;
        const background = [nodes.shell, nodes.skipLink];
        const states = background.map(node => node.hasAttribute('inert'));
        background.forEach(node => node.setAttribute('inert', ''));
        return () => background.forEach((node, index) => node.toggleAttribute('inert', states[index]));
    }, [nodes, compactSearchOpen]);
    const openPalette = useCallback((event) => {
        // 快捷键和触屏可能没有 hover/focus，先启动请求，再更新弹层状态。
        preloadPanel(loadSearchPanel);
        cancelAnimationFrame(searchFocusFrame.current);
        // Chromium 的 MouseEvent 带有 pointerType / sourceCapabilities，标准类型里没有声明。
        const native = event?.nativeEvent;
        const mode = !native || native.detail === 0 ? 'keyboard' :
            native.pointerType === 'touch' || native.sourceCapabilities?.firesTouchEvents ? 'touch' : 'pointer';
        searchInputMode.current = mode;
        searchReturnFocus.current = document.activeElement;
        setPaletteQuery('');
        setSearchMounted(true);
        setCompactSearchOpen(true);
        if (mobile)
            menu(false);
    }, [mobile, menu]);
    const closePalette = useCallback((restoreFocus = false) => {
        setCompactSearchOpen(false);
        cancelAnimationFrame(searchFocusFrame.current);
        if (restoreFocus)
            searchFocusFrame.current = requestAnimationFrame(() => {
                const previous = searchReturnFocus.current;
                const fallback = document.querySelector('#start-view:not([hidden]) #start-search') ||
                    document.getElementById(settingsActive ? 'settings-title' : 'preview-search');
                if (previous?.isConnected && !previous.closest('[inert],[hidden]') && previous.getClientRects().length) {
                    previous.focus({ preventScroll: true });
                    if (document.activeElement === previous && previous !== document.body)
                        return;
                }
                fallback?.focus({ preventScroll: true });
            });
    }, [settingsActive]);
    const finishSearchExit = useCallback(() => setSearchMounted(false), []);
    useEffect(() => () => cancelAnimationFrame(searchFocusFrame.current), []);
    useEffect(() => {
        const onKey = (event) => {
            // 项目说明是原生模态框，快捷键不应在它下方开启另一层面板。
            if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || nodes.dialog.open)
                return;
            // 快捷键也可能直接派发到 document，只有元素才能查找所属控件。
            const target = event.target instanceof Element ? event.target : null;
            if (event.key === 'Escape' && compactSearchOpen) {
                if (target?.closest('#compact-search-dialog'))
                    return; // 弹窗内部：先清空，再退出。
                event.preventDefault();
                closePalette(true);
                return;
            }
            if (event.key === 'Escape' && menuOpen) {
                event.preventDefault();
                closeDirectoryAndRestoreFocus();
                return;
            }
            const editable = Boolean(target?.closest('input,textarea,select,[contenteditable="true"]'));
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                if (compactSearchOpen) {
                    compactSearchInputRef.current?.focus({ preventScroll: true });
                    compactSearchInputRef.current?.select();
                }
                else
                    openPalette();
            }
            else if (!editable && event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
                event.preventDefault();
                if (compactSearchOpen)
                    compactSearchInputRef.current?.focus({ preventScroll: true });
                else
                    openPalette();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [nodes, menuOpen, compactSearchOpen, closePalette, openPalette, closeDirectoryAndRestoreFocus]);
    return { searchMounted, compactSearchOpen, setCompactSearchOpen, compactSearchInputRef, searchInputMode,
        paletteQuery, setPaletteQuery, commandRecent, setCommandRecent, recentSearches, rememberSearch, pinyinIndex,
        openPalette, closePalette, finishSearchExit };
}
