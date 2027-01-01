import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createElement} from 'react';
import {render,fire} from './helpers/react-harness.mjs';
import {enterText,mountCatalog,panelAction} from './helpers/workbench-harness.mjs';
import {CompactSearchPanel} from '../src/components/CompactSearchPanel.jsx';
import {PreviewFrame} from '../src/components/PreviewFrame.jsx';
import {encodeAssetIndex,detailShardOf,detailShardPath,DETAIL_SHARD_FORMAT} from '../assets/core/catalog-manifest.js';
import {searchCommandAssets} from '../assets/core/global-search.js';

const labels={component:'界面组件'};
const sample={id:'test-widget',title:'侧栏选择器',subtitle:'Sidebar',type:'component',
  projectId:'ui-vault',tags:[],technologies:['HTML'],source:'local',created:'2026-01-01'};
const query=labels.component;
const items=searchCommandAssets([sample],query,labels);
const panel=props=>createElement(CompactSearchPanel,{
  labels,value:query,items,loading:false,onChoose(){},onClose(){},onChange(){},...props
});

test('全局搜索按中文分类匹配时，次行解释使用同一分类映射，而不是名称',()=>{
  const inputRef={current:null};
  const {container,rerender,unmount}=render(panel({inputRef}));
  try{
    assert.equal(items.length,1);
    const reason=()=>container.querySelector('.asset-delivery-context').textContent;
    assert.equal(reason(),'分类 · 界面组件');
    rerender(panel({inputRef,labels:{component:'其他分类'}}));
    assert.doesNotMatch(reason(),/分类 · 界面组件/);
  }finally{unmount();}
});

test('目录失败不误报空结果或接受旧选项；重试保留查询、焦点，成功后恢复选择',()=>{
  const inputRef={current:null};
  let attempts=0,chosen='';
  const onRetry=()=>attempts++;
  const onChoose=id=>{chosen=id;};
  const view=extra=>panel({inputRef,onRetry,onChoose,...extra});
  const {container,rerender,unmount}=render(view({error:'项目目录加载超时，请重试。'}));
  const find=selector=>container.querySelector(selector);
  const unavailable=()=>{
    assert.doesNotMatch(container.textContent,/没有找到|匹配 0 项|清空并查看推荐|显示更多/);
    assert.equal(find('[role=option]'),null);
    assert.equal(inputRef.current.getAttribute('aria-activedescendant'),null);
    fire(inputRef.current,'keydown',{key:'Enter'});
    assert.equal(chosen,'');
  };
  try{
    assert.match(container.textContent,/项目目录加载超时/);
    unavailable();
    const retry=find('.command-palette-retry');
    retry.focus();fire(retry,'click');
    assert.equal(attempts,1);
    rerender(view({loading:true}));
    assert.equal(find('.command-palette-retry'),null);
    assert.match(container.textContent,/正在加载/);
    unavailable();
    rerender(view({}));
    assert.equal(inputRef.current,container.ownerDocument.activeElement);
    assert.equal(inputRef.current.value,query);
    assert.equal(inputRef.current.getAttribute('aria-activedescendant'),'command-result-0');
    fire(inputRef.current,'keydown',{key:'Enter'});
    assert.equal(chosen,sample.id);
  }finally{unmount();}
});

test('失败时空目录不显示推荐入口；只有成功查询无匹配时可清空并查看推荐',()=>{
  const inputRef={current:null};
  const view=error=>panel({inputRef,items:[],error});
  const {container,rerender,unmount}=render(view('无法载入目录'));
  try{
    assert.doesNotMatch(container.textContent,/没有找到|清空并查看推荐|匹配 0 项/);
    rerender(view(null));
    assert.match(container.textContent,/没有找到匹配的项目/);
    assert.ok(container.querySelector('.command-palette-reset'));
  }finally{unmount();}
});

