import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {gzipSync} from 'node:zlib';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {aiMetrics,computeMetrics,datasets,distribution,origin,startupPayload} from '../scripts/lib/workbench-baseline.mjs';
import {blockServiceWorkers,cancellation,fixturePath,installObservers,observeSourceRequest,registerFixtureRoute} from '../scripts/lib/workbench-browser.mjs';

test('最近秩分位数排除空数据，保留样本顺序，不使用耗时阈值',()=>{
  const values=Array.from({length:20},(_,i)=>20-i);
  assert.deepEqual(distribution(values),{samples:20,p50Ms:10,p95Ms:19});
  assert.equal(values[0],20);
  assert.equal(distribution([]),null);
});

test('指纹入口逐请求统计原始和 gzip 字节，去重并标记缺失样式，不计后加载 Worker',async()=>{
  const files=new Map([
    ['index.html','<link rel="stylesheet" href="./assets/styles.abc.css"><script src="./assets/app.abc.js"></script>'],
    ['assets/styles.abc.css','@import "./ui.css"; @import "./ui.css"; @import "./missing.css";'],
    ['assets/ui.css','body {color:black}'],
    ['assets/app.abc.js',"import './react-workbench.js?v=abc';"],
    ['assets/react-workbench.js',"new Worker('assets/source-highlight-worker.js')"],
    ['content/assets.index.json','["汉字"]'],['content/projects.json','[]'],['content/categories.json','[]']
  ]);
  const read=async path=>{
    if(!files.has(path))throw Object.assign(new Error('缺失文件'),{code:'ENOENT'});
    return Buffer.from(files.get(path));
  };
  const a=await startupPayload(read);
  assert.equal(a.files.length,files.size);
  assert.deepEqual(a.missing,['assets/missing.css']);
  assert.equal(a.complete,false);
  assert.equal(a.knownTotal.bytes,[...files.values()].reduce((n,text)=>n+Buffer.byteLength(text),0));
  assert.equal(a.knownTotal.gzipBytes,[...files.values()].reduce((n,text)=>n+gzipSync(text).length,0));
  assert.equal(a.fingerprint,(await startupPayload(read)).fingerprint);
  files.set('assets/missing.css','/* available */');
  const b=await startupPayload(read);
  assert.ok(b.complete);
  assert.notEqual(a.fingerprint,b.fingerprint);
});

test('真实目录和视觉回归压力夹具独立使用 v2，采样跳过预热，目录指标保留计数和结果摘要',async()=>{
  const [real,stress]=await datasets('source');
  assert.deepEqual([real.kind,stress.kind],['real','synthetic']);
  assert.equal(stress.assets.length,5000);
  assert.equal(stress.assets[49].technologies[0],'Tech 000');
  assert.equal(stress.assets[50].technologies[0],'Tech 001');
  assert.equal(stress.assets[4999].title,'Stress 4999');
  assert.ok(real.assets.every(a=>!a.id.startsWith('stress-')));
  for(const input of [real,stress]){
    const ids=new Set(input.assets.map(item=>item.id));
    assert.equal(input.pinyin.size,ids.size);
    assert.ok([...input.pinyin.keys()].every(id=>ids.has(id)));
    assert.ok(ids.has(input.pinyinProbe.firstId));
    assert.ok(!(await startupPayload(input.read)).files.some(f=>f.path==='content/search-pinyin.json'));
    assert.equal(input.manifestFormat,'ui-vault-assets-index/2');
    assert.ok(input.assets.every(item=>!('description' in item)));
    assert.ok(input.complete.every(item=>item.description));
    const full=await input.read('content/assets.json');
    assert.deepEqual(decodeAssetManifest(JSON.parse(full)),input.complete);
    assert.deepEqual(input.fullTextBytes,{bytes:full.length,gzipBytes:gzipSync(full).length});
    assert.equal(input.detailPaths.size,1);
    for(const file of input.detailPaths){
      const shard=JSON.parse(await input.read(file));
      assert.ok(Object.keys(shard.assets).every(id=>ids.has(id)));
    }
    const initial=(await startupPayload(input.read)).files.map(f=>f.path);
    assert.ok(initial.includes('content/assets.index.json'));
    assert.ok(!initial.includes('content/assets.json')&&!initial.some(path=>input.detailPaths.has(path)));
    const {catalog,search,directory}=computeMetrics({...input,queries:['unknown-zz']},{warmup:1,rounds:2});
    for(const metric of [...Object.values(catalog),search.compute,directory.match,directory.group,directory.candidateCounts]){
      assert.equal(metric.samples,2);
    }
    assert.match(search.queries[0].resultDigest,/^[a-f0-9]{64}$/);
    if(input.kind==='synthetic'){
      assert.equal(directory.groups,100);
      assert.equal(directory.matches,50);
      assert.equal(directory.optionCounts.technology,100);
    }
  }
});

