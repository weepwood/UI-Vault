import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorkbenchRouter} from '../assets/core/workbench-router.js';
import {writeDirectoryFilters} from '../assets/core/workbench-state.js';
import {DEFAULT_FILTERS,DIRECTORY_PARAMS,readDirectoryFilters} from '../assets/core/workbench-state.js';

test('分类直达链接只分享站点路径和分类，生成时不改变指南、版本、目录或历史',()=>{
 const original='https://example.test/UI-Vault/?asset=alpha&variant=v2&view=start&fav=1&project=demo&q=abc&theme=dark#sample';
 const host=createHost(original);
 const router=createWorkbenchRouter(host);
 const link=router.categoryURL('design-style');
 assert.equal(link.href,'https://example.test/UI-Vault/?category=design-style');
 assert.equal(router.categoryURL('all').href,'https://example.test/UI-Vault/');
 assert.equal(host.location.href,original);
 assert.equal(host.history.calls.length,0);
 const shared=createWorkbenchRouter(createHost(link.href)).read();
 assert.deepEqual(shared,{asset:null,variant:'original',view:'library',filters:{...DEFAULT_FILTERS,category:'design-style'}});
});

function createHost(initial='https://example.test/UI-Vault/?asset=alpha&view=settings&theme=dark#sample'){
  const listeners=new Map();
  const host={
    location:{href:initial},
    addEventListener(name,fn){listeners.set(name,fn);},
    removeEventListener(name,fn){if(listeners.get(name)===fn)listeners.delete(name);},
    history:{state:{persist:true},calls:[]}
  };
  for(const kind of ['push','replace']){
    host.history[kind+'State']=(state,_,url)=>{
      host.history.calls.push({kind,url:String(url),state});
      host.history.state=state;host.location.href=String(url);
    };
  }
  host.backTo=url=>{host.location.href=url;listeners.get('popstate')?.();};
  host.listeners=listeners;
  return host;
}

test('路由同时读取设置视图和项目深链接，忽略未识别的视图值',()=>{
  const host=createHost();
  const router=createWorkbenchRouter(host);
  assert.deepEqual(router.read(),{asset:'alpha',view:'settings',variant:'original',filters:{...DEFAULT_FILTERS}});
  host.location.href='https://example.test/UI-Vault/?asset=demo&view=unknown';
  assert.deepEqual(router.read(),{asset:'demo',view:'library',variant:'original',filters:{...DEFAULT_FILTERS}});
  assert.throws(()=>router.setView('unknown','push'),RangeError);
});

test('项目深链接不删除设置、其他查询参数；更新项目时清理 hash',()=>{
  const host=createHost();
  const router=createWorkbenchRouter(host);
  assert.ok(router.setAsset('beta','push'));
  const current=new URL(host.location.href);
  assert.equal(current.searchParams.get('asset'),'beta');
  assert.equal(current.searchParams.get('view'),'settings');
  assert.equal(current.searchParams.get('theme'),'dark');
  assert.equal(current.hash,'');
  assert.equal(host.history.calls.length,1);
  assert.equal(host.history.state.persist,true);
  assert.equal(router.setAsset('beta','push'),false,'重复路由不应产生历史记录');
  router.setAsset(null,'replace');
  assert.equal(router.read().asset,null);
  assert.equal(host.history.calls.at(-1).kind,'replace');
});

test('设置视图导航保留项目 ID，并支持返回和取消订阅',()=>{
  const host=createHost('https://example.test/UI-Vault/?asset=demo&mode=preview');
  const router=createWorkbenchRouter(host);
  const events=[];
  const unsubscribe=router.subscribe(route=>events.push(route));
  router.setView('settings','push');
  assert.equal(router.read().asset,'demo');
  assert.equal(router.read().view,'settings');
  assert.equal(new URL(host.location.href).searchParams.get('mode'),'preview');
  router.setView('library','push');
  assert.equal(new URL(host.location.href).searchParams.has('view'),false);
  host.backTo('https://example.test/UI-Vault/?view=settings&asset=demo');
  assert.deepEqual(events,[{asset:'demo',view:'settings',variant:'original',filters:{...DEFAULT_FILTERS}}]);
  unsubscribe();
  host.backTo('https://example.test/UI-Vault/');
  assert.equal(events.length,1);
});

