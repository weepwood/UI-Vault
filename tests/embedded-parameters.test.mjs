import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {act} from 'react';
import {mountCatalog,panelAction} from './helpers/workbench-harness.mjs';
import {ROOT} from '../scripts/lib/catalog.mjs';
import {typedOutputPlan,embeddedOutputPlan} from '../scripts/lib/typed-outputs.mjs';
import {parameterCoreSource} from '../scripts/lib/motion-bridge.mjs';
import * as protocol from '../assets/core/demo-parameters.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const core=read('assets/core/demo-parameters.js').replace(/^export /gm,'').trim();
const pages=embeddedOutputPlan(typedOutputPlan(ROOT),protocol).filter(item=>item.kind==='parameter-core');
const marker=/\/\* UI Vault 参数核心开始 \*\/[\s\S]*?\/\* UI Vault 参数核心结束 \*\//g;
const fieldNames={'ui-foundation-kit':'FOUNDATION_FIELDS','aurora-field':'BACKDROP_FIELDS',
  'liquid-orb':'ORB_FIELDS','warm-workbench':'WARM_LAYOUT_FIELDS'};
const origin='https://example.org';

// 运行 HTML 中的真实协议段和紧随其后的适配器。只替代渲染器、DOM 和父窗口。
function runPage(id,html,source,standalone=false){
  const responses=[],listeners=[];
  const parent={postMessage(data,target){assert.equal(target,origin);responses.push(structuredClone(data));}};
  const window={addEventListener(type,listener){if(type==='message')listeners.push(listener);}};
  window.parent=standalone?window:parent;
  const overrides=new Map();
  const root={style:{setProperty:(key,value)=>overrides.set(key,value),removeProperty:key=>overrides.delete(key)}};
  const node=()=>({hidden:true,addEventListener(){},append(){}});
  const context={window,location:{origin},document:{documentElement:root,createElement:node,createTextNode:node}};
  let adapter=html.split('/* UI Vault 参数核心结束 */')[1];
  if(id==='aurora-field'||id==='liquid-orb'){
    adapter=adapter.slice(0,adapter.indexOf(',adapter);')+',adapter);'.length);
    if(id==='aurora-field'){
      const defaults=html.match(/const DEF=\{[^\n]+?\};/)[0];
      adapter=defaults+'\nconst S={...DEF},fx=()=>({id:S.fx}),update=()=>{};\n'+adapter;
    }else{
      adapter='let speedFactor=1,glassEnabled=true,playing=true;const reducedMotion={matches:false};'+
        'const setSpeed=v=>speedFactor=v,setPlaying=v=>playing=v,setGlass=v=>glassEnabled=v;\n'+adapter;
    }
  }else{
    adapter=adapter.slice(0,adapter.indexOf('\n})();'));
    if(id===protocol.FOUNDATION_ID){
      const computed=new Map(protocol.FOUNDATION_FIELDS.map(f=>[f.css,f.type==='color'?'#abcdef':f.min+f.unit]));
      Object.assign(context,{root,$:node,refreshTheme(){},MutationObserver:class{observe(){}},
        getComputedStyle:()=>({getPropertyValue:key=>overrides.get(key)??computed.get(key)})});
    }
  }
  const api=new Script(source+'\n'+adapter+'\n;({fields:'+fieldNames[id]+',validParameter,'+
    (id===protocol.FOUNDATION_ID?'tokenExport':'')+'})',{filename:id+'.js'}).runInNewContext(context);
  if(standalone)assert.equal(listeners.length,0);
  function send(data,from=parent,site=origin){
    for(const listener of listeners)listener({source:from,origin:site,data});
    assert.ok(responses.length<=1);
    return responses.shift();
  }
  return {...api,send,overrides};
}

