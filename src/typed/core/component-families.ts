// Explicitly reviewed relationships between existing public implementations.
// A family is a discovery hint, not a claim of identical behavior or maturity.
export interface ComponentFamily {section:string;name:string;keywords:readonly string[];ids:readonly string[]}
/** Minimal asset shape the family helpers need; satisfied by `CatalogAsset`. */
export interface FamilyAssetRef {id:string;privateSnapshot?:boolean}
const section=(label:string,entries:Omit<ComponentFamily,"section">[])=>entries.map(entry=>({...entry,section:label}));
export const COMPONENT_FAMILIES=Object.freeze([
  ...section('导航与查找',[
    {name:'分页 · Pagination',keywords:['页码','分页器'],ids:['pagination-lab','animated-pagination']},
    {name:'菜单 · Menu',keywords:['下拉菜单','弹出菜单'],ids:['menu-button-lab','dropdown-menu','context-menu','floating-action-menu']},
    {name:'搜索 · Search',keywords:['搜索框','搜索建议'],ids:['search-suggest-lab','combobox-search','expandable-search']},
    {name:'树形结构 · Tree View',keywords:['层级导航','资源树','treegrid'],ids:['file-tree','hierarchy-resource-tree','cascade-tree-lab','treegrid-lab']},
    {name:'标签页 · Tabs',keywords:['选项卡','导航标签','tab navigation','tab'],ids:['tabs-lab','endfield-nav-tab']},
    {name:'命令面板 · Command Palette',keywords:['快捷启动器','动作搜索','command launcher'],ids:['command-palette','nexadesk-command-ui']},
    {name:'放大坞 · Dock',keywords:['图标坞','导航坞'],ids:['dock-magnifier','dock-magnify-lab']},
    {name:'面包屑 · Breadcrumb',keywords:['路径导航','层级路径'],ids:['breadcrumb-lab','animated-breadcrumb']}
  ]),
  ...section('数据与内容',[
    {name:'手风琴 · Accordion',keywords:['折叠面板'],ids:['accordion-lab','bouncy-accordion']},
    {name:'数据表格 · Data Table',keywords:['数据网格','宽表','data grid'],ids:['data-table-sortable','sortable-table-lab','batch-selection-table','frozen-panes-lab']},
    {name:'轮播浏览 · Carousel',keywords:['图版浏览','缩略图导航','image carousel'],ids:['carousel-lab','cylinder-carousel','preview-rail']},
    {name:'头像组 · Avatar Group',keywords:['头像组','头像堆叠','avatar group'],ids:['avatar-group-lab','avatar-group-motion']},
    {name:'日程视图 · Calendar View',keywords:['日历视图','日程布局'],ids:['month-calendar-lab','week-schedule-lab']},
    {name:'冲突解决 · Conflict Resolution',keywords:['冲突处理','差异合并'],ids:['draft-save-conflict','merge-conflict-lab']}
  ]),
  ...section('弹层与反馈',[
    {name:'通知 · Toast',keywords:['消息提示','吐司通知'],ids:['toast-lab','toast-stack']},
    {name:'工具提示 · Tooltip',keywords:['悬停提示'],ids:['tooltip-lab','animated-tooltip-people']},
    {name:'对话框 · Dialog',keywords:['弹窗','模态框','modal'],ids:['modal-dialog-lab','alert-dialog-lab','morphing-modal','liquid-orb-thinking-dialog']},
    {name:'骨架屏 · Skeleton',keywords:['加载占位','skeleton loading'],ids:['skeleton-load-lab','skeleton-shimmer']},
    {name:'计数徽章 · Badge',keywords:['未读徽章','计数角标','notification badge'],ids:['count-badge-lab','notification-badge-pop']},
    {name:'进度反馈 · Progress',keywords:['进度指示','progress indicator'],ids:['progress-bar-lab','continuous-progress-panel','scroll-progress-indicator']},
    {name:'任务执行与恢复 · Task Recovery',keywords:['任务进度','部分失败','失败重试'],ids:['job-recovery-panel','agent-approval-lab']},
    {name:'浮层定位 · Popover',keywords:['锚点浮层','弹出面板'],ids:['anchored-overlays','popover-lab','floating-panel-lab']},
    {name:'悬停预览 · Hover Preview',keywords:['悬浮预览','预览浮层'],ids:['hover-preview-list-lab','hover-card-lab','link-preview-lab']},
    {name:'抽屉面板 · Drawer',keywords:['滑出面板','抽屉交互'],ids:['bottom-sheet','spring-drawer-lab']},
    {name:'长按操作 · Long Press',keywords:['按住确认','长按反馈'],ids:['press-charge-lab','hold-to-confirm-button']}
  ]),
  ...section('表单与输入',[
    {name:'取色器 · Color Picker',keywords:['颜色选择','调色器'],ids:['color-picker-lab','color-picker-pro','animated-color-selector']},
    {name:'滑杆 · Slider',keywords:['滑块','数值滑杆'],ids:['slider-lab','elastic-range-slider','range-slider-wave','spring-detent-slider','visual-comparison-slider','compare-slider-lab']},
    {name:'日期选择 · Date Picker',keywords:['日期选择器','日期输入'],ids:['date-input-lab','calendar-picker','date-range-picker']},
    {name:'文件上传 · File Upload',keywords:['文件选择','文件队列','file picker'],ids:['file-selection-queue','drop-upload-lab']},
    {name:'分步流程 · Stepper',keywords:['多步骤表单','步骤指示','wizard'],ids:['multi-step-form-lab','adaptive-stepper','wizard-lab']},
    {name:'验证码输入 · OTP Input',keywords:['分格输入','一次性验证码'],ids:['otp-input','otp-input-lab']},
    {name:'标签输入 · Tag Input',keywords:['多值输入','标签选择'],ids:['multi-select-tags','tag-input-lab']},
    {name:'星级评分 · Star Rating',keywords:['打分控件','星级选择'],ids:['rating-lab','rating-stars-motion']},
    {name:'座位选择 · Seat Map',keywords:['选座','座位图'],ids:['flight-seat-map','seat-map-lab']},
    {name:'手绘输入 · Freehand Drawing',keywords:['自由绘制','笔迹输入'],ids:['whiteboard-freehand-lab','signature-pad-lab']}
  ]),
  ...section('动效与手势',[
    {name:'磁吸反馈 · Magnetic Hover',keywords:['磁吸交互','指针吸附','magnetic interaction'],ids:['magnetic-button','magnetic-hover-lab','magnetic-view-switcher','magnet-button-lab']},
    {name:'卡片效果 · Card Effects',keywords:['卡面效果','卡片悬停','card effect'],ids:['border-beam-card','spotlight-card','tilt-card','evervault-card-lab','neon-gradient-card-lab','tweet-card-lab','wobble-card-lab']},
    {name:'拖拽 · Drag and Drop',keywords:['拖拽排序','拖放','drag and drop'],ids:['kanban-drag-lab','sortable-drag-list','batch-reorder-lab','draggable-event-timeline']},
    {name:'粒子反馈 · Particle Burst',keywords:['点击粒子','粒子发射'],ids:['click-spark-lab','particle-burst-lab','like-particle-button','confetti-lab']},
    {name:'指针轨迹 · Pointer Trail',keywords:['鼠标轨迹','指针拖尾'],ids:['image-trail-lab','pixel-trail-lab','splash-cursor-lab','ribbons-lab']}
  ]),
  ...section('布局与滚动',[
    {name:'跑马灯 · Marquee',keywords:['无缝滚动','循环横滚','marquee'],ids:['marquee-lab','marquee-loop','logo-loop-lab','scroll-velocity-marquee','scroll-velocity-lab']},
    {name:'滚动视差 · Parallax',keywords:['视差效果','分层视差'],ids:['parallax-gallery-lab','parallax-lab']},
    {name:'滚动叙事 · Scrollytelling',keywords:['滚动编排','滚动布局'],ids:['pinned-horizontal-scroll-lab','sticky-card-stack-lab','sticky-scrollytelling-lab']},
    {name:'滚动显现 · Scroll Reveal',keywords:['滚动渐显','滚动揭示'],ids:['scroll-reveal-lab','word-reveal-lab','scroll-text-reveal']},
    {name:'吸附布局 · Sticky Layout',keywords:['粘性布局','固定布局'],ids:['sticky-sidebar-lab','sticky-footer-lab']},
    {name:'工作台布局 · Workspace Layout',keywords:['工作区布局','工作台外壳'],ids:['editor-shell','desktop-shell-lab','warm-workbench','studio-project-workbench','gr8r-task-workbench']},
    {name:'卡片排布 · Card Layout',keywords:['卡片布局','网格排版'],ids:['masonry-lab','equal-height-lab','magic-bento-lab','bento-grid-layout']}
  ]),
  ...section('文字与数字',[
    {name:'计数 · Counter',keywords:['数字滚动','计数动画','count up'],ids:['animated-counter','count-up-lab','flip-counter-lab','amount-transition-lab']},
    {name:'圆形文字 · Circular Text',keywords:['环形文字','圆环文字'],ids:['circular-text','circular-text-lab']},
    {name:'文字入场 · Text Reveal',keywords:['文字揭示','逐字显示'],ids:['split-text-reveal','split-text-lab','text-generate-effect','typing-text','typewriter-lab']},
    {name:'文字解码 · Text Scramble',keywords:['乱码文字','字符解密'],ids:['scramble-text-lab','decrypted-text']},
    {name:'动态标题 · Rotating Headline',keywords:['标语轮换','标题轮播'],ids:['split-flap-display','word-rotate-lab']}
  ]),
  ...section('背景与材质',[
    {name:'网格背景 · Grid Background',keywords:['网格特效','点阵背景'],ids:['dither-background','flickering-grid-lab','interactive-grid-lab','retro-grid-lab']},
    {name:'粒子背景 · Particle Background',keywords:['星空背景','粒子特效'],ids:['meteors-background','sparkles-lab','vortex-lab']},
    {name:'光影背景 · Light Background',keywords:['流动背景','光效背景'],ids:['aurora-field','luminous-flow-field','heatwave-background','background-beams']},
    {name:'材质效果 · Surface Material',keywords:['材质实验','表面质感'],ids:['directional-material-swatch','refractive-glass-panel','noise-overlay-lab']},
    {name:'边框动效 · Animated Border',keywords:['动态描边','发光边框'],ids:['electric-border-lab','star-border-lab']}
  ])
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

interface RelatedAssetRef extends FamilyAssetRef {type:string;source?:string;privateLive?:boolean}
const RELATED_LIMIT=8;

// 同一个任务的两个环节可以互相跳转，仍分别保留各自的组件家族和目录位置。
const companions=new Map<string,string>();
for(const [left,right] of [
  ['file-selection-queue','job-recovery-panel'],
  ['compare-slider-lab','screenshot-beautify-lab'],
  ['design-vocabulary','design-resource-library'],
  ['mirror-inftab','mirror-inftab-app']
] as const){
  companions.set(left,right);
  companions.set(right,left);
}
export function companionIdOf(asset:RelatedAssetRef):string|undefined{
  return asset.privateSnapshot||asset.privateLive?undefined:companions.get(asset.id);
}

// 外部资料与本地练习只按可对照的交互配对。它们不一定有相同的实现、来源或授权。
const referenceExamples=new Map<string,readonly string[]>([
  ['60fps-design',['spring-bounce-lab','shared-element-motion']],
  ['aceternity-ui',['spotlight-card','background-beams']],
  ['aesthetic-frontend-skills',['design-vocabulary','design-recipe-lab']],
  ['animata',['magic-bento-lab','flip-counter-lab']],
  ['ant-transfer',['transfer-picker','hierarchy-resource-tree']],
  ['argus-ui',['adjustable-property-inspector','split-pane-lab']],
  ['beui',['swipe-actions-list','shared-layout-background']],
  ['blender-ui-demo',['editor-shell','studio-project-workbench']],
  ['calendarcn',['week-schedule-lab','calendar-picker']],
  ['classic-98-css',['atlas-frame-retro','form-controls']],
  ['codrops',['image-trail-lab','parallax-gallery-lab']],
  ['component-gallery',['workbench-components','interaction-examples']],
  ['cult-ui',['dynamic-island','editor-selection-motion']],
  ['d3-sankey',['flow-allocation','flow-graph-lab']],
  ['daisyui',['theme-studio-page','form-controls']],
  ['eui-neo-demo',['form-controls','advanced-setting-disclosure']],
  ['floating-ui',['anchored-overlays','popover-lab']],
  ['full-calendar-shadcn',['week-schedule-lab','month-calendar-lab']],
  ['gpui-kit-demo',['command-palette','theme-studio-page']],
  ['graphboard-workspace',['gr8r-task-workbench','kanban-drag-lab']],
  ['hyperui',['pricing-page-section','mega-footer-section']],
  ['ibm-plex',['fluid-type-ruler','editorial-composition-study']],
  ['infinite-mosaic-gallery',['masonry-lab','infinite-menu-lab']],
  ['inspira-ui',['aurora-field','word-reveal-lab']],
  ['magic-ui',['border-beam-card','animated-list-feed']],
  ['mobbin',['bottom-sheet','swipe-actions-list']],
  ['motion-primitives',['animated-alert-banner','morphing-modal']],
  ['mrr-admin',['dashboard-overview-page','data-table-sortable']],
  ['nexadesk-command-ui',['command-palette','desktop-shell-lab']],
  ['observable-plot',['chart-brush-lab','contrast-proof']],
  ['open-props',['theme-studio-page','ui-foundation-kit']],
  ['orbitflow-saas-ui',['dashboard-overview-page','form-error-summary']],
  ['primer-primitives',['ui-foundation-kit','theme-studio-page']],
  ['r2-poster-wall',['masonry-lab','image-viewer-lightbox']],
  ['radix-colors',['contrast-proof','color-picker-pro']],
  ['react-aria',['color-picker-pro','form-error-summary']],
  ['react-bits',['scramble-text-lab','dock-magnify-lab']],
  ['rough-js',['whiteboard-freehand-lab','signature-pad-lab']],
  ['shadcn-ui',['command-palette','modal-dialog-lab']],
  ['tabler-icons',['workbench-components','isometric-icon-lab']],
  ['tauri-desktop-kit',['desktop-shell-lab','studio-project-workbench']],
  ['uiverse',['loaders-collection','switch-group-lab']],
]);
export function referenceExampleIds(asset:RelatedAssetRef):readonly string[]{
  return asset.source==='external'&&!asset.privateSnapshot&&!asset.privateLive?referenceExamples.get(asset.id)??[]:[];
}

// 预览优先展示配套案例，再列同家族实现，按目录顺序用同分类补足。弹窗只列家族。
export function relatedNavigationAssets<T extends RelatedAssetRef>(asset:RelatedAssetRef|null|undefined,assets:readonly T[]):T[]{
  if(!asset||asset.privateSnapshot||asset.privateLive)return [];
  const exampleIds=referenceExampleIds(asset);
  if(exampleIds.length){
    const examples:T[]=[];
    for(const id of exampleIds){
      const match=assets.find(item=>item.id===id&&item.source==='local'&&!item.privateSnapshot&&!item.privateLive);
      if(match)examples.push(match);
    }
    if(examples.length)return examples;
  }
  const companionId=companionIdOf(asset);
  const companion=companionId&&assets.find(item=>item.id===companionId&&item.type===asset.type&&!item.privateSnapshot&&!item.privateLive);
  const related=relatedComponentAssets(asset,assets).filter(item=>!item.privateLive&&item.id!==companionId);
  if(companion)related.unshift(companion);
  if(related.length>RELATED_LIMIT)related.length=RELATED_LIMIT;
  const seen=new Set([asset.id,...related.map(item=>item.id)]);
  const start=assets.findIndex(item=>item.id===asset.id)+1;
  for(let i=0;i<assets.length&&related.length<RELATED_LIMIT;i++){
    const item=assets[(start+i)%assets.length]!;
    if(item.type!==asset.type||item.privateSnapshot||item.privateLive||seen.has(item.id))continue;
    seen.add(item.id);
    related.push(item);
  }
  return related;
}
