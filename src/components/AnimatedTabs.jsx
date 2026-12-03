// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import { Tabs } from 'radix-ui';
const motionPreference = '(prefers-reduced-motion: reduce)';
/** A visual-only FLIP indicator; Radix owns tab semantics, focus and keyboard navigation. */
export function AnimatedTabs({ items, value, onValueChange, label, disabled = false, duration = 240, activationMode = 'automatic' }) {
    const list = React.useRef(null), indicator = React.useRef(null);
    const running = React.useRef(null);
    const itemsKey = JSON.stringify(items.map(item => item.value));
    const last = React.useRef(null);
    const animate = React.useCallback(() => {
        const host = list.current, node = indicator.current;
        if (!host || !node)
            return;
        const active = host.querySelector('[role="tab"][data-state="active"]');
        if (!active) {
            running.current?.cancel();
            running.current = null;
            last.current = null;
            node.hidden = true;
            return;
        }
        const parent = host.getBoundingClientRect(), target = active.getBoundingClientRect();
        const left = target.left - parent.left + host.scrollLeft - host.clientLeft, width = target.width;
        if (width <= 0) {
            running.current?.cancel();
            running.current = null;
            last.current = null;
            node.hidden = true;
            return;
        }
        const canAnimate = !matchMedia(motionPreference).matches && typeof node.animate === 'function' && Number.isFinite(duration) && duration > 0;
        if (last.current?.left === left && last.current.width === width && !node.hidden) {
            if (!canAnimate) {
                running.current?.cancel();
                running.current = null;
            }
            return;
        }
        const previous = canAnimate && last.current && !node.hidden ? node.getBoundingClientRect() : null;
        running.current?.cancel();
        running.current = null;
        node.hidden = false;
        node.style.left = left + 'px';
        node.style.width = width + 'px';
        last.current = { left, width };
        if (!previous)
            return;
        const next = node.getBoundingClientRect(), dx = previous.left - next.left, scale = previous.width / next.width;
        if (Math.abs(dx) < .25 && Math.abs(scale - 1) < .005)
            return;
        const animation = node.animate([{ transform: 'translateX(' + dx + 'px) scaleX(' + scale + ')' }, { transform: 'none' }], { duration: Math.min(duration, 600), easing: 'cubic-bezier(.2,.75,.25,1)' });
        running.current = animation;
        animation.onfinish = () => { if (running.current === animation)
            running.current = null; };
    }, [duration]);
    React.useLayoutEffect(() => { animate(); }, [animate, value, items]);
    React.useLayoutEffect(() => {
        const host = list.current;
        if (!host)
            return;
        if (typeof ResizeObserver !== 'function') {
            window.addEventListener('resize', animate);
            return () => window.removeEventListener('resize', animate);
        }
        const observer = new ResizeObserver(animate);
        observer.observe(host);
        for (const tab of host.querySelectorAll('[role="tab"]'))
            observer.observe(tab);
        // Re-observe when tabs are inserted or reordered, without clearing the current geometry.
        return () => observer.disconnect();
    }, [animate, itemsKey]);
    React.useLayoutEffect(() => {
        const preference = matchMedia(motionPreference);
        const change = () => { if (preference.matches) {
            running.current?.cancel();
            running.current = null;
        } };
        preference.addEventListener('change', change);
        return () => { preference.removeEventListener('change', change); running.current?.cancel(); running.current = null; last.current = null; };
    }, []);
    return <Tabs.Root className="ui-animated-tabs" value={value} onValueChange={onValueChange} activationMode={activationMode}>
  <Tabs.List ref={list} className="ui-animated-tab-list" aria-label={label}>
   <span ref={indicator} className="ui-animated-tab-indicator" aria-hidden="true" hidden/>
   {items.map(item => <Tabs.Trigger key={item.value} value={item.value} disabled={disabled || item.disabled === true} className="ui-animated-tab">{item.label}</Tabs.Trigger>)}
  </Tabs.List>
  {items.map(item => <Tabs.Content key={item.value} value={item.value} className="ui-animated-tab-panel">{item.content}</Tabs.Content>)}
 </Tabs.Root>;
}
