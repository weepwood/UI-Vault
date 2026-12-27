// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { PreviewMode } from '../typed/core/preview.js';
import type { PanelMotionInput } from '../typed/core/panel-motion.js';
/** 设备预设：mode 即预览模式，icon 为 Lucide 图标名。 */
export interface ViewportPreset {
    mode: PreviewMode;
    icon: string;
    name: string;
    detail: string;
}
export declare const VIEWPORT_PRESETS: readonly ViewportPreset[];
/** 打开菜单的输入方式：决定动效时长以及下一层的默认输入方式。 */
export type ViewportInput = PanelMotionInput;
export interface ViewportSwitcherProps {
    mode?: PreviewMode;
    customWidth?: number;
    onChange: (mode: PreviewMode) => void;
    onCustomWidth: (width: number) => void;
    /** 实际的预览容器；用于测量可用区域。 */
    stageElement: HTMLElement | null | undefined;
    visible?: boolean;
}
/** 控件与目录筛选独立：只有明确点击或键盘操作才打开。 */
export declare function ViewportSwitcher({ mode, customWidth, onChange, onCustomWidth, stageElement, visible }: ViewportSwitcherProps): import("react").JSX.Element;
