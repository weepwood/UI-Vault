// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Project, Labels, Choose, Action, CopyText, Notify } from '../typed/workbench-types.js';
import type { PageInfo } from '../usePreviewInfo.js';
import { SourceReader } from './SourceReader.jsx';
export { SourceReader };
/**
 * ProjectDialog 的标签页、异步源码、焦点、Escape 和复制逻辑全由 React 管理。
 * 保留 <dialog id="project-dialog"> 原生顶层语义，状态切换不触碰 iframe。
 */
export declare function ProjectDialog({ root, takePendingOpener, AIContextPanel, asset, pageInfo, versionId, labels, project, projectAssetCount, componentFamily, showcaseAssets, relatedComponents, consolidatedTheme, relatedThemes, open, openSource, dockOpen, onOpenChange, onCopySource, onCopyLink, onCopyText, notify, onEditParameters, onRelatedAsset, detailReady, retryDetail }: {
    AIContextPanel: typeof import('./AIContext.jsx').AIContextPanel;
    root: HTMLDialogElement;
    takePendingOpener: () => HTMLElement | null;
    pageInfo?: PageInfo | null;
    asset: Asset | null | undefined;
    versionId?: string;
    labels: Labels;
    project?: Project | null;
    projectAssetCount?: number;
    componentFamily: import('../typed/core/component-families.js').ComponentFamily | null | undefined;
    showcaseAssets?: Asset[];
    relatedComponents?: Asset[];
    consolidatedTheme: import('../typed/core/catalog-consolidation.js').ThemeGroup | null | undefined;
    relatedThemes?: Asset[];
    open: boolean;
    openSource: boolean | undefined;
    dockOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onCopySource: Choose;
    onCopyLink: Action;
    onCopyText: CopyText;
    notify: Notify;
    onEditParameters: Action;
    onRelatedAsset: Choose;
    detailReady?: boolean;
    retryDetail?: (() => void) | undefined;
}): import("react").ReactPortal | null;
