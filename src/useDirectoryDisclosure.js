// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useCallback, useLayoutEffect, useRef } from 'react';
import { PANEL_MOTION_EASE, panelMotionDuration, panelMotionReduced, watchPanelMotion } from '../assets/core/panel-motion.js';
const ZERO_SPACING = { marginTop: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px' };
const CLOSED_TRANSFORM = 'translateY(-4px)';
const OPEN_TRANSFORM = 'translateY(0px)';
function readMotionState(node) {
    const style = getComputedStyle(node);
    return {
        height: node.getBoundingClientRect().height, opacity: Number(style.opacity), transform: style.transform,
        marginTop: style.marginTop, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom,
        borderTopWidth: style.borderTopWidth
    };
}
/**
 * 目录筛选面板：保留触发按钮，表单在真实文档流中过渡高度与间距，内容随透明度/位移一起进出。
 * 不用绝对定位的空白底板，也不在停顿中隐藏内容；语义 hidden/inert 立即更新，视觉退场单独收尾。
 */
export function useDirectoryDisclosure(expanded, toolsRoot) {
    const trigger = useRef(null), panel = useRef(null);
    const intent = useRef(null), active = useRef([]);
    const clear = useCallback(() => {
        for (const animation of active.current)
            animation.cancel();
        active.current = [];
        if (panel.current)
            panel.current.removeAttribute('data-directory-animating');
        if (trigger.current)
            delete trigger.current.dataset.filterVisible;
    }, []);
    function prepare(input) {
        const form = panel.current;
        if (!form || typeof form.animate !== 'function' || panelMotionReduced()) {
            intent.current = null;
            return;
        }
        const inFlight = active.current.length > 0;
        if (inFlight || expanded) {
            // 展开态或动画中：读取当前真实高度/透明度/位移作为下一次过渡的起点（可反向续接）。
            intent.current = { next: !expanded, input, inFlight, ...readMotionState(form) };
        }
        else {
            intent.current = { next: true, input, inFlight: false, height: 0, opacity: 0, transform: CLOSED_TRANSFORM, ...ZERO_SPACING };
        }
    }
    useLayoutEffect(() => {
        const request = intent.current;
        intent.current = null;
        clear();
        const form = panel.current, button = trigger.current;
        if (!toolsRoot || !form || !button || !request || request.next !== expanded || panelMotionReduced())
            return;
        const phase = expanded ? 'open' : 'close';
        let frames;
        if (expanded) {
            // 打开：React 已移除 hidden，先量取自然高度和真实间距作为终点。
            const computed = getComputedStyle(form), height = form.getBoundingClientRect().height;
            if (!height)
                return;
            const target = {
                height: height + 'px', opacity: 1, transform: OPEN_TRANSFORM,
                marginTop: computed.marginTop, paddingTop: computed.paddingTop, paddingBottom: computed.paddingBottom,
                borderTopWidth: computed.borderTopWidth
            };
            const from = request.inFlight
                ? { height: request.height + 'px', opacity: request.opacity, transform: request.transform, marginTop: request.marginTop,
                    paddingTop: request.paddingTop, paddingBottom: request.paddingBottom, borderTopWidth: request.borderTopWidth }
                : { height: '0px', opacity: 0, transform: CLOSED_TRANSFORM, ...ZERO_SPACING };
            frames = [from, target];
        }
        else {
            if (!request.height)
                return;
            const from = { height: request.height + 'px', opacity: request.opacity, transform: request.transform,
                marginTop: request.marginTop, paddingTop: request.paddingTop, paddingBottom: request.paddingBottom,
                borderTopWidth: request.borderTopWidth };
            frames = [from, { height: '0px', opacity: 0, transform: CLOSED_TRANSFORM, ...ZERO_SPACING }];
        }
        form.setAttribute('data-directory-animating', '');
        button.dataset.filterVisible = 'true';
        const animation = form.animate(frames, {
            duration: panelMotionDuration('directory', phase, request.input),
            easing: PANEL_MOTION_EASE[phase], fill: 'both'
        });
        active.current = [animation];
        animation.onfinish = () => {
            if (active.current[0] !== animation)
                return;
            active.current = [];
            animation.cancel();
            form.removeAttribute('data-directory-animating');
            delete button.dataset.filterVisible;
        };
    }, [expanded, toolsRoot, clear]);
    useLayoutEffect(() => {
        if (!toolsRoot)
            return;
        const button = trigger.current;
        const settle = () => {
            clear();
            if (button)
                delete button.dataset.filterVisible;
        };
        const update = () => { if (panelMotionReduced())
            settle(); };
        const stop = watchPanelMotion(update, settle);
        return () => { settle(); stop(); };
    }, [toolsRoot, clear]);
    return { trigger, panel, prepare };
}
