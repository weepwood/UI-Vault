// Generated from canonical TypeScript by npm run types:sync; do not edit.
export interface Option<Label = string> {
    value: string;
    label: Label;
    disabled?: boolean;
}
export interface TabItem<Label = string, Content = string> extends Option<Label> {
    content: Content;
}
export interface ValueState {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
}
export interface OpenState {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}
export interface PortalHost {
    portalContainer?: HTMLElement;
}
export interface ButtonPresentation {
    variant?: 'primary' | 'outline' | 'quiet';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    type?: 'button' | 'submit' | 'reset';
}
export type FieldValue = string;
export type SwitchValue = boolean;
