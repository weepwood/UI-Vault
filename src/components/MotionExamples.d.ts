// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { CatalogAsset } from '../typed/core/catalog-types.js';
import type { ParameterValues } from '../typed/core/demo-parameters.js';
export interface MotionExamplesProps {
    asset: CatalogAsset;
    values: ParameterValues;
    disabled?: boolean | undefined;
    onChange: (values: ParameterValues) => void;
    onCopy: (text: string, message: string) => void;
    notify: (message: string) => void;
}
export declare function MotionExamples({ asset, values, disabled, onChange, onCopy, notify }: MotionExamplesProps): import("react").JSX.Element;
