// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { MouseEvent as ReactMouseEvent } from 'react';
import type { PinyinIndex } from './typed/core/search-pinyin.js';
/** 命令面板用到的挂载节点；dialog 只读取 open 状态。 */
export interface CommandPaletteNodes {
    shell: HTMLElement;
    skipLink: HTMLElement;
    dialog: {
        readonly open: boolean;
    };
}
export interface CommandPaletteOptions {
    nodes: CommandPaletteNodes;
    mobile: boolean;
    menu: (value: boolean) => void;
    menuOpen: boolean;
    settingsActive: boolean;
    closeDirectoryAndRestoreFocus: () => void;
}
type SearchInput = 'pointer' | 'touch' | 'keyboard';
export declare function useCommandPalette({ nodes, mobile, menu, menuOpen, settingsActive, closeDirectoryAndRestoreFocus }: CommandPaletteOptions): {
    searchMounted: boolean;
    compactSearchOpen: boolean;
    setCompactSearchOpen: import("react").Dispatch<import("react").SetStateAction<boolean>>;
    compactSearchInputRef: import("react").RefObject<HTMLInputElement | null>;
    searchInputMode: import("react").RefObject<SearchInput>;
    paletteQuery: string;
    setPaletteQuery: import("react").Dispatch<import("react").SetStateAction<string>>;
    commandRecent: string[];
    setCommandRecent: import("react").Dispatch<import("react").SetStateAction<string[]>>;
    recentSearches: string[];
    rememberSearch: (query: string) => void;
    pinyinIndex: PinyinIndex | null;
    openPalette: (event?: ReactMouseEvent<HTMLElement>) => void;
    closePalette: (restoreFocus?: boolean) => void;
    finishSearchExit: () => void;
};
export {};
