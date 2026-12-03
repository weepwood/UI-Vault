// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
export function HexColorInput({ color, disabled, onCommit, label = "当前色标 HEX" }) {
    const [draft, setDraft] = React.useState(null);
    const stale = !!draft && (disabled || draft.color !== color);
    if (stale)
        setDraft(null);
    const value = (!stale && draft ? draft.value : null) ?? color.toUpperCase();
    const valid = /^#[0-9a-f]{6}$/i.test(value);
    function commit() { if (!disabled && valid && value.toLowerCase() !== color.toLowerCase())
        onCommit(value.toLowerCase()); setDraft(null); }
    return <input className="material-hex-input" aria-label={label} aria-invalid={!valid || undefined} disabled={disabled} value={value} maxLength={7} spellCheck={false} onChange={e => setDraft({ color, value: e.target.value })} onBlur={commit} onKeyDown={e => { if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)
        return; if (e.key === 'Enter') {
        e.preventDefault();
        commit();
    }
    else if (e.key === 'Escape') {
        e.preventDefault();
        setDraft(null);
    } }}/>;
}