test('旧项目状态链接回到资产展示，保留资产深链接',()=>{
 const host=createHost('https://example.test/UI-Vault/?asset=demo&view=operations');
 const router=createWorkbenchRouter(host);
 assert.deepEqual(router.read(),{asset:'demo',view:'library',variant:'original',filters:{...DEFAULT_FILTERS}});
 router.setView('library','push');
 assert.equal(router.read().view,'library');
 assert.equal(router.read().asset,'demo');
 assert.throws(()=>router.setView('operations','push'),RangeError);
 assert.equal(new URL(host.location.href).searchParams.has('view'),false);
});


test('版本深链接可分享，切换资源时清理旧版本，浏览器后退恢复版本',()=>{
  const host=createHost('https://example.test/UI-Vault/?asset=website-style-bauhaus');
  const router=createWorkbenchRouter(host);
  const events=[];const unsubscribe=router.subscribe(route=>events.push(route));
  router.setVariant('landfolio-bauhaus','push');
  assert.equal(router.read().variant,'landfolio-bauhaus');
  assert.equal(router.assetURL('website-style-bauhaus','landfolio-bauhaus').searchParams.get('variant'),'landfolio-bauhaus');
  router.setAsset('website-style-cyberpunk','push');
  assert.equal(router.read().variant,'original');
  host.backTo('https://example.test/UI-Vault/?asset=website-style-bauhaus&variant=landfolio-bauhaus');
  assert.equal(events.at(-1).variant,'landfolio-bauhaus');
  unsubscribe();
});

test('目录查询、分面、筛选、排序与分组写入 URL，分享链接保留目录状态且旧参数不变',()=>{
 const host=createHost('https://example.test/UI-Vault/?asset=alpha&theme=dark#sample');
 const router=createWorkbenchRouter(host);
 const filters={
  category:'component',tag:['工作台','玻璃'],style:'玻璃材质',technology:'React',source:'local',projectId:['p1','p2'],
  reuse:'verified',query:'玻璃 材质',sort:'production',groupBy:'style',favoritesOnly:true,importedOnly:true,curatedOnly:true
 };
 assert.equal(router.setDirectory(filters),true);
 const url=new URL(host.location.href),call=host.history.calls.at(-1);
 assert.equal(call.kind,'replace','目录筛选应使用 replaceState');
 assert.equal(url.searchParams.get('asset'),'alpha');
 assert.equal(url.searchParams.get('theme'),'dark');
 assert.equal(url.hash,'#sample');
 assert.equal(url.searchParams.get('q'),'玻璃 材质');
 assert.equal(url.searchParams.get('category'),'component');
 assert.deepEqual(url.searchParams.getAll('tag'),['工作台','玻璃']);
 assert.deepEqual(url.searchParams.getAll('style'),['玻璃材质']);
 assert.equal(url.searchParams.get('tech'),'React');
 assert.equal(url.searchParams.get('source'),'local');
 assert.deepEqual(url.searchParams.getAll('project'),['p1','p2']);
 assert.equal(url.searchParams.get('reuse'),'verified');
 assert.equal(url.searchParams.has('sort'),false,'非法排序回落默认且不写入 URL');
 assert.equal(url.searchParams.get('group'),'style');
 assert.equal(url.searchParams.get('fav'),'1');
 assert.equal(url.searchParams.get('imported'),'1');
 assert.equal(url.searchParams.get('curated'),'1');
 const route=router.read();
 assert.deepEqual(route.filters,{category:'component',tag:['工作台','玻璃'],style:'玻璃材质',technology:'React',source:'local',projectId:['p1','p2'],reuse:'verified',query:'玻璃 材质',sort:'featured',groupBy:'style',favoritesOnly:true,importedOnly:true,curatedOnly:true});
 // 分享链接沿用 assetURL，保留目录参数；切换到另一个资产不改写筛选。
 const share=router.assetURL('beta','v2');
 assert.equal(share.searchParams.get('asset'),'beta');
 assert.equal(share.searchParams.get('variant'),'v2');
 assert.equal(share.searchParams.get('q'),'玻璃 材质');
 assert.equal(share.searchParams.get('tag')&&share.searchParams.getAll('tag').join(','),'工作台,玻璃');
 // 排序与分组耦合：sort=project 强制 groupBy=project；切回其它排序后允许独立分组。
 assert.equal(router.setDirectory({...filters,sort:'project',groupBy:'style'}),true);
 assert.equal(router.read().filters.sort,'project');
 assert.equal(router.read().filters.groupBy,'project');
 assert.equal(new URL(host.location.href).searchParams.get('group'),'project');
 assert.equal(router.setDirectory({...filters,sort:'az',groupBy:'style'}),true);
 assert.equal(router.read().filters.sort,'az');
 assert.equal(router.read().filters.groupBy,'style');
 // 清空目录条件只移除目录参数，保留资产、主题与 hash；重复清空不产生历史记录。
 assert.equal(router.setDirectory({...DEFAULT_FILTERS}),true);
 const cleared=new URL(host.location.href);
 for(const [,name] of DIRECTORY_PARAMS)assert.equal(cleared.searchParams.has(name),false,name);
 assert.equal(cleared.searchParams.get('asset'),'alpha');
 assert.equal(cleared.searchParams.get('theme'),'dark');
 assert.equal(router.setDirectory({...DEFAULT_FILTERS}),false);
});

