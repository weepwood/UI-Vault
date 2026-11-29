// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { DefineComponent, VNodeChild } from 'vue';
import type { Option, TabItem, ValueState, OpenState, PortalHost } from '../../../shared/primitive-contract.js';
type ModelState = Omit<ValueState, 'value' | 'onValueChange'> & {
    modelValue?: string;
    'onUpdate:modelValue'?: (value: string) => void;
};
type VueOpenState = Omit<OpenState, 'onOpenChange'> & {
    'onUpdate:open'?: (open: boolean) => void;
};
export interface VueTabsProps extends ModelState {
    items: TabItem<VNodeChild, VNodeChild>[];
    label?: string;
}
export interface VueSelectProps extends ModelState, PortalHost {
    items: Option<VNodeChild>[];
    label: string;
    placeholder?: string;
}
export interface VueDialogProps extends VueOpenState, PortalHost {
    trigger: VNodeChild;
    title: VNodeChild;
    description: VNodeChild;
}
export interface VuePopoverProps extends VueOpenState, PortalHost {
    trigger: VNodeChild;
}
export declare const UiTabs: DefineComponent<VueTabsProps>;
export declare const UiSelect: DefineComponent<VueSelectProps>;
export declare const UiDialog: DefineComponent<VueDialogProps>;
export declare const UiPopover: DefineComponent<VuePopoverProps>;
export {};
