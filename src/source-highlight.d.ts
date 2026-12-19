// Generated from canonical TypeScript by npm run types:sync; do not edit.
export declare const MAX_HIGHLIGHT_LENGTH = 48000;
export declare function languageForHighlight(language: unknown): string | null;
export interface HighlightToken {
    text: string;
    kind: string;
}
/** 把 Prism 的嵌套 Token 树压平为相邻合并的片段；层数、片段数和类型都有上限。 */
export declare function flattenHighlightTokens(tokens: unknown): HighlightToken[];
export declare function validHighlightTokens(tokens: unknown, text: string): boolean;
