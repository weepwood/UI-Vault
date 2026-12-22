import {componentFamilyOf} from './component-families.js';
// Explicitly reviewed same-theme browse groups. Keep original IDs, previews and licenses.
// The primary is a directory representative, not an assertion of equivalent implementation.
export interface ThemeGroup {name:string;primary:string;alternates:readonly string[];difference:string}
/** Minimal asset shape the consolidation helpers need; satisfied by `CatalogAsset`. */
export interface ThemeAssetRef {id:string;privateSnapshot?:boolean}
export interface CompactThemeBrowseOptions {activeId?:string|null;favorites?:Set<string>}
export const THEME_GROUPS:readonly ThemeGroup[]=Object.freeze([
  {name:'便当网格 · Bento Grid',primary:'atlas-bento',alternates:['atlas-frame-bento','website-style-bento-grid'],difference:'Atlas 解释尺寸层级；Frame Lab 展示统一后台样板；website_designs 提供非对称网格的网页案例与原始指南。'},
  {name:'玻璃拟态 · Glassmorphism',primary:'atlas-glass',alternates:['atlas-frame-glass','website-style-glassmorphism'],difference:'Atlas 展示半透明浮层；Frame Lab 展示后台卡片；website_designs 提供磨砂玻璃分层的网页案例与原始指南。'},
  {name:'新粗野主义 · Neo Brutalism',primary:'atlas-brutal',alternates:['atlas-frame-brutal'],difference:'Atlas 展示高对比品牌表达；Frame Lab 将硬边框和阴影缩小到业务后台。'},
  {name:'包豪斯 · Bauhaus',primary:'atlas-bauhaus',alternates:['website-style-bauhaus'],difference:'Atlas 提供几何与原色的界面样板；website_designs 提供形式服从功能的网页案例与原始指南。'},
  {name:'黏土拟态 · Claymorphism',primary:'atlas-clay',alternates:['website-style-claymorphism'],difference:'Atlas 聚焦圆润控件与阴影；website_designs 提供膨胀几何、立体表面的网页案例与原始指南。'},
  {name:'赛博朋克 · Cyberpunk',primary:'atlas-cyber',alternates:['website-style-cyberpunk'],difference:'Atlas 聚焦终端界面；website_designs 提供霓虹、都市氛围的网页案例与原始指南。'},
  {name:'暗黑学院 · Dark Academia',primary:'atlas-academia',alternates:['website-style-dark-academia'],difference:'Atlas 提供档案式界面；website_designs 提供暖暗色、古典教育意象的网页案例与原始指南。'},
  {name:'水墨留白 · Ink Wash',primary:'atlas-ink-wash',alternates:['website-style-ink-wash'],difference:'Atlas 聚焦墨阶与留白的界面；website_designs 提供单色水墨美学的网页案例与原始指南。'},
  {name:'奢华极简 · Luxury Minimalism',primary:'atlas-luxury',alternates:['website-style-luxury-minimalism'],difference:'Atlas 聚焦材质色与精确留白；website_designs 提供高端品牌、编辑排版的网页案例与原始指南。'},
  {name:'孟菲斯 · Memphis Design',primary:'atlas-memphis',alternates:['website-style-memphis-design'],difference:'Atlas 展示活泼控件；website_designs 提供大胆几何、波形与图案的网页案例与原始指南。'},
  {name:'新拟物柔光 · Neumorphism',primary:'atlas-neumorphism',alternates:['atlas-frame-soft','website-style-neumorphism'],difference:'Atlas 聚焦凸起和凹陷控件；Frame Lab 展示 Soft UI 后台；website_designs 提供双向阴影的网页案例与原始指南。'},
  {name:'蒸汽波 · Vaporwave',primary:'atlas-vaporwave',alternates:['website-style-vaporwave'],difference:'Atlas 聚焦复古数字界面；website_designs 提供粉青渐变、网络怀旧的网页案例与原始指南。'},
  {name:'日式侘寂 · Wabi-Sabi',primary:'atlas-zen',alternates:['website-style-wabi-sabi'],difference:'Atlas 提供克制的界面样板；website_designs 提供不完美、自然纹理的网页案例与原始指南。'},
  {name:'瑞士国际主义 · Swiss Style',primary:'atlas-swiss',alternates:['atlas-frame-swiss'],difference:'Atlas 聚焦网格与无衬线版式；Frame Lab 展示红色强调、排版驱动的后台。'}
  ,{name:'柔和渐变 · Soft Gradient',primary:'atlas-soft-gradient',alternates:['atlas-frame-gradient','website-style-soft-gradient'],difference:'Atlas 展示柔雾色带与半哑光面板；Frame Lab 展示暖色工作台；website_designs 解释大面积色场与网页用法。'}
  ,{name:'Y2K 复古未来 · Y2K Futurism',primary:'atlas-y2k',alternates:['website-style-y2k-futurism'],difference:'Atlas 用糖果色和铬金属做界面样板；website_designs 展示早期 CGI 材质及其文化背景。'}
  ,{name:'像素复古 · 8-bit',primary:'atlas-pixel',alternates:['website-style-8-bit'],difference:'Atlas 展示整数网格和游戏化状态；website_designs 解释有限色板、阶梯边缘与早期硬件约束。'}
  ,{name:'设计系统客户端 · Design-System Clients',primary:'atlas-client-linear',alternates:['atlas-client-ant','atlas-client-apple','atlas-client-atlassian','atlas-client-carbon','atlas-client-discord','atlas-client-figma','atlas-client-fluent','atlas-client-notion','atlas-client-polaris','atlas-client-primer','atlas-client-spotify','atlas-client-vscode'],difference:'同为「以某设计系统语言重绘的客户端界面」系列：成员换的是设计系统（Ant、Fluent、Carbon、Primer、Polaris 等），布局母题相近，浏览时收拢为一个入口，详情页可互相导航逐个查看。'}
].map(group=>Object.freeze({...group,alternates:Object.freeze(group.alternates)})));
const byId=new Map<string,ThemeGroup>(THEME_GROUPS.flatMap(group=>[group.primary,...group.alternates].map(id=>[id,group])));
export function consolidatedThemeOf(asset:ThemeAssetRef|null|undefined):ThemeGroup|undefined{
  return asset&&!asset.privateSnapshot?byId.get(asset.id):undefined;
}
export function relatedThemeAssets<T extends ThemeAssetRef>(asset:ThemeAssetRef|null|undefined,assets:readonly T[]):T[]{
  const group=consolidatedThemeOf(asset);
  if(!group||!asset)return [];
  const available=new Map<string,T>(assets.filter(item=>!item.privateSnapshot).map(item=>[item.id,item]));
  return [group.primary,...group.alternates].filter(id=>id!==asset.id&&available.has(id))
  // Safe: the preceding filter keeps only ids present in `available`.
  .map(id=>available.get(id) as T);
}
export function compactThemeBrowse<T extends ThemeAssetRef>(items:T[],options?:CompactThemeBrowseOptions){
  return directoryRows(items,directoryGroups(items,false),options);
}

