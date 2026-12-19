// Generated from canonical TypeScript by npm run types:sync; do not edit.
export interface DisclosureIntent {
    next: boolean;
    input: 'pointer' | 'touch' | 'keyboard';
    box: DOMRect | null;
    visual: DOMRect | null;
    opacity: number;
}
interface DirectoryToolsRoot extends HTMLElement {
    clientLeft: number;
    clientTop: number;
    scrollLeft: number;
    scrollTop: number;
}
export declare function useDirectoryDisclosure(expanded: boolean, toolsRoot: DirectoryToolsRoot | null): {
    trigger: import("react").RefObject<HTMLButtonElement | null>;
    panel: import("react").RefObject<HTMLDivElement | null>;
    surface: import("react").RefObject<HTMLSpanElement | null>;
    prepare: (input: "pointer" | "touch" | "keyboard") => void;
};
export {};
