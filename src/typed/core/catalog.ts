import {canExportMotion,motionGroupFor} from './motion-playground.js';
import {parameterSchemaFor} from './demo-parameters.js';
import {COMPONENT_FAMILIES,componentFamilyOf} from './component-families.js';
import {INTERACTION_MECHANISMS,interactionMechanismsOf} from './interaction-mechanisms.js';
import {isStyleTag,styleTagsOf} from './style-taxonomy.js';
import {getAssetCapabilities} from './project-delivery.js';
import type {CatalogAsset,CatalogLabels} from './catalog-types.js';
import {pinyinMatch} from './search-pinyin.js';
import type {PinyinIndex} from './search-pinyin.js';
// 搜索只使用资产目录中可核实的元数据，不从 iframe 或第三方页面读取内容。
const FIELD_WEIGHTS=Object.freeze({
  title:120,id:100,project:65,tags:82,technologies:72,subtitle:43,
  family:75,mechanism:74,category:30,description:20,notes:13,source:7
});
// 非对称规则及有特定优先顺序的多义词逐向登记。
function searchAliases():Readonly<Record<string,readonly string[]>>{
  const aliases:Record<string,readonly string[]>={
    "毛玻璃":["frosted","mica","acrylic"],
    "frosted":["毛玻璃"],
    "粗野主义":["粗野","brutalism","brutalist","neubrutalism"],
    "玻璃拟态":["glassmorphism","玻璃材质"],
    "glassmorphism":["玻璃材质","玻璃拟态"],
    "液态玻璃":["liquid glass","液态玻璃"],
    "liquid glass":["液态玻璃"],
    "排版":["typography","版式"],
    "typography":["排版","版式"],
    "版式":["typography","排版"],
    "像素风":["pc 98"],
    "pc 98":["pc 98 像素风"]
  };
  // 每个英文别名只反查其对应的中文词，同组英文词之间不相互扩展。
  const pairs={
    "玻璃":"glass",
    "液态":"liquid",
    "动效":["motion","animation"],
    "组件":"component",
    "布局":"layout",
    "镜像":"mirror",
    "桌面":"desktop",
    "极简":["minimalism","minimal","minimalist"],
    "粗野":["brutalism","brutalist","neubrutalism"],
    "赛博朋克":"cyberpunk",
    "像素":"pixel",
    "设计系统":"design system",
    "命令面板":"command palette",
    "暗色":["dark mode","dark theme"],
    "浅色":["light mode","light theme"],
    "数据可视化":"data visualization",
    "背景特效":"background effects",
    "落地页":"landing page",
    "导航":"navigation",
    "编辑器":"editor",
    "复古":["retro","vintage"],
    "霓虹":"neon",
    "渐变":"gradient",
    "包豪斯":"bauhaus",
    "便当网格":"bento grid",
    "装饰艺术":"art deco",
    "新艺术":"art nouveau",
    "亲生物设计":"biophilic design",
    "生物形态":"biomorphic",
    "三维沉浸":"3d immersive",
    "蓝图设计":"blueprint technical",
    "酸性设计":"acid design",
    "非洲未来主义":"afrofuturism",
    "反设计":"anti design",
    "工艺美术":"arts and crafts",
    "原子时代":"atomic age",
    "芭蕾风":"balletcore",
    "芭比风":"barbiecore",
    "巴洛克":"baroque",
    "卡片式":"card based design",
    "天体风":"celestialcore",
    "混沌设计":"chaos design",
    "中国风装饰":"chinoiserie",
    "色彩模糊":"chromatic blur",
    "铬金属风":"chromecore",
    "黏土拟态":"claymorphism",
    "色块设计":"color block",
    "混凝土粗野":"concrete brutalism",
    "构成主义":"constructivism",
    "企业孟菲斯":"corporate memphis",
    "田园风":"cottagecore",
    "手作风":"craftcore",
    "水晶风":"crystal core",
    "立体主义":"cubism",
    "赛博极简":"cyberminimalism",
    "达达主义":"dadaism",
    "丹麦粉彩":"danish pastel",
    "暗黑学院":"dark academia",
    "暗黑植物":"dark botanical",
    "风格派":"de stijl",
    "解构主义":"deconstructivism",
    "柴油朋克":"dieselpunk",
    "数字拼贴":"digital collage",
    "数字花园":"digital garden",
    "多巴胺设计":"dopamine design",
    "双色调":"duotone",
    "大地色":"earth tones",
    "杂志排版":"editorial magazine layout",
    "表现主义":"expressionism",
    "仙灵风":"fairycore",
    "黑色电影":"film noir",
    "扁平设计":"flat design",
    "弗莱舍动画":"fleischer style",
    "森林风":"forestcore",
    "四色设计":"four colors",
    "九十年代雅致风":"frasurbane",
    "法式乡村":"french provincial style",
    "磨砂触感":"frosted touch",
    "弗鲁提格航空风":"frutiger aero",
    "弗鲁提格生态风":"frutiger eco",
    "未来原始主义":"future primitive",
    "未来主义":"futurism",
    "z世代极繁主义":"gen z maximalism",
    "生成图案":"generative pattern",
    "几何波西米亚":"geo boho",
    "早期个人网页风":"geocities",
    "几何现代主义":"geometric modernism",
    "故障艺术":"glitch art",
    "地球村咖啡馆":"global village coffeehouse",
    "地精自然风":"goblincore",
    "古吉风格":"googie",
    "户外机能风":"gorpcore",
    "哥特风格":"gothic",
    "涂鸦波普":"graffiti pop",
    "颗粒粗粝风":"grain and grit",
    "千禧祖母风":"grandmillennial",
    "食物趣味秋日风":"grocery girl fall",
    "巨型无衬线排版":"grotesk display",
    "粗粝复兴风":"grunge revival",
    "古斯塔夫风格":"gustavian",
    "手绘风格":"hand drawn",
    "欧舞霓虹风":"hands up",
    "英雄现实主义":"heroic realism",
    "独立手账风":"hipness purgatory",
    "好莱坞摄政风":"hollywood regency",
    "全息界面":"holographic ui",
    "蜂蜜田园风":"honeycore",
    "人手涂写风":"human scribble",
    "北欧温馨风":"hygge",
    "独立派对风":"indie sleaze",
    "工业哥特风":"industrial gothic",
    "水墨画风":"ink wash",
    "国际主义排版":"international typographic style",
    "虹彩材质":"iridescent",
    "等距投影设计":"isometric design",
    "意大利迪斯科风":"italo disco",
    "日式北欧融合风":"japandi",
    "闪亮西装时代风":"jiggy era",
    "儿童科学风":"kid science",
    "儿童复古趣味风":"kidcore",
    "慢生活杂志风":"kinfolk",
    "激光网格风":"laser grid",
    "明亮学院风":"light academia",
    "轻拟物风":"light skeuomorphism",
    "清晰线条风":"ligne claire",
    "阈限空间":"liminal space",
    "液态流体设计":"liquid fluid design",
    "液态金属":"liquid metal",
    "温馨标语风":"live laugh love",
    "低多边形":"low poly",
    "华丽丝绒风":"lush velvet",
    "奢华极简":"luxury minimalism",
    "怀旧商场风":"mallsoft",
    "红树林节拍风":"manguebeat",
    "材料设计":"material design",
    "极繁主义":"maximalism",
    "中世纪风":"medievalcore",
    "地中海风":"mediterranean",
    "孟菲斯设计":"memphis design",
    "轻孟菲斯风":"memphis lite",
    "金属心核风":"metalheart",
    "地铁磁贴设计":"metro design",
    "微交互设计":"microinteraction design",
    "中世纪现代主义":"mid century modern",
    "使命画派":"mission school",
    "混合媒介":"mixed media",
    "黑帮贵妇风":"mob wife",
    "加泰罗尼亚现代主义":"modernisme",
    "黑白轻奢":"monochrome luxe",
    "单线插画":"monoline illustration",
    "暗调极繁主义":"moody maximalism",
    "苔藓朋克":"moss punk",
    "自然凝练风":"nature distilled",
    "航海风":"nautical",
    "新装饰艺术":"neo deco",
    "新极简主义":"neo minimalism",
    "新波普艺术":"neo pop",
    "新矢量心核风":"neo vectorheart",
    "新古典主义":"neoclassicism",
    "霓虹哥特风":"neon gothic",
    "霓虹黏液风":"neon ooze",
    "新拟物风":"neumorphism",
    "新客观主义":"new objectivity",
    "新浪潮设计":"new wave",
    "黑色装饰艺术":"noir deco",
    "黑色极简主义":"noir minimalism",
    "北欧黑色风":"nordic noir",
    "老钱风":"old money",
    "光效艺术":"op art",
    "有机现代风":"organic modern",
    "东德怀旧风":"ostalgie",
    "剪纸风":"paper cut",
    "视差设计":"parallax design",
    "巴黎少女风":"parisian girly",
    "粉彩粗野主义":"pastel brutalism",
    "粉彩哥特风":"pastel goth",
    "奢华拼贴风":"pen and pixel",
    "物体海报风":"plakatstil",
    "点彩派":"pointillism",
    "波兰海报学派":"polish poster school",
    "多色流体风":"polychrome",
    "波普艺术":"pop art",
    "波普超现实主义":"pop surrealism",
    "治愈可爱风":"positivity kawaii",
    "后数字设计":"post digital",
    "同人海报少女风":"poster gal",
    "迷幻设计":"psychedelic",
    "幼犬可爱风":"puppycore",
    "静奢风":"quiet luxury",
    "激进设计":"radical design",
    "原始工业风":"raw industrial",
    "射线枪哥特风":"raygun gothic",
    "衰退流行风":"recession pop",
    "摄政时代风":"regencycore",
    "共鸣极简风":"resonant stark",
    "复古动画风":"retro anime",
    "复古计算机风":"retro computing",
    "复古餐厅风":"retro diner",
    "复古未来主义":"retro futurism",
    "彩光电竞风":"rgb gamer",
    "孔版印刷风":"risograph",
    "摇滚少女风":"rocker grrl diva",
    "洛可可":"rococo",
    "浪漫主义":"romanticism",
    "乡野现代风":"rustic modern",
    "神圣几何":"sacred geometry",
    "北欧波西米亚风":"scandi boho",
    "深色北欧风":"scandinavian dark",
    "北欧设计":"scandinavian design",
    "科幻界面":"sci fi interface",
    "手账拼贴":"scrapbook",
    "滚动叙事":"scrollytelling",
    "布列塔尼七兄弟风":"seiz breur",
    "复古做旧风":"shabby chic",
    "鞋履插画风":"shoe diva",
    "硅晶梦境":"silicon dreams",
    "拟物设计":"skeuomorphism",
    "温馨简约风":"snug simple",
    "柔和乡村风":"soft countriana",
    "柔和渐变":"soft gradient",
    "太阳朋克":"solarpunk",
    "太空时代风":"space age",
    "空间界面":"spatial ui",
    "分屏设计":"split screen",
    "彩绘玻璃":"stained glass",
    "蒸汽朋克":"steampunk",
    "流线型现代主义":"streamline moderne",
    "街头潮流":"streetwear",
    "日落渐变":"sunset gradient",
    "超扁平波普":"superflat pop",
    "超图形现代风":"supergraphic ultramodern",
    "至上主义":"suprematism",
    "超现实主义":"surrealism",
    "合成波":"synthwave",
    "科技黑色风":"tech noir",
    "科技极简主义":"techno minimalism",
    "青少年朋克":"teenpunk",
    "纹理极简主义":"textured minimalism",
    "静谧安宁风":"tranquil serenity",
    "小物件收藏风":"trinketcore",
    "热带极繁主义":"tropical maximalism",
    "热带装饰风":"tropideco",
    "托斯卡纳乡野风":"tuscan rustic",
    "字体粗野主义":"typographic brutalism",
    "浮世绘":"ukiyo e",
    "都市粗粝风":"urbling",
    "蒸汽波":"vaporwave",
    "可变字体设计":"variable typography",
    "柔和音乐矢量风":"vector musica",
    "矢量繁花风":"vectorbloom",
    "迷幻矢量风":"vectordelia",
    "维多利亚风":"victorian",
    "复古植物图谱":"vintage botanical",
    "英伦乡间运动复古风":"vintage british sportsman",
    "胶片生活风":"vsco",
    "侘寂":"wabi sabi",
    "趣怪后现代风":"wacky pomo",
    "暖调工业风":"warm industrial",
    "早期社交网页风":"web 2 0",
    "怪诞核心风":"weirdcore",
    "韦斯安德森风":"wes anderson",
    "西部拓荒风":"western frontier",
    "奇幻哥特风":"whimsigothic",
    "经典视窗复古风":"windows 95 98",
    "线框风":"wireframe aesthetic",
    "女巫自然风":"witchcore",
    "千禧未来风":"y2k futurism",
    "千禧华丽风":"y2k glam",
    "超未来风":"y3k hyperfuturism",
    "禅意庭园":"zen garden"
  };
  for(const [term,translations] of Object.entries(pairs)){
    const names=typeof translations==='string'?[translations]:translations;
    aliases[term]=names;
    for(const name of names)aliases[name]=[term];
  }
  return Object.freeze(aliases);
}
const TERM_ALIASES=searchAliases();
const OMIT_TOKENS=new Set(['and','or']);
// 多词风格名必须作为整体识别，优先最长的已登记别名。
const REGISTERED_PHRASES=new Set<string>([
  '自定义 html',
  ...Object.keys(TERM_ALIASES),
  ...[...COMPONENT_FAMILIES,...INTERACTION_MECHANISMS].flatMap(entry=>[
    ...entry.name.split(' · '),...entry.keywords
  ]).map(normalizeSearchText)
].filter(text=>text.includes(' ')));
const MAX_ALIAS_WORDS=Math.max(...[...REGISTERED_PHRASES].map(key=>key.split(' ').length));
type SearchFieldKey='title'|'id'|'project'|'tags'|'technologies'|'subtitle'|'family'|'mechanism'|'category'|'description'|'notes'|'source';
interface SearchField {key:SearchFieldKey;values:unknown[]}
/** 归一化后的字段值；compact 为去除空白的版本，用于连接符可选的查询。 */
interface NormalizedText {text:string;compact:string}

