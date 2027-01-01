import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act} from 'react';
import {exampleAsset,mountLibrary} from './helpers/workbench-harness.mjs';

const categories=[{id:'component',label:'界面组件'},{id:'effect',label:'动效实验'},{id:'empty',label:'留空分类'}];
const nav='#main .related-components';
const implementations='#dialog-overview .related-implementations button';
const category='#category-nav [data-category="button"]';

test('侧栏分类按完整目录显示计数，折叠、收藏与筛选保留名称、数量及选中态',async t=>{
  const items=['magnetic-button','magnet-button-lab','plain'].map(id=>exampleAsset(id,{tags:['按钮']}));
  items.push(exampleAsset('other',{type:'effect'}));
  const {get,all,find,click,watchPreview,window}=await mountLibrary(t,{items,categories});
  const check=watchPreview();
  const counts=()=>all('#category-nav .filter-count').map(el=>el.textContent);
  assert.deepEqual(counts(),['3','0','0','0','0','0','0','0','0','0','1','0']);
  await click(category);
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.equal(all('#category-nav .is-active').length,1);
  assert.equal(get(category).getAttribute('aria-label'),'按钮');
  assert.equal(get(category).getAttribute('aria-description'),'3 项资源');
  assert.equal(new URL(window.location.href).searchParams.get('category'),'button');
  await click('#preview-favorite');
  await click('[data-favorites="toggle"]');
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.equal(new URL(window.location.href).searchParams.get('fav'),'1');
  assert.equal(all('#gallery [data-open]').length,1);
  await click('#nav-collapse-toggle');
  assert.deepEqual(counts(),['3','0','0','0','0','0','0','0','0','0','1','0']);
  await click(category);
  assert.equal(get('[data-favorites="toggle"]').getAttribute('aria-pressed'),'true');
  await click('[data-favorites="toggle"]');
  assert.equal(get('[data-favorites="toggle"]').getAttribute('aria-pressed'),'false');
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.equal(get(category).title,'按钮');
  check();
  await click('#category-nav [data-category="input"]');
  assert.equal(get('#empty').hidden,false);
  assert.equal(find(nav),null);
  assert.deepEqual(counts(),['3','0','0','0','0','0','0','0','0','0','1','0']);
});

test('预览没有常驻相关栏，弹窗内切换家族实现保留分类、深链接和历史',async t=>{
  const items=[exampleAsset('menu-button-lab'),exampleAsset('plain'),
    exampleAsset('dropdown-menu',{type:'effect',title:'下拉菜单'})];
  const {get,find,all,click,window,watchPreview,navigations,requests}=await mountLibrary(t,{items,categories});
  const frame=get('#preview-stage iframe'),check=watchPreview(),{history}=window;
  assert.equal(find(nav),null);
  await click(category);
  const length=history.length;
  await click('#preview-info');
  assert.equal(find(nav),null);
  assert.deepEqual(all(implementations).map(el=>el.textContent),['下拉菜单']);
  assert.equal(history.length,length);
  assert.equal(requests.length,0);
  check();
  await click(implementations);
  assert.equal(get('#project-dialog').open,false);
  assert.equal(get('#preview-title').textContent,'下拉菜单');
  const url=new URL(window.location.href);
  assert.equal(url.searchParams.get('asset'),'dropdown-menu');
  assert.equal(url.searchParams.get('category'),'button');
  assert.equal(history.length,length+1);
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.ok(get('#preview-stage iframe')===frame);
  assert.deepEqual(navigations,[new URL(items[2].preview,url).href]);
  act(()=>history.back());
  assert.equal(get('#preview-title').textContent,items[0].title);
  act(()=>history.forward());
  assert.equal(get('#preview-title').textContent,'下拉菜单');
  assert.equal(history.length,length+1);
  assert.equal(find(nav),null);
});

test('手机切换分类保留目录和焦点，选择具体样式后才返回预览',async t=>{
  const {window,document,get,click,watchPreview}=await mountLibrary(t,{categories});
  const original={width:window.innerWidth,height:window.innerHeight},check=watchPreview();
  t.after(()=>window.happyDOM.setViewport(original));
  act(()=>window.happyDOM.setViewport({width:390,height:844}));
  await click('#menu-toggle');
  assert.ok(get('#preview-stage').closest('[inert]'));
  get(category).focus();
  await click(category);
  await new Promise(resolve=>window.requestAnimationFrame(resolve));
  assert.equal(get('#menu-toggle').getAttribute('aria-expanded'),'true');
  assert.ok(document.activeElement===get(category));
  assert.ok(get('#preview-stage').closest('[inert]'));
  await click('#gallery [data-open="alpha"]');
  assert.equal(get('#menu-toggle').getAttribute('aria-expanded'),'false');
  assert.equal(get('#preview-stage').closest('[inert]'),null);
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  check();
});

