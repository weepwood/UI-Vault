// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Action, CopyText, Notify } from '../typed/workbench-types.js';
import { DemoParameterPanel } from './DemoParameterPanel.jsx';
export { DemoParameterPanel };
export declare function ParameterDock({ dock, dockKey, asset, assets, defaultDock, onSelect, onClose, onSource, notify, onCopyText }: {
    dock: HTMLElement;
    dockKey: string;
    asset: Asset;
    assets: readonly Asset[];
    defaultDock: boolean;
    onSelect: (id: string) => void;
    onClose: Action;
    onSource: Action;
    notify: Notify;
    onCopyText: CopyText;
}): import("react").JSX.Element;