export function normalizeSearchText(value:unknown):string{
  return String(value??'').normalize('NFKC').toLocaleLowerCase()
    .normalize('NFKD').replace(/\p{M}/gu,'')
    .replace(/[\p{P}\p{S}\s]+/gu,' ').trim();
}
export function tokenizeSearch(query:unknown):string[]{
  const words=normalizeSearchText(query).split(/\s+/).filter(Boolean);
  const terms:string[]=[];
  for(let i=0;i<words.length;i++){
    let matched=false;
    for(let size=Math.min(MAX_ALIAS_WORDS,words.length-i);size>1;size--){
      const phrase=words.slice(i,i+size).join(' ');
      if(!REGISTERED_PHRASES.has(phrase))continue;
      terms.push(phrase);i+=size-1;matched=true;break;
    }
    const word=words[i];
    if(!matched&&word&&!OMIT_TOKENS.has(word))terms.push(word);
  }
  return [...new Set(terms)].slice(0,8);
}
function searchFields(asset:CatalogAsset,labels:CatalogLabels={},includeDetail=true):SearchField[]{
  const family=componentFamilyOf(asset);
  const parameters=asset.privateSnapshot?null:parameterSchemaFor(asset);
  const capabilities=parameters?['实时调参','可调参数','playground',...parameters.map(field=>field.label)]:[];
  const group=motionGroupFor(asset);
  if(group)capabilities.push(group);
  if(group&&canExportMotion(asset))capabilities.push('定制导出','自定义 HTML');
  return [
    {key:'title',values:[asset.title]},
    {key:'id',values:[asset.id]},
    {key:'project',values:[asset.projectId]},
    {key:'tags',values:[...(asset.tags||[]),...capabilities]},
    {key:'family',values:family?[family.name,...family.keywords]:[]},
    {key:'mechanism',values:interactionMechanismsOf(asset).flatMap(m=>[m.name,...m.keywords])},
    {key:'technologies',values:asset.technologies||[]},
    {key:'subtitle',values:[asset.subtitle]},
    {key:'category',values:[labels[asset.type],asset.type]},
    // 全量正文到齐后统一纳入简介与复用说明，分片加载顺序不能改变检索范围。
    ...(includeDetail?[{key:'description' as const,values:[asset.description]},{key:'notes' as const,values:[...(asset.reuseNotes||[]),...(asset.tuningPoints||[])]}]:[]),
    {key:'source',values:[asset.url,asset.originRepo,asset.sourceUrl,asset.siteUrl]}
  ];
}
export function assetSearchText(asset:CatalogAsset,labels:CatalogLabels={}):string{
  return searchFields(asset,labels).flatMap(field=>field.values).filter(Boolean).map(normalizeSearchText).join(' ');
}
// 只缓存字符串的纯归一化结果，不缓存资产对象或查询结果：
// 数据替换、原地编辑或分类标签变更都不会读到过期索引。
// FIFO 容量与单条长度双重限制，避免长期打开工作台时缓存无限增长。
const MAX_SEARCH_VALUES=8192;
const MAX_SEARCH_VALUE_LENGTH=512;
const normalizedValues=new Map<string,NormalizedText>();
function normalizedValue(value:unknown):NormalizedText{
  const raw=String(value??'');
  const cached=normalizedValues.get(raw);
  if(cached)return cached;
  const text=normalizeSearchText(raw);
  const entry={text,compact:text.replace(/\s+/g,'')};
  if(raw.length<=MAX_SEARCH_VALUE_LENGTH){
    if(normalizedValues.size>=MAX_SEARCH_VALUES){
      const oldest=normalizedValues.keys().next();
      if(!oldest.done)normalizedValues.delete(oldest.value);
    }
    normalizedValues.set(raw,entry);
  }
  return entry;
}
function matchNormalized({text,compact}:NormalizedText,term:string):number{
  if(!text)return 0;
  if(text===term)return 1.5;
  // Tab(s) is a short UI term, not a substring of table/stable.
  if(term==='tab'||term==='tabs'){
    return text.split(' ').some(word=>word==='tab'||word==='tabs')?1:0;
  }
  // Registered multi-word concepts require contiguous words rather than unrelated fields.
  if(REGISTERED_PHRASES.has(term)&&!Object.hasOwn(TERM_ALIASES,term)){
    return (' '+text+' ').includes(' '+term+' ')?1:0;
  }
  if(text.startsWith(term))return 1.25;
  if(text.includes(term))return 1;
  // WebGPU、Vue3、Liquid-Glass 和仓库 slug 同时支持含/不含连接符的查询。
  if(term.length>=2&&compact.includes(term))return .9;
  // 用户查询可能恰好为 constructor 等对象原型属性；只读取词表自有键。
  for(const alias of Object.hasOwn(TERM_ALIASES,term)?TERM_ALIASES[term]??[]:[]){
    // 英文别名按完整词/短语匹配，避免 minimal 命中 minimalistic 之外的无关拼接词。
    if(/[\u4e00-\u9fff]/u.test(alias)?text.includes(alias):(' '+text+' ').includes(' '+alias+' '))return .48;
  }
  return 0;
}
function matchQuality(value:unknown,term:string):number{
  return matchNormalized(normalizedValue(value),term);
}
function assetRelevance(asset:CatalogAsset,terms:readonly string[],labels:CatalogLabels,phrase:string,compactPhrase:string,pinyin:PinyinIndex|null,includeDetail=true):number{
  // 每个候选资产的字段只归一化一次，多词匹配复用同一批字段。
  const fields=searchFields(asset,labels,includeDetail).map(({key,values})=>({
    weight:FIELD_WEIGHTS[key],values:values.map(normalizedValue)
  }));
  const pinyinEntry=pinyin?pinyin.get(asset.id):undefined;
  let score=0;
  // 多个词需要全部命中；每个词可以匹配不同的元数据字段。
  for(const term of terms){
    let best=0;
    for(const {weight,values} of fields){
      for(const value of values){
        const quality=matchNormalized(value,term);
        if(quality)best=Math.max(best,weight*quality);
      }
    }
    // 元数据都没命中时才用离线拼音索引补充分数，避免盖过标题/标签直接命中。
    if(!best&&pinyinEntry){
      const quality=pinyinMatch(pinyinEntry,term);
      if(quality)best=95*quality;
    }
    if(!best)return -1;
    score+=best;
  }
  const {text:title,compact:compactTitle}=normalizedValue(asset.title);
  const {text:id}=normalizedValue(asset.id);
  if(title===phrase)score+=200;
  else if((phrase==='tab'||phrase==='tabs')?matchNormalized({text:title,compact:compactTitle},phrase)>0:title.includes(phrase)||compactTitle.includes(compactPhrase))score+=70;
  if(id===phrase)score+=120;
  return score;
}
const byTitle=(a:CatalogAsset,b:CatalogAsset)=>a.title.localeCompare(b.title,'zh-CN');
// 旧清单未声明 featured 时按非精选处理，避免 Number(undefined) 让排序跳过精选优先级。
const byFeatured=(a:CatalogAsset,b:CatalogAsset)=>Number(b.featured===true)-Number(a.featured===true)||b.created.localeCompare(a.created)||byTitle(a,b);
// 主组互斥。保留原 ID 与优先级，供目录分组、历史清单和 v1 筛选方案使用。
export type ReuseLevelId='verified'|'installable'|'copyable'|'sample'|'reference';
export interface ReuseLevel {id:ReuseLevelId;label:string}
export const REUSE_LEVELS:readonly ReuseLevel[]=Object.freeze([
  {id:'verified',label:'精选定稿'},
  {id:'installable',label:'独立 ZIP'},
  {id:'copyable',label:'单文件'},
  {id:'sample',label:'本地实现'},
  {id:'reference',label:'外部项目'}
]);
export function reuseLevelOf(asset:CatalogAsset):ReuseLevelId{
  const capabilities=getAssetCapabilities(asset);
  if(capabilities.previewKind!=='local')return 'reference';
  if(asset.curated&&asset.curationStage==='stable')return 'verified';
  if(capabilities.standaloneBundle)return 'installable';
  if(capabilities.singleFile)return 'copyable';
  return 'sample';
}

