import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  parseSearchQuery,matchesSearchTokens,searchTokenLabel,removeSearchToken,replaceSearchToken
} from '../assets/core/search-query.js';
import {decodePinyinIndex,pinyinMatch} from '../assets/core/search-pinyin.js';
import {
  searchCommandAssets,suggestSearchQueries,readRecentSearches,addRecentSearch,SEARCH_RECENT_KEY,MAX_RECENT_SEARCHES
} from '../assets/core/global-search.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {filterAssets} from '../assets/core/catalog.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const assets=decodeAssetManifest(JSON.parse(read('content/assets.json')));
const labels=Object.fromEntries(JSON.parse(read('content/categories.json')).map(item=>[item.id,item.label]));
labels.all='全部资源';
const pinyin=decodePinyinIndex(JSON.parse(read('content/search-pinyin.json')));
const sample={id:'test-widget',title:'液态玻璃按钮',subtitle:'',type:'component',projectId:'ui-vault',
  tags:['玻璃材质','极简'],technologies:['HTML'],source:'local',created:'2026-01-01',description:'',featured:false};

test('全角语法可移除，普通查询与收藏限定不遍历词表，拼音行不可重名',()=>{
  assert.equal(removeSearchToken('ｔｙｐｅ：界面组件 玻璃','type:界面组件'),'玻璃');
  const forbidden={get type(){throw Error('普通词不应读全目录');}};
  assert.equal(parseSearchQuery('字面词 fav:true',labels,[forbidden]).text,'字面词');
  assert.equal(decodePinyinIndex({version:1,entries:[['id','a','a'],['id','b','b']]}),null);
});

test('语法 token 识别 type/theme/project/tag/fav 并保留剩余字面词',()=>{
  const parsed=parseSearchQuery('type:界面组件 theme:玻璃材质 project:ui-vault tag:极简 fav:true 按钮',labels,assets);
  assert.deepEqual(parsed.tokens.map(token=>[token.key,token.value]),[
    ['type','component'],['theme','玻璃材质'],['project','ui vault'],['tag','极简'],['fav','true']
  ]);
  assert.equal(parsed.text,'按钮');
  assert.equal(searchTokenLabel(parsed.tokens[0],labels),'类型 · 界面组件');
  assert.equal(searchTokenLabel(parsed.tokens[4],labels),'收藏 · 仅收藏');
  assert.equal(removeSearchToken('type:界面组件 按钮 fav:true','type:界面组件'),'按钮 fav:true');
  assert.equal(replaceSearchToken('玻璃 button','玻璃','液态玻璃'),'液态玻璃 button');
});

test('非法或未知 token 回退字面搜索，不悄悄过滤成零结果',()=>{
  const unknown=parseSearchQuery('foo:bar 玻璃',labels,assets);
  assert.deepEqual(unknown.tokens,[]);
  assert.equal(unknown.text,'foo:bar 玻璃');
  const badType=parseSearchQuery('type:不存在的类型 玻璃',labels,assets);
  assert.deepEqual(badType.tokens,[]);
  assert.equal(badType.text,'type:不存在的类型 玻璃');
  const badFav=parseSearchQuery('fav:maybe 玻璃',labels,assets);
  assert.deepEqual(badFav.tokens,[]);
  const badProject=parseSearchQuery('project:no-such-project 玻璃',labels,assets);
  assert.deepEqual(badProject.tokens,[]);
  const badTheme=parseSearchQuery('theme:液态玻璃',labels,assets);
  assert.deepEqual(badTheme.tokens,[]);
  assert.equal(badTheme.text,'theme:液态玻璃');
});

test('token 与字面查询取交集，fav 使用收藏集合',()=>{
  const favorites=new Set(['test-widget']);
  assert.equal(searchCommandAssets([sample],'type:界面组件 按钮',labels).length,1);
  assert.equal(searchCommandAssets([sample],'type:界面组件 玻璃',labels).length,1);
  assert.equal(searchCommandAssets([sample],'type:动效实验 按钮',labels).length,0);
  assert.equal(searchCommandAssets([sample],'tag:玻璃材质',labels).length,1);
  assert.equal(searchCommandAssets([sample],'tag:玻璃材质',labels,{}).length,1);
  assert.equal(searchCommandAssets([sample],'fav:true',labels,{favorites}).length,1);
  assert.equal(searchCommandAssets([sample],'fav:true',labels,{favorites:new Set()}).length,0);
  assert.equal(searchCommandAssets([sample],'fav:false',labels,{favorites}).length,0);
  assert.equal(searchCommandAssets([sample],'fav:false 按钮',labels,{favorites:new Set()}).length,1);
  assert.equal(matchesSearchTokens(sample,parseSearchQuery('tag:极简',labels).tokens),true);
  assert.equal(matchesSearchTokens(sample,parseSearchQuery('theme:极简',labels).tokens),true);
  assert.equal(matchesSearchTokens(sample,parseSearchQuery('theme:复古',labels).tokens),false);
});

