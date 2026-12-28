import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act} from 'react';
import {fire} from './helpers/react-harness.mjs';
import {exampleAsset,mountLibrary} from './helpers/workbench-harness.mjs';

const categories=[{id:'component',label:'界面组件'},{id:'effect',label:'动效实验'},{id:'empty',label:'留空分类'}];
const nav='#main > .related-components';
const buttons=nav+' .related-items button';
const category='#category-nav [data-category="component"]';

test('侧栏分类按完整目录显示计数，折叠、收藏与筛选保留名称、数量及选中态',async t=>{
  const items=['menu-button-lab','dropdown-menu','plain'].map(id=>exampleAsset(id));
  items.push(exampleAsset('other',{type:'effect'}));
  const {get,all,find,click,watchPreview,window}=await mountLibrary(t,{items,categories});
  const check=watchPreview();
  const counts=()=>all('#category-nav .filter-count').map(el=>el.textContent);
  assert.deepEqual(counts(),['3','1','0']);
  await click(category);
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.equal(all('#category-nav .is-active').length,1);
  assert.equal(get(category).getAttribute('aria-label'),'界面组件');
  assert.equal(get(category).getAttribute('aria-description'),'3 项资源');
  assert.equal(new URL(window.location.href).searchParams.get('category'),'component');
  await click('#preview-favorite');
  await click('[data-favorites="toggle"]');
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.equal(new URL(window.location.href).searchParams.get('fav'),'1');
  assert.equal(all('#gallery [data-open]').length,1);
  await click('#nav-collapse-toggle');
  assert.deepEqual(counts(),['3','1','0']);
  await click(category);
  assert.equal(get('[data-favorites="toggle"]').getAttribute('aria-pressed'),'true');
  await click('[data-favorites="toggle"]');
  assert.equal(get('[data-favorites="toggle"]').getAttribute('aria-pressed'),'false');
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.equal(get(category).title,'界面组件');
  check();
  await click('#category-nav [data-category="empty"]');
  assert.equal(get('#empty').hidden,false);
  assert.equal(find(nav),null);
  assert.deepEqual(counts(),['3','1','0']);
});

test('预览相关导航按登记分类显示名称，键盘移动不导航，确认后深链、焦点和前进后退一致',async t=>{
  const items=[
    exampleAsset('menu-button-lab'),
    exampleAsset('plain',{title:'<b>标题</b>'}),
    exampleAsset('dropdown-menu',{type:'effect',title:'下拉菜单'}),
    exampleAsset('last')
  ];
  const {get,find,all,click,document,window,watchPreview,navigations,requests}=await mountLibrary(t,{items,categories});
  const frame=get('#preview-stage iframe'),check=watchPreview(),{history}=window;
  await click(category);
  assert.equal(all(nav).length,1);
  assert.equal(get('#related-title').textContent,'相关组件');
  assert.deepEqual(all(buttons).map(b=>[b.title,b.querySelector('small').textContent]),[
    ['下拉菜单','动效实验'],['<b>标题</b>','界面组件'],['last','界面组件']
  ]);
  assert.equal(find(nav+' b'),null);
  const entries=all(buttons),length=history.length;
  entries[0].focus();
  for(const [key,i] of [['ArrowRight',1],['End',2],['ArrowLeft',1],['Home',0]]){
    assert.equal(fire(document.activeElement,'keydown',{key}).defaultPrevented,true);
    assert.ok(document.activeElement===entries[i]);
  }
  assert.equal(fire(entries[0],'keydown',{key:'Tab'}).defaultPrevented,false);
  assert.equal(fire(entries[0],'keydown',{key:'ArrowLeft',altKey:true}).defaultPrevented,false);
  assert.equal(history.length,length);
  assert.equal(requests.length,0);
  check();
  await click(buttons);
  await new Promise(resolve=>window.requestAnimationFrame(resolve));
  assert.ok(document.activeElement===get('#preview-title'));
  assert.equal(get('#preview-title').textContent,'下拉菜单');
  const url=new URL(window.location.href);
  assert.equal(url.searchParams.get('asset'),'dropdown-menu');
  assert.equal(url.searchParams.get('category'),'component');
  assert.equal(history.length,length+1);
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  assert.equal(get(buttons).title,items[0].title);
  assert.ok(get('#preview-stage iframe')===frame);
  assert.deepEqual(navigations,[new URL(items[2].preview,url).href]);
  act(()=>history.back());
  assert.equal(get('#preview-title').textContent,items[0].title);
  assert.equal(get(buttons).title,'下拉菜单');
  act(()=>history.forward());
  assert.equal(get('#preview-title').textContent,'下拉菜单');
  assert.equal(history.length,length+1);
});

