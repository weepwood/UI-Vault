import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createElement,useState} from 'react';
import {fire,render,setupReactDom} from './helpers/react-harness.mjs';
import {enterText,mountLibrary} from './helpers/workbench-harness.mjs';
import {readFileSync} from 'node:fs';
import {
  normalizeSearchText,tokenizeSearch,assetSearchText,
  filterAssets,popularTags,searchMatchDetail,highlightSearchText
} from '../assets/core/catalog.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const make=(id,title,other={})=>({
  id,title,type:'component',description:'',subtitle:'',tags:[],technologies:[],
  featured:false,created:'2026-11-20',...other
});

test('检索归一化兼容大小写、全角、连接符、多词及去重',()=>{
  assert.equal(normalizeSearchText('  Ｖｕｅ３ / LIQUID-Glass  '),'vue3 liquid glass');
  assert.deepEqual(tokenizeSearch(' React + Vue3 React '),['react','vue3']);
  assert.deepEqual(tokenizeSearch('液态  玻璃'),['液态','玻璃']);
  assert.equal(assetSearchText(make('a','Liquid Glass',{tags:['WebGPU']})).includes('webgpu'),true);
});

test('多关键词跨名称、标签、技术和描述进行 AND 匹配，名称权重优先',()=>{
  const a=make('liquid-orb','液态玻璃组件演示',{tags:['Glass'],technologies:['WebGPU']});
  const b=make('glow-note','设计说明',{description:'介绍液态 WebGPU 材质',featured:true});
  const c=make('glass-card','玻璃卡片',{technologies:['HTML']});
  const res=filterAssets([b,c,a],{query:'液态 webgpu'});
  assert.deepEqual(res.map(x=>x.id),['liquid-orb','glow-note']);
  assert.deepEqual(filterAssets([b,c,a],{query:'液态 unknown'}),[]);
});

test('英文和中文材质术语互通，slug 和技术栈允许无连接符搜索',()=>{
  const glass=make('glass-card','毛玻璃卡片',{tags:['Glass','Acrylic']});
  const cn=make('atlas-liquid','Atlas · 液态玻璃');
  const vue=make('vue-3-workbench','Vue 组件体系',{technologies:['Vue 3','TypeScript']});
  assert.deepEqual(filterAssets([glass,cn,vue],{query:'glass'}).map(x=>x.id),['glass-card','atlas-liquid']);
  assert.deepEqual(new Set(filterAssets([glass,cn,vue],{query:'玻璃'}).map(x=>x.id)),new Set(['atlas-liquid','glass-card']));
  assert.deepEqual(filterAssets([glass,cn,vue],{query:'vue3'}).map(x=>x.id),['vue-3-workbench']);
});

test('双语别名保留多词短语、单向匹配和同组英文词的边界',()=>{
  const matches=(query,title)=>filterAssets([make('sample',title)],{query}).length===1;
  assert.deepEqual(tokenizeSearch('International Typographic Style 动效'),['international typographic style','动效']);
  assert.ok(matches('国际主义排版','International Typographic Style'));
  assert.ok(matches('International Typographic Style','国际主义排版'));
  assert.ok(matches('动效','animation'));
  assert.ok(matches('motion','动效'));
  assert.ok(!matches('motion','animation'));
  assert.ok(matches('毛玻璃','mica'));
  assert.ok(!matches('mica','毛玻璃'));
  assert.ok(!matches('constructor','示例'));
});

test('显示真实匹配字段，截断长描述，纯文本片段可安全高亮',()=>{
  const item=make('sample','液态玻璃思考对话框',{technologies:['WebGPU'],tags:['Glass','Dialog']});
  const detail=searchMatchDetail(item,'液态 webgpu');
  assert.deepEqual(detail,{label:'技术',text:'WebGPU'});
  const pieces=highlightSearchText('液态玻璃思考对话框','玻璃');
  assert.deepEqual(pieces,[
    {text:'液态',matched:false},
    {text:'玻璃',matched:true},
    {text:'思考对话框',matched:false}
  ]);
  assert.equal(highlightSearchText('<img src=x> Glass','glass')[0].matched,false);
  const notes=make('notes','技术资料',{description:'A'.repeat(80)+' WebGPU '+'B'.repeat(80)});
  const result=searchMatchDetail(notes,'webgpu');
  assert.equal(result.label,'简介');
  assert.ok(result.text.includes('WebGPU'));
  assert.ok(result.text.length<=62);
});