test('目录与全局搜索按使用场景找到展开搜索框、可搜索下拉选择和搜索建议',()=>{
  for(const [query,id] of [
    ['工具栏搜索','expandable-search'],
    ['选择城市','combobox-search'],
    ['可搜索下拉选择','combobox-search'],
    ['搜索建议','search-suggest-lab'],
    ['搜索框下拉建议','search-suggest-lab']
  ]){
    assert.ok(filterAssets(assets,{query,labels}).some(item=>item.id===id),`目录搜索「${query}」应命中 ${id}`);
    assert.ok(searchCommandAssets(assets,query,labels).some(item=>item.id===id),`全局搜索「${query}」应命中 ${id}`);
  }
});

test('fav:true 与工具栏搜索取交集，只返回已收藏的匹配项',()=>{
  const favorites=new Set(['combobox-search']);
  const ids=query=>searchCommandAssets(assets,query,labels,{favorites}).map(item=>item.id);
  assert.deepEqual(ids('fav:true'),['combobox-search']);
  assert.deepEqual(ids('fav:true 工具栏搜索'),[]);
  favorites.add('expandable-search');
  assert.deepEqual(ids('fav:true 工具栏搜索'),['expandable-search']);
});

test('离线拼音索引支持首字母与全拼，未加载时不影响元数据搜索',()=>{
  assert.ok(pinyin&&pinyin.size>500,'应包含全部有文字的资产');
  assert.ok(searchCommandAssets(assets,'ytbl',labels,{pinyin}).some(item=>item.title.includes('液态玻璃')));
  assert.ok(searchCommandAssets(assets,'yetaiboli',labels,{pinyin}).some(item=>item.title.includes('液态玻璃')));
  assert.equal(searchCommandAssets(assets,'ytbl',labels).length,0);
  assert.equal(pinyinMatch(['ytbl','yetaiboli'],'ytb')>0.8,true);
  assert.equal(pinyinMatch(['ytbl','yetaiboli'],'a'),0);
  assert.equal(decodePinyinIndex({version:99,entries:[]}),null);
  assert.equal(decodePinyinIndex({version:1,entries:[['a','Bad Case','x']]}),null);
  assert.equal(decodePinyinIndex({version:1,entries:[['a',' ','']]}),null);
});

test('空结果纠错给出能搜到结果的改写，正常结果不提示',()=>{
  assert.deepEqual(suggestSearchQueries(assets,'液态玻璃',labels),[]);
  const typo=suggestSearchQueries(assets,'玻璃材制',labels);
  assert.ok(typo.length>=1&&typo.length<=3,typo.join('|'));
  assert.ok(typo.includes('玻璃材质'),typo.join('|'));
  for(const suggestion of typo)assert.ok(searchCommandAssets(assets,suggestion,labels).length>0,suggestion);
  const badToken=suggestSearchQueries(assets,'theme:液态玻璃',labels);
  assert.ok(badToken.includes('液态玻璃'),badToken.join('|'));
  const impossible=suggestSearchQueries(assets,'zzzzqqqqxxxx',labels);
  assert.ok(impossible.length<=3);
  for(const suggestion of impossible)assert.ok(searchCommandAssets(assets,suggestion,labels).length>0,suggestion);
});

test('无关输入的热门标签建议复用已有空结果，不重新遍历字段或返回多词假 token',()=>{
  const item={...sample,tags:['有效','无法 限定','---'],get description(){throw Error('不应重搜');}};
  const parsed=parseSearchQuery('unknown-zz',labels,[item]);
  assert.deepEqual(suggestSearchQueries([item],'unknown-zz',labels,{},parsed),['tag:有效']);
});

test('最近搜索最多 5 条、去重置顶且存储异常静默降级',()=>{
  const data=new Map();
  const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  let recent=[];
  for(const word of ['玻璃','极简','动效','布局','渐变','复古']){
    recent=addRecentSearch(word,recent,storage);
  }
  assert.equal(recent.length,MAX_RECENT_SEARCHES);
  assert.deepEqual(recent,['复古','渐变','布局','动效','极简']);
  recent=addRecentSearch('  玻璃  ',recent,storage);
  assert.equal(recent[0],'玻璃');
  assert.equal(recent.length,MAX_RECENT_SEARCHES);
  assert.deepEqual(readRecentSearches(storage),recent);
  assert.equal(data.has(SEARCH_RECENT_KEY),true);
  const broken={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
  assert.deepEqual(readRecentSearches(broken),[]);
  assert.deepEqual(addRecentSearch('玻璃',[],broken),['玻璃']);
  assert.deepEqual(addRecentSearch('   ',[],broken),[]);
});
