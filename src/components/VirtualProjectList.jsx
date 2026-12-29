// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { virtualWindow, virtualScrollAnchor, restoreVirtualScroll } from '../../assets/core/virtual-window.js';
import { readDirectoryAnchor, saveDirectoryAnchor } from '../../assets/core/directory-session.js';
export function VirtualProjectList({ items, jump, selectedId, scrollRoot, density, renderRow, grouped = false, sessionKey = '' }) {
    const rowHeight = density === 'compact' ? 48 : 60;
    const host = useRef(null), pendingFocus = useRef(null);
    const savedAnchor = useRef(null), previousLayout = useRef(null);
    const [metrics, setMetrics] = useState({ top: 0, height: 800 });
    const [focusedId, setFocusedId] = useState(null);
    const { start, end } = metrics.height > 0 ? virtualWindow(items.length, metrics.top, metrics.height, rowHeight) : { start: 0, end: 0 };
    const indices = Array.from({ length: end - start }, (_, i) => start + i);
    // 滚动时保留真实键盘焦点对应的行；选中预览不强制改变目录滚动位置。
    const focusedIndex = focusedId ? items.findIndex(item => item.id === focusedId) : -1;
    if (focusedIndex >= 0 && !indices.includes(focusedIndex))
        indices.push(focusedIndex);
    indices.sort((a, b) => a - b);
    useLayoutEffect(() => {
        let frame = 0, saveTimer = 0;
        function persist() { if (sessionKey && savedAnchor.current)
            saveDirectoryAnchor(sessionKey, savedAnchor.current); }
        function sync() {
            if (!host.current)
                return;
            const rootRect = scrollRoot.getBoundingClientRect(), listRect = host.current.getBoundingClientRect();
            const viewportTop = rootRect.top + scrollRoot.clientTop, viewportBottom = viewportTop + scrollRoot.clientHeight;
            const visible = grouped ? Math.max(0, Math.min(viewportBottom, listRect.bottom) - Math.max(viewportTop, listRect.top)) : scrollRoot.clientHeight;
            const next = { top: Math.max(0, viewportTop - listRect.top), height: visible };
            if (visible > 0)
                savedAnchor.current = virtualScrollAnchor(items, next.top, rowHeight);
            setMetrics(previous => previous.top === next.top && previous.height === next.height ? previous : next);
        }
        function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); window.clearTimeout(saveTimer); saveTimer = window.setTimeout(persist, 200); }
        scrollRoot.addEventListener('scroll', schedule, { passive: true });
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
        observer?.observe(scrollRoot);
        if (host.current)
            observer?.observe(host.current);
        if (scrollRoot.firstElementChild)
            observer?.observe(scrollRoot.firstElementChild);
        window.addEventListener('resize', schedule);
        // 在同一个统一窗口中重排、折叠、密度切换时恢复首个可视资产/组标题。
        // 分组内嵌小窗口不控制共享滚动容器，避免多个窗口竞争。
        const previous = previousLayout.current;
        if (!grouped && host.current) {
            // 搜索与普通浏览可能复用同一实例。进入搜索从首行开始，退出时恢复浏览锚点。
            const switched = previous && previous.sessionKey !== sessionKey;
            if (switched)
                savedAnchor.current = null;
            const changed = previous && !switched && (previous.items !== items || previous.rowHeight !== rowHeight);
            const anchor = changed ? savedAnchor.current : (!previous || switched) && sessionKey ? readDirectoryAnchor(sessionKey) : null;
            if (anchor && (changed || items.some(item => item.id === anchor.id))) {
                const offset = host.current.getBoundingClientRect().top - scrollRoot.getBoundingClientRect().top - scrollRoot.clientTop + scrollRoot.scrollTop;
                const top = restoreVirtualScroll(items, anchor, rowHeight);
                // 首行锚点也可能在容器的上内边距下方。补齐详情时保留这段空白，避免整列上移。
                if (top > 0 || scrollRoot.scrollTop > offset)
                    scrollRoot.scrollTo({ top: top > 0 ? offset + top : 0 });
            }
            else if (switched && scrollRoot.scrollTop > 0)
                scrollRoot.scrollTo({ top: 0 });
        }
        window.addEventListener('pagehide', persist);
        previousLayout.current = { items, rowHeight, sessionKey };
        // 初次布局直接采样，后续滚动与 ResizeObserver 使用 rAF 合并。
        sync();
        return () => { cancelAnimationFrame(frame); window.clearTimeout(saveTimer); persist(); observer?.disconnect(); scrollRoot.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); window.removeEventListener('pagehide', persist); };
    }, [scrollRoot, items, rowHeight, grouped, sessionKey]);
    // 跳到尚未挂载的组时先定位虚拟窗口，再沿用键盘导航的焦点恢复。
    const lastJump = useRef(null);
    useLayoutEffect(() => {
        if (!jump || lastJump.current === jump || !host.current)
            return;
        const index = items.findIndex(item => item.id === jump.id);
        if (index < 0)
            return;
        lastJump.current = jump;
        pendingFocus.current = jump.id;
        const offset = host.current.getBoundingClientRect().top - scrollRoot.getBoundingClientRect().top - scrollRoot.clientTop + scrollRoot.scrollTop;
        scrollRoot.scrollTo({ top: offset + index * rowHeight });
    }, [jump, items, rowHeight, scrollRoot]);
    // 父层先在布局阶段恢复目录的可交互性，再把焦点送入已挂载的目标行。
    useEffect(() => {
        const id = pendingFocus.current;
        if (id === null)
            return;
        const index = items.findIndex(item => item.id === id);
        if (index < 0) {
            pendingFocus.current = null;
            return;
        }
        const button = host.current?.querySelector('[data-virtual-index="' + index + '"] button');
        // 原实现直接对查询结果调用 focus；此处仅收窄类型，未命中时不做任何事。
        if (button instanceof HTMLButtonElement) {
            pendingFocus.current = null;
            button.focus({ preventScroll: true });
        }
    });
    function onKeyDown(event) {
        // 事件由 host 内的元素派发，target 恒为 Element。
        const row = event.target instanceof Element ? event.target.closest('[data-virtual-index]') : null;
        if (!row || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
            return;
        event.preventDefault();
        const index = Number(row.dataset.virtualIndex);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
            Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
        if (next === index)
            return;
        // next 由 items.length 夹取，items[next] 必然存在；仅满足 noUncheckedIndexedAccess。
        const target = items[next]?.id ?? null;
        pendingFocus.current = target;
        const offset = (host.current?.getBoundingClientRect().top ?? 0) - scrollRoot.getBoundingClientRect().top - scrollRoot.clientTop + scrollRoot.scrollTop;
        const top = offset + next * rowHeight;
        if (top < scrollRoot.scrollTop)
            scrollRoot.scrollTo({ top });
        else if (top + rowHeight > scrollRoot.scrollTop + scrollRoot.clientHeight)
            scrollRoot.scrollTo({ top: top + rowHeight - scrollRoot.clientHeight });
        setFocusedId(target);
    }
    return <div ref={host} className="directory-virtual-list" role="presentation" data-total={items.length} data-selected={selectedId || ''} style={{ height: items.length * rowHeight }} onKeyDown={onKeyDown} onFocus={(event) => {
            const index = event.target instanceof Element ? event.target.closest('[data-virtual-index]')?.dataset.virtualIndex : undefined;
            if (index !== undefined)
                setFocusedId(items[Number(index)]?.id || null);
        }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget))
        setFocusedId(null); }}>
    {indices.map(index => {
            const item = items[index];
            return item && <div key={item.id} role="presentation" data-virtual-index={index} className="directory-virtual-row" style={{ top: index * rowHeight, height: rowHeight - (density === 'compact' ? 1 : 3) }}>
      {renderRow(item, index)}
    </div>;
        })}
  </div>;
}
