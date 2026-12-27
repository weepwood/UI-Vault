import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createElement} from 'react';
import {render,fire} from './helpers/react-harness.mjs';
import {enterText,mountCatalog} from './helpers/workbench-harness.mjs';
import {CompactSearchPanel} from '../src/components/CompactSearchPanel.jsx';
import {PreviewFrame} from '../src/components/PreviewFrame.jsx';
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
const paths=Object.keys(manifests).sort();

const buttons={预览:'#preview-stage button',目录:'#clear-filters',搜索:'.command-palette-retry'};
for(const [failure,file,problem,message,entry] of [
  ['HTTP 503','assets.json',()=>new Response(null,{status:503}),/目录请求失败/,'预览'],
  ['JSON 语法错误','categories.json',()=>new Response('<html>'),/数据格式不正确/,'目录'],
  ['无法解码','assets.json',()=>Response.json({format:'unknown'}),/数据格式不正确/,'搜索'],
  ['项目记录无效','projects.json',()=>Response.json([null]),/数据格式不正确/,'预览'],
  ['超时','projects.json',null,/目录加载超时/,'搜索']
]){
  test(file+' '+failure+'，从'+entry+'原位重试只重取一次三份清单',async t=>{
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
      if(path==='search-pinyin.json')return new Response('',{status:404});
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
      fire(document,'keydown',{key:'k',ctrlKey:true});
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
    if(path==='search-pinyin.json')return new Response('',{status:404});
    return Response.json(manifests[path]);
  });
  assert.equal(find('#preview-title').textContent,'未找到项目');
  assert.equal(find('#preview-stage iframe'),null);
  const search=find('#preview-stage button');
  assert.equal(search.textContent,'搜索项目');
  fire(search,'click');
  assert.ok(find('#compact-search-dialog input'));
  assert.deepEqual(requests.sort(),[...paths,'search-pinyin.json']);
  checkContext();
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
  const retry=container.querySelector('.preview-recovery button');
  assert.equal(retry.textContent,'重试预览');
  fire(retry,'click');
  assert.equal(container.querySelector('iframe'),frame);
  assert.equal(frame.dataset.previewStatus,'pending');
  assert.equal(new URL(frame.src).searchParams.get('ui-vault-retry'),'1');
  assert.equal(onRetryCatalog.mock.callCount(),0);
});