const variant={id:'alternate',label:'备选',preview:'demos/test-widget/alternate.html',code:'demos/test-widget/alternate.html'};
const manifests={
  'assets.json':[{...sample,description:'测试组件',preview:'demos/test-widget/index.html',code:'demos/test-widget/index.html',versions:[variant]}],
  'categories.json':[{id:sample.type,label:query}],
  'projects.json':[{id:sample.projectId,name:'UI Vault'}]
};
// 模拟仍只部署完整清单的宿主，每轮应恰好回退一次。
const paths=[...Object.keys(manifests),'assets.index.json'].sort();

const buttons={预览:'#preview-stage button',目录:'#clear-filters',搜索:'.command-palette-retry'};
for(const [failure,file,problem,message,entry] of [
  ['HTTP 503','assets.json',()=>new Response(null,{status:503}),/目录请求失败/,'预览'],
  ['JSON 语法错误','categories.json',()=>new Response('<html>'),/数据格式不正确/,'目录'],
  ['无法解码','assets.json',()=>Response.json({format:'unknown'}),/数据格式不正确/,'搜索'],
  ['项目记录无效','projects.json',()=>Response.json([null]),/数据格式不正确/,'预览'],
  ['超时','projects.json',null,/目录加载超时/,'搜索']
]){
  test(file+' '+failure+'，从'+entry+'原位重试只取一次索引与三份旧清单',async t=>{
    const search=entry==='搜索';
    const route='/?asset='+sample.id+'&variant='+variant.id+(search?'&view=settings':'');
    const pending=Promise.withResolvers();
    const requests=[];
    let retrying=false;
    if(!problem){
      t.mock.timers.enable({apis:['setTimeout']});
      // Node 22 首次使用 MockTimers 时会在 nextTick 通过 console.error 输出实验性警告。
      // 先让 Node 输出警告，再从工作台挂载前开始计数。
      await new Promise(resolve=>process.nextTick(resolve));
    }
    const errors=t.mock.method(console,'error',()=>{});
    const {find,checkContext}=await mountCatalog(t,route,(path,signal)=>{
      requests.push({path,signal});
      if(path==='assets.index.json'||path==='search-pinyin.json')return new Response('',{status:404});
      if(!retrying&&path===file)return problem?problem():pending.promise;
      return Response.json(manifests[path]);
    });
    const {document,location}=globalThis;
    if(!problem){
      assert.match(find('#preview-title').textContent,/正在加载/);
      act(()=>t.mock.timers.tick(20000));
    }
    checkContext();
    assert.deepEqual(requests.map(r=>r.path).sort(),paths);
    assert.ok(requests.every(r=>r.signal.aborted));
    assert.equal(find('#empty').hidden,false);
    assert.match(find('#empty-message').textContent,message);
    assert.match(find('#preview-stage').textContent,message);
    assert.equal(find('#preview-title').textContent,'目录加载失败');
    assert.doesNotMatch(find('#main').textContent,/没有匹配|清除筛选/);
    let input;
    if(search){
      await panelAction('#preview-search',()=>fire(document,'keydown',{key:'k',ctrlKey:true}));
      input=find('#compact-search-dialog input');
      enterText(input,sample.title);
      assert.match(find('.command-palette-problem').textContent,message);
      assert.equal(find('#compact-search-dialog [data-command-id]'),null);
    }
    const button=find(buttons[entry]);
    retrying=true;
    act(()=>{button.focus();button.click();button.click();});
    checkContext();
    assert.equal(find('#empty').hidden,true);
    assert.match(find('#preview-title').textContent,/正在加载/);
    assert.match(find('#preview-stage').textContent,/正在加载/);
    await act(async()=>{});
    if(!problem){
      // 模拟不理会 abort 的过期响应，不能把已恢复的目录覆盖成错误状态。
      await act(async()=>pending.resolve(Response.json([null])));
    }
    checkContext();
    // 打开命令面板另取一次可选拼音索引。缺失时继续使用元数据，不参与目录重试。
    assert.deepEqual(requests.slice(paths.length).map(r=>r.path).sort(),search?[...paths,'search-pinyin.json']:paths);
    assert.equal(find('#preview-title').textContent,sample.title);
    assert.equal(find('#preview-stage iframe').getAttribute('src'),new URL(variant.preview,location.href).href);
    if(search){
      assert.equal(document.activeElement,input);
      assert.equal(input.value,sample.title);
      assert.match(find('#compact-search-dialog').textContent,/匹配 1 项/);
    }
    assert.equal(errors.mock.callCount(),problem?1:0);
  });
}

