// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import { createNumberFieldModel } from './number-field.js';
/** The host owns committed values; incomplete drafts and scrub previews stay local. */
export function NumberField({ value, label, unit, min, max, step, disabled = false, onCommit }) {
    const model = createNumberFieldModel({ min, max, step });
    const [draft, setDraft] = React.useState(null);
    const [scrub, setScrub] = React.useState(null);
    const session = React.useRef(null);
    const grip = React.useRef(null);
    const context = JSON.stringify([value, min, max, step, disabled]);
    const [previousContext, setPreviousContext] = React.useState(context);
    if (previousContext !== context) {
        setPreviousContext(context);
        setDraft(null);
        setScrub(null);
    }
    React.useLayoutEffect(() => {
        const old = session.current;
        if (!old)
            return;
        session.current = null;
        if (grip.current?.hasPointerCapture(old.pointerId))
            grip.current.releasePointerCapture(old.pointerId);
    }, [context]);
    const inputId = React.useId(), messageId = React.useId();
    const text = previousContext === context && draft?.base === value ? draft.text : null;
    const active = previousContext === context && scrub?.base === value && !disabled ? scrub : null;
    const current = text === null ? value : model.parse(text);
    const invalid = text !== null && current === null;
    function commit(next) {
        setDraft(null);
        if (!disabled && next !== value)
            onCommit(next);
    }
    function commitDraft() { if (text !== null && current !== null)
        commit(current); }
    function move(ticks) { if (!disabled && current !== null && !session.current)
        commit(model.stepBy(current, ticks)); }
    function finish(target, pointerId, apply) {
        const old = session.current;
        if (old?.pointerId !== pointerId)
            return;
        session.current = null;
        setScrub(null);
        if (target.hasPointerCapture(pointerId))
            target.releasePointerCapture(pointerId);
        if (apply && !disabled && old.base === value)
            commit(old.next);
    }
    return <div className="ui-number-field" data-invalid={invalid}>
  <label htmlFor={inputId}>{label}</label>
  <div className="ui-number-field-controls">
   <input id={inputId} type="text" role="spinbutton" inputMode="decimal" autoComplete="off" aria-valuemin={min} aria-valuemax={max} aria-valuenow={active?.next ?? current ?? value} aria-valuetext={unit ? String(active?.next ?? current ?? value) + ' ' + unit : undefined} aria-invalid={invalid || undefined} aria-describedby={messageId} disabled={disabled} readOnly={!!active} value={active ? model.format(active.next) : text ?? model.format(value)} onChange={e => setDraft({ base: value, text: e.currentTarget.value })} onBlur={commitDraft} onKeyDown={e => {
            if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)
                return;
            if (e.key === 'Escape' && text !== null) {
                e.preventDefault();
                e.stopPropagation();
                setDraft(null);
            }
            else if (e.key === 'Enter') {
                e.preventDefault();
                commitDraft();
            }
            else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                move(e.key === 'ArrowUp' ? 1 : -1);
            }
        }}/>
   {unit && <span className="ui-number-unit" aria-hidden="true">{unit}</span>}
   <button type="button" aria-label={label + ' 减少'} disabled={disabled || invalid || !!active} aria-disabled={current === min || undefined} onClick={() => move(-1)}>−</button>
   <button type="button" aria-label={label + ' 增加'} disabled={disabled || invalid || !!active} aria-disabled={current === max || undefined} onClick={() => move(1)}>+</button>
   <button ref={grip} type="button" className="ui-number-scrub" aria-label={label + ' 拖动调整'} disabled={disabled || text !== null} data-dragging={!!active} onPointerDown={e => {
            if (disabled || text !== null || session.current || e.button !== 0 || !e.isPrimary)
                return;
            e.preventDefault();
            e.currentTarget.focus({ preventScroll: true });
            e.currentTarget.setPointerCapture(e.pointerId);
            const next = { pointerId: e.pointerId, base: value, startX: e.clientX, next: value };
            session.current = next;
            setScrub(next);
        }} onPointerMove={e => {
            const old = session.current;
            if (old?.pointerId !== e.pointerId)
                return;
            if (disabled || old.base !== value) {
                finish(e.currentTarget, e.pointerId, false);
                return;
            }
            const next = { ...old, next: model.stepBy(old.base, Math.trunc((e.clientX - old.startX) / 6)) };
            session.current = next;
            setScrub(next);
        }} onPointerUp={e => finish(e.currentTarget, e.pointerId, true)} onPointerCancel={e => finish(e.currentTarget, e.pointerId, false)} onLostPointerCapture={e => finish(e.currentTarget, e.pointerId, false)} onKeyDown={e => {
            if (e.key === 'Escape' && session.current) {
                e.preventDefault();
                e.stopPropagation();
                finish(e.currentTarget, session.current.pointerId, false);
            }
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                move(e.key === 'ArrowRight' ? 1 : -1);
            }
        }}>↔</button>
  </div>
  <small id={messageId} className="ui-number-help" aria-live="polite">{invalid ? '请输入范围内且符合步进的数值' : unit ? '单位：' + unit + '；方向键调整，Escape 取消编辑' : '方向键调整，Escape 取消编辑'}</small>
 </div>;
}
