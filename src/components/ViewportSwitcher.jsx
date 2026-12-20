// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';
import { PREVIEW_WIDTHS, DEFAULT_CUSTOM_WIDTH, MIN_CUSTOM_WIDTH, MAX_CUSTOM_WIDTH, calculatePreviewLayout, isValidCustomWidth } from '../../assets/core/preview.js';
export const VIEWPORT_PRESETS = Object.freeze([
    { mode: 'fluid', icon: 'scan', name: '自适应', detail: '填满可用区域' },
    { mode: 'mobile', icon: 'smartphone', name: '手机', detail: '390 px · 移动端' },
    { mode: 'tablet', icon: 'tablet', name: '平板', detail: '768 px · 平板端' },
    { mode: 'desktop', icon: 'monitor', name: '桌面', detail: '1280 px · 桌面端' }
]);
const MENU_EASE = 'cubic-bezier(.32,.72,0,1)';
const MENU_DURATION = { pointer: 240, touch: 360, keyboard: 180 };
const motionQuery = '(prefers-reduced-motion: reduce)';
function stopReveal(animations) {
    for (const animation of animations.current)
        animation.cancel();
    animations.current = [];
}
function stopMenuMotion(node, animation, reveal) {
    animation.current?.cancel();
    animation.current = null;
    stopReveal(reveal);
    node?.removeAttribute('data-viewport-menu-in-flight');
}
function menuOrigin(node, trigger) {
    const panel = node.getBoundingClientRect(), button = trigger.getBoundingClientRect();
    if (!panel.width || !panel.height)
        return 'none';
    return `translate(${button.left - panel.left}px,${button.bottom - panel.top}px) scale(${Math.min(1, button.width / panel.width)},.06)`;
}
/** 控件与目录筛选独立：只有明确点击或键盘操作才打开。 */
export function ViewportSwitcher({ mode = 'fluid', customWidth = DEFAULT_CUSTOM_WIDTH, onChange, onCustomWidth, stageElement, visible = true }) {
    // 展开态属于“某一次可见”的临时状态：visible 变化时在渲染期就地重置
    // （React 官方“存储上一次的值、条件式更新”写法），不必再用 effect 回写。
    const [expandedState, setExpandedState] = useState({ visible, expanded: false, input: 'pointer', revision: 0 });
    if (expandedState.visible !== visible)
        setExpandedState({ visible, expanded: false, input: 'pointer', revision: 0 });
    const expanded = expandedState.expanded;
    const setExpanded = (next, input) => setExpandedState(previous => {
        const open = typeof next === 'function' ? next(previous.expanded) : next;
        if (previous.expanded === open)
            return previous;
        return { ...previous, expanded: open, input: input || previous.input, revision: previous.revision + Number(open) };
    });
    // 下次打开时重置。退场期间保留原草稿，避免文字在收回时跳变。
    const inputKey = customWidth + '|' + expandedState.revision;
    const [inputState, setInputState] = useState({ key: inputKey, draft: String(customWidth), attempted: false });
    if (inputState.key !== inputKey)
        setInputState({ key: inputKey, draft: String(customWidth), attempted: false });
    const draft = inputState.draft, attempted = inputState.attempted;
    const editDraft = (value) => setInputState({ key: inputKey, draft: value, attempted: false });
    const markAttempted = () => setInputState(state => ({ key: inputKey, draft: state.draft, attempted: true }));
    const [measured, setMeasured] = useState({ element: null, width: 0, height: 0 });
    const root = useRef(null), trigger = useRef(null), buttons = useRef([]), menu = useRef(null), surface = useRef(null);
    const animation = useRef(null), reveals = useRef([]), wasOpen = useRef(false), lastPointer = useRef('pointer');
    const pendingFocus = useRef(null);
    const current = VIEWPORT_PRESETS.find(item => item.mode === mode) ||
        { mode: 'custom', name: '自定义', icon: 'sliders-horizontal', detail: customWidth + ' px' };
    const valid = isValidCustomWidth(draft);
    const selectedWidth = mode === 'custom' ? customWidth : PREVIEW_WIDTHS[mode];
    useEffect(() => {
        if (!expanded)
            return;
        const outside = (event) => {
            // 事件目标按 DOM 节点参与包含判断；原 JS 同样直接传入 contains。
            if (!root.current?.contains(event.target))
                setExpandedState(previous => previous.expanded ?
                    { ...previous, expanded: false, input: event.pointerType === 'touch' ? 'touch' : 'pointer' } : previous);
        };
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [expanded]);
    useLayoutEffect(() => {
        const node = menu.current, anchor = trigger.current, plate = surface.current;
        if (!node || !anchor || !plate)
            return;
        const previouslyOpen = wasOpen.current;
        wasOpen.current = visible && expanded;
        const focus = pendingFocus.current;
        pendingFocus.current = null;
        const finish = () => stopMenuMotion(node, animation, reveals);
        if (!visible || (!expanded && !previouslyOpen) || typeof plate.animate !== 'function' ||
            matchMedia(motionQuery).matches || document.documentElement.dataset.motion === 'reduced') {
            finish();
            if (visible && expanded && focus !== null)
                buttons.current[focus]?.focus({ preventScroll: true });
            return;
        }
        const interrupted = animation.current !== null;
        const from = interrupted ? getComputedStyle(plate).transform : null;
        const entries = [...node.querySelectorAll('[data-viewport-reveal]')];
        const sampled = interrupted ? entries.map(entry => getComputedStyle(entry).opacity) : [];
        finish();
        node.setAttribute('data-viewport-menu-in-flight', '');
        const origin = menuOrigin(plate, anchor), input = expandedState.input, duration = MENU_DURATION[input];
        const moving = plate.animate([
            { transform: from || (expanded ? origin : 'none') }, { transform: expanded ? 'none' : origin }
        ], { duration, easing: MENU_EASE, fill: 'both' });
        animation.current = moving;
        moving.onfinish = () => { if (animation.current === moving)
            finish(); };
        if (expanded && input !== 'keyboard') {
            if (!interrupted) {
                let row = 0;
                reveals.current = entries.map(entry => {
                    const delay = duration / 2 + (entry.classList.contains('viewport-preset') ? 25 * row++ : 0);
                    return entry.animate([{ opacity: 0 }, { opacity: 1 }], { delay, duration: Math.min(45, duration - delay), fill: 'backwards', easing: 'ease-out' });
                });
            }
            else {
                // interrupted 时 sampled 与 entries 一一对应；空串兜底只用于满足索引访问类型。
                reveals.current = entries.map((entry, index) => entry.animate([{ opacity: sampled[index] ?? '' }, { opacity: 1 }], { duration: Math.min(120, duration), fill: 'backwards' }));
            }
        }
        else if (!expanded) {
            reveals.current = entries.map((entry, index) => entry.animate([{ opacity: sampled[index] ?? 1 }, { opacity: 0 }], { duration: duration * .3, fill: 'both', easing: 'ease-out' }));
        }
        if (expanded && focus !== null)
            buttons.current[focus]?.focus({ preventScroll: true });
    }, [expanded, visible, expandedState.input]);
    useLayoutEffect(() => {
        const node = menu.current, media = matchMedia(motionQuery);
        const settle = () => stopMenuMotion(node, animation, reveals);
        const onMotionChange = () => { if (media.matches || document.documentElement.dataset.motion === 'reduced')
            settle(); };
        const observer = new MutationObserver(onMotionChange);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
        media.addEventListener('change', onMotionChange);
        window.addEventListener('resize', settle);
        return () => {
            observer.disconnect();
            media.removeEventListener('change', onMotionChange);
            window.removeEventListener('resize', settle);
            settle();
        };
    }, []);
    // 用实际预览容器计算缩放，不能用浏览器窗口宽度冒充 iframe 视口宽度。
    // 这里只订阅容器尺寸；缩放比例在渲染期由纯函数派生，模式与自定义宽度变化无需重新测量。
    useLayoutEffect(() => {
        if (!stageElement || !visible)
            return;
        const measure = () => {
            const width = stageElement.clientWidth, height = stageElement.clientHeight;
            setMeasured(old => old.element === stageElement && old.width === width && old.height === height ? old : { element: stageElement, width, height });
        };
        if (typeof ResizeObserver === 'undefined') {
            const frame = requestAnimationFrame(measure);
            window.addEventListener('resize', measure);
            return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', measure); };
        }
        const resize = new ResizeObserver(measure);
        resize.observe(stageElement);
        return () => resize.disconnect();
    }, [stageElement, visible]);
    const metrics = visible && measured.element === stageElement
        ? calculatePreviewLayout(measured.width, measured.height, mode, customWidth) : null;
    function inputFor(event) {
        // Chromium 的 pointer 事件在 nativeEvent 上带 pointerType；其他事件上为 undefined，与原 JS 的可选读取一致。
        return event.detail === 0 ? 'keyboard' : event.nativeEvent && event.nativeEvent.pointerType === 'touch' ? 'touch' : lastPointer.current;
    }
    function close(focus = false, input) {
        setExpanded(false, input);
        if (focus)
            trigger.current?.focus({ preventScroll: true });
    }
    function choose(value, event) {
        if (mode !== value)
            onChange(value);
        close(true, inputFor(event));
    }
    function applyCustom(event) {
        event.preventDefault();
        markAttempted();
        if (!valid)
            return;
        onCustomWidth(Number(draft));
        close(true, lastPointer.current);
    }
    function keys(event) {
        lastPointer.current = 'keyboard';
        if (event.key === 'Escape' && expanded) {
            event.preventDefault();
            event.stopPropagation();
            close(true, 'keyboard');
            return;
        }
        // Tab / Shift+Tab 走原生顺序，离开整个控件时由 onBlur 收起。
        // 下方两处断言只是把事件目标当作按钮参与比较；非按钮（或 null）不会被数组命中，与原 JS 一致。
        if (event.target !== trigger.current && !buttons.current.includes(event.target))
            return;
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
            return;
        event.preventDefault();
        if (!expanded) {
            pendingFocus.current = Math.max(0, VIEWPORT_PRESETS.findIndex(p => p.mode === mode));
            setExpanded(true, 'keyboard');
            return;
        }
        const index = buttons.current.indexOf(document.activeElement);
        const last = VIEWPORT_PRESETS.length - 1;
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? last :
            index < 0 ? (event.key === 'ArrowDown' ? 0 : last) :
                (index + (event.key === 'ArrowDown' ? 1 : -1) + VIEWPORT_PRESETS.length) % VIEWPORT_PRESETS.length;
        buttons.current[next]?.focus({ preventScroll: true });
    }
    return <div id="viewport-controls" className={'viewport-controls' + (expanded ? ' is-expanded' : '')} role="group" aria-label="模拟预览设备" hidden={!visible} ref={root} onKeyDown={keys} onPointerDownCapture={event => { lastPointer.current = event.pointerType === 'touch' ? 'touch' : 'pointer'; }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget))
        setExpanded(false, lastPointer.current); }}>
    <button type="button" id="viewport-current" className="viewport-current" ref={trigger} aria-expanded={expanded ? 'true' : 'false'} aria-controls="viewport-options" aria-label={'当前预览：' + current.name + '，点击选择设备'} title={current.name + (selectedWidth ? ' · ' + selectedWidth + ' px' : ' · 填满可用区域')} onClick={event => setExpanded(state => !state, inputFor(event))}>
      <span id="viewport-current-icon" className="viewport-current-icon" aria-hidden="true">
        <Icon name={current.icon}/>
      </span>
      <span id="viewport-current-label" className="viewport-current-label">{current.name}</span>
      <Icon name="chevron-down" className="ui-icon viewport-current-chevron"/>
    </button>
    <div id="viewport-options" className="viewport-options" ref={menu} hidden={!expanded} inert={!expanded} aria-hidden={!expanded} onFocusCapture={() => stopReveal(reveals)}>
      <span className="viewport-menu-surface" aria-hidden="true" ref={surface}/>
      <div className="viewport-menu-heading" data-viewport-reveal>预览宽度 <span>设备模拟</span></div>
      <div role="group" aria-label="设备预览模式" className="viewport-preset-list">
        {VIEWPORT_PRESETS.map((item, index) => <button key={item.mode} type="button" className="viewport-preset" data-viewport-reveal data-preview-size={item.mode} aria-pressed={mode === item.mode ? 'true' : 'false'} ref={el => { buttons.current[index] = el; }} onClick={event => choose(item.mode, event)}>
          <span className="viewport-preset-icon" aria-hidden="true"><Icon name={item.icon}/></span>
          <span className="viewport-preset-copy">
            <strong>{item.name}</strong><small>{item.detail}</small>
          </span>
          <span className="viewport-preset-check" aria-hidden="true">
            {mode === item.mode && <Icon name="check"/>}
          </span>
        </button>)}
      </div>
      <form className="viewport-custom-form" data-viewport-reveal onSubmit={applyCustom}>
        <label htmlFor="viewport-custom-input">自定义宽度</label>
        <div className="viewport-custom-row">
          <div className="viewport-custom-input-wrap">
            <input id="viewport-custom-input" type="number" inputMode="numeric" min={MIN_CUSTOM_WIDTH} max={MAX_CUSTOM_WIDTH} step="1" value={draft} aria-invalid={attempted && !valid ? 'true' : 'false'} aria-describedby="viewport-width-range" onChange={event => editDraft(event.target.value)}/>
            <span aria-hidden="true">px</span>
          </div>
          <button type="submit" className="viewport-custom-apply" disabled={!valid}>应用</button>
        </div>
        <small id="viewport-width-range" className={attempted && !valid ? 'is-invalid' : ''}>
          {attempted && !valid ? '请输入 320–2560 之间的整数' : '支持 320–2560 px'}
        </small>
      </form>
      <div className="viewport-menu-footer" data-viewport-reveal aria-live="polite">
        <Icon name="monitor" aria-hidden="true"/>
        <span>{metrics ? Math.round(metrics.width) + ' px' : '—'}</span>
        <span className="viewport-menu-dot" aria-hidden="true">·</span>
        <span>缩放 {metrics ? Math.round(metrics.scale * 100) + '%' : '—'}</span>
      </div>
    </div>
  </div>;
}