test('搜索相关性排序不破坏用户指定排序与分类收藏标签筛选',()=>{
  const a=make('a','React 组件',{created:'2026-11-18',tags:['组件库']});
  const b=make('b','技术说明',{created:'2026-11-22',description:'React 开发',featured:true,tags:['教程']});
  assert.deepEqual(filterAssets([b,a],{query:'react'}).map(x=>x.id),['a','b']);
  assert.deepEqual(filterAssets([b,a],{query:'react',sort:'newest'}).map(x=>x.id),['b','a']);
  assert.deepEqual(filterAssets([b,a],{query:'react',sort:'az'}).map(x=>x.id),
    [a,b].sort((x,y)=>x.title.localeCompare(y.title,'zh-CN')).map(x=>x.id));
  assert.deepEqual(filterAssets([b,a],{query:'react',tag:'组件库',favoritesOnly:true},new Set(['a'])).map(x=>x.id),['a']);
  assert.deepEqual(filterAssets([b,a],{query:'react',tag:'组件库',favoritesOnly:true},new Set(['b'])),[]);
});

test('标签候选可以从搜索结果集合生成并保留当前已选择标签',()=>{
  const items=[
    make('vue','Vue 组件',{tags:['Vue','组件库']}),
    make('react','React 组件',{tags:['React','组件库']})
  ];
  const scoped=filterAssets(items,{query:'vue'});
  assert.deepEqual(popularTags(scoped,14,'旧标签'),['组件库','Vue','旧标签']);
});

