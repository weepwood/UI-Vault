// Generated from canonical TypeScript by npm run types:sync; do not edit.
export interface BezierValues {
    curveX1: number;
    curveY1: number;
    curveX2: number;
    curveY2: number;
}
export interface BezierEditorProps {
    values: BezierValues;
    disabled?: boolean;
    onStart: () => void;
    onMove: (point: number, x: number, y: number) => void;
    onEnd: () => void;
}
export declare function BezierEditor({ values, disabled, onStart, onMove, onEnd }: BezierEditorProps): import("react").JSX.Element;