// 能力可交叉。旧方案按原主组精确恢复，仅在选中时显示旧选项，避免静默扩大结果。
export type ReuseFilterId=ReuseLevelId|'singleFile'|'standaloneBundle';
export interface ReuseFilter {id:ReuseFilterId;label:string;legacy?:boolean}
export const REUSE_FILTERS:readonly ReuseFilter[]=Object.freeze([
  {id:'singleFile',label:'单文件复制'},
  {id:'standaloneBundle',label:'独立 ZIP'},
  ...REUSE_LEVELS.filter(level=>level.id!=='copyable'&&level.id!=='installable'),
  {id:'copyable',label:'单文件组',legacy:true},
  {id:'installable',label:'ZIP 主组',legacy:true}
]);
export function isReuseFilter(value:unknown):value is ReuseFilterId{
  return REUSE_FILTERS.some(filter=>filter.id===value);
}
function matchesReuseFilter(asset:CatalogAsset,reuse:string):boolean{
  if(reuse==='singleFile'||reuse==='standaloneBundle')return getAssetCapabilities(asset)[reuse];
  return reuseLevelOf(asset)===reuse;
}
// 目录分面：不同维度取交集，同维度候选计数忽略自身当前选项。
export type FacetKey='tag'|'style'|'technology'|'source'|'projectId';
/** 分面取值：旧的单值字符串或新的多值数组。 */
export type FacetValue=string|readonly string[];
/** 各分维度的选中值；缺省或空数组表示该维度不限。 */
export type CatalogFacets=Partial<Record<FacetKey,FacetValue>>;
export const FACET_KEYS=Object.freeze(['tag','style','technology','source','projectId'] as const);
function facetValues(asset:CatalogAsset,key:FacetKey):string[]{
  if(key==='tag')return asset.type==='design-style'?[...new Set(['风格主题',...(asset.tags||[])])]:asset.tags||[]; // 类型可证明的内容分面，不推断视觉标签
  if(key==='style')return styleTagsOf(asset);
  if(key==='technology')return asset.technologies||[];
  if(key==='source')return asset.source?[asset.source]:[];
  return asset.projectId?[asset.projectId]:[];
}
// 兼容旧的单值字符串；多值在维度内取并集、维度之间取交集。
export function facetSelection(value:unknown):string[]{
  return [...new Set((Array.isArray(value)?value:[value]).filter(item=>typeof item==='string'&&item.trim()).map(item=>item.trim()))];
}
export function normalizeFacetSelection(value:unknown):string|string[]{
  const values=facetSelection(value).slice(0,30);
  return values.length>1?values:values[0]||'';
}
export type CatalogFacetMatcher=(asset:CatalogAsset)=>boolean;
export function createCatalogFacetMatcher(filters:CatalogFacets={},except:FacetKey|''=''):CatalogFacetMatcher{
  const entries=FACET_KEYS.filter(key=>key!==except).map(key=>[key,facetSelection(filters[key])] as const).filter(([,values])=>values.length);
  return asset=>entries.every(([key,selected])=>{
    const values=facetValues(asset,key);
    return selected.some(value=>values.includes(value));
  });
}
export function matchesCatalogFacets(asset:CatalogAsset,filters:CatalogFacets={},except:FacetKey|''=''):boolean{
  return createCatalogFacetMatcher(filters,except)(asset);
}
export interface CatalogFacetOption {value:string;count:number}
export type CatalogFacetOptions=Record<FacetKey,CatalogFacetOption[]>;
export function catalogFacetOptions(assets:readonly CatalogAsset[],filters:CatalogFacets={}):CatalogFacetOptions{
  const result={} as Partial<CatalogFacetOptions>;
  for(const key of FACET_KEYS){
    const counts=new Map<string,number>();
    const matches=createCatalogFacetMatcher(filters,key);
    const selected=facetSelection(filters[key]);
    for(const asset of assets){
      if(!matches(asset))continue;
      for(const value of new Set(facetValues(asset,key))){
        if(key==='tag'&&isStyleTag(value)&&!selected.includes(value))continue;
        counts.set(value,(counts.get(value)||0)+1);
      }
    }
    for(const value of selected)if(!counts.has(value))counts.set(value,0);
    result[key]=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'zh-CN'))
      .map(([value,count])=>({value,count}));
  }
  // 下面一行无需断言：循环已为 FACET_KEYS 的每个键写入数组，但类型系统无法表达这一点。
  return result as CatalogFacetOptions;
}
export type CatalogSort='featured'|'newest'|'az'|'project';
/** 目录筛选参数；所有字段可省略，分面字段接受单值字符串或字符串数组。 */
export interface CatalogFilterOptions {
 category?:string;tag?:FacetValue;style?:FacetValue;technology?:FacetValue;source?:FacetValue;projectId?:FacetValue;
 reuse?:string;query?:string;favoritesOnly?:boolean;importedOnly?:boolean;curatedOnly?:boolean;sort?:CatalogSort;labels?:CatalogLabels;
 /** 可选的离线拼音索引（仅命令面板按需加载）；缺省不改变原有匹配。 */
 pinyin?:PinyinIndex|null;
 /** 是否把简介/复用说明等按需详情纳入检索；工作台首屏传 false 保持索引字段一致。 */
 includeDetail?:boolean;
}
export function filterAssets(assets:readonly CatalogAsset[],{category='all',tag='',style='',technology='',source='',projectId='',reuse='',query='',favoritesOnly=false,importedOnly=false,curatedOnly=false,sort='featured',labels={},pinyin=null,includeDetail=true}:CatalogFilterOptions={},favorites:ReadonlySet<string>=new Set<string>()):CatalogAsset[]{
  const terms=tokenizeSearch(query);
  const phrase=terms.join(' ');
  const compactPhrase=phrase.replace(/\s/g,'');
  const matches:{asset:CatalogAsset;score:number}[]=[];
  const matchesFacets=createCatalogFacetMatcher({tag,style,technology,source,projectId});
  for(const asset of assets){
    if((category!=='all'&&asset.type!==category)||
      (favoritesOnly&&!favorites.has(asset.id))||
      (importedOnly&&!asset.originRepo)||
      (curatedOnly&&asset.curated!==true)||
      (reuse&&!matchesReuseFilter(asset,reuse))||
      !matchesFacets(asset))continue;
    const score=terms.length?assetRelevance(asset,terms,labels,phrase,compactPhrase,pinyin,includeDetail):0;
    if(score<0)continue;
    matches.push({asset,score});
  }
  matches.sort((a,b)=>sort==='project'?(a.asset.projectId||'').localeCompare(b.asset.projectId||'','en')||byFeatured(a.asset,b.asset):
    sort==='az'?byTitle(a.asset,b.asset):
    sort==='newest'?b.asset.created.localeCompare(a.asset.created)||byTitle(a.asset,b.asset):
    terms.length?b.score-a.score||byFeatured(a.asset,b.asset):byFeatured(a.asset,b.asset));
  return matches.map(item=>item.asset);
}