test('目录有效但深链接失效时提供搜索，不重试目录或跳到首项',async t=>{
  const requests=[];
  const {find,checkContext}=await mountCatalog(t,'/?asset=retired',path=>{
    requests.push(path);
    if(path==='assets.index.json'||path==='search-pinyin.json')return new Response('',{status:404});
    return Response.json(manifests[path]);
  });
  assert.equal(find('#preview-title').textContent,'未找到项目');
  assert.equal(find('#preview-stage iframe'),null);
  const search=find('#preview-stage button');
  assert.equal(search.textContent,'搜索项目');
  await panelAction('#preview-search',()=>fire(search,'click'));
  assert.ok(find('#compact-search-dialog input'));
  assert.deepEqual(requests.sort(),[...paths,'search-pinyin.json']);
  checkContext();
});

test('iframe 加载仅绘制进度条并播报状态，异常与加载完成时清除进度',t=>{
  const {container,unmount}=render(createElement(PreviewFrame,{asset:manifests['assets.json'][0],mode:'fluid'}));
  t.after(unmount);
  const frame=container.querySelector('iframe');
  const status=container.querySelector('.sr-only[role="status"]');
  assert.equal(status.textContent,'正在加载预览…');
  assert.equal(container.querySelector('.preview-progress').getAttribute('aria-hidden'),'true');
  assert.equal(container.querySelector('.preview-loading-label,.preview-recovery'),null);
  act(()=>frame.dispatchEvent(new globalThis.window.Event('error')));
  assert.equal(status.textContent,'');
  assert.equal(container.querySelector('.preview-progress'),null);
  assert.ok(container.querySelector('.preview-recovery button'));
  act(()=>frame.dispatchEvent(new globalThis.window.Event('load')));
  assert.equal(container.querySelector('.preview-progress,.preview-recovery'),null);
  assert.equal(status.textContent,'');
  assert.equal(container.querySelector('iframe'),frame);
});

test('iframe 超时后仅重试当前预览，沿用原节点且不触发目录重试',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const onRetryCatalog=t.mock.fn();
  const {container,unmount}=render(createElement(PreviewFrame,{
    asset:manifests['assets.json'][0],mode:'fluid',onRetryCatalog
  }));
  t.after(unmount);
  const frame=container.querySelector('iframe');
  act(()=>t.mock.timers.tick(12000));
  assert.equal(frame.dataset.previewStatus,'timeout');
  assert.equal(container.querySelector('.preview-progress'),null);
  assert.equal(container.querySelector('.sr-only[role="status"]').textContent,'');
  const retry=container.querySelector('.preview-recovery button');
  assert.equal(retry.textContent,'重试预览');
  fire(retry,'click');
  assert.equal(container.querySelector('iframe'),frame);
  assert.equal(frame.dataset.previewStatus,'pending');
  assert.equal(container.querySelector('.sr-only[role="status"]').textContent,'正在加载预览…');
  assert.equal(container.querySelector('.preview-recovery'),null);
  assert.equal(new URL(frame.src).searchParams.get('ui-vault-retry'),'1');
  assert.equal(onRetryCatalog.mock.callCount(),0);
});

const primary=manifests['assets.json'][0];
const secondary={...primary,id:'other-asset',title:'新资产',preview:'demos/other/index.html',code:'demos/other/index.html',description:'新资产详情'};
function detailResponse(asset){
  return Response.json({format:DETAIL_SHARD_FORMAT,bucket:detailShardOf(asset.id),assets:{[asset.id]:{description:asset.description}}});
}

