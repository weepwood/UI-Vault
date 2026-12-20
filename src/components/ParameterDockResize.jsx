// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useRef, useState, useLayoutEffect } from 'react';
import { clampDockSize, readDockSize, saveDockSize, DOCK_MIN, DOCK_MAX } from '../../assets/core/parameter-dock-size.js';
export function ParameterDockResize({ dock }) {
    const [size, setSize] = useState(() => readDockSize()), gesture = useRef(null);
    useLayoutEffect(() => { if (size !== null)
        dock.style.setProperty('--parameter-dock-size', size + 'dvh');
    else
        dock.style.removeProperty('--parameter-dock-size'); return () => { dock.style.removeProperty('--parameter-dock-size'); }; }, [dock, size]);
    const current = () => clampDockSize(dock.getBoundingClientRect().height / window.innerHeight * 100) ?? 42;
    function update(value, persist = false) { const next = clampDockSize(value); setSize(next); if (persist)
        saveDockSize(next); }
    function finish(event) { if (gesture.current?.id !== event.pointerId)
        return; saveDockSize(gesture.current.last); gesture.current = null; }
    return <div className="parameter-dock-resize" role="separator" tabIndex={0} aria-label="调整参数面板高度" aria-orientation="horizontal" aria-controls="parameter-dock" aria-valuemin={DOCK_MIN} aria-valuemax={DOCK_MAX} aria-valuenow={size ?? (window.matchMedia('(max-width:760px)').matches ? 40 : 42)} aria-valuetext={(size ?? (window.matchMedia('(max-width:760px)').matches ? 40 : 42)) + '%'} title="拖动调整高度，双击恢复默认" onDoubleClick={() => { setSize(null); saveDockSize(null); }} onPointerDown={(event) => { if (event.button !== 0 || gesture.current)
        return; event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId); const start = current(); gesture.current = { id: event.pointerId, y: event.clientY, start, last: start, height: window.innerHeight }; }} onPointerMove={(event) => { const g = gesture.current; if (g?.id !== event.pointerId)
        return; g.last = clampDockSize(g.start + (g.y - event.clientY) / g.height * 100); update(g.last); }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} onKeyDown={(event) => { const key = event.key; if (!['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter'].includes(key))
        return; event.preventDefault(); if (key === 'Enter') {
        setSize(null);
        saveDockSize(null);
        return;
    } update(key === 'Home' ? DOCK_MIN : key === 'End' ? DOCK_MAX : current() + (key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 5), true); }}><span aria-hidden="true"/></div>;
}