test('紧凑手机样式保留分类的触控高度、选中态和等宽数字',async t=>{
  const {get,window,document,click}=await mountLibrary(t);
  const original={width:window.innerWidth,height:window.innerHeight};
  const style=document.createElement('style');
  t.after(()=>{style.remove();window.happyDOM.setViewport(original);});
  act(()=>window.happyDOM.setViewport({width:390,height:280}));
  await click('#menu-toggle');
  await click(category);
  await new Promise(resolve=>window.requestAnimationFrame(resolve));
  document.documentElement.dataset.density='compact';
  // 按主站实际导入顺序检查级联。模拟 DOM 只能检查样式，不测量浏览器几何。
  const css=file=>readFileSync(new URL('../assets/'+file,import.meta.url),'utf8');
  style.textContent=css('styles.css').replace(/^@import url\("\.\/([^"]+)"\);/gm,
    (_,path)=>path.startsWith('ui/')?css(path):'');
  document.head.append(style);
  const computed=selector=>window.getComputedStyle(get(selector));
  assert.ok(parseFloat(computed(category).minHeight)>=44);
  assert.match(computed(category).boxShadow,/inset/);
  assert.equal(computed(category+' .filter-count').fontVariantNumeric,'tabular-nums');
});

test('从目录切换项目重置变体，历史可恢复原版本与预览地址',async t=>{
  const version={id:'alt',label:'备选',preview:'demos/alpha/alt.html',code:'demos/alpha/alt.html'};
  const items=[exampleAsset('alpha',{versions:[version]}),exampleAsset('beta')];
  const {get,click,window}=await mountLibrary(t,{items});
  await click('#asset-version + [aria-haspopup=listbox]');
  await click('#asset-version-listbox [data-value="alt"]');
  const before=window.location.href,frame=get('#preview-stage iframe');
  assert.equal(new URL(before).searchParams.get('variant'),'alt');
  await click('[data-open="beta"]');
  assert.equal(new URL(window.location.href).searchParams.has('variant'),false);
  assert.equal(get('#preview-title').textContent,'beta');
  act(()=>window.history.back());
  assert.equal(window.location.href,before);
  assert.ok(get('#preview-stage iframe')===frame);
  assert.equal(frame.dataset.previewUrl,new URL(version.preview,before).href);
});

test('源码和预览都没有相关栏，切换目录项沿用源码视图，只读取选中的文件',async t=>{
  const items=['menu-button-lab','plain','dropdown-menu'].map(id=>exampleAsset(id,{copyable:true}));
  const {get,find,click,watchPreview,requests}=await mountLibrary(t,{items,fetchFile:({path})=>new Response(path)});
  const check=watchPreview();
  assert.equal(requests.length,0);
  assert.equal(find(nav),null);
  await click('#code-tab');
  assert.equal(find(nav),null);
  assert.equal(get('#inline-source-code').textContent,'/UI-Vault/'+items[0].code);
  check();
  await click('[data-open="plain"]');
  assert.equal(get('#code-tab').getAttribute('aria-selected'),'true');
  assert.equal(get('#preview-source').hidden,false);
  assert.equal(get('#inline-source-code').textContent,'/UI-Vault/'+items[1].code);
  assert.deepEqual(requests.map(r=>r.path),items.slice(0,2).map(item=>'/UI-Vault/'+item.code));
  assert.equal(find(nav),null);
  await click('#preview-tab');
  assert.equal(find(nav),null);
});

test('仅剩自身、私有候选或其他分类时整区不渲染，私有视图不显示公共推荐',async t=>{
  const items=[exampleAsset('single'),exampleAsset('archived',{privateSnapshot:true}),
    exampleAsset('live',{privateLive:true}),exampleAsset('other',{type:'effect'})];
  const {find,click}=await mountLibrary(t,{items,categories});
  for(const {id} of items){
    await click('[data-open="'+id+'"]');
    assert.equal(find(nav),null);
    assert.equal(find('#related-title'),null);
  }
});
