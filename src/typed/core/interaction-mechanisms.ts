import type {CatalogAsset} from './catalog-types.js';

// Reviewed behavior, not visual style or a claim of production certification.
// One asset may demonstrate several mechanisms. No inferred/blanket tags.
export interface InteractionMechanism {name:string;keywords:readonly string[];ids:readonly string[]}
export const INTERACTION_MECHANISMS:readonly InteractionMechanism[]=Object.freeze([
  {name:'可中断动画 · Interruptible Animation',keywords:['动画反转','动画中断','animation interruption'],ids:['spring-bounce-lab','flip-grid-lab','morphing-modal','shared-element-motion','elastic-range-slider','spring-detent-slider','theme-toggle-motion']},
  {name:'速度连续性 · Velocity Continuity',keywords:['速度保持','连续重定向'],ids:['spring-bounce-lab','spring-detent-slider']},
  {name:'滚动锚定 · Scroll Anchoring',keywords:['阅读位置保持','滚动位置恢复'],ids:['virtual-scroll-lab','message-motion-lab']},
  {name:'指针捕获 · Pointer Capture',keywords:['手势取消','拖拽取消','gesture cancellation'],ids:['sortable-drag-list','slider-lab','kanban-drag-lab','undo-history-lab','elastic-range-slider','spring-detent-slider','inertia-throw-lab','scroll-snap-lab']},
  {name:'焦点恢复 · Focus Restoration',keywords:['焦点返回','焦点保持'],ids:['modal-dialog-lab','treegrid-lab','sortable-drag-list','inline-edit-lab','morphing-modal','notification-center-lab']},
  {name:'稳定排序 · Stable Sort',keywords:['多列排序','排序优先级'],ids:['sortable-table-lab']},
  {name:'草稿恢复 · Draft Recovery',keywords:['草稿持久化','表单恢复'],ids:['multi-step-form-lab']},
  {name:'历史分支 · Branching History',keywords:['撤销重做','历史树','undo redo'],ids:['undo-history-lab']},
  {name:'落点吸附 · Snap Points',keywords:['吸附容差','detent'],ids:['elastic-range-slider','spring-detent-slider','scroll-snap-lab']},
  {name:'滚动吸附 · Scroll Snap',keywords:['滚动停靠','滚动落点'],ids:['scroll-snap-lab']},
  {name:'边缘渐隐 · Edge Fade',keywords:['滚动遮罩','边缘淡出'],ids:['preview-rail','endfield-nav-tab']},
  {name:'惯性衰减 · Inertia Decay',keywords:['指数摩擦','惯性滑行'],ids:['inertia-throw-lab','scroll-snap-lab']},
  {name:'状态优先 · State First',keywords:['动画取消不回滚已提交数据','state before animation'],ids:['message-motion-lab','data-table-sortable']},
  {name:'队列调度 · Queue Scheduling',keywords:['并发限制','全局暂停'],ids:['drop-upload-lab']},
  {name:'手势方向锁定 · Gesture Axis Lock',keywords:['方向消歧','手势轴锁定'],ids:['message-motion-lab']}
].map(m=>Object.freeze({...m,keywords:Object.freeze(m.keywords),ids:Object.freeze(m.ids)})));
const byId=new Map();
for(const mechanism of INTERACTION_MECHANISMS){
const byId=new Map<string,InteractionMechanism[]>();
  for(const id of mechanism.ids){
    const entries=byId.get(id)||[];
    entries.push(mechanism);
    byId.set(id,entries);
  }
}
export function interactionMechanismsOf(asset:Pick<CatalogAsset,'id'|'privateSnapshot'>|null|undefined):InteractionMechanism[]{
  return asset&&!asset.privateSnapshot?[...(byId.get(asset.id)??[])]:[];
}
