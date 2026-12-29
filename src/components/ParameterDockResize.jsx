// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useRef, useState, useLayoutEffect, useSyncExternalStore } from 'react';
import { clampDockSize, readDockSize, saveDockSize, DOCK_MIN, DOCK_MAX } from '../../assets/core/parameter-dock-size.js';
const mobile = '(max-width:760px)';
function subscribeWidth(notify) {
    const media = window.matchMedia(mobile);
    media.addEventListener('change', notify);
    return () => media.removeEventListener('change', notify);
}
function defaultSize() { return window.matchMedia(mobile).matches ? 40 : 42; }
export function ParameterDockResize({ dock }) {
    const [size, setSize] = useState(() => readDockSize()), gesture = useRef(null);
    const responsiveSize = useSyncExternalStore(subscribeWidth, defaultSize, () => 42);
    const current = size ?? responsiveSize;
    useLayoutEffect(() => { if (size !== null)
        dock.style.setProperty('--parameter-dock-size', size + 'dvh');
    else
        dock.style.removeProperty('--parameter-dock-size'); return () => { dock.style.removeProperty('--parameter-dock-size'); }; }, [dock, size]);
    function update(value) { setSize(value); saveDockSize(value); }
    function start(event) {
        if (event.button !== 0 || gesture.current || window.innerHeight <= 0)
            return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        const height = window.innerHeight, start = clampDockSize(dock.getBoundingClientRect().height / height * 100) ?? current;
        gesture.current = { id: event.pointerId, y: event.clientY, start, last: null, height };
    }
    function move(event) {
        const g = gesture.current;
        if (g?.id !== event.pointerId)
            return;
        const next = clampDockSize(g.start + (g.y - event.clientY) / g.height * 100);
        if (next === null || next === (g.last ?? g.start))
            return;
        g.last = next;
        setSize(next);
    }
    function finish(event) {
        const g = gesture.current;
        if (g?.id !== event.pointerId)
            return;
        gesture.current = null;
        if (g.last !== null)
            saveDockSize(g.last);
    }
    function keyDown(event) {
        const key = event.key;
        if (!['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter'].includes(key))
            return;
        event.preventDefault();
        if (gesture.current)
            return;
        if (key === 'Enter') {
            update(null);
            return;
        }
        // 面板只设置最大高度。内容较短时，实际高度不等于当前偏好。
        update(key === 'Home' ? DOCK_MIN : key === 'End' ? DOCK_MAX : clampDockSize(current + (key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 5)));
    }
    return <div className="parameter-dock-resize" role="separator" tabIndex={0} aria-label="调整参数面板高度" aria-orientation="horizontal" aria-controls="parameter-dock" aria-valuemin={DOCK_MIN} aria-valuemax={DOCK_MAX} aria-valuenow={current} aria-valuetext={current + '%'} title="拖动调整高度，双击恢复默认" onDoubleClick={() => update(null)} onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} onKeyDown={keyDown}><span aria-hidden="true"/></div>;
}
