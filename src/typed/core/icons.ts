// 从 Lucide 官方 SVG 中精选的名称，图形在 assets/icons/lucide.svg；禁止自由拼接未经校验的 SVG。
export const ICON_NAMES=Object.freeze([
 'layout-grid','heart','git-branch','sliders-horizontal','palette','component',
 'zap','panels-top-left','play','bookmark','search','menu','external-link',
 'plus','x','copy','download','code-xml','github','monitor','tablet','smartphone','maximize-2','scan',
 'check','arrow-up-down','book-open','folder','file-code','settings','list-todo','send','reply','calendar-days','rotate-ccw','layers','chart-no-axes-column','panel-right','panel-left-close','panel-left-open','file-text','columns-3','circle-check','chevron-down','info'
] as const);
export type IconName=typeof ICON_NAMES[number];
const ICON_SET:ReadonlySet<string>=new Set(ICON_NAMES);
export const ICON_SPRITE='./assets/icons/lucide.svg';
export function iconMarkup(name:string):string{
 if(!ICON_SET.has(name))throw new RangeError('未知 Lucide 图标：'+String(name));
 return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+
  '<use href="'+ICON_SPRITE+'#'+name+'"></use></svg>';
}
