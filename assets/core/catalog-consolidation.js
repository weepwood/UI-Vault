// Explicit same-theme browse groups. Keep every asset ID, original preview and license.
// The primary is a directory representative, not an assertion of equivalent implementation.
export const THEME_GROUPS=Object.freeze([
  {name:'便当网格 · Bento Grid',primary:'atlas-bento',alternate:'atlas-frame-bento',difference:'Atlas 解释尺寸层级；Frame Lab 展示统一后台样板中的模块节奏。'},
  {name:'玻璃拟态 · Glassmorphism',primary:'atlas-glass',alternate:'atlas-frame-glass',difference:'Atlas 展示半透明浮层与品牌材质；Frame Lab 展示后台卡片的透明度和模糊。'},
  {name:'新粗野主义 · Neo Brutalism',primary:'atlas-brutal',alternate:'atlas-frame-brutal',difference:'Atlas 展示高对比品牌表达；Frame Lab 将硬边框和阴影缩小到业务后台。'}
].map(group=>Object.freeze(group)));
const byId=new Map(THEME_GROUPS.flatMap(group=>[[group.primary,group],[group.alternate,group]]));
export function consolidatedThemeOf(asset){
  return asset&&!asset.privateSnapshot?byId.get(asset.id):undefined;
}
export function relatedThemeAssets(asset,assets){
  const group=consolidatedThemeOf(asset);
  if(!group)return [];
  const id=asset.id===group.primary?group.alternate:group.primary;
  return assets.filter(item=>item.id===id&&!item.privateSnapshot);
}
export function compactThemeBrowse(items,{activeId,favorites=new Set()}={}){
  const present=new Set(items.filter(item=>!item.privateSnapshot).map(item=>item.id));
  const hidden=new Set(THEME_GROUPS.filter(group=>present.has(group.primary)&&present.has(group.alternate)&&
    activeId!==group.alternate&&!favorites.has(group.alternate)).map(group=>group.alternate));
  return hidden.size?items.filter(item=>item.privateSnapshot||!hidden.has(item.id)):items;
}
