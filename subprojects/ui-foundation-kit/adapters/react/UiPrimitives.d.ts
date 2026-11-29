// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { ReactNode, ReactElement } from 'react';
import type { Option, TabItem, ValueState, OpenState, PortalHost } from '../shared/primitive-contract.js';
export interface ReactTabsProps extends ValueState {
    items: TabItem<ReactNode, ReactNode>[];
    label?: string;
}
export interface ReactSelectProps extends ValueState, PortalHost {
    items: Option<ReactNode>[];
    label: string;
    placeholder?: string;
}
export interface ReactDialogProps extends OpenState, PortalHost {
    trigger: ReactNode;
    title: ReactNode;
    description: ReactNode;
    children?: ReactNode;
}
export interface ReactPopoverProps extends OpenState, PortalHost {
    trigger: ReactNode;
    children?: ReactNode;
}
export declare function UiTabs(props: ReactTabsProps): ReactElement;
export declare function UiSelect(props: ReactSelectProps): ReactElement;
export declare function UiDialog(props: ReactDialogProps): ReactElement;
export declare function UiPopover(props: ReactPopoverProps): ReactElement;