test('索引信封合法但记录损坏时只回退一次，完整清单仍须有正文',async t=>{
  const badIndex=encodeAssetIndex([{...primary,tags:null}]);
  const requests=[];
  const {find,checkContext}=await mountCatalog(t,'/?asset='+primary.id,(path)=>{
    requests.push(path);
    return Response.json(path==='assets.index.json'?badIndex:manifests[path]);
  });
  assert.deepEqual(requests.sort(),paths);
  assert.equal(find('#preview-ai-copy').disabled,false);
  checkContext();
});

test('快速切换资产中止旧详情，迟到的分片不改变当前预览或触发完整回退',async t=>{
  const gate=Promise.withResolvers(),requests=[];
  const index=encodeAssetIndex([primary,secondary]);
  const first=detailShardPath(detailShardOf(primary.id)).slice('content/'.length);
  const second=detailShardPath(detailShardOf(secondary.id)).slice('content/'.length);
  assert.notEqual(first,second);
  let previous;
  const {find}=await mountCatalog(t,'/?asset='+primary.id,(path,signal)=>{
    requests.push(path);
    if(path===first){previous=signal;return gate.promise;}
    if(path===second)return detailResponse(secondary);
    return Response.json(path==='assets.index.json'?index:manifests[path]);
  });
  const frame=find('#preview-stage iframe');
  assert.equal(find('#preview-ai-copy').disabled,true);
  await act(async()=>find('[data-open="other-asset"]').click());
  assert.ok(previous.aborted);
  assert.equal(find('#preview-title').textContent,secondary.title);
  assert.equal(find('#preview-ai-copy').disabled,false);
  await act(async()=>gate.resolve(detailResponse(primary)));
  assert.equal(find('#preview-stage iframe'),frame);
  assert.equal(find('#preview-title').textContent,secondary.title);
  assert.equal(requests.filter(p=>p==='assets.json').length,0);
  assert.equal(requests.filter(p=>p===second).length,1);
});

test('详情和回退都失败时保留预览，重试只请求当前桶，成功后才允许 AI 复制',async t=>{
  const index=encodeAssetIndex([primary]);
  const requests=[];
  const shard=detailShardPath(detailShardOf(primary.id)).slice('content/'.length);
  const {find,checkContext}=await mountCatalog(t,'/?asset='+primary.id,(path)=>{
    requests.push(path);
    if(path===shard)return requests.filter(p=>p===shard).length===1?new Response('',{status:503}):detailResponse(primary);
    if(path==='assets.json')return Response.json([secondary]);
    if(path==='assets.index.json')return Response.json(index);
    if(path.endsWith('.html'))return new Response('示例');
    return Response.json(manifests[path]);
  });
  const frame=find('#preview-stage iframe');
  assert.ok(frame);
  assert.equal(find('#preview-ai-copy').disabled,true);
  await panelAction('#preview-info',()=>find('#preview-info').click());
  const retry=find('#dialog-overview [role="alert"] button');
  assert.equal(retry.textContent,'重新加载详情');
  await act(async()=>retry.click());
  assert.equal(find('#dialog-overview [role="alert"] button'),null);
  assert.equal(find('#preview-ai-copy').disabled,false);
  assert.equal(find('#preview-stage iframe'),frame);
  for(const path of ['assets.index.json','assets.json','categories.json','projects.json'])assert.equal(requests.filter(p=>p===path).length,1);
  assert.equal(requests.filter(p=>p===shard).length,2);
  checkContext();
});