test('搜索输入使用组合焦点样式',()=>{
  const css=read('assets/ui/controls.css');
  assert.match(css,/\.search-field input:focus,\.search-field input:focus-visible\s*\{\s*outline:none/);
  assert.match(css,/\.search-field:focus-within/);
});

test('归一化缓存不掩盖资产内容、分类名称与数组字段的修改',()=>{
  const item=make('cache-demo','旧标题',{tags:['初始标签'],type:'component'});
  const labels={component:'旧分类'};
  assert.deepEqual(filterAssets([item],{query:'旧标题',labels}),[item]);
  assert.deepEqual(filterAssets([item],{query:'旧分类',labels}),[item]);
  item.title='新标题';
  item.tags[0]='新标签';
  labels.component='新分类';
  assert.deepEqual(filterAssets([item],{query:'旧标题',labels}),[]);
  assert.deepEqual(filterAssets([item],{query:'新标题 新标签 新分类',labels}),[item]);
  assert.deepEqual(filterAssets([item],{query:'旧分类',labels}),[]);
  assert.equal(searchMatchDetail(item,'新标签',labels).text,'新标签');
});
test('特殊查询不会误访问别名表的对象原型',()=>{
  const item=make('test','原型安全测试');
  for(const query of ['constructor','__proto__','toString','hasOwnProperty']){
    assert.deepEqual(filterAssets([item],{query}),[]);
    assert.equal(searchMatchDetail(item,query).label,'名称');
  }
});
test('标签子集保持完整目录在各排序模式下的结果顺序',()=>{
  const assets=Array.from({length:160},(_,i)=>make('asset-'+i,'React '+(i%13),{
    tags:i%3?['组件库']:['动效'],featured:i%5===0,projectId:'project-'+(i%4),
    created:'2026-11-'+String(i%28+1).padStart(2,'0'),technologies:['React','WebGPU']
  }));
  const favorites=new Set(assets.filter((_,i)=>i%2===0).map(item=>item.id));
  for(const sort of ['featured','az','newest','project']){
    const filters={query:'react webgpu',sort,favoritesOnly:true};
    const scoped=filterAssets(assets,filters,favorites);
    for(const tag of ['组件库','动效','缺失标签']){
      assert.deepEqual(scoped.filter(item=>item.tags.includes(tag)),filterAssets(assets,{...filters,tag},favorites));
    }
  }
});

test('三词以上的登记别名优先完整短语并支持双语组合搜索',()=>{
  assert.deepEqual(tokenizeSearch('ARTS and CRAFTS React'),['arts and crafts','react']);
  assert.deepEqual(tokenizeSearch('Editorial Magazine Layout + Vue3'),['editorial magazine layout','vue3']);
  assert.deepEqual(tokenizeSearch('Gen Z Maximalism'),['gen z maximalism']);
  const a=make('editorial','杂志排版',{technologies:['Vue 3']});
  const b=make('craft','工艺美术',{technologies:['React']});
  const c=make('genz','Z世代极繁主义');
  assert.deepEqual(filterAssets([a,b,c],{query:'editorial magazine layout vue3'}),[a]);
  assert.deepEqual(filterAssets([a,b,c],{query:'arts and crafts react'}),[b]);
  assert.deepEqual(filterAssets([a,b,c],{query:'gen z maximalism'}),[c]);
});

test('Tab 不匹配 table 或 stable，Tabs 仍可检索 Tab 控件',()=>{
  const tab=make('nav-tabs','Tabs');
  const table=make('data-table','Stable Table');
  assert.deepEqual(filterAssets([table,tab],{query:'tab'}),[tab]);
  assert.deepEqual(filterAssets([table,tab],{query:'tabs'}),[tab]);
  assert.deepEqual(tokenizeSearch('slider velocity continuity'),['slider','velocity continuity']);
});

test('W17 搜索框提交非空查询，Escape 清空，点击清除后回焦',async t=>{
  // SearchField 是组件展厅的受控输入。主站全局搜索和目录查询分别见 W10 和 W35。
  setupReactDom();
  const {SearchField}=await import('../src/components/SearchField.jsx');
  const submitted=[];
  function Field(){
    const [value,onChange]=useState('');
    return createElement(SearchField,{value,onChange,onSubmit:()=>submitted.push(value)});
  }
  const {document}=globalThis;
  const {container,unmount}=render(createElement(Field));
  t.after(unmount);
  const input=container.querySelector('input');
  input.focus();
  enterText(input,'   ');
  fire(input,'keydown',{key:'Enter'});
  enterText(input,'玻璃');
  fire(input,'keydown',{key:'Enter'});
  assert.deepEqual(submitted,['玻璃']);
  assert.equal(fire(input,'keydown',{key:'Escape'}).defaultPrevented,true);
  assert.equal(input.value,'');
  assert.equal(container.querySelector('.search-clear'),null);
  enterText(input,'动效');
  const clear=container.querySelector('.search-clear[aria-label="清除搜索内容"]');
  clear.focus();
  fire(clear,'click');
  assert.equal(input.value,'');
  assert.ok(document.activeElement===input);
});

test('W35 导入后主动选择带查询的筛选方案，目录显示匹配高亮且保留当前预览',async t=>{
  const {window,get,find,click,select,ids,watchPreview,checkContext}=await mountLibrary(t);
  const checkPreview=watchPreview();
  await click('.directory-filter-toggle');
  await click('.directory-management summary');
  const input=get('.directory-management input[type=file]');
  const backup={format:'ui-vault-directory-presets',version:1,presets:[
    {name:'按名称',filters:{query:'alpha'}},{name:'清空查询',filters:{query:''}}
  ]};
  const files=new window.DataTransfer();
  files.items.add(new window.File([JSON.stringify(backup)],'presets.json',{type:'application/json'}));
  input.files=files.files;
  await act(async()=>{fire(input,'change');});
  assert.deepEqual(ids().sort(),['alpha','beta']);
  assert.equal(find('#gallery mark'),null);
  // 方案携带的自由文本查询需等待按需清单完成后才播报最终计数。
  await act(async()=>select('#directory-preset','按名称'));
  assert.deepEqual(ids(),['alpha']);
  assert.equal(get('#gallery .project-row-title mark').textContent,'alpha');
  assert.equal(get('#results-status').textContent,'搜索“alpha”，找到 1 个项目');
  checkPreview();
  select('#directory-preset','清空查询');
  assert.deepEqual(ids().sort(),['alpha','beta']);
  assert.equal(find('#gallery mark'),null);
  checkPreview();
  checkContext();
});
