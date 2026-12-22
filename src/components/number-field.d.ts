// Generated from canonical TypeScript by npm run types:sync; do not edit.
export interface NumberFieldRange {
    min: number;
    max: number;
    step: number;
}
export interface NumberFieldModel {
    parse: (raw: string) => number | null;
    stepBy: (value: number, ticks: number) => number;
    format: (value: number) => string;
}
export declare function createNumberFieldModel({ min, max, step }: NumberFieldRange): NumberFieldModel;