// 仅使用人工登记关系。先按当前分类取交集，保证不同分类的实现不会被带入列表。
export interface DirectoryHeading<T>{id:string;section:string;name:string;count:number;others:T[]}
export function directoryGroups<T extends ThemeAssetRef>(items:T[],includeFamilies=true){
  const buckets=new Map<{name:string;primary?:string;section?:string},T[]>();
  for(const item of items){
    const group=consolidatedThemeOf(item)||(includeFamilies&&componentFamilyOf(item));
    if(!group)continue;
    if(!buckets.has(group))buckets.set(group,[]);
    buckets.get(group)!.push(item);
  }
  const heads=new Map<string,DirectoryHeading<T>>(),parents=new Map<string,string>();
  for(const [group,members] of buckets){
    if(members.length<2)continue;
    const head=group.primary?members.find(item=>item.id===group.primary):members[0];
    if(!head)continue;
    const others=members.filter(item=>item!==head);
    heads.set(head.id,{id:head.id,section:group.section||'视觉主题',name:group.name.split(' · ')[0]??group.name,count:members.length,others});
    for(const item of others)parents.set(item.id,head.id);
  }
  return {heads,parents};
}

export function directoryRows<T extends ThemeAssetRef>(items:T[],{heads,parents}:ReturnType<typeof directoryGroups<T>>,{activeId,favorites=new Set(),expanded=new Set()}:CompactThemeBrowseOptions & {expanded?:Set<string>}={}){
  if(!heads.size)return items;
  const rows=[];
  for(const item of items){
    if(parents.has(item.id))continue;
    rows.push(item);
    const group=heads.get(item.id);
    if(group)for(const other of group.others){
      if(expanded.has(item.id)||other.id===activeId||favorites.has(other.id))rows.push(other);
    }
  }
  return rows;
}
