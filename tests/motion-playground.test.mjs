import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MOTION_DEMOS,isMotionDemo,parameterSchemaFor,exportDemoParameters,normalizeParameters} from '../assets/core/demo-parameters.js';
import {importParameterSnapshot} from '../assets/core/parameter-snapshot.js';
import {searchCommandAssets} from '../assets/core/global-search.js';
import {motionBridgeSource,nativeBridgeSource} from '../scripts/lib/motion-bridge.mjs';
import {rhythms,canExportMotion,configuredMotionHtml,motionOptionsFor} from '../assets/core/motion-playground.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const assets=Object.keys(MOTION_DEMOS).map(id=>JSON.parse(read('catalog/assets/'+id+'.json')));
for(const asset of assets){
  test(asset.id+' 仅精确路径可调，独立协议、节奏、快照与默认参数一致',()=>{
    assert.ok(isMotionDemo(asset)&&asset.copyable);
    assert.ok(read(asset.preview).includes(MOTION_DEMOS[asset.id].nativeControls?nativeBridgeSource(asset.id):motionBridgeSource(asset.id)));
    for(const other of [{...asset,source:'external'},{...asset,preview:asset.preview+'?other'}]){
      assert.equal(parameterSchemaFor(other),null);
      assert.equal(isMotionDemo(other),false);
    }
    const fields=parameterSchemaFor(asset);
    const defaults=Object.fromEntries(fields.map(f=>[f.key,f.default]));
    for(const patch of [{},...rhythms[asset.id].map(([,values])=>values)]){
      const values={...defaults,...patch};
      const json=exportDemoParameters(asset,values);
      assert.deepEqual(importParameterSnapshot(asset,json),values);
      assert.throws(()=>importParameterSnapshot(assets.find(a=>a!==asset),json));
    }
    assert.throws(()=>normalizeParameters(fields,{...defaults,style:'unknown'}));
  });
}
test('自定义文案按码点计数，拒绝空白、超长、控制字符和非文本',()=>{
  const fields=MOTION_DEMOS['split-flap-display'].fields;
  for(const text of ['','  ','123456789','a\nb','a\u202eb',null,10])assert.throws(()=>normalizeParameters(fields,{text}));
  assert.equal(normalizeParameters(fields,{text:'🚂1234567'}).text,'🚂1234567');
});
test('目录可按能力和字段检索，不添加外链调参标签',()=>{
  const rows=[...assets,{...assets[0],id:'outside',source:'external'}];
  assert.equal(searchCommandAssets(rows,'实时调参').length,assets.length);
  assert.deepEqual(searchCommandAssets(rows,'playground 单片时长').map(a=>a.id),['split-flap-display']);
});
test('组件分组覆盖所有登记项，各自只出现一次',()=>{
  const all=motionOptionsFor(assets).flatMap(([,items])=>items.map(item=>item.id));
  assert.deepEqual(all.sort(),Object.keys(MOTION_DEMOS).sort());
  assert.deepEqual(motionOptionsFor(assets.map(asset=>({...asset,source:'external'}))),[]);
});
test('定制 HTML 只改唯一数据槽，拒绝档案、错版及不允许复制的资产',()=>{
  for(const asset of assets){
    const html=read(asset.preview);
    const values=Object.fromEntries(parameterSchemaFor(asset).map(field=>[field.key,field.default]));
    assert.ok(canExportMotion(asset));
    assert.ok(configuredMotionHtml(asset,values,html).includes('const initialParameters={'));
    for(const entry of [{copyable:false},{privateSnapshot:true},{code:'demos/another/index.html'},{sourceFiles:[]}]){
      assert.throws(()=>configuredMotionHtml({...asset,...entry},values,html));
    }
    for(const other of [html+html,'',read(assets.find(other=>other!==asset).preview)]){
      assert.throws(()=>configuredMotionHtml(asset,values,other));
    }
  }
  const shine=assets.find(asset=>asset.id==='shine-text');
  const values={text:'</script><b>$&',angle:110,width:10,duration:1500};
  const custom=configuredMotionHtml(shine,values,read(shine.preview));
  assert.equal(custom.includes(values.text),false);
  assert.deepEqual(JSON.parse(custom.match(/const initialParameters=(.*);/)[1]),values);
});

test('原生滑块候选清单无重复，已接入列表与登记和导出字段一致',()=>{
  const audit=read('docs/CONTROL-CANDIDATES.md');
  const rows=[...audit.matchAll(/^\| `([a-z0-9-]+)` \| [^|]+ \| ([^|]+) \|/gm)];
  assert.equal(rows.length,134);
  assert.equal(new Set(rows.map(row=>row[1])).size,134);
  const native=assets.filter(asset=>MOTION_DEMOS[asset.id].nativeControls);
  const connected=rows.filter(row=>row.index<audit.indexOf('## 下一批'));
  assert.deepEqual(connected.map(row=>row[1]).sort(),native.map(asset=>asset.id).sort());
  for(const [,id,summary] of connected){
    assert.equal(summary,MOTION_DEMOS[id].fields.map(field=>field.label).join('、'));
  }
  for(const [,id] of rows){
    const asset=JSON.parse(read('catalog/assets/'+id+'.json'));
    assert.equal(asset.source,'local');
    assert.ok(read(asset.preview).includes('type="range"'),id);
  }
});
