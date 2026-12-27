// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset } from './typed/workbench-types.js';
type InfoLink = string | {
    url: string;
    label?: string;
    kind?: string;
};
export interface PageInfo {
    summary?: string;
    notices?: unknown;
    palette?: string[];
    links?: InfoLink[];
    sections?: {
        title?: string;
        paragraphs?: unknown;
        items?: unknown;
        code?: string;
    }[];
    pattern?: {
        name?: string;
        summary?: string;
        category?: string;
        platform?: string;
        density?: string;
        layout?: string;
        status?: string;
        characteristics?: string[];
        interactions?: string[];
        suitableFor?: string[];
        cautions?: string[];
        sources?: InfoLink[];
    };
}
export declare function usePreviewInfo(asset: Asset | null | undefined): PageInfo | null;
export {};
