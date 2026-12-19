// Explicitly reviewed relationships between existing public implementations.
// A family is a discovery hint, not a claim of identical behavior or maturity.
export interface ComponentFamily {name:string;keywords:readonly string[];ids:readonly string[]}
/** Minimal asset shape the family helpers need; satisfied by `CatalogAsset`. */
export interface FamilyAssetRef {id:string;privateSnapshot?:boolean}
export const COMPONENT_FAMILIES:readonly ComponentFamily[]=Object.freeze([
  {name:'分页 · Pagination',keywords:['页码','分页器'],ids:['pagination-lab','animated-pagination']},
  {name:'手风琴 · Accordion',keywords:['折叠面板'],ids:['accordion-lab','bouncy-accordion']},
  {name:'通知 · Toast',keywords:['消息提示','吐司通知'],ids:['toast-lab','toast-stack']},
  {name:'取色器 · Color Picker',keywords:['颜色选择','调色器'],ids:['color-picker-lab','color-picker-pro','animated-color-selector']},
  {name:'工具提示 · Tooltip',keywords:['悬停提示'],ids:['tooltip-lab','animated-tooltip-people']},
  {name:'滑杆 · Slider',keywords:['滑块','数值滑杆'],ids:['slider-lab','elastic-range-slider','range-slider-wave','spring-detent-slider','visual-comparison-slider','compare-slider-lab']},
  {name:'对话框 · Dialog',keywords:['弹窗','模态框','modal'],ids:['modal-dialog-lab','alert-dialog-lab','morphing-modal','liquid-orb-thinking-dialog']},
  {name:'菜单 · Menu',keywords:['下拉菜单','弹出菜单'],ids:['menu-button-lab','dropdown-menu','context-menu','floating-action-menu']},
  {name:'日期选择 · Date Picker',keywords:['日期选择器','日期输入'],ids:['date-input-lab','calendar-picker','date-range-picker']},
  {name:'搜索 · Search',keywords:['搜索框','搜索建议'],ids:['search-suggest-lab','combobox-search','expandable-search']},
  {name:'数据表格 · Data Table',keywords:['数据网格','宽表','data grid'],ids:['data-table-sortable','sortable-table-lab','batch-selection-table','frozen-panes-lab']},
  {name:'树形结构 · Tree View',keywords:['层级导航','资源树','treegrid'],ids:['file-tree','hierarchy-resource-tree','cascade-tree-lab','treegrid-lab']},
  {name:'标签页 · Tabs',keywords:['选项卡','导航标签','tab navigation','tab'],ids:['tabs-lab','endfield-nav-tab']},
  {name:'文件上传 · File Upload',keywords:['文件选择','文件队列','file picker'],ids:['file-selection-queue','drop-upload-lab']},
  {name:'骨架屏 · Skeleton',keywords:['加载占位','skeleton loading'],ids:['skeleton-load-lab','skeleton-shimmer']},
  {name:'计数徽章 · Badge',keywords:['未读徽章','计数角标','notification badge'],ids:['count-badge-lab','notification-badge-pop']},
  {name:'进度反馈 · Progress',keywords:['进度指示','progress indicator'],ids:['progress-bar-lab','continuous-progress-panel','scroll-progress-indicator']},
  {name:'磁吸反馈 · Magnetic Hover',keywords:['磁吸交互','指针吸附','magnetic interaction'],ids:['magnetic-button','magnetic-hover-lab','magnetic-view-switcher','magnet-button-lab']},
  {name:'轮播浏览 · Carousel',keywords:['图版浏览','缩略图导航','image carousel'],ids:['carousel-lab','cylinder-carousel','preview-rail']},
  {name:'分步流程 · Stepper',keywords:['多步骤表单','步骤指示','wizard'],ids:['multi-step-form-lab','adaptive-stepper','wizard-lab']},
  {name:'命令面板 · Command Palette',keywords:['快捷启动器','动作搜索','command launcher'],ids:['command-palette','nexadesk-command-ui']}
  ,{name:'跑马灯 · Marquee',keywords:['无缝滚动','循环横滚','marquee'],ids:['marquee-lab','marquee-loop','logo-loop-lab']}
  ,{name:'计数 · Counter',keywords:['数字滚动','计数动画','count up'],ids:['animated-counter','count-up-lab','flip-counter-lab']}
  ,{name:'卡片效果 · Card Effects',keywords:['卡面效果','卡片悬停','card effect'],ids:['border-beam-card','spotlight-card','tilt-card','evervault-card-lab','neon-gradient-card-lab','tweet-card-lab','wobble-card-lab']}
  ,{name:'拖拽 · Drag and Drop',keywords:['拖拽排序','拖放','drag and drop'],ids:['kanban-drag-lab','sortable-drag-list','draggable-event-timeline']}
  ,{name:'头像组 · Avatar Group',keywords:['头像组','头像堆叠','avatar group'],ids:['avatar-group-lab','avatar-group-motion']}
].map(f=>Object.freeze({...f,keywords:Object.freeze(f.keywords),ids:Object.freeze(f.ids)})));
const byId=new Map<string,ComponentFamily>(COMPONENT_FAMILIES.flatMap(family=>family.ids.map(id=>[id,family])));
export function componentFamilyOf(asset:FamilyAssetRef|null|undefined):ComponentFamily|undefined{
  return asset&&!asset.privateSnapshot?byId.get(asset.id):undefined;
}
export function relatedComponentAssets<T extends FamilyAssetRef>(asset:FamilyAssetRef|null|undefined,assets:readonly T[]):T[]{
  const family=componentFamilyOf(asset);
  if(!family||!asset)return [];
  const available=new Map<string,T>(assets.filter(item=>!item.privateSnapshot).map(item=>[item.id,item]));
  return family.ids.filter(id=>id!==asset.id&&available.has(id))
  // Safe: the preceding filter keeps only ids present in `available`.
  .map(id=>available.get(id) as T);
}
