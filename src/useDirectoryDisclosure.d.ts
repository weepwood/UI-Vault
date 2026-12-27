// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { PanelMotionInput } from './typed/core/panel-motion.js';
export interface DisclosureIntent {
    next: boolean;
    input: PanelMotionInput;
    inFlight: boolean;
    height: number;
    opacity: number;
    transform: string;
    marginTop: string;
    paddingTop: string;
    paddingBottom: string;
    borderTopWidth: string;
}
interface DirectoryToolsRoot extends HTMLElement {
    clientLeft: number;
    clientTop: number;
    scrollLeft: number;
    scrollTop: number;
}
/**
 * 目录筛选面板：保留触发按钮，表单在真实文档流中过渡高度与间距，内容随透明度/位移一起进出。
 * 不用绝对定位的空白底板，也不在停顿中隐藏内容；语义 hidden/inert 立即更新，视觉退场单独收尾。
 */
export declare function useDirectoryDisclosure(expanded: boolean, toolsRoot: DirectoryToolsRoot | null): {
    trigger: import("react").RefObject<HTMLButtonElement | null>;
    panel: import("react").RefObject<HTMLDivElement | null>;
    prepare: (input: PanelMotionInput) => void;
};
export {};
