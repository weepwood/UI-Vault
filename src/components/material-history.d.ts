// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { MaterialValues } from './material-contract.js';
export interface MaterialHistory {
    values: MaterialValues;
    past: MaterialValues[];
    future: MaterialValues[];
    transaction: MaterialValues | null;
}
export type MaterialAction = {
    type: 'patch';
    patch: Partial<MaterialValues>;
} | {
    type: 'begin' | 'end' | 'cancel' | 'undo' | 'redo';
};
export declare function createMaterialHistory(values: MaterialValues): MaterialHistory;
export declare function reduceMaterialHistory(state: MaterialHistory, action: MaterialAction): MaterialHistory;
