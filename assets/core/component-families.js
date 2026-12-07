// Explicitly reviewed relationships between existing public implementations.
// A family is a discovery hint, not a claim of identical behavior or maturity.
export const COMPONENT_FAMILIES=Object.freeze([
  {name:'分页 · Pagination',keywords:['页码','分页器'],ids:['pagination-lab','animated-pagination']},
  {name:'手风琴 · Accordion',keywords:['折叠面板'],ids:['accordion-lab','bouncy-accordion']},
  {name:'通知 · Toast',keywords:['消息提示','吐司通知'],ids:['toast-lab','toast-stack']},
  {name:'取色器 · Color Picker',keywords:['颜色选择','调色器'],ids:['color-picker-lab','color-picker-pro','animated-color-selector']},
  {name:'工具提示 · Tooltip',keywords:['悬停提示'],ids:['tooltip-lab','animated-tooltip-people']},
  {name:'滑杆 · Slider',keywords:['滑块','数值滑杆'],ids:['slider-lab','elastic-range-slider','range-slider-wave','spring-detent-slider','visual-comparison-slider']},
  {name:'对话框 · Dialog',keywords:['弹窗','模态框','modal'],ids:['modal-dialog-lab','alert-dialog-lab','morphing-modal','liquid-orb-thinking-dialog']},
  {name:'菜单 · Menu',keywords:['下拉菜单','弹出菜单'],ids:['menu-button-lab','dropdown-menu','context-menu','floating-action-menu']},
  {name:'日期选择 · Date Picker',keywords:['日期选择器','日期输入'],ids:['date-input-lab','calendar-picker','date-range-picker']},
  {name:'搜索 · Search',keywords:['搜索框','搜索建议'],ids:['search-suggest-lab','combobox-search','expandable-search']}
]);
const byId=new Map(COMPONENT_FAMILIES.flatMap(family=>family.ids.map(id=>[id,family])));
export function componentFamilyOf(asset){
  return asset&&!asset.privateSnapshot?byId.get(asset.id):undefined;
}
export function relatedComponentAssets(asset,assets){
  const family=componentFamilyOf(asset);
  if(!family)return [];
  const available=new Map(assets.filter(item=>!item.privateSnapshot).map(item=>[item.id,item]));
  return family.ids.filter(id=>id!==asset.id&&available.has(id)).map(id=>available.get(id));
}
