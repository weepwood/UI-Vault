// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { normalizeMaterial } from './material-contract.js';
const equal = (a, b) => Object.keys(a).every(key => a[key] === b[key]);
const limit = 50;
export function createMaterialHistory(values) {
    return { values: normalizeMaterial(values), past: [], future: [], transaction: null };
}
function record(state, previous) {
    return equal(previous, state.values) ? { ...state, transaction: null } : { ...state, past: [...state.past, previous].slice(-limit), future: [], transaction: null };
}
// Pure, bounded history. A drag/color transaction records one original snapshot.
export function reduceMaterialHistory(state, action) {
    switch (action.type) {
        case 'begin': return state.transaction ? state : { ...state, transaction: state.values };
        case 'patch': {
            const values = normalizeMaterial({ ...state.values, ...action.patch });
            if (equal(values, state.values))
                return state;
            const next = { ...state, values };
            return state.transaction ? next : record(next, state.values);
        }
        case 'end': return state.transaction ? record(state, state.transaction) : state;
        case 'cancel': return state.transaction ? { ...state, values: state.transaction, transaction: null } : state;
        case 'undo': {
            const previous = state.past.at(-1);
            if (state.transaction || !previous)
                return state;
            return { ...state, values: previous, past: state.past.slice(0, -1), future: [state.values, ...state.future] };
        }
        case 'redo': {
            const following = state.future[0];
            if (state.transaction || !following)
                return state;
            return { ...state, values: following, past: [...state.past, state.values].slice(-limit), future: state.future.slice(1) };
        }
        default: throw TypeError('未知材质历史操作');
    }
}