test('旧链接与非法目录参数兼容：忽略未知值并回落到默认目录状态',()=>{
 const host=createHost('https://example.test/UI-Vault/?asset=demo&view=operations&sort=bad&group=bad&reuse=bad&tag=%20a%20&tag=a&tag=b&style=a&tech=React&project=p&fav=1&imported=0&curated=true&unknown=1');
 const router=createWorkbenchRouter(host);
 const route=router.read();
 assert.equal(route.asset,'demo');
 assert.equal(route.view,'library');
 assert.equal(route.variant,'original');
 assert.deepEqual(route.filters,{...DEFAULT_FILTERS,tag:['a','b'],style:'a',technology:'React',projectId:'p',favoritesOnly:true,curatedOnly:true});
 assert.equal(new URL(host.location.href).searchParams.get('unknown'),'1','未识别参数应保持原样');
 assert.equal(host.location.href.includes('view=operations')||!host.location.href.includes('view='),true);
});

test('writeDirectoryFilters 只清理目录键并可往返读取，空查询与默认值不写入',()=>{
 const url=writeDirectoryFilters(new URL('https://example.test/UI-Vault/?asset=demo&q=old&tag=old&keep=1'),{...DEFAULT_FILTERS,query:'   '});
 assert.equal(url.searchParams.has('q'),false);
 assert.equal(url.searchParams.has('tag'),false);
 assert.equal(url.searchParams.get('asset'),'demo');
 assert.equal(url.searchParams.get('keep'),'1');
 const round=writeDirectoryFilters(new URL('https://example.test/UI-Vault/'),{category:'effect',query:'动效',tag:['玻璃','渐变'],sort:'newest',groupBy:'category',favoritesOnly:true});
 assert.deepEqual(readDirectoryFilters(round.searchParams),{...DEFAULT_FILTERS,category:'effect',query:'动效',tag:['玻璃','渐变'],sort:'newest',groupBy:'category',favoritesOnly:true});
});

test('新交付能力和旧主组均可分享，收藏 ID 和无关会话字段不会写进链接或历史条目',()=>{
 const host=createHost('https://example.test/UI-Vault/?asset=demo');
 const router=createWorkbenchRouter(host);
 for(const reuse of ['singleFile','standaloneBundle','copyable','installable']){
  router.setDirectory({reuse,favoritesOnly:true,favorites:new Set(['hidden-id']),unrelated:'hidden-id'});
  assert.equal(router.read().filters.reuse,reuse);
  assert.equal(router.read().filters.favoritesOnly,true);
  assert.ok(!host.location.href.includes('hidden-id'));
  assert.ok(!('favorites' in host.history.state.filters));
  assert.ok(!('unrelated' in host.history.state.filters));
 }
});
