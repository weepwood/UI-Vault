// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useCallback, useLayoutEffect, useRef } from 'react';
const DIRECTORY_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const DIRECTORY_MOTION_DURATION = { pointer: 240, touch: 360, keyboard: 180 };
const directoryMotionReduced = () => matchMedia(DIRECTORY_MOTION_QUERY).matches ||
    document.documentElement.dataset.motion === 'reduced' || matchMedia('(forced-colors: active)').matches;
export function useDirectoryDisclosure(expanded, toolsRoot) {
    const trigger = useRef(null), panel = useRef(null), surface = useRef(null);
    const intent = useRef(null), active = useRef([]);
    const clear = useCallback(() => {
        for (const animation of active.current)
            animation.cancel();
        active.current = [];
        if (surface.current)
            surface.current.hidden = true;
        if (panel.current)
            delete panel.current.dataset.directoryExit;
    }, []);
    function prepare(input) {
        const form = panel.current, plate = surface.current;
        if (!form || !plate || typeof plate.animate !== 'function' || directoryMotionReduced()) {
            intent.current = null;
            return;
        }
        const moving = active.current.length > 0;
        intent.current = {
            next: !expanded, input, box: (expanded || moving) ? form.getBoundingClientRect() : null,
            visual: moving ? plate.getBoundingClientRect() : null,
            opacity: moving ? Number(getComputedStyle(form).opacity) : expanded ? 1 : 0
        };
    }
    useLayoutEffect(() => {
        const request = intent.current;
        intent.current = null;
        clear();
        const form = panel.current, plate = surface.current, button = trigger.current;
        if (!toolsRoot || !form || !plate || !button || !request || request.next !== expanded || directoryMotionReduced())
            return;
        const box = expanded ? form.getBoundingClientRect() : request.box;
        const anchor = button.getBoundingClientRect();
        if (!box?.width || !box.height || !anchor.width)
            return;
        const host = toolsRoot.getBoundingClientRect();
        const place = (node) => {
            node.style.setProperty('--directory-motion-x', (box.left - host.left - toolsRoot.clientLeft + toolsRoot.scrollLeft) + 'px');
            node.style.setProperty('--directory-motion-y', (box.top - host.top - toolsRoot.clientTop + toolsRoot.scrollTop) + 'px');
            node.style.setProperty('--directory-motion-width', box.width + 'px');
            node.style.setProperty('--directory-motion-height', box.height + 'px');
        };
        place(plate);
        plate.hidden = false;
        if (!expanded) {
            place(form);
            form.dataset.directoryExit = 'true';
        }
        const transform = (rect) => `translate(${rect.left - box.left}px,${rect.top - box.top}px) scale(${rect.width / box.width},${rect.height / box.height})`;
        const duration = request.input === 'keyboard' ? DIRECTORY_MOTION_DURATION.keyboard : request.input === 'touch' ? DIRECTORY_MOTION_DURATION.touch : DIRECTORY_MOTION_DURATION.pointer;
        const animation = plate.animate([
            { transform: transform(request.visual ?? (expanded ? anchor : box)) },
            { transform: transform(expanded ? box : anchor) }
        ], { duration, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' });
        const alpha = request.opacity;
        const content = form.animate(expanded ?
            [{ opacity: alpha }, { opacity: alpha, offset: .5 }, { opacity: 1 }] :
            [{ opacity: alpha }, { opacity: 0, offset: .3 }, { opacity: 0 }], { duration, fill: 'both' });
        active.current = [animation, content];
        animation.onfinish = () => { if (active.current[0] === animation)
            clear(); };
    }, [expanded, toolsRoot, clear]);
    useLayoutEffect(() => {
        if (!toolsRoot)
            return;
        const queries = [matchMedia(DIRECTORY_MOTION_QUERY), matchMedia('(forced-colors: active)')];
        const update = () => { if (directoryMotionReduced())
            clear(); };
        const observer = new MutationObserver(update);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
        for (const query of queries)
            query.addEventListener?.('change', update);
        window.addEventListener('resize', clear);
        return () => {
            clear();
            observer.disconnect();
            for (const query of queries)
                query.removeEventListener?.('change', update);
            window.removeEventListener('resize', clear);
        };
    }, [toolsRoot, clear]);
    return { trigger, panel, surface, prepare };
}
