// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import { idleMotion, retargetMotion, advanceMotion, beginMotionDrag, moveMotionDrag, releaseMotionDrag } from './spring-motion.js';
function makeController(fold, inner, initial) {
    let open = initial, height = inner.getBoundingClientRect().height, state = idleMotion(open ? height : 0);
    let raf = 0, last = 0, origin = 0, originPosition = 0, dragMoved = false, destroyed = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const paint = () => { fold.style.height = state.position + 'px'; fold.dataset.motionState = state.status; };
    const stop = () => { if (raf)
        cancelAnimationFrame(raf); raf = 0; last = 0; };
    const schedule = () => { if (!destroyed && !raf && state.status === 'springing') {
        last = performance.now();
        raf = requestAnimationFrame(frame);
    } };
    function frame(time) { raf = 0; const dt = Math.max(0, (time - last) / 1000); last = time; state = advanceMotion(state, dt); paint(); if (state.status === 'springing')
        raf = requestAnimationFrame(frame);
    else
        last = 0; }
    const target = () => open ? height : 0;
    const retarget = () => { stop(); state = retargetMotion(state, target(), reduced.matches); paint(); schedule(); };
    const resize = new ResizeObserver(() => { const next = inner.getBoundingClientRect().height; if (next === height)
        return; height = next; if (state.status !== 'dragging')
        retarget(); });
    resize.observe(inner);
    const preference = () => { if (state.status !== 'dragging')
        retarget(); };
    reduced.addEventListener('change', preference);
    paint();
    return {
        setOpen(next) { if (next === open)
            return; open = next; retarget(); },
        begin(id, y, time) { if (state.status === 'dragging')
            return; stop(); origin = y; originPosition = state.position; dragMoved = false; state = beginMotionDrag({ ...state, velocity: 0 }, id, time); paint(); },
        move(id, y, time) { if (state.status !== 'dragging' || state.pointerId !== id)
            return; if (Math.abs(y - origin) >= 4)
            dragMoved = true; if (!dragMoved)
            return; state = moveMotionDrag(state, id, originPosition + y - origin, time, height); paint(); },
        release(id, time) {
            if (state.status !== 'dragging' || state.pointerId !== id)
                return null;
            if (!dragMoved) {
                retarget();
                return null;
            }
            const next = releaseMotionDrag(state, id, time, height, reduced.matches);
            if (!next)
                return null; // Keep the controlled target until the owner confirms the request. Preserve release velocity even when the owner declines.
            state = retargetMotion({ ...state, velocity: next.state.velocity }, target(), reduced.matches);
            paint();
            schedule();
            return next.open;
        },
        cancel(id) { if (state.status === 'dragging' && (id === undefined || state.pointerId === id))
            retarget(); },
        destroy() { destroyed = true; stop(); resize.disconnect(); reduced.removeEventListener('change', preference); }
    };
}
export function SpringDisclosure({ open, onOpenChange, label, children, disabled = false }) {
    const id = React.useId(), trigger = React.useRef(null), fold = React.useRef(null), inner = React.useRef(null);
    const controller = React.useRef(null);
    React.useLayoutEffect(() => {
        if (!fold.current || !inner.current)
            return;
        // Initial geometry is resolved here; controlled updates go through the following effect.
        const instance = makeController(fold.current, inner.current, fold.current.dataset.initialOpen === 'true');
        controller.current = instance;
        return () => { instance.destroy(); controller.current = null; };
    }, []);
    React.useLayoutEffect(() => {
        if (!open && inner.current?.contains(document.activeElement))
            trigger.current?.focus();
        controller.current?.setOpen(open);
    }, [open]);
    React.useLayoutEffect(() => { if (disabled)
        controller.current?.cancel(); }, [disabled]);
    const end = (event) => { if (disabled) {
        controller.current?.cancel(event.pointerId);
        return;
    } const next = controller.current?.release(event.pointerId, event.timeStamp); if (next !== null && next !== undefined)
        onOpenChange(next); };
    return <section className="ui-continuous-disclosure ui-spring-disclosure" data-open={open}>
  <button ref={trigger} className="ui-disclosure-trigger" type="button" aria-expanded={open} aria-controls={id} disabled={disabled} onClick={() => onOpenChange(!open)}>{label}<span className="ui-disclosure-chevron" aria-hidden="true">›</span></button>
  <div className="ui-spring-fold" ref={fold} id={id} data-initial-open={open}><div ref={inner} inert={!open} aria-hidden={!open}>{children}</div></div>
  <button type="button" className="ui-spring-grip" aria-label="拖动开合面板" disabled={disabled} onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        onOpenChange(event.key === 'ArrowDown');
    } }} onClick={event => { if (event.detail === 0)
        onOpenChange(!open); }} onPointerDown={event => { if (event.button !== 0 || !event.isPrimary)
        return; event.currentTarget.setPointerCapture(event.pointerId); controller.current?.begin(event.pointerId, event.clientY, event.timeStamp); }} onPointerMove={event => { if (!disabled)
        controller.current?.move(event.pointerId, event.clientY, event.timeStamp); }} onPointerUp={end} onPointerCancel={event => controller.current?.cancel(event.pointerId)} onLostPointerCapture={event => controller.current?.cancel(event.pointerId)}>⋯</button>
 </section>;
}
