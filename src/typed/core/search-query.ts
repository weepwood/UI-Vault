import type {CatalogAsset,CatalogLabels} from './catalog-types.js';
import {matchesCategory} from './element-categories.js';
import {normalizeSearchText} from './catalog.js';
import {consolidatedThemeOf} from './catalog-consolidation.js';
import {componentFamilyOf} from './component-families.js';

// 搜索语法 token：type: / theme: / project: / tag: / fav:。
// 只有键已登记、取值合法且可解析的写法才会成为筛选芯片；其余原样回退为字面搜索词，
// 这样历史查询、含冒号的标题和拼错的前缀都不会悄悄变成零结果。
export const SEARCH_SYNTAX_KEYS=Object.freeze(['type','theme','project','tag','fav'] as const);
export type SearchSyntaxKey=typeof SEARCH_SYNTAX_KEYS[number];
export interface SearchQueryToken {
  /** 用户在输入框里写的原始词，用于移除该芯片。 */
  raw:string;key:SearchSyntaxKey;
  /** 归一化后的匹配值：type 为类型 id，fav 为 'true'/'false'，其余为 normalizeSearchText 结果。 */
  value:string;
}
export interface ParsedSearchQuery {
  /** 按输入顺序识别的筛选条件。 */
  tokens:readonly SearchQueryToken[];
  /** 去除已识别 token 后剩余的字面查询词。 */
  text:string;
}
export const EMPTY_PARSED_QUERY:ParsedSearchQuery=Object.freeze({tokens:Object.freeze([]),text:''});

const SYNTAX_KEYS=new Set<string>(SEARCH_SYNTAX_KEYS);
export const SEARCH_SYNTAX_TITLES:Readonly<Record<SearchSyntaxKey,string>>=Object.freeze({
  type:'类型',theme:'主题',project:'项目',tag:'标签',fav:'收藏'
});
const FAV_TRUE=new Set(['1','true','yes','on','是','仅','收藏']);
const FAV_FALSE=new Set(['0','false','no','off','否','非','不']);
const EMPTY_FAVORITES:ReadonlySet<string>=new Set<string>();

interface CatalogVocabulary {projects:Set<string>;tags:Set<string>;themes:Set<string>;types:Set<string>}

/** theme: 识别的主题词：风格标签 + 人工登记的同主题/组件家族名称（中英文分段）。 */
export function searchThemeKeys(asset:CatalogAsset):string[]{
  const keys=new Set<string>();
  for(const tag of asset.tags||[]){const normalized=normalizeSearchText(tag);if(normalized)keys.add(normalized);}
  for(const group of [consolidatedThemeOf(asset),componentFamilyOf(asset)]){
    if(!group)continue;
    for(const part of group.name.split(' · ')){const normalized=normalizeSearchText(part);if(normalized)keys.add(normalized);}
  }
  return [...keys];
}

function catalogVocabulary(assets:readonly CatalogAsset[]):CatalogVocabulary|null{
  if(!assets.length)return null;
  const vocabulary:{projects:Set<string>;tags:Set<string>;themes:Set<string>;types:Set<string>}={
    projects:new Set(),tags:new Set(),themes:new Set(),types:new Set()
  };
  for(const asset of assets){
    vocabulary.types.add(asset.type);
    if(asset.projectId)vocabulary.projects.add(normalizeSearchText(asset.projectId));
    for(const tag of asset.tags||[]){const normalized=normalizeSearchText(tag);if(normalized)vocabulary.tags.add(normalized);}
    for(const theme of searchThemeKeys(asset))vocabulary.themes.add(theme);
  }
  return vocabulary;
}

function resolveType(value:string,labels:CatalogLabels,vocabulary:CatalogVocabulary|null):string|null{
  const labelEntries=Object.entries(labels||{}).filter(([id])=>id&&id!=='all');
  // 没有任何类型表可用时无法判断合法性，按原值接受（标签尚未注入的测试与早期渲染）。
  if(!labelEntries.length&&!vocabulary)return normalizeSearchText(value);
  for(const [id,label] of labelEntries){
    if(normalizeSearchText(id)===value||normalizeSearchText(label)===value)return id;
  }
  if(vocabulary){
    for(const type of vocabulary.types)if(normalizeSearchText(type)===value)return type;
  }
  return null;
}