function snippet(value:unknown,terms:readonly string[],max=60):string{
  const text=String(value??'').replace(/\s+/g,' ').trim();
  if(text.length<=max)return text;
  const lower=text.toLocaleLowerCase();
  const positions=terms.map(term=>lower.indexOf(term)).filter(index=>index>=0);
  const first=positions.length?Math.min(...positions):0;
  const start=Math.max(0,first-12);
  const end=Math.min(text.length,start+max);
  return (start?'…':'')+text.slice(start,end)+(end<text.length?'…':'');
}
// 结果列表解释「为什么匹配」，优先展示标签/技术栈，而不是重复的仓库 URL。
type MatchDetailKey=Exclude<SearchFieldKey,'title'>;
export interface SearchMatchDetail {label:string;text:string}
export function searchMatchDetail(asset:CatalogAsset,query:unknown,labels:CatalogLabels={}):SearchMatchDetail|null{
  const terms=tokenizeSearch(query);
  if(!terms.length)return null;
  const fields=searchFields(asset,labels);
  const descriptions:Record<MatchDetailKey,string>={tags:'标签',family:'组件家族',mechanism:'交互机制',technologies:'技术',subtitle:'概述',
    description:'简介',notes:'复用说明',category:'分类',source:'来源',id:'资产 ID',project:'所属项目'};
  const keys:MatchDetailKey[]=['tags','family','mechanism','technologies','subtitle','description','notes','category','source','project','id'];
  const mechanism=fields.find(field=>field.key==='mechanism');
  const family=fields.find(field=>field.key==='family');
  if(mechanism&&family&&terms.length>1&&terms.some(term=>mechanism.values.some(value=>matchQuality(value,term)>0)&&
    !family.values.some(value=>matchQuality(value,term)>0))){
    keys.splice(keys.indexOf('mechanism'),1);keys.unshift('mechanism');
  }
  for(const key of keys){
    const field=fields.find(item=>item.key===key);
    if(!field)continue; // searchFields 总是返回 keys 中的每个字段，此分支不可达
    const values=field.values.filter(Boolean).filter(value=>terms.some(term=>matchQuality(value,term)>0));
    if(!values.length)continue;
    const value=key==='tags'||key==='technologies'?values.slice(0,2).join(' · '):values[0];
    return {label:descriptions[key],text:snippet(value,terms)};
  }
  return {label:'名称',text:asset.subtitle||labels[asset.type]||'项目名称匹配'};
}
// React 文本高亮使用纯文本片段，避免把资源字段拼成 HTML。
export interface HighlightPiece {text:string;matched:boolean}
export function highlightSearchText(value:unknown,query:unknown):HighlightPiece[]{
  const source=String(value??'');
  const terms=tokenizeSearch(query).sort((a,b)=>b.length-a.length);
  if(!source||!terms.length)return [{text:source,matched:false}];
  const lower=source.toLocaleLowerCase();
  const ranges:[number,number][]=[];
  for(const term of terms){
    let from=0,index;
    while((index=lower.indexOf(term,from))>=0){
      ranges.push([index,index+term.length]);
      from=index+term.length;
    }
  }
  if(!ranges.length)return [{text:source,matched:false}];
  ranges.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
  const merged:[number,number][]=[];
  for(const range of ranges){
    const prev=merged[merged.length-1];
    if(prev&&range[0]<=prev[1])prev[1]=Math.max(prev[1],range[1]);
    else merged.push([...range]);
  }
  const pieces:HighlightPiece[]=[];let offset=0;
  for(const [start,end] of merged){
    if(start>offset)pieces.push({text:source.slice(offset,start),matched:false});
    pieces.push({text:source.slice(start,end),matched:true});
    offset=end;
  }
  if(offset<source.length)pieces.push({text:source.slice(offset),matched:false});
  return pieces;
}

// 和侧栏「全部资源」使用同一份完整目录，家族折叠、收藏和查询不改变分类总数。
export function categoryCounts(assets:readonly Pick<CatalogAsset,'type'>[]):ReadonlyMap<string,number>{
  const counts=new Map<string,number>();
  for(const {type} of assets)counts.set(type,(counts.get(type)??0)+1);
  return counts;
}

export function popularTags(assets:readonly CatalogAsset[],limit=10,selected=''):string[]{
  const counts=new Map<string,number>();
  for(const asset of assets)for(const tag of asset.tags||[])counts.set(tag,(counts.get(tag)||0)+1);
  const tags=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'zh-CN')).slice(0,limit).map(([tag])=>tag);
  if(selected&&!tags.includes(selected))tags.push(selected);
  return tags;
}

export {validateRuntimeCatalog} from './catalog-runtime-validation.js';