function layeredCatalog(t,loadFull,firstRequest){
  const full=[primary,{...secondary,reuseNotes:['别名命中'],tuningPoints:['调参命中']}];
  const requests=[];
  const index=encodeAssetIndex(full);
  const shard=detailShardPath(detailShardOf(primary.id)).slice('content/'.length);
  return mountCatalog(t,'/?asset='+primary.id,(path,signal)=>{
    requests.push(path);
    if(path==='assets.index.json')return Response.json(index);
    if(path===shard)return firstRequest?firstRequest():detailResponse(primary);
    if(path==='assets.json')return loadFull(full,signal);
    if(path==='search-pinyin.json')return new Response('',{status:404});
    return Response.json(manifests[path]);
  }).then(result=>({...result,requests,full}));
}

test('只筛选不读全文，首次输入共享请求，简介、复用说明和调参点均按最新查询检索',async t=>{
  const gate=Promise.withResolvers();
  const {find,requests,full,checkContext}=await layeredCatalog(t,()=>gate.promise);
  const frame=find('#preview-stage iframe');
  await panelAction('#preview-search',()=>find('#preview-search').click());
  const input=find('#compact-search-input');
  await act(async()=>enterText(input,'fav:false'));
  assert.equal(requests.includes('assets.json'),false);
  await act(async()=>enterText(input,'测试组件'));
  // 只加载了首项所在的桶。不能拿已打开的正文给首项额外加分。
  assert.equal(input.getAttribute('aria-busy'),'true');
  assert.equal(find('[data-command-id]'),null);
  assert.match(find('.command-palette-empty').textContent,/正在检索全文/);
  await act(async()=>enterText(input,'fav:false 新资产详情'));
  await act(async()=>gate.resolve(Response.json(full)));
  assert.equal(input.hasAttribute('aria-busy'),false);
  assert.equal(find('[data-command-id]').dataset.commandId,secondary.id);
  for(const term of ['别名命中','调参命中','测试组件']){
    await act(async()=>enterText(input,term));
    assert.equal(find('[data-command-id]').dataset.commandId,term==='测试组件'?primary.id:secondary.id);
  }
  assert.equal(requests.filter(p=>p==='assets.json').length,1);
  assert.equal(find('#preview-stage iframe'),frame);
  checkContext();
});

test('全文和索引不匹配时保留元数据检索，原位重试补齐全文，不采纳回退清单的预览路径',async t=>{
  let attempts=0;
  const {find,checkContext}=await layeredCatalog(t,full=>Response.json(++attempts===1?[primary]:full.map(a=>({...a,preview:'demos/other/index.html'}))));
  const frame=find('#preview-stage iframe'),url=frame.src;
  await panelAction('#preview-search',()=>find('#preview-search').click());
  const input=find('#compact-search-input');
  await act(async()=>enterText(input,primary.title));
  assert.equal(find('[data-command-id]').dataset.commandId,primary.id);
  assert.match(find('#compact-search-dialog').textContent,/当前仅检索索引/);
  await act(async()=>enterText(input,'新资产详情'));
  assert.equal(find('[data-command-id]'),null);
  assert.equal(attempts,1);
  await act(async()=>find('.command-palette-retry').click());
  assert.equal(attempts,2);
  assert.equal(input.ownerDocument.activeElement,input);
  assert.equal(find('[data-command-id]').dataset.commandId,secondary.id);
  assert.equal(find('.command-palette-retry'),null);
  assert.equal(find('#preview-stage iframe'),frame);
  assert.equal(frame.src,url);
  checkContext();
});

test('分片失败和全文检索共用一次完整清单请求，工作台卸载会取消在途请求',async t=>{
  const gate=Promise.withResolvers();
  let signal;
  const {find,requests,dispose}=await layeredCatalog(t,(_,s)=>{signal=s;return gate.promise;},()=>new Response('',{status:503}));
  assert.equal(find('#preview-ai-copy').disabled,true);
  await panelAction('#preview-search',()=>find('#preview-search').click());
  await act(async()=>enterText(find('#compact-search-input'),'别名命中'));
  assert.equal(requests.filter(p=>p==='assets.json').length,1);
  assert.equal(signal.aborted,false);
  dispose();
  assert.equal(signal.aborted,true);
  await act(async()=>gate.resolve(Response.json([secondary])));
});