for(const page of pages){
  const {id,destination}=page;
  const html=read(destination);
  const [embedded]=html.match(marker);
  const full=parameterCoreSource({...page,mode:'full'},core);
  const fields=protocol.parameterSchemaFor({id,source:'local',preview:destination});
  test(id+' 单文件协议同步、完整回退与字段边界',()=>{
    assert.deepEqual(html.match(marker),[parameterCoreSource(page,core)]);
    assert.equal(full,'/* UI Vault 参数核心开始 */\n'+core+'\n/* UI Vault 参数核心结束 */');
    assert.doesNotMatch(html,/<script\b[^>]*\bsrc\s*=|<link\b[^>]*stylesheet|\b(?:import|fetch)\s*\(/i);
    assert.doesNotMatch(embedded,/demo-parameters\.js/);
    for(const [,script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new Script(script);
    if(page.mode==='scoped'){
      assert.ok(Buffer.byteLength(embedded)<Buffer.byteLength(full));
      assert.doesNotMatch(embedded,/MOTION_DEMOS|REGISTRY|normalizeStoredParameters/);
      for(const other of pages)if(other.id!==id)assert.ok(!embedded.includes(fieldNames[other.id]));
    }
    const api=runPage(id,html,embedded,true);
    assert.deepEqual(structuredClone(api.fields),fields);
    assert.ok(Object.isFrozen(api.fields)&&api.fields.every(Object.isFrozen));
    for(const field of api.fields){
      const values=[null,'',false,true,'#ABCDEF','url(x)',...(field.options||[])];
      if(field.type==='number')values.push(field.min-1,field.min,field.min+1,field.min+0.5,field.max,field.max+1);
      for(const value of values)assert.equal(api.validParameter(field,value),protocol.validParameter(field,value),field.key);
    }
  });

  test(id+' 实际消息适配器与完整核心的读取、应用、拒绝及重置结果相同',()=>{
    const current=runPage(id,html,embedded),previous=runPage(id,html,full);
    const request=(action,values)=>protocol.parameterMessage(action,'test-1',values,id);
    const send=(...args)=>{
      const result=current.send(...args);
      assert.deepEqual(result,previous.send(...args));
      assert.deepEqual(current.overrides,previous.overrides);
      return result;
    };
    const read=request('read');
    for(const patch of [{assetId:'other'},{version:2},{action:'delete'},{channel:'other'},{requestId:'bad id'}]){
      assert.equal(send({...read,...patch}),undefined);
    }
    assert.equal(send(read,{}),undefined);
    assert.equal(send(read,undefined,'https://other.example'),undefined);
    const initial=send(read);
    assert.equal(initial.action,'state');
    const edited=Object.fromEntries(fields.map(f=>[f.key,f.type==='boolean'?!initial.values[f.key]:
      f.type==='number'?f.max:f.type==='color'?'#ABCDEF':f.options.at(-1)]));
    const expected=protocol.normalizeParameters(fields,edited,{complete:true});
    assert.deepEqual(send(request('apply',edited)),request('state',expected));
    assert.deepEqual(send(request('apply',{...edited,unknown:1})),request('error'));
    assert.deepEqual(send(read),request('state',expected));
    if(id===protocol.FOUNDATION_ID){
      for(const format of ['css','json','ts'])assert.equal(current.tokenExport(edited,format),protocol.tokenExport(edited,format));
    }
    assert.deepEqual(send(request('reset')),initial);
    assert.equal(current.overrides.size,0);
  });
}

test('生成器拒绝错配路径、未知模式和缺失的协议声明',()=>{
  const page=pages[0];
  assert.throws(()=>parameterCoreSource({...page,destination:pages[1].destination},core),/未登记/);
  assert.throws(()=>parameterCoreSource({...page,mode:'unknown'},core),/未知/);
  assert.throws(()=>parameterCoreSource({...page,mode:'scoped'},core.replace('function validParameter(','function removed(')),/缺少声明.*validParameter/);
});

// 主站走真实 React 面板与传输队列。手动投递两端消息，以便模拟丢包和迟到的回复。
test('主站与单文件桥接往返，导入等待手动应用，撤销、重置及超时恢复保持预览节点',async t=>{
  const asset=JSON.parse(read('catalog/assets/liquid-orb.json'));
  const html=read(asset.preview);
  const demo=runPage(asset.id,html,html.match(marker)[0]);
  const fixtures={'assets.json':[asset],'categories.json':[{id:asset.type,label:'组件'}],
    'projects.json':[{id:asset.projectId,name:'示例'}]};
  // 让预览和参数队列从挂载开始共用同一时钟，便于按实际超时边界投递回复。
  t.mock.timers.enable({apis:['setTimeout']});
  const {find}=await mountCatalog(t,'/UI-Vault/?asset='+asset.id,path=>Response.json(fixtures[path]));
  const {window}=globalThis;
  if(!('ResizeObserver' in globalThis)){
    globalThis.ResizeObserver=window.ResizeObserver;
    t.after(()=>{delete globalThis.ResizeObserver;});
  }
  const frame=find('#preview-stage iframe');
  const sent=[];
  const child={postMessage(data,target){assert.equal(target,'*');sent.push(data);}};
  Object.defineProperty(frame,'contentWindow',{value:child,configurable:true});
  act(()=>frame.dispatchEvent(new window.Event('load')));
  await panelAction('#preview-parameters',()=>find('#preview-parameters').click());
  const panel=find('.demo-parameter-panel');
  const action=label=>panel.querySelector('[aria-label="'+label+'"]');
  const status=()=>panel.querySelector('.parameter-status').textContent;
  const reply=data=>act(()=>window.dispatchEvent(new window.MessageEvent('message',{data,source:child,origin:'null'})));
  function deliver(action){
    assert.equal(sent.length,1);
    const request=sent.shift();
    assert.equal(request.action,action);
    const result=demo.send(request);
    assert.equal(result.action,'state');
    reply(result);
    assert.match(status(),/已同步/);
    return result.values;
  }
  act(()=>action('读取当前参数').click());
  const initial=deliver('read');
  const edited={...initial,speed:150,glass:false};
  const file=new window.File([protocol.exportDemoParameters(asset,edited)],'snapshot.json');
  const input=action('导入参数快照');
  Object.defineProperty(input,'files',{value:[file]});
  await act(async()=>input.dispatchEvent(new window.Event('change',{bubbles:true})));
  act(()=>t.mock.timers.tick(100));
  assert.match(status(),/已导入快照 · 尚未应用/);
  assert.deepEqual(sent,[]);
  act(()=>action('应用参数').click());
  assert.deepEqual(deliver('apply'),edited);
  act(()=>[...panel.querySelectorAll('button')].find(button=>button.textContent==='撤销').click());
  act(()=>t.mock.timers.tick(50));
  assert.deepEqual(deliver('apply'),initial);
  act(()=>action('玻璃外壳').click());
  act(()=>t.mock.timers.tick(50));
  const late=demo.send(sent.shift());
  assert.equal(late.values.glass,false);
  act(()=>t.mock.timers.tick(2999));
  assert.equal(panel.getAttribute('aria-busy'),'true');
  act(()=>t.mock.timers.tick(1));
  assert.match(status(),/未收到 Demo 响应/);
  assert.equal(action('实时应用').checked,false);
  act(()=>action('恢复默认').click());
  reply(late);
  assert.equal(panel.getAttribute('aria-busy'),'true');
  assert.deepEqual(deliver('reset'),initial);
  assert.ok(find('#preview-stage iframe')===frame);
});
