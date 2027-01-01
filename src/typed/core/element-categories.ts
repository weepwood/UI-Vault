import type {CatalogAsset} from './catalog-types.js';
import {componentFamilyOf} from './component-families.js';
import type {IconName} from './icons.js';

// 发现入口与 Catalog 的资产类型分开。ID 同时用于 category 链接和收藏搜索。
export const ELEMENT_CATEGORIES=[
  {id:'button',label:'按钮',icon:'component'},
  {id:'input',label:'输入与表单',icon:'file-text'},
  {id:'selection',label:'选择与开关',icon:'sliders-horizontal'},
  {id:'search',label:'搜索',icon:'search'},
  {id:'navigation',label:'导航与菜单',icon:'menu'},
  {id:'feedback',label:'弹层与反馈',icon:'panel-right'},
  {id:'cards',label:'卡片与列表',icon:'layers'},
  {id:'data',label:'表格与数据',icon:'chart-no-axes-column'},
  {id:'pages',label:'布局与页面',icon:'panels-top-left'},
  {id:'text',label:'文字与数字',icon:'book-open'},
  {id:'motion',label:'背景与动效',icon:'zap'},
  {id:'inspiration',label:'设计风格与整页参考',icon:'palette'}
] as const satisfies readonly {id:string;label:string;icon:IconName}[];

export type ElementCategory=typeof ELEMENT_CATEGORIES[number]['id'];
const elementIds=new Set<string>(ELEMENT_CATEGORIES.map(item=>item.id));
export function isElementCategory(id:string):id is ElementCategory{return elementIds.has(id);}

type ElementAsset=Pick<CatalogAsset,'id'|'type'|'title'|'subtitle'|'tags'|'privateSnapshot'>;
function familyCategory(asset:ElementAsset):ElementCategory|undefined{
  const family=componentFamilyOf(asset);
  if(!family)return;
  const [name='']=family.name.split(' · ');
  switch(family.section){
    case '导航与查找':return ['搜索','命令面板'].includes(name)?'search':'navigation';
    case '弹层与反馈':return 'feedback';
    case '表单与输入':return ['取色器','滑杆','日期选择','星级评分','座位选择'].includes(name)?'selection':'input';
    case '数据与内容':
      if(name==='冲突解决')return 'feedback';
      return ['数据表格','日程视图'].includes(name)?'data':'cards';
    case '文字与数字':return 'text';
    case '背景与材质':return 'motion';
    case '布局与滚动':
      if(name==='滚动显现')return /文字|逐词|单词|text|word/.test(asset.title+' '+asset.id)?'text':'motion';
      return ['跑马灯','滚动视差'].includes(name)?'motion':'pages';
    case '动效与手势':
      if(name==='卡片效果')return 'cards';
      if(name==='拖拽')return asset.id.includes('timeline')?'data':'cards';
      if(name==='磁吸反馈'&&asset.id.includes('switcher'))return 'selection';
      return 'motion';
  }
}

// 只使用首屏索引字段。先识别主控件，再看家族和主题，避免副标题中提到的附属操作抢占分类。
export function elementCategoryOf(asset:ElementAsset):ElementCategory{
  const {id,type,tags=[]}=asset;
  const subject=asset.title?.split(' · ')[0]?.trim()||'';
  if(type==='style'||type==='design-style'||type==='resource')return 'inspiration';
  if((type==='component'||type==='effect')&&
    (/按钮$|\bbutton$/i.test(subject)||/(?:^|-)button(?:-lab)?$/.test(id)))return 'button';
  const family=familyCategory(asset);
  if(family)return family;
  if(type==='reference'){
    if(/穿梭框/.test(subject))return 'selection';
    if(/空态/.test(subject))return 'feedback';
    if(/提交前复核/.test(subject))return 'input';
    return 'inspiration';
  }
  if(/搜索|检索|命令面板|组合筛选|筛选条件/.test(subject))return 'search';
  if(/菜单|导航|侧边栏|面包屑|分页|标签页/.test(subject))return 'navigation';
  if(type==='layout'||tags.includes('布局')||/分栏|工作台|滚动区域|画布|脚手架|主题定制台|构图标本|属性检查器/.test(subject))return 'pages';
  if(/弹窗|对话框|通知|警告|提示|加载|任务进度|下拉刷新|引导巡演|剪贴板|图片查看器|浮动工具栏|撤销历史/.test(subject)
    ||/\bDialog\b/i.test(asset.subtitle||''))return 'feedback';
  if(/选择|选组|开关|滑杆|滑块|组合框|列表框|切换|时间范围|选区/.test(subject))return 'selection';
  if(/输入|表单|步进器|内联编辑|多光标|提及补全|富文本|设置渐进展开|图片裁剪/.test(subject))return 'input';
  if(/表格|透视表|图表|流程图|矩阵|甘特图|地图|时间轴|时间线|计量表|排期|字段映射|差异对比/.test(subject)||tags.includes('数据可视化'))return 'data';
  if(/卡片|列表|信息流|邮件线程|播放队列|书架|图片墙|Logo 墙/.test(subject))return 'cards';
  if(/文字|字号|字带|计时器|排版/.test(subject)||/(?:^|-)(?:text|true-focus)-/.test(id))return 'text';
  if(type==='effect'||/独立材质实验/.test(asset.subtitle||'')||/背景|淡入|揭示|光轨|放大镜|轨道环绕|共享元素|进退场|材质实验|协作文档光标/.test(subject))return 'motion';
  // 无家族、标题未说明用途的组件，只接受完整的控件标签。
  if(type==='component'){
    if(tags.includes('按钮'))return 'button';
    if(tags.includes('输入框')||tags.includes('表单'))return 'input';
    if(tags.includes('选择器')||tags.includes('开关'))return 'selection';
    if(tags.includes('搜索'))return 'search';
    if(tags.includes('导航')||tags.includes('菜单'))return 'navigation';
    if(tags.includes('弹窗')||tags.includes('通知'))return 'feedback';
    if(tags.includes('卡片')||tags.includes('列表'))return 'cards';
    if(tags.includes('表格'))return 'data';
  }
  return 'inspiration';
}

export function matchesCategory(asset:ElementAsset,category:string):boolean{
  return isElementCategory(category)?elementCategoryOf(asset)===category:asset.type===category;
}

export function elementCounts(assets:readonly ElementAsset[]):ReadonlyMap<string,number>{
  const counts=new Map<ElementCategory,number>();
  for(const asset of assets){
    const id=elementCategoryOf(asset);
    counts.set(id,(counts.get(id)??0)+1);
  }
  return counts;
}
