// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { parameterSchemaFor } from '../../assets/core/demo-parameters.js';
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';
import { getAssetDeliveryLabel } from '../../assets/core/project-delivery.js';
import { projectEmoji } from '../../assets/core/workbench.js';
import { highlightSearchText, searchMatchDetail } from '../../assets/core/catalog.js';
const MAX_RESULTS = 60;
const EMPTY_RECENT = Object.freeze([]);
const MatchTitle = React.memo(function MatchTitle({ title, query }) {
    return <>{highlightSearchText(title, query).map((part, index) => part.matched
            ? <mark key={index} className="command-palette-match">{part.text}</mark>
            : <React.Fragment key={index}>{part.text}</React.Fragment>)}</>;
});
const SEARCH_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const searchMotionReduced = () => matchMedia(SEARCH_MOTION_QUERY).matches || document.documentElement.dataset.motion === 'reduced';
const SEARCH_MOTION_EASE = 'cubic-bezier(.32,.72,0,1)';
const SEARCH_MOTION_DURATION = { pointer: 280, touch: 420, keyboard: 200 };
function usePaletteMotion(open, input, onExitComplete) {
    const overlayRef = useRef(null), surfaceRef = useRef(null), veilRef = useRef(null);
    const motion = useRef([]);
    const wasOpen = useRef(false);
    const cancel = useCallback(() => {
        const previous = motion.current;
        motion.current = [];
        for (const animation of previous)
            animation.cancel();
    }, []);
    useLayoutEffect(() => {
        if (!input)
            return;
        const surface = surfaceRef.current, veil = veilRef.current, overlay = overlayRef.current;
        if (!overlay || !surface || !veil)
            return;
        const fields = Array.from(overlay.querySelectorAll('.command-palette-field,.command-palette-body'));
        const previous = motion.current;
        const reversing = previous.length > 0;
        const transform = reversing ? getComputedStyle(surface).transform : null;
        const opacity = (node) => Number(getComputedStyle(node).opacity);
        const veilFrom = reversing ? opacity(veil) : open ? 0 : 1;
        const fieldsFrom = fields.map(node => reversing ? opacity(node) : open ? 0 : 1);
        cancel();
        const hadOpen = wasOpen.current;
        wasOpen.current = open;
        const reduced = searchMotionReduced();
        if (reduced || typeof surface.animate !== 'function' || (!open && !hadOpen && !reversing)) {
            delete overlay.dataset.searchMoving;
            if (!open)
                onExitComplete();
            return;
        }
        const anchor = document.getElementById('preview-search')?.getBoundingClientRect();
        const target = surface.getBoundingClientRect();
        const anchored = anchor?.width && target.width && target.height;
        const collapsed = anchored ? `translate(${anchor.left - target.left}px,${anchor.top - target.top}px) scale(${anchor.width / target.width},${anchor.height / target.height})` : 'none';
        const duration = anchored ? (SEARCH_MOTION_DURATION[input.current] ?? SEARCH_MOTION_DURATION.keyboard) : 150;
        const play = (element, frames, easing = 'linear') => element.animate(frames, { duration, easing, fill: 'both' });
        const terminal = open ? 'none' : collapsed;
        const surfaceFrames = anchored ? [{ transform: transform ?? (open ? collapsed : 'none') }, { transform: terminal }] :
            [{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }];
        const primary = play(surface, surfaceFrames, SEARCH_MOTION_EASE);
        motion.current = [
            primary,
            play(veil, [{ opacity: veilFrom }, { opacity: open ? 1 : 0 }]),
            ...fields.map((node, index) => {
                const from = fieldsFrom[index];
                return play(node, open ? [{ opacity: from }, { opacity: from, offset: reversing ? 0.2 : 0.5 }, { opacity: 1 }] :
                    [{ opacity: from }, { opacity: 0, offset: 0.3 }, { opacity: 0 }]);
            })
        ];
        overlay.dataset.searchMoving = 'true';
        primary.onfinish = () => {
            if (motion.current[0] !== primary)
                return;
            if (!open) {
                onExitComplete();
                return;
            }
            cancel();
            delete overlay.dataset.searchMoving;
        };
    }, [open, input, onExitComplete, cancel]);
    useLayoutEffect(() => {
        if (!input)
            return;
        const media = matchMedia(SEARCH_MOTION_QUERY);
        const settle = () => {
            if (!motion.current.length)
                return;
            cancel();
            delete overlayRef.current?.dataset.searchMoving;
            if (!open)
                onExitComplete();
        };
        const onPreference = () => { if (searchMotionReduced())
            settle(); };
        const observer = new MutationObserver(onPreference);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
        media.addEventListener?.('change', onPreference);
        window.addEventListener('resize', settle);
        return () => {
            observer.disconnect();
            media.removeEventListener?.('change', onPreference);
            window.removeEventListener('resize', settle);
        };
    }, [open, input, onExitComplete, cancel]);
    useLayoutEffect(() => cancel, [cancel]);
    return { overlayRef, surfaceRef, veilRef };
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
        if (!enabled || !open || !list || typeof list.animate !== 'function' || searchMotionReduced() ||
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
        if (!previous || previous.next !== value || !open || searchMotionReduced())
            return;
        const list = listRef.current;
        if (!list || list.scrollTop)
            return;
        for (const { row, rect } of visibleRows(list)) {
            const old = previous.rows.get(row.dataset.commandId);
            if (old?.row !== row || Math.abs(old.top - rect.top) > 220)
                continue;
            for (const [index, node] of Array.from(row.children).entries()) {
                const dy = old.parts[index] - node.getBoundingClientRect().top;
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
        const list = listRef.current, media = matchMedia(SEARCH_MOTION_QUERY);
        const onPreference = () => { if (searchMotionReduced())
            stop(); };
        const observer = new MutationObserver(onPreference);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
        media.addEventListener?.('change', onPreference);
        list?.addEventListener('scroll', stop, { passive: true });
        window.addEventListener('resize', stop);
        return () => {
            stop();
            observer.disconnect();
            media.removeEventListener?.('change', onPreference);
            list?.removeEventListener('scroll', stop);
            window.removeEventListener('resize', stop);
        };
    }, [enabled, open, listRef, stop]);
    return capture;
}
// 全局搜索：中央面板、固定结果视口、键盘高亮与空结果恢复。
// 搜索状态由弹窗局部参数提供，输入不会修改第二栏 ProjectList。
export function CompactSearchPanel({ inputRef, value, onChange, items, labels, loading, error, onRetry, recentIds = EMPTY_RECENT, onChoose, onClose, open = true, motionInput, onExitComplete }) {
    const { overlayRef, surfaceRef, veilRef } = usePaletteMotion(open, motionInput, onExitComplete);
    // 每次查询变化都丢弃旧高亮，不能在 A→B→A 时恢复 A 的旧行号。
    const [selection, setSelection] = useState({ query: value, index: 0 });
    if (selection.query !== value)
        setSelection({ query: value, index: 0 });
    const setActive = (index) => setSelection({ query: value, index });
    const [limitState, setLimitState] = useState({ query: value, limit: MAX_RESULTS });
    const limit = limitState.query === value ? limitState.limit : MAX_RESULTS;
    if (limitState.query !== value)
        setLimitState({ query: value, limit: MAX_RESULTS });
    const listRef = useRef(null);
    const captureRows = useResultMotion(listRef, open, value, Boolean(motionInput));
    const nextPageFocus = useRef(null);
    const revealFrame = useRef(0);
    const ready = !loading && !error;
    const groups = useMemo(() => {
        // 目录尚不可用时不允许旧结果继续响应 Enter、翻页或读屏导航。
        if (!ready)
            return [];
        if (value.trim())
            return [{ label: '搜索结果', items: items.slice(0, limit) }];
        const recent = new Set(recentIds);
        const recentItems = recentIds.map(id => items.find(item => item.id === id)).filter(item => item !== undefined);
        const recommendations = items.filter(item => !recent.has(item.id)).slice(0, 12);
        return [
            ...(recentItems.length ? [{ label: '最近打开', items: recentItems }] : []),
            { label: '推荐项目', items: recommendations }
        ];
    }, [ready, items, value, recentIds, limit]);
    const flat = useMemo(() => groups.flatMap(group => group.items), [groups]);
    // Matching descriptions depend on the query/result set, not pointer or keyboard focus.
    const details = useMemo(() => flat.map(item => {
        const fields = value.trim() === '实时调参' && parameterSchemaFor(item);
        const matched = value.trim() ? searchMatchDetail(item, value, labels) : null;
        return {
            delivery: getAssetDeliveryLabel(item),
            context: fields ? fields.slice(0, 3).map(field => field.label.split(' · ')[0]).join(' / ') : matched ? (matched.label + ' · ' + matched.text) : (item.subtitle || item.description || item.projectId || 'UI Vault')
        };
    }), [flat, value, labels]);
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
    }, [value, limit, inputRef, revealRow]);
    const moveTo = (index) => {
        revealRow(index);
        setActive(index);
    };
    const move = (offset) => {
        if (loading || !flat.length)
            return;
        moveTo((active + offset % flat.length + flat.length) % flat.length);
    };
    const showMore = () => {
        if (loading || limit >= 240 || flat.length >= items.length)
            return;
        const index = flat.length;
        nextPageFocus.current = { query: value, index };
        setActive(index);
        setLimitState({ query: value, limit: Math.min(240, limit + MAX_RESULTS) });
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
        if (event.key !== 'Tab' && event.target instanceof Element && event.target.closest?.('button:not([tabindex="-1"])'))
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
            moveTo(event.key === 'Home' ? 0 : flat.length - 1);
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
    const hasQuery = Boolean(value.trim());
    const clearSearch = () => { onChange(''); inputRef.current?.focus(); };
    return <div className="command-palette-overlay" ref={overlayRef} inert={!open} aria-hidden={!open || undefined} data-search-open={open} onMouseDown={event => {
            if (open && event.target === event.currentTarget)
                onClose(true);
        }}>
    <span className="command-palette-veil" ref={veilRef} aria-hidden="true"/>
    <section id="compact-search-dialog" className="command-palette-panel" role="dialog" aria-modal="true" aria-label="搜索 UI Vault 项目" onKeyDown={handleKeyDown}>
      <span className="command-palette-surface" ref={surfaceRef} aria-hidden="true"/>
      <div className="command-palette-field">
        <Icon name="search"/>
        <input id="compact-search-input" ref={inputRef} type="text" role="combobox" autoComplete="off" autoCorrect="off" spellCheck="false" aria-expanded={ready} aria-autocomplete="list" aria-controls={ready ? 'compact-search-results' : undefined} aria-busy={loading || undefined} aria-activedescendant={!loading && shownCount ? 'command-result-' + active : undefined} aria-label="全局搜索项目" aria-keyshortcuts="Control+K Meta+K" placeholder="搜索项目、设计风格或技术栈…" value={value} maxLength={160} onChange={event => { const next = event.target.value; captureRows(next); onChange(next); }}/>
        {value && <button className="command-palette-clear" type="button" aria-label="清空搜索" onClick={clearSearch}><Icon name="x"/></button>}
        <span className="command-palette-count">
          {loading ? '…' : error ? '未加载' : <><span>{hasQuery ? '匹配' : '共'} </span>{items.length} 项</>}
        </span>
        <button className="command-palette-close" type="button" aria-label="关闭全局搜索" onClick={() => onClose(true)}>关闭</button>
      </div>
      <div className="command-palette-body">
        <div className="command-palette-listcard">
          <div className="command-palette-list" ref={listRef} id="compact-search-results" role={ready ? 'listbox' : undefined} aria-label={ready ? '匹配的项目' : undefined}>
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
                !shownCount ? <div className="command-palette-empty" role="status">
              <strong>{hasQuery ? '没有找到匹配的项目' : '暂无可搜索的项目'}</strong>
              {hasQuery && <span>试试更短的关键词，或按设计风格、技术栈搜索。</span>}
            </div> :
                    groups.map(group => <div className="command-palette-group" key={group.label} role="group" aria-label={group.label}>
              <div className="command-palette-group-label">{group.label}</div>
              {group.items.map(item => {
                            const index = ++rowIndex;
                            const detail = details[index];
                            return <button type="button" key={item.id} id={'command-result-' + index} className={'command-palette-item compact-search-result' + (active === index ? ' is-active' : '')} data-command-index={index} data-command-id={item.id} role="option" aria-selected={active === index} tabIndex={-1} onPointerMove={() => { if (active !== index)
                                setActive(index); }} onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}>
                  <span className="command-palette-item-icon project-row-emoji" aria-hidden="true">{projectEmoji(item.id)}</span>
                  <span className="command-palette-item-copy">
                    <span className="command-palette-item-label"><MatchTitle title={item.title} query={value}/></span>
                    <span className="command-palette-item-detail asset-delivery-line">
                      <span className="asset-delivery-label" data-delivery={detail.delivery}>{detail.delivery}</span>
                      <span className="asset-delivery-context">{detail.context}</span>
                    </span>
                  </span>
                  <span className="command-palette-item-meta">
                    {labels?.[item.type] && <span className="command-palette-kind">{labels[item.type]}</span>}
                    <span className="command-palette-project">{item.projectId || 'UI-Vault'}</span>
                  </span>
                </button>;
                        })}
            </div>)}
          </div>
          {ready && hasQuery && items.length > shownCount && <div className="command-palette-footer command-palette-pagination" role="status">
            <span>显示 {shownCount} / {items.length} 项</span>
            {limit < 240 ? <button type="button" className="command-palette-more" onClick={showMore}>显示更多</button> : <span>请缩小关键词范围</span>}
          </div>}
          <div className="command-palette-footer">
            {!loading && shownCount > 0 ? <span><kbd>↑</kbd><kbd>↓</kbd> 导航　<kbd>↵</kbd> 选择</span> :
            ready && hasQuery ? <button className="command-palette-reset" type="button" onClick={clearSearch}>
                清空并查看推荐
              </button> : <span />}
            {ready && !hasQuery && items.some(item => parameterSchemaFor(item)) &&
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