test('手机切换分类后关闭目录并归还焦点，相关导航在目录打开时不可操作',async t=>{
  const {window,document,get,click,watchPreview}=await mountLibrary(t,{categories});
  const original={width:window.innerWidth,height:window.innerHeight},check=watchPreview();
  t.after(()=>window.happyDOM.setViewport(original));
  act(()=>window.happyDOM.setViewport({width:390,height:844}));
  await click('#menu-toggle');
  assert.ok(get(nav).closest('[inert]'));
  get(category).focus();
  await click(category);
  await new Promise(resolve=>window.requestAnimationFrame(resolve));
  assert.equal(get('#menu-toggle').getAttribute('aria-expanded'),'false');
  assert.ok(document.activeElement===get('#menu-toggle'));
  assert.equal(get(nav).closest('[inert]'),null);
  assert.equal(get(category).getAttribute('aria-pressed'),'true');
  check();
});

test('紧凑手机样式保留分类与相关项的触控高度、等宽数字和横向滚动',async t=>{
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
  assert.ok(parseFloat(computed(buttons).minHeight)>=44);
  assert.equal(computed(nav+' .related-items').overflowX,'auto');
  assert.equal(computed('#main').overflowY,'auto');
});

test('切换相关项重置变体和短屏滚动位置，历史可恢复原版本与预览地址',async t=>{
  const version={id:'alt',label:'备选',preview:'demos/alpha/alt.html',code:'demos/alpha/alt.html'};
  const items=[exampleAsset('alpha',{versions:[version]}),exampleAsset('beta')];
  const {get,click,window}=await mountLibrary(t,{items});
  await click('#asset-version + [aria-haspopup=listbox]');
  await click('#asset-version-listbox [data-value="alt"]');
  const before=window.location.href,frame=get('#preview-stage iframe');
  assert.equal(new URL(before).searchParams.get('variant'),'alt');
  get('#main').scrollTop=70;
  await click(buttons);
  assert.equal(get('#main').scrollTop,0);
  assert.equal(new URL(window.location.href).searchParams.has('variant'),false);
  assert.equal(get('#preview-title').textContent,'beta');
  act(()=>window.history.back());
  assert.equal(window.location.href,before);
  assert.ok(get('#preview-stage iframe')===frame);
  assert.equal(frame.dataset.previewUrl,new URL(version.preview,before).href);
});

test('项目说明保留家族导航，不把同分类补足项误标成同一实现',async t=>{
  const items=['menu-button-lab','plain','dropdown-menu'].map(id=>exampleAsset(id));
  const {all,click,watchPreview}=await mountLibrary(t,{items});
  const check=watchPreview();
  assert.equal(all(buttons).length,2);
  await click('#preview-info');
  assert.deepEqual(all('#dialog-overview .related-implementations button').map(el=>el.textContent),['dropdown-menu']);
  await click('#dialog-close');
  check();
});

test('源码与预览共享一组相关入口，切换资产沿用源码视图，只读取选中的文件',async t=>{
  const items=['menu-button-lab','plain','dropdown-menu'].map(id=>exampleAsset(id,{copyable:true}));
  const {get,all,click,watchPreview,requests}=await mountLibrary(t,{items,fetchFile:({path})=>new Response(path)});
  const check=watchPreview(),entry=get(nav);
  assert.equal(requests.length,0);
  await click('#code-tab');
  assert.equal(all(nav).length,1);
  assert.ok(entry===get(nav));
  assert.equal(all(buttons).length,2);
  assert.equal(get('#inline-source-code').textContent,'/UI-Vault/'+items[0].code);
  check();
  await click(buttons);
  assert.equal(get('#code-tab').getAttribute('aria-selected'),'true');
  assert.equal(get('#preview-source').hidden,false);
  assert.equal(get('#inline-source-code').textContent,'/UI-Vault/'+items[2].code);
  assert.deepEqual(requests.map(r=>r.path),[items[0],items[2]].map(item=>'/UI-Vault/'+item.code));
  assert.equal(get(buttons).title,'menu-button-lab');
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
