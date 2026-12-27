// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';
import { getAssetDeliveryLabel } from '../../assets/core/project-delivery.js';
import { projectEmoji } from '../../assets/core/workbench.js';
import { highlightSearchText } from '../../assets/core/catalog.js';
import { commandResultContext, deriveCommandResults } from '../../assets/core/global-search.js';
import { searchTokenLabel, removeSearchToken } from '../../assets/core/search-query.js';
import { PANEL_MOTION_EASE, panelMotionDuration, panelMotionReduced, panelOrigin, watchPanelMotion } from '../../assets/core/panel-motion.js';
// 结果按块渐进渲染；不再有 240 条硬上限，滚动或键盘到达块尾时继续加载下一块。
const RESULT_CHUNK = 60;
const EMPTY_RECENT = Object.freeze([]);
const EMPTY_TOKENS = Object.freeze([]);
const EMPTY_TEXT_LIST = Object.freeze([]);
const MatchTitle = React.memo(function MatchTitle({ title, query }) {
    return <>{highlightSearchText(title, query).map((part, index) => part.matched
            ? <mark key={index} className="command-palette-match">{part.text}</mark>
            : <React.Fragment key={index}>{part.text}</React.Fragment>)}</>;
});
// 高亮只影响外层按钮，追加一批结果时复用已有行的图标与匹配说明。
const ResultContent = React.memo(function ResultContent({ item, query, labels }) {
    const delivery = getAssetDeliveryLabel(item);
    return <>
    <span className="command-palette-item-icon project-row-emoji" aria-hidden="true">{projectEmoji(item.id)}</span>
    <span className="command-palette-item-copy">
      <span className="command-palette-item-label"><MatchTitle title={item.title} query={query}/></span>
      <span className="command-palette-item-detail asset-delivery-line">
        <span className="asset-delivery-label" data-delivery={delivery}>{delivery}</span>
        <span className="asset-delivery-context">{commandResultContext(item, query, labels)}</span>
      </span>
    </span>
    <span className="command-palette-item-meta">
      {labels?.[item.type] && <span className="command-palette-kind">{labels[item.type]}</span>}
      <span className="command-palette-project">{item.projectId || 'UI-Vault'}</span>
    </span>
  </>;
});
const SEARCH_PANEL_CLOSED = 'translateY(-6px) scale(.96)';
const SEARCH_PANEL_OPEN = 'translateY(0px) scale(1)';
// 锚定内容优先：不再绘制空白底板，面板本体带着内容从触发按钮方向展开。
function usePaletteMotion(open, input, onExitComplete) {
    const overlayRef = useRef(null), panelRef = useRef(null), veilRef = useRef(null);
    const motion = useRef([]);
    const wasOpen = useRef(false);
    const cancel = useCallback(() => {
        const previous = motion.current;
        motion.current = [];
        for (const animation of previous)
            animation.cancel();
    }, []);
    const release = useCallback(() => {
        overlayRef.current?.removeAttribute('data-search-moving');
        panelRef.current?.style.removeProperty('transform-origin');
    }, []);
    useLayoutEffect(() => {
        if (!input)
            return;
        const overlay = overlayRef.current, panel = panelRef.current, veil = veilRef.current;
        if (!overlay || !panel || !veil)
            return;
        const previous = motion.current;
        const reversing = previous.length > 0;
        const transform = reversing ? getComputedStyle(panel).transform : null;
        const opacity = reversing ? Number(getComputedStyle(panel).opacity) : open ? 0 : 1;
        const veilFrom = reversing ? Number(getComputedStyle(veil).opacity) : open ? 0 : 1;
        cancel();
        const hadOpen = wasOpen.current;
        wasOpen.current = open;
        if (panelMotionReduced() || typeof panel.animate !== 'function' || (!open && !hadOpen && !reversing)) {
            release();
            if (!open)
                onExitComplete();
            return;
        }
        const anchor = document.getElementById('preview-search')?.getBoundingClientRect();
        const box = panel.getBoundingClientRect();
        if (anchor?.width && box.width && box.height)
            panel.style.transformOrigin = panelOrigin(box, anchor);
        const phase = open ? 'open' : 'close';
        const duration = panelMotionDuration('search', phase, input.current);
        const play = (element, frames) => element.animate(frames, {
            duration, easing: PANEL_MOTION_EASE[phase], fill: 'both'
        });
        const primary = play(panel, [
            { transform: transform ?? (open ? SEARCH_PANEL_CLOSED : SEARCH_PANEL_OPEN), opacity },
            { transform: open ? SEARCH_PANEL_OPEN : SEARCH_PANEL_CLOSED, opacity: open ? 1 : 0 }
        ]);
        motion.current = [
            primary,
            play(veil, [{ opacity: veilFrom }, { opacity: open ? 1 : 0 }])
        ];
        overlay.dataset.searchMoving = 'true';
        primary.onfinish = () => {
            if (motion.current[0] !== primary)
                return;
            // 退场保留填充帧到卸载，避免取消动画后露出一帧完整面板。
            if (!open) {
                onExitComplete();
                return;
            }
            cancel();
            release();
        };
    }, [open, input, onExitComplete, cancel, release]);
    useLayoutEffect(() => {
        if (!input)
            return;
        const settle = () => {
            if (!motion.current.length)
                return;
            cancel();
            release();
            if (!open)
                onExitComplete();
        };
        const onPreference = () => { if (panelMotionReduced())
            settle(); };
        const stop = watchPanelMotion(onPreference, settle);
        return stop;
    }, [open, input, onExitComplete, cancel, release]);
    useLayoutEffect(() => cancel, [cancel]);
    return { overlayRef, panelRef, veilRef };
}
// 只延续当前结果组里仍在视口内的同一资产；按钮本身不移动，点击与 ARIA 立即更新。
function useResultMotion(listRef, open, value, enabled) {
    const snapshot = useRef(null), animations = useRef(new Set());
    const stop = useCallback(() => {
        for (const animation of animations.current)
            animation.cancel();
        animations.current.clear();
    }, []);
    const visibleRows = (list) => {
        const { top } = list.getBoundingClientRect(), bottom = top + list.clientHeight;
        const rows = [];
        for (const row of list.querySelectorAll('[data-command-id]')) {
            const rect = row.getBoundingClientRect();
            if (rect.top >= bottom)
                break;
            if (rect.top >= top && rect.bottom <= bottom + 1)
                rows.push({ row, rect });
        }
        return rows;
    };
    const capture = (next) => {
        const list = listRef.current;
        snapshot.current = null;
        if (!enabled || !open || !list || typeof list.animate !== 'function' || panelMotionReduced() ||
            !value.trim() || !next.trim() || list.scrollTop || list.closest('[data-search-moving]')) {
            stop();
            return;
        }
        const rows = new Map(visibleRows(list).map(({ row, rect }) => [row.dataset.commandId, {
                row, top: rect.top, parts: Array.from(row.children).map(node => node.getBoundingClientRect().top)
            }]));
        snapshot.current = { next, rows };
    };
    useLayoutEffect(() => {
        const previous = snapshot.current;
        snapshot.current = null;
        stop();
        if (!previous || previous.next !== value || !open || panelMotionReduced())
            return;
        const list = listRef.current;
        if (!list || list.scrollTop)
            return;
        for (const { row } of visibleRows(list)) {
            const old = previous.rows.get(row.dataset.commandId);
            const rect = row.getBoundingClientRect();
            if (old?.row !== row || Math.abs(old.top - rect.top) > 220)
                continue;
            for (const [index, node] of Array.from(row.children).entries()) {
                const dy = (old.parts[index] ?? 0) - node.getBoundingClientRect().top;
                if (Math.abs(dy) < 1)
                    continue;
                const animation = node.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-in-out' });
                animations.current.add(animation);
                animation.onfinish = () => animations.current.delete(animation);
            }
        }
    }, [open, value, listRef, stop]);
    useLayoutEffect(() => {
        if (!enabled || !open)
            return;
        const list = listRef.current;
        const onPreference = () => { if (panelMotionReduced())
            stop(); };
        const stopWatching = watchPanelMotion(onPreference, stop);
        list?.addEventListener('scroll', stop, { passive: true });
        return () => {
            stop();
            stopWatching();
            list?.removeEventListener('scroll', stop);
        };
    }, [enabled, open, listRef, stop]);
    return capture;
}
// 全局搜索：中央面板、固定结果视口、键盘高亮与空结果纠错。
// 搜索状态由弹窗局部参数提供，输入不会修改第二栏 ProjectList。
export function CompactSearchPanel({ inputRef, value, onChange, items, labels, loading, error, onRetry, recentIds = EMPTY_RECENT, onChoose, onClose, open = true, motionInput, onExitComplete, queryText = value, searchingDetails = false, retrySearch, tokens = EMPTY_TOKENS, suggestions = EMPTY_TEXT_LIST, recentSearches = EMPTY_TEXT_LIST, favorites, onToggleFavorite, onLocate, onApplySearch }) {
    const { overlayRef, panelRef, veilRef } = usePaletteMotion(open, motionInput, onExitComplete);
    // 每次查询变化都丢弃旧高亮，不能在 A→B→A 时恢复 A 的旧行号。
    const [selection, setSelection] = useState({ query: value, index: 0 });
    if (selection.query !== value)
        setSelection({ query: value, index: 0 });
    const setActive = (index) => setSelection({ query: value, index });
    const [visibleState, setVisibleState] = useState({ query: value, count: RESULT_CHUNK });
    const visible = visibleState.query === value ? visibleState.count : RESULT_CHUNK;
    if (visibleState.query !== value)
        setVisibleState({ query: value, count: RESULT_CHUNK });
    const listRef = useRef(null);
    const captureRows = useResultMotion(listRef, open, value, Boolean(motionInput));
    const nextPageFocus = useRef(null);
    const revealFrame = useRef(0);
    const ready = !loading && !error;
    const hasQuery = Boolean(queryText.trim() || tokens.length);
    // 目录尚不可用时不允许旧结果继续响应 Enter、翻页或读屏导航。
    const { groups, flat, showPlayground } = useMemo(() => ready
        ? deriveCommandResults(items, value, recentIds, visible)
        : { groups: [], flat: [], showPlayground: false }, [ready, items, value, recentIds, visible]);
    // 异步目录更新导致结果缩短时也不能留下越界的 aria-activedescendant。
    const active = selection.query === value && selection.index < flat.length ? selection.index : 0;
    useLayoutEffect(() => {
        if (!open)
            return;
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
    }, [inputRef, open]);
    useLayoutEffect(() => {
        listRef.current?.scrollTo({ top: 0 });
        return () => cancelAnimationFrame(revealFrame.current);
    }, [value]);
    // Only move the list, not its ancestors. A short-viewport resize can commit
    // another flex layout after the key event; recheck the intended row once
    // before paint instead of relying on scrollIntoView's scroll anchoring.
    const revealRow = useCallback((index) => {
        cancelAnimationFrame(revealFrame.current);
        const align = () => {
            const list = listRef.current;
            const row = list?.querySelector('[data-command-index="' + index + '"]');
            if (!list || !row)
                return;
            const bounds = list.getBoundingClientRect(), item = row.getBoundingClientRect();
            const top = bounds.top + list.clientTop, bottom = top + list.clientHeight;
            if (item.top < top)
                list.scrollTop += item.top - top;
            else if (item.bottom > bottom)
                list.scrollTop += Math.ceil(item.bottom - bottom);
        };
        align();
        revealFrame.current = requestAnimationFrame(align);
    }, []);
    useLayoutEffect(() => {
        const target = nextPageFocus.current;
        if (!target)
            return;
        nextPageFocus.current = null;
        if (target.query !== value)
            return;
        inputRef.current?.focus({ preventScroll: true });
        revealRow(target.index);
    }, [value, visible, inputRef, revealRow]);
    // 渐进渲染：滚动接近底部时追加下一块；点击「显示更多」也走同一状态。
    const extendVisible = useCallback(() => {
        setVisibleState(previous => {
            const current = previous.query === value ? previous.count : RESULT_CHUNK;
            if (current >= items.length)
                return previous;
            return { query: value, count: Math.min(items.length, current + RESULT_CHUNK) };
        });
    }, [items.length, value]);
    const moveTo = (index) => {
        revealRow(index);
        setActive(index);
    };
    const move = (offset) => {
        if (loading || !flat.length)
            return;
        const next = active + offset;
        // 键盘移动到已渲染块末尾时先加载下一块，而不是直接绕回第一项。
        if (offset > 0 && next >= flat.length && hasQuery && flat.length < items.length) {
            const target = Math.min(next, items.length - 1);
            nextPageFocus.current = { query: value, index: target };
            setActive(target);
            setVisibleState({ query: value, count: Math.min(items.length, Math.max(visible + RESULT_CHUNK, target + 1)) });
            return;
        }
        moveTo((next % flat.length + flat.length) % flat.length);
    };
    const showMore = () => {
        if (loading || visible >= items.length)
            return;
        const index = Math.min(visible, items.length - 1);
        nextPageFocus.current = { query: value, index };
        setActive(index);
        setVisibleState({ query: value, count: Math.min(items.length, visible + RESULT_CHUNK) });
    };
    const jumpEdge = (last) => {
        if (!flat.length)
            return;
        if (last && hasQuery && flat.length < items.length) {
            const index = items.length - 1;
            nextPageFocus.current = { query: value, index };
            setActive(index);
            setVisibleState({ query: value, count: items.length });
            return;
        }
        moveTo(last ? flat.length - 1 : 0);
    };
    const choose = (index) => {
        const item = loading ? null : flat[index];
        if (item)
            onChoose(item.id);
    };
    const handleKeyDown = (event) => {
        if (event.nativeEvent?.isComposing || event.keyCode === 229)
            return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (value) {
                onChange('');
                inputRef.current?.focus({ preventScroll: true });
            }
            else
                onClose(true);
            return;
        }
        // 按钮保持原生 Enter/Space；列表键盘导航仅由输入框处理。
        if (event.key !== 'Tab' && event.target instanceof Element && event.target.closest?.('button'))
            return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            move(event.key === 'ArrowDown' ? 1 : -1);
        }
        else if (event.key === 'PageDown' || event.key === 'PageUp') {
            event.preventDefault();
            move(event.key === 'PageDown' ? 5 : -5);
        }
        else if ((event.ctrlKey || event.metaKey) && (event.key === 'Home' || event.key === 'End') && !loading && flat.length) {
            event.preventDefault();
            jumpEdge(event.key === 'End');
        }
        else if (event.key === 'Enter') {
            event.preventDefault();
            choose(active);
        }
        else if (event.key === 'Tab') {
            const focusables = Array.from(event.currentTarget.querySelectorAll('input:not([disabled]),button:not([disabled]):not([tabindex="-1"])'));
            const first = focusables[0], last = focusables[focusables.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            }
            else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        }
    };
    let rowIndex = -1;
    const shownCount = flat.length;
    const hasActions = Boolean(onToggleFavorite || onLocate);
    const popup = hasActions ? 'grid' : 'listbox';
    const clearSearch = () => { onChange(''); inputRef.current?.focus(); };
    const applyQuery = (query) => {
        onApplySearch?.(query);
        if (!onApplySearch)
            onChange(query);
        inputRef.current?.focus({ preventScroll: true });
    };
    return <div className="command-palette-overlay" ref={overlayRef} inert={!open} aria-hidden={!open || undefined} data-search-open={open} onMouseDown={event => {
            if (open && event.target === event.currentTarget)
                onClose(true);
        }}>
    <span className="command-palette-veil" ref={veilRef} aria-hidden="true"/>
    <section id="compact-search-dialog" className="command-palette-panel" role="dialog" ref={panelRef} aria-modal="true" aria-label="搜索 UI Vault 项目" onKeyDown={handleKeyDown}>
      <div className="command-palette-field">
        <Icon name="search"/>
        <input id="compact-search-input" ref={inputRef} type="text" role="combobox" autoComplete="off" autoCorrect="off" spellCheck="false" aria-expanded={shownCount > 0} aria-haspopup={popup} aria-autocomplete="list" aria-controls={shownCount ? 'compact-search-results' : undefined} aria-busy={loading || searchingDetails || undefined} aria-activedescendant={!loading && shownCount ? 'command-result-' + active : undefined} aria-label="全局搜索项目" aria-keyshortcuts="Control+K Meta+K" placeholder="搜索项目、设计风格或技术栈…（支持 type: theme: project: tag: fav:）" value={value} maxLength={160} onChange={event => { const next = event.target.value; captureRows(next); onChange(next); }}/>
        {value && <button className="command-palette-clear" type="button" aria-label="清空搜索" onClick={clearSearch}><Icon name="x"/></button>}
        <span className="command-palette-count">
          {loading ? '…' : error ? '未加载' : searchingDetails ? '检索中…' : <><span>{hasQuery ? '匹配' : '共'} </span>{items.length} 项</>}
        </span>
        <button className="command-palette-close" type="button" aria-label="关闭全局搜索" onClick={() => onClose(true)}>关闭</button>
      </div>
      {ready && retrySearch && <div className="command-palette-tokens" role="status">
        <span>全文加载失败，当前仅检索索引</span>
        <button type="button" className="command-palette-retry" onClick={() => {
                inputRef.current?.focus({ preventScroll: true });
                retrySearch();
            }}>重新加载全文</button>
      </div>}
      {ready && tokens.length > 0 && <div className="command-palette-tokens" aria-label="已应用的搜索条件">
        {tokens.map((token, index) => <button key={index + ':' + token.raw} type="button" className="command-palette-token" aria-label={'移除条件 ' + searchTokenLabel(token, labels)} title="点击移除条件" onMouseDown={event => event.preventDefault()} onClick={() => { onChange(removeSearchToken(value, token.raw)); inputRef.current?.focus({ preventScroll: true }); }}>
          <span>{searchTokenLabel(token, labels)}</span><Icon name="x"/>
        </button>)}
      </div>}
      {ready && !hasQuery && recentSearches.length > 0 && <div className="command-palette-recent" aria-label="最近搜索">
        <span className="command-palette-recent-label">最近搜索</span>
        {recentSearches.map(item => <button key={item} type="button" className="command-palette-recent-chip" onMouseDown={event => event.preventDefault()} onClick={() => applyQuery(item)}>{item}</button>)}
      </div>}
      <div className="command-palette-body">
        <div className="command-palette-listcard">
          <div className="command-palette-list" ref={listRef} id="compact-search-results" role={shownCount ? popup : undefined} aria-label={shownCount ? '匹配的项目' : undefined} onScroll={event => {
            if (!hasQuery || loading || visible >= items.length)
                return;
            const list = event.currentTarget;
            if (list.scrollTop + list.clientHeight >= list.scrollHeight - 48)
                extendVisible();
        }}>
            {loading ? <div className="command-palette-empty" role="status">正在加载项目…</div> :
            error ? <div className="command-palette-empty">
              <div className="command-palette-problem" role="alert">
                <strong>目录加载失败</strong><span>{error}</span>
              </div>
              {onRetry && <button type="button" className="command-palette-retry" onClick={() => {
                        inputRef.current?.focus({ preventScroll: true });
                        onRetry();
                    }}>重新加载目录</button>}
            </div> :
                !shownCount && searchingDetails ? <div className="command-palette-empty" role="status">正在检索全文…</div> :
                    !shownCount ? <div className="command-palette-empty" role="status">
              <strong>{hasQuery ? '没有找到匹配的项目' : '暂无可搜索的项目'}</strong>
              {hasQuery && <span>试试更短的关键词，或按设计风格、技术栈搜索。</span>}
              {hasQuery && suggestions.length > 0 && <div className="command-palette-suggestions" aria-label="搜索建议">
                <span className="command-palette-suggestions-label">试试</span>
                {suggestions.map(suggestion => <button key={suggestion} type="button" className="command-palette-suggestion" onMouseDown={event => event.preventDefault()} onClick={() => applyQuery(suggestion)}>{suggestion}</button>)}
              </div>}
            </div> :
                        groups.map(group => <div className="command-palette-group" key={group.label} role={hasActions ? 'rowgroup' : 'group'} aria-label={group.label}>
              <div className="command-palette-group-label">{group.label}</div>
              {group.items.map(item => {
                                const index = ++rowIndex;
                                const liked = Boolean(favorites?.has(item.id));
                                return <div className={'command-palette-row' + (hasActions ? ' has-actions' : '')} key={item.id} role={hasActions ? 'row' : 'presentation'}>
                  <div id={'command-result-' + index} data-command-index={index} data-command-id={item.id} className={'command-palette-item compact-search-result' + (active === index ? ' is-active' : '')} role={hasActions ? 'gridcell' : 'option'} aria-selected={active === index} tabIndex={-1} onPointerMove={() => { if (active !== index)
                                    setActive(index); }} onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}>
                    <ResultContent item={item} query={queryText} labels={labels}/>
                  </div>
                  {hasActions && <span role="gridcell" className="command-palette-row-actions">
                    {onToggleFavorite && <button type="button" className="command-palette-row-action" tabIndex={active === index ? 0 : -1} aria-label={(liked ? '取消收藏 ' : '收藏 ') + item.title} aria-pressed={liked} title={liked ? '取消收藏' : '收藏'} onMouseDown={event => event.preventDefault()} onClick={() => { inputRef.current?.focus({ preventScroll: true }); onToggleFavorite(item.id); }}>
                      <Icon name="heart"/>
                    </button>}
                    {onLocate && <button type="button" className="command-palette-row-action" tabIndex={active === index ? 0 : -1} aria-label={'在目录中定位 ' + item.title} title="在目录中定位" onMouseDown={event => event.preventDefault()} onClick={() => onLocate(item.id)}>
                      <Icon name="folder"/>
                    </button>}
                  </span>}
                </div>;
                            })}
            </div>)}
          </div>
          {ready && hasQuery && items.length > shownCount && <div className="command-palette-footer command-palette-pagination" role="status">
            <span>显示 {shownCount} / {items.length} 项</span>
            <button type="button" className="command-palette-more" onClick={showMore}>显示更多</button>
          </div>}
          <div className="command-palette-footer">
            {!loading && shownCount > 0 ? <span><kbd>↑</kbd><kbd>↓</kbd> 导航　<kbd>↵</kbd> 选择</span> :
            ready && hasQuery ? <button className="command-palette-reset" type="button" onClick={clearSearch}>
                清空并查看推荐
              </button> : <span />}
            {showPlayground &&
            <button type="button" className="command-palette-reset playground-search" onClick={() => {
                    onChange('实时调参');
                    inputRef.current?.focus({ preventScroll: true });
                }}>查看可调组件</button>}
            <span><kbd>Esc</kbd> {value ? '清空' : '关闭'}　<kbd>⌘/Ctrl K</kbd></span>
          </div>
        </div>
      </div>
    </section>
  </div>;
}