test('AI 实读文件与附带文件分开统计，未授权和私有资料不会被读取',async()=>{
  const row={id:'bench',title:'样本',source:'local',code:'demos/bench/index.html',copyable:true,
    designGuidePath:'demos/bench/design.md',sourceFiles:[{path:'demos/bench/index.html'},{path:'demos/bench/info.js'}]};
  const calls=[];
  const read=async path=>{
    calls.push(path);
    return path.endsWith('.md')?Buffer.from('说明正文'):Buffer.alloc(100*1024,65);
  };
  const options={warmup:0,rounds:1};
  const result=await aiMetrics(row,read,options);
  assert.deepEqual(calls,[row.designGuidePath,row.code]);
  assert.deepEqual([result.candidates,result.reads,result.included,result.omitted],[3,2,1,2]);
  assert.deepEqual(result.omissions,{'file-too-large':1,'not-approved':1});
  assert.ok(!JSON.stringify(result).includes('说明正文'));
  await assert.rejects(aiMetrics({...row,privateSnapshot:true},read,options));
  assert.equal(calls.length,2);
});

test('离线页面只接受夹具内的本站文件，拒绝跨站和未登记路径',()=>{
  const paths=new Set(['index.html','assets/app.js']);
  assert.equal(fixturePath(origin+'?asset=demo',paths),'index.html');
  assert.equal(fixturePath(origin+'assets/app.js?v=version',paths),'assets/app.js');
  for(const url of ['https://other.invalid/assets/app.js',origin+'demos/private-registry/x',origin+'registry/index.json',origin+'scripts/build.mjs']){
    assert.equal(fixturePath(url,paths),null);
  }
});

test('取消观察仅记录目标读取的主动取消，保持原请求和返回值，不把超时混入',()=>{
  const target=origin+'source.html';
  for(const timeout of [false,true]){
    const returned=Promise.resolve(),original=()=>returned;
    const window={fetch:original,__vaultMeasure:{}};
    runInNewContext('('+observeSourceRequest.toString()+')(target)',{window,performance,target});
    const first=new AbortController(),current=new AbortController();
    window.fetch(origin+'unrelated',{signal:first.signal});
    assert.equal(window.fetch(target,{signal:current.signal}),returned);
    first.abort();
    assert.equal(window.__vaultMeasure.abortAt,undefined);
    if(timeout)current.abort(Object.assign(new Error('读取超时'),{name:'SourceReadError'}));
    else current.abort();
    assert.equal(Number.isFinite(window.__vaultMeasure.abortAt),!timeout);
    window.__vaultMeasure.restore();
    assert.equal(window.fetch,original);
  }
});

test('页面观察器只在目录行、搜索目标或空状态、预览地址与当前资产真实匹配时结束',()=>{
  // 模拟事件顺序与布局信号，不将夹具时间写入性能报告。
  const handlers={},nodes=new Map(),frames=[];
  const window={};window.top=window;
  const location={href:origin};
  const document={baseURI:origin,querySelector:selector=>nodes.get(selector),
    addEventListener:(name,fn)=>{handlers[name]=fn;}};
  const step=()=>frames.splice(0).forEach(check=>check());
  const visible={getClientRects:()=>[{}],getBoundingClientRect:()=>({height:16})};
  runInNewContext('('+installObservers.toString()+')()',{window,location,document,URL,performance,requestAnimationFrame:fn=>frames.push(fn)});
  const probe=window.__vaultMeasure;
  step();
  assert.equal(probe.firstRowMs,undefined);
  nodes.set('#gallery .project-row[data-open]',visible);
  step();
  assert.ok(Number.isFinite(probe.firstRowMs));
  const first='[data-command-index="0"]';
  probe.query={query:'word',firstId:'new'};
  handlers.input({target:{id:'compact-search-input',value:'word'}});
  nodes.set(first,{...visible,dataset:{commandId:'old'}});step();
  assert.equal(probe.query.elapsed,undefined);
  const busy='#compact-search-input[aria-busy="true"], #compact-search-dialog .command-palette-retry';
  nodes.set(busy,visible);
  nodes.set(first,{...visible,dataset:{commandId:'new'}});step();
  assert.equal(probe.query.elapsed,undefined);
  nodes.delete(busy);step();
  assert.ok(Number.isFinite(probe.query.elapsed));
  probe.query={query:'none',firstId:null};
  handlers.input({target:{id:'compact-search-input',value:'none'}});
  nodes.delete(first);step();
  assert.equal(probe.query.elapsed,undefined);
  nodes.set('.command-palette-empty strong',visible);step();
  assert.ok(Number.isFinite(probe.query.elapsed));
  const frame={dataset:{previewUrl:origin+'before'}};
  probe.frame=frame;
  nodes.set('#preview-stage iframe[data-preview-frame="local"]',frame);
  nodes.set('#preview-title',{textContent:'New'});
  location.href=origin+'?asset=new';
  probe.switchTo={id:'new',title:'New',preview:'after'};
  handlers.click({target:{closest:()=>({dataset:{commandId:'new'}})}});
  step();
  assert.equal(probe.switchTo.elapsed,undefined);
  frame.dataset.previewUrl=origin+'after';step();
  assert.ok(Number.isFinite(probe.switchTo.elapsed));
  assert.equal(probe.switchTo.sameNode,true);
});

