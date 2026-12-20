// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { CatalogAsset } from '../typed/core/catalog-types.js';
/** 本地私有交付目录中的一个已交付版本（demos/private-registry/<id>/… 的清单条目）。 */
export interface PrivateDeliveryVersion {
    snapshot: string;
    commit: string;
    files: number;
    runtime: unknown;
}
export interface PrivateVersionPanelProps {
    asset: CatalogAsset;
    notify?: (message: string) => void;
}
export declare function PrivateVersionPanel({ asset, notify }: PrivateVersionPanelProps): import("react").JSX.Element;
