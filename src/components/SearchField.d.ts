// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { RefObject } from 'react';
export interface SearchFieldProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit?: () => void;
    searchRef?: RefObject<HTMLInputElement | null>;
    id?: string;
    controls?: string;
    placeholder?: string;
    label?: string;
    shortcuts?: string | null;
    onEscape?: () => void;
    disabled?: boolean;
    invalid?: boolean;
    describedBy?: string;
}
export declare function SearchField({ value, onChange, onSubmit, searchRef, id, controls, placeholder, label, shortcuts, onEscape, disabled, invalid, describedBy }: SearchFieldProps): import("react").JSX.Element;
