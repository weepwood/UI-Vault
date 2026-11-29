// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
export interface SpringDisclosureProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    label: React.ReactNode;
    children: React.ReactNode;
    disabled?: boolean;
}
export declare function SpringDisclosure({ open, onOpenChange, label, children, disabled }: SpringDisclosureProps): React.JSX.Element;
