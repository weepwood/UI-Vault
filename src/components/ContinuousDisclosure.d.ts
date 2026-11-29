// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
export interface ContinuousDisclosureProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    label: React.ReactNode;
    children: React.ReactNode;
    disabled?: boolean;
}
export declare function ContinuousDisclosure({ open, onOpenChange, label, children, disabled }: ContinuousDisclosureProps): React.JSX.Element;
