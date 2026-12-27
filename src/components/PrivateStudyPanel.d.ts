// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Notify } from '../typed/workbench-types.js';
export declare function privateStudyOptions(asset: Asset, assets: Asset[], mode: string): {
    value: string;
    label: string;
    asset: {
        preview: string;
        privateLive: boolean;
        id: string;
        title: string;
        type: string;
        source: import("../typed/core/catalog-types.js").AssetSource;
        description?: string;
        tags: string[];
        technologies: string[];
        license: string;
        featured: boolean;
        created: string;
        subtitle?: string;
        code?: string;
        url?: string;
        cover?: import("../typed/core/catalog-types.js").AssetCover;
        coverImage?: string;
        copyable?: boolean;
        publish?: string[];
        originRepo?: string;
        originName?: string;
        originDemoUrl?: string;
        sourceUrl?: string;
        siteUrl?: string;
        reuseNotes?: string[];
        curated?: boolean;
        curationStage?: import("../typed/core/catalog-types.js").CurationStage;
        tuningGuide?: string;
        tuningPoints?: string[];
        sourceFiles?: import("../typed/core/catalog-types.js").SourceFileEntry[];
        previewCapabilities?: import("../typed/core/catalog-types.js").PreviewCapability[];
        externalLinkBridge?: boolean;
        bundleFiles?: string[];
        projectId?: string;
        designGuidePath?: string;
        versions?: import("../typed/core/catalog-types.js").AssetVersion[];
        privateSnapshot?: boolean;
        privateViews?: import("../typed/core/catalog-types.js").PrivateView[];
        relatedAssets?: {
            id: string;
            relationship: string;
            title: string;
        }[];
        privateProfile?: {
            project: string;
            composition: {
                asset: string;
                snapshot: string;
                revision: string;
                slot: unknown;
            }[];
        };
    };
}[];
export declare function PrivateStudyPanel({ asset, assets, mode, notify }: {
    asset: Asset;
    assets: Asset[];
    mode: string;
    notify: Notify;
}): import("react").JSX.Element;
