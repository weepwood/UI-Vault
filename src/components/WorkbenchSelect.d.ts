// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { Icon } from './Icon.jsx';
export { Icon };
export interface WorkbenchSelectOption {
    value: string;
    label: string;
}
export interface WorkbenchSelectProps {
    id?: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: readonly WorkbenchSelectOption[];
    icon?: string;
    icons?: Readonly<Record<string, string>>;
    className?: string;
    dataSetting?: string;
    disabled?: boolean;
    invalid?: boolean;
    describedBy?: string;
}
export declare function WorkbenchSelect({ id, label, value, onChange, options, icon, icons, className, dataSetting, disabled, invalid, describedBy }: WorkbenchSelectProps): import("react").JSX.Element;
