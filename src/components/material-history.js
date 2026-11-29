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
            if (state.transaction || !state.past.length)
                return state;
            return { ...state, values: state.past[state.past.length - 1], past: state.past.slice(0, -1), future: [state.values, ...state.future] };
        }
        case 'redo': {
            if (state.transaction || !state.future.length)
                return state;
            return { ...state, values: state.future[0], past: [...state.past, state.values].slice(-limit), future: state.future.slice(1) };
        }
        default: throw TypeError('未知材质历史操作');
    }
}
