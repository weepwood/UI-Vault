import type {CatalogAsset} from './catalog-types.js';

// Reviewed behavior, not visual style or a claim of production certification.
// One asset may demonstrate several mechanisms. No inferred/blanket tags.
export interface InteractionMechanism {name:string;keywords:readonly string[];ids:readonly string[]}
export const INTERACTION_MECHANISMS:readonly InteractionMechanism[]=Object.freeze([
  // “展开搜索框”也属于搜索家族，但没有候选列表，不能让它命中自动补全。
  {name:'自动补全 · Autocomplete',keywords:['输入建议','自动完成','autosuggest','auto complete'],ids:['search-suggest-lab','combobox-search']},
  {name:'自由输入 · Free Text',keywords:['自由搜索','自由提交','任意词','freeform search'],ids:['search-suggest-lab']},
  {name:'限定单选 · Restricted Selection',keywords:['限定选项','封闭单选','必须选中'],ids:['combobox-search']},
  {name:'过期响应丢弃 · Latest Request Wins',keywords:['乱序响应','请求竞态','旧请求失效'],ids:['search-suggest-lab']},
  {name:'混排测量 · Text Measurement',keywords:['混排换行','中英文混排','行数估算','实际行数','换行测量','line wrapping','pretext'],ids:['fluid-type-ruler']},
  {name:'文件预检 · File Preflight',keywords:['文件校验','本机预检','重复文件'],ids:['file-selection-queue']},
  {name:'部分接收 · Selective Receive',keywords:['文件接收','选择性接收','接收部分文件','拒绝接收','发送方撤回','selective acceptance','localsend'],ids:['file-selection-queue','job-recovery-panel']},
  {name:'图片编码 · Image Encoding',keywords:['图片压缩','压缩质量','画质对比','实际字节','过期编码','image compression','squoosh'],ids:['compare-slider-lab','screenshot-beautify-lab']},
  {name:'可中断动画 · Interruptible Animation',keywords:['动画反转','动画中断','animation interruption'],ids:['spring-bounce-lab','flip-grid-lab','morphing-modal','shared-element-motion','elastic-range-slider','spring-detent-slider','theme-toggle-motion','count-up-lab','amount-transition-lab']},
  {name:'金额格式化 · Currency Formatting',keywords:['金额变化','多币种','连续改价','本地化货币','逐位滚动','localized currency','rolling digits','amount transition','numberflow'],ids:['amount-transition-lab']},
  {name:'成组排序 · Batch Reorder',keywords:['多选拖动','成组拖动','多选排序','批量排序','不连续多选','group drag','multi-select drag','multi-drag'],ids:['batch-reorder-lab']},
  {name:'执行前确认 · Human Approval',keywords:['工具调用','人工确认','执行确认','执行记录','AI 审批','智能体','agent approval','agent log','tool call'],ids:['agent-approval-lab']},
  {name:'破坏性操作确认 · Destructive Confirmation',keywords:['删除确认','警告对话框','alert dialog'],ids:['alert-dialog-lab']},
  {name:'入场计数 · Count On View',keywords:['进入视口','入场一次','首次可见'],ids:['animated-counter']},
  {name:'逐位翻牌 · Split Flap',keywords:['进位翻牌','进位与借位','逐位翻转','翻牌排队','split flap counter','carry and borrow'],ids:['flip-counter-lab']},
  {name:'预览与提交 · Preview and Commit',keywords:['松手提交','拖动预览','精确输入'],ids:['color-picker-pro']},
  {name:'失败恢复 · Error Recovery',keywords:['失败重试','失败恢复','retry'],ids:['alert-dialog-lab','contextual-empty-states','job-recovery-panel','agent-approval-lab']},
  {name:'选择性重试 · Selective Retry',keywords:['部分失败','仅重试失败项','失败记录'],ids:['job-recovery-panel','agent-approval-lab']},
  {name:'情景空态 · Empty State',keywords:['空状态','清除筛选','无匹配','无权限'],ids:['contextual-empty-states']},
  {name:'速度连续性 · Velocity Continuity',keywords:['速度保持','连续重定向'],ids:['spring-bounce-lab','spring-detent-slider']},
  {name:'滚动锚定 · Scroll Anchoring',keywords:['阅读位置保持','滚动位置恢复'],ids:['virtual-scroll-lab','message-motion-lab']},
  {name:'指针捕获 · Pointer Capture',keywords:['手势取消','拖拽取消','gesture cancellation'],ids:['sortable-drag-list','slider-lab','kanban-drag-lab','undo-history-lab','elastic-range-slider','spring-detent-slider','inertia-throw-lab','scroll-snap-lab']},
  {name:'焦点恢复 · Focus Restoration',keywords:['焦点返回','焦点保持'],ids:['modal-dialog-lab','alert-dialog-lab','treegrid-lab','sortable-drag-list','batch-reorder-lab','inline-edit-lab','morphing-modal','notification-center-lab']},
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
const byId=new Map<string,InteractionMechanism[]>();
for(const mechanism of INTERACTION_MECHANISMS){
  for(const id of mechanism.ids){
    const entries=byId.get(id)||[];
    entries.push(mechanism);
    byId.set(id,entries);
  }
}
export function interactionMechanismsOf(asset:Pick<CatalogAsset,'id'|'privateSnapshot'>|null|undefined):InteractionMechanism[]{
  return asset&&!asset.privateSnapshot?[...(byId.get(asset.id)??[])]:[];
}