/**
 * 把输入拆成已识别的筛选 token 与剩余字面查询。
 * 传入 assets 时按当前目录校验 project/tag/theme 是否真实存在；非法或未知写法保留在字面查询里。
 */
export function parseSearchQuery(query:unknown,labels:CatalogLabels={},assets?:readonly CatalogAsset[]):ParsedSearchQuery{
  const source=String(query??'').normalize('NFKC').trim();
  if(!source)return EMPTY_PARSED_QUERY;
  // 普通查询和 fav: 无需扫全库建立词表。仅为需要校验目录取值的限定词构造一次。
  const vocabulary=assets&&/(?:^|\s)(?:type|project|tag|theme):\S/i.test(source)?catalogVocabulary(assets):null;
  const tokens:SearchQueryToken[]=[];
  const free:string[]=[];
  for(const raw of source.split(/\s+/)){
    const match=/^([A-Za-z]+):(.+)$/.exec(raw);
    if(!match){free.push(raw);continue;}
    const key=(match[1]??'').toLowerCase();
    const rawValue=match[2]??'';
    const value=normalizeSearchText(rawValue);
    if(!SYNTAX_KEYS.has(key)||!value){free.push(raw);continue;}
    if(key==='type'){
      const resolved=resolveType(value,labels,vocabulary);
      if(resolved)tokens.push({raw,key:'type',value:resolved});
      else free.push(raw);
      continue;
    }
    if(key==='fav'){
      if(FAV_TRUE.has(value))tokens.push({raw,key:'fav',value:'true'});
      else if(FAV_FALSE.has(value))tokens.push({raw,key:'fav',value:'false'});
      else free.push(raw);
      continue;
    }
    if(key==='project'||key==='tag'||key==='theme'){
      const known=!vocabulary||
        (key==='project'?vocabulary.projects.has(value):key==='tag'?vocabulary.tags.has(value):vocabulary.tags.has(value)||vocabulary.themes.has(value));
      if(known)tokens.push({raw,key,value});
      else free.push(raw);
      continue;
    }
    free.push(raw);
  }
  return {tokens,text:free.join(' ')};
}

/** 校验语法 token 的筛选条件；所有 token 取交集。 */
export function matchesSearchTokens(asset:CatalogAsset,tokens:readonly SearchQueryToken[],favorites:ReadonlySet<string>=EMPTY_FAVORITES):boolean{
  return tokens.every(token=>{
    if(token.key==='type')return matchesCategory(asset,token.value);
    if(token.key==='fav')return token.value==='true'?favorites.has(asset.id):!favorites.has(asset.id);
    if(token.key==='project')return normalizeSearchText(asset.projectId??'')===token.value;
    if(token.key==='tag')return (asset.tags||[]).some(tag=>normalizeSearchText(tag)===token.value);
    if(token.key==='theme')return searchThemeKeys(asset).includes(token.value);
    return true;
  });
}

/** 芯片上的可读文案，如「主题 · 液态玻璃」「类型 · 界面组件」。 */
export function searchTokenLabel(token:SearchQueryToken,labels:CatalogLabels={}):string{
  const title=SEARCH_SYNTAX_TITLES[token.key];
  if(token.key==='type')return title+' · '+(labels[token.value]||token.value);
  if(token.key==='fav')return title+' · '+(token.value==='true'?'仅收藏':'排除收藏');
  return title+' · '+token.value;
}

/** 移除输入里第一次出现的指定 token 原文；其余空格保持规范化为单个空格。 */
export function removeSearchToken(query:unknown,rawToken:string):string{
  const words=String(query??'').normalize('NFKC').trim().split(/\s+/);
  const index=words.indexOf(rawToken);
  if(index<0)return String(query??'');
  words.splice(index,1);
  return words.filter(Boolean).join(' ');
}

/** 把 token 替换成新的原文（建议或改写用），保留其余词序。 */
export function replaceSearchToken(query:unknown,rawToken:string,replacement:string):string{
  const words=String(query??'').normalize('NFKC').trim().split(/\s+/);
  const index=words.indexOf(rawToken);
  if(index<0)return String(query??'');
  const next=replacement.trim().split(/\s+/).filter(Boolean);
  words.splice(index,1,...next);
  return words.filter(Boolean).join(' ');
}