test('离线测量在沙箱内不触发 serviceWorker getter，同时阻止正常页面注册',async()=>{
  const navigator={get serviceWorker(){throw Error('沙箱不允许访问该属性');}};
  class ServiceWorkerContainer{register(){assert.fail('不能真正注册');}}
  for(const globals of [{navigator},{navigator,ServiceWorkerContainer}]){
    runInNewContext('('+blockServiceWorkers.toString()+')()',globals);
  }
  assert.equal(await new ServiceWorkerContainer().register('/sw.js'),undefined);
});

test('离线夹具在并发响应和收尾期间新来的请求都完成后才注销路由',async()=>{
  const events=[];
  let handle;
  const owner={
    route:async(pattern,handler)=>{assert.equal(pattern,'**/*');handle=handler;},
    unrouteAll:async options=>{assert.deepEqual(options,{behavior:'wait'});events.push('drained');}
  };
  const release=await registerFixtureRoute(owner,'**/*',async request=>{
    events.push(await request.promise);
  });
  const fast=Promise.withResolvers(),slow=Promise.withResolvers(),late=Promise.withResolvers();
  const first=handle(fast),second=handle(slow);
  const draining=release();
  fast.resolve('fast');
  await first;
  const third=handle(late);
  slow.resolve('slow');
  await second;
  assert.deepEqual(events,['fast','slow']);
  late.resolve('late');
  await Promise.all([third,draining]);
  assert.deepEqual(events,['fast','slow','late','drained']);
});

test('离线夹具保留响应错误且失败的回调不会阻塞注销',async()=>{
  let handle,drained=false;
  const owner={
    route:async(_pattern,handler)=>{handle=handler;},
    unrouteAll:async()=>{drained=true;}
  };
  const release=await registerFixtureRoute(owner,'**/*',async()=>{throw Error('响应失败');});
  await assert.rejects(handle(),/响应失败/);
  await release();
  assert.equal(drained,true);
});

test('暂扣源码的路由仅收尾一次，夹具清理不计为应用取消，异常时也能释放',async()=>{
  for(const mode of ['cancel','timeout','failure']){
    const events=[],probe={},controller=new AbortController();
    let handler,pending;
    const original=()=>Promise.resolve();
    const window={__vaultMeasure:probe,fetch:original,history:{back(){
      if(mode==='failure')throw Error('切换失败');
      if(mode==='cancel')controller.abort();
    }}};
    const target=origin+'demo.html';
    const page={
      locator:selector=>({
        waitFor:async()=>{},
        click:async()=>{
          if(selector!=='#tab-source')return;
          await window.fetch(target,{signal:controller.signal});
          pending=handler({
            request:()=>({resourceType:()=>'fetch'}),
            fallback:()=>assert.fail('暂扣后不能回退并再次响应'),
            abort:async code=>{await Promise.resolve();events.push(code);}
          });
        }
      }),
      route:async(url,fn)=>{assert.equal(url,target);handler=fn;},
      evaluate:async(fn,arg)=>runInNewContext('('+fn.toString()+')(arg)',{window,arg,performance}),
      waitForFunction:async(_fn,_arg,options)=>{
        if(options&&mode==='timeout')throw Object.assign(Error('超时'),{name:'TimeoutError'});
      },
      unrouteAll:async options=>{
        assert.equal(options.behavior,'wait');
        await pending;
        events.push('drained');
      }
    };
    const measured=cancellation(page,{code:'demo.html'},{id:'previous',title:'上一项'});
    if(mode==='failure')await assert.rejects(measured,/切换失败/);
    else{
      const result=await measured;
      assert.equal(result.held,true);
      assert.equal(result.aborted,mode==='cancel');
      assert.equal(Number.isFinite(result.backToAbortMs),mode==='cancel');
    }
    assert.deepEqual(events,['aborted','drained']);
    assert.equal(window.fetch,original);
  }
});
