export const PREVIEW_WIDTHS = Object.freeze({ fluid: 0, mobile: 390, tablet: 768, desktop: 1280 });
export const MIN_CUSTOM_WIDTH = 320;
export const MAX_CUSTOM_WIDTH = 2560;
export const DEFAULT_CUSTOM_WIDTH = 800;
export type PreviewMode = 'fluid'|'mobile'|'tablet'|'desktop'|'custom';
export interface PreviewLayout {width:number;height:number;left:number;scale:number}

export function isPreviewMode(mode: unknown): mode is PreviewMode {
  return mode === 'custom' || (typeof mode==='string' && Object.hasOwn(PREVIEW_WIDTHS, mode));
}
// 允许数字和输入框的数字文本，不把损坏的存储值（如 null、数组）隐式转成宽度。
function widthNumber(value:unknown):number{
  return typeof value==='number'?value:typeof value==='string'&&value.trim()?Number(value):NaN;
}
export function normalizeCustomWidth(value: unknown, fallback = DEFAULT_CUSTOM_WIDTH): number {
  const n = widthNumber(value);
  return Number.isInteger(n) ? Math.max(MIN_CUSTOM_WIDTH,Math.min(MAX_CUSTOM_WIDTH,n)) : fallback;
}
export function isValidCustomWidth(value: unknown): boolean {
  const n=widthNumber(value);
  return Number.isInteger(n) && n>=MIN_CUSTOM_WIDTH && n<=MAX_CUSTOM_WIDTH;
}

export function calculatePreviewLayout(areaWidth: number, areaHeight: number, mode: PreviewMode = 'fluid', customWidth: number = DEFAULT_CUSTOM_WIDTH): PreviewLayout|null {
  if(!Number.isFinite(areaWidth) || !Number.isFinite(areaHeight) || areaWidth <= 0 || areaHeight <= 0) return null;
  if(!isPreviewMode(mode)) return null;
  // isPreviewMode 已确认 mode 是 PREVIEW_WIDTHS 的键或 'custom'；按名称查表后仍保留 `|| areaWidth` 兜底。
  const width = mode === 'custom' ? normalizeCustomWidth(customWidth) : (PREVIEW_WIDTHS as Record<string,number|undefined>)[mode] || areaWidth;
  const scale = Math.min(1,areaWidth / width);
  return {
    width,
    height: Math.ceil(areaHeight / scale),
    left: Math.max(0,(areaWidth - width * scale) / 2),
    scale
  };
}

export function applyPreviewLayout(container: HTMLElement|null|undefined, iframe: HTMLElement|null|undefined, mode: PreviewMode='fluid', customWidth=DEFAULT_CUSTOM_WIDTH): PreviewLayout|undefined {
  if(!container || !iframe) return;
  const result = calculatePreviewLayout(container.clientWidth,container.clientHeight,mode,customWidth);
  if(!result) return;
  iframe.style.width = result.width+'px';
  iframe.style.height = result.height+'px';
  iframe.style.left = result.left+'px';
  // At native size avoid a needless transformed iframe hit-test surface.
  iframe.style.transform = result.scale===1?'none':'scale('+result.scale+')';
  return result;
}
