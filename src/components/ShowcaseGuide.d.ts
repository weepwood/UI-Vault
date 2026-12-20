// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { CatalogAsset } from '../typed/core/catalog-types.js';
export interface ShowcaseGuideProps {
    asset: CatalogAsset | null | undefined;
    assets?: readonly CatalogAsset[];
    onSelect?: (id: string) => void;
}
export declare function ShowcaseGuide({ asset, assets, onSelect }: ShowcaseGuideProps): import("react").JSX.Element | null;