function directoryLink(t,route,load){
  const full=[primary,secondary];
  return mountCatalog(t,route,path=>{
    if(path==='assets.index.json')return Response.json(encodeAssetIndex(full));
    if(path==='assets.json')return load(full);
    if(path.startsWith('assets.detail-'))return detailResponse(primary);
    return Response.json(manifests[path]);
  });
}

test('只带目录查询的链接在正文就绪前不报零命中，失败后可重试并选中首个结果',async t=>{
  const gate=Promise.withResolvers();
  let requests=0;
  const route='/?q='+encodeURIComponent('新资产详情');
  const {find,checkContext}=await directoryLink(t,route,full=>++requests===1?gate.promise:Response.json(full));
  for(const selector of ['#results-status','#empty-message','#preview-title','#preview-stage']){
    assert.match(find(selector).textContent,/正在检索全文/);
  }
  assert.notEqual(find('#results-count').textContent,'0');
  await act(async()=>gate.resolve(new Response('',{status:503})));
  for(const selector of ['#results-status','#empty-message','#preview-stage']){
    assert.match(find(selector).textContent,/仅检索索引/);
  }
  checkContext();
  await act(async()=>find('#preview-stage button').click());
  assert.equal(requests,2);
  assert.equal(find('#empty').hidden,true);
  assert.equal(find('#results-count').textContent,'1');
  assert.equal(find('#gallery [data-open]').dataset.open,secondary.id);
  assert.equal(find('#preview-title').textContent,secondary.title);
  assert.ok(find('#preview-stage iframe').src.includes(secondary.preview));
  assert.equal(new URL(globalThis.location.href).searchParams.get('asset'),secondary.id);
  assert.equal(new URL(globalThis.location.href).searchParams.get('q'),'新资产详情');
});

test('带资产和版本的目录链接在正文失败时保留索引命中，目录重试不替换预览',async t=>{
  let requests=0;
  const route='/?asset='+primary.id+'&variant='+variant.id+'&q='+encodeURIComponent('新资产');
  const {find,checkContext}=await directoryLink(t,route,full=>++requests===1?new Response('',{status:503}):Response.json(full));
  const frame=find('#preview-stage iframe');
  assert.ok(frame.src.includes(variant.preview));
  assert.match(find('#results-count').textContent,/仅索引.*1/);
  assert.equal(find('#gallery [data-open]').dataset.open,secondary.id);
  assert.match(find('#results-status').textContent,/仅检索索引/);
  await act(async()=>find('.project-controls-heading button').click());
  assert.equal(requests,2);
  assert.equal(find('.project-controls-heading button'),null);
  assert.equal(find('#results-count').textContent,'1');
  assert.equal(find('#preview-stage iframe'),frame);
  assert.ok(frame.src.includes(variant.preview));
  assert.equal(globalThis.document.activeElement,find('.directory-filter-toggle'));
  checkContext();
});

test('全文就绪不覆盖失效资产链接',async t=>{
  const route='/?asset=retired&q='+encodeURIComponent('新资产详情');
  const {find,checkContext}=await directoryLink(t,route,full=>Response.json(full));
  assert.equal(find('#results-count').textContent,'1');
  assert.equal(find('#preview-title').textContent,'未找到项目');
  assert.match(find('#preview-stage').textContent,/链接中的项目不存在/);
  assert.equal(find('#preview-stage iframe'),null);
  checkContext();
});

test('目录链接全文检索完成仍无匹配时才显示空结果',async t=>{
  const {find,checkContext}=await directoryLink(t,'/?q=no-match-xyz',full=>Response.json(full));
  assert.equal(find('#results-count').textContent,'0');
  assert.equal(find('#empty').hidden,false);
  assert.match(find('#empty-message').textContent,/没有找到/);
  assert.equal(find('#clear-filters').textContent,'显示全部项目');
  assert.equal(find('#preview-title').textContent,'没有匹配的项目');
  checkContext();
});
