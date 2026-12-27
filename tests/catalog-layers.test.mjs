import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {
  DETAIL_FIELDS,DETAIL_SHARD_COUNT,DETAIL_SHARD_FORMAT,INDEX_FORMAT,
  decodeAssetDetailShard,decodeAssetIndex,decodeAssetManifest,detailShardOf,detailShardPath,
  encodeAssetIndex,mergeAssetDetails,stripAssetDetail
} from '../assets/core/catalog-manifest.js';
import {validateRuntimeCatalog,filterAssets} from '../assets/core/catalog.js';
import {searchCommandAssets,suggestSearchQueries} from '../assets/core/global-search.js';
import {ROOT,formatAssetDetailShards,formatAssetIndex} from '../scripts/lib/catalog.mjs';
import {workbenchReducer} from '../src/workbench-reducer.js';
import {createWorkbenchState} from '../assets/core/workbench-state.js';
import {DEFAULT_SETTINGS} from '../assets/core/settings.js';

const read=path=>readFileSync(join(ROOT,path),'utf8');
const clone=value=>JSON.parse(JSON.stringify(value));
const sample=(id,extra={})=>({
  id,title:'示例 '+id,description:'简介 '+id,type:'component',source:'external',url:'https://example.com/'+id,
  tags:['玻璃'],technologies:['HTML'],license:'MIT',featured:false,created:'2026-11-21',
  reuseNotes:['复用点 A'],tuningPoints:['精调点 B'],...extra
});

test('索引编码去掉详情字段，完整清单解码仍兼容 v1 裸数组',()=>{
  const items=[sample('alpha'),sample('beta',{reuseNotes:undefined,tuningPoints:undefined})];
  const index=encodeAssetIndex(items);
  assert.equal(index.format,INDEX_FORMAT);
  const decoded=decodeAssetIndex(JSON.parse(JSON.stringify(index)));
  assert.equal(decoded.length,2);
  for(const asset of decoded)for(const field of DETAIL_FIELDS)assert.equal(Object.hasOwn(asset,field),false);
  assert.equal(decoded[0].title,'示例 alpha');
  assert.throws(()=>decodeAssetIndex(items),/资产索引格式/);
  assert.throws(()=>decodeAssetIndex({format:'ui-vault-assets/2',strings:[],assets:[]}),/资产索引格式/);
  assert.deepEqual(decodeAssetManifest(items),items);
  assert.equal(stripAssetDetail(items[0]).description,undefined);
  assert.equal(items[0].description,'简介 alpha');
});

test('详情分片按稳定 16 桶分布、路径对齐，解码严格校验协议与字段',()=>{
  assert.equal(DETAIL_SHARD_COUNT,16);
  for(let i=0;i<40;i++){
    const id='asset-'+i;
    const bucket=detailShardOf(id);
    assert.ok(Number.isInteger(bucket)&&bucket>=0&&bucket<16);
    assert.equal(detailShardOf(id),bucket);
    assert.equal(detailShardPath(bucket),'content/assets.detail-'+String(bucket).padStart(2,'0')+'.json');
  }
  assert.notEqual(detailShardOf('alpha'),detailShardOf('alpha-2'));
  const items=[sample('alpha'),sample('beta',{reuseNotes:undefined})];
  const shards=formatAssetDetailShards(items);
  assert.equal(shards.length,16);
  const seen=new Set();
  for(const shard of shards){
    const parsed=JSON.parse(shard.contents);
    assert.equal(parsed.format,DETAIL_SHARD_FORMAT);
    const bucket=Number(shard.name.match(/detail-(\d{2})[.]json$/)[1]);
    assert.equal(parsed.bucket,bucket);
    const decoded=decodeAssetDetailShard(parsed,bucket);
    for(const id of decoded.keys()){seen.add(id);assert.equal(detailShardOf(id),bucket);}
  }
  assert.deepEqual([...seen].sort(),['alpha','beta']);
  const alphaShard=JSON.parse(formatAssetDetailShards([items[0]])[detailShardOf('alpha')].contents);
  assert.deepEqual(alphaShard.assets.alpha,{description:'简介 alpha',reuseNotes:['复用点 A'],tuningPoints:['精调点 B']});
  assert.throws(()=>decodeAssetDetailShard(alphaShard,(detailShardOf('alpha')+1)%16),/详情分片格式不正确/);
  assert.throws(()=>decodeAssetDetailShard({...alphaShard,format:'x'},detailShardOf('alpha')),/详情分片格式不正确/);
  const bucket=detailShardOf('alpha');
  for(const bad of [
    {format:DETAIL_SHARD_FORMAT,bucket,assets:{alpha:{description:'   '}}},
    {format:DETAIL_SHARD_FORMAT,bucket,assets:{alpha:{}}},
    {format:DETAIL_SHARD_FORMAT,bucket,assets:{alpha:{description:'ok',reuseNotes:'not-list'}}},
    {format:DETAIL_SHARD_FORMAT,bucket,assets:{alpha:{description:'ok',tuningPoints:['']}}},
    {format:DETAIL_SHARD_FORMAT,bucket,assets:{alpha:null}},
    {format:DETAIL_SHARD_FORMAT,bucket,assets:{'':{description:'ok'}}},
  ])assert.throws(()=>decodeAssetDetailShard(bad,bucket),/无效/);
});

test('详情合并只替换正文变化的条目、保留未变条目引用且重复合并不产生新对象',()=>{
  const items=[sample('alpha'),sample('beta')];
  const index=decodeAssetIndex(JSON.parse(JSON.stringify(encodeAssetIndex(items))));
  const alphaDetail=()=>({description:'简介 alpha',reuseNotes:['复用点 A'],tuningPoints:['精调点 B']});
  const betaDetail=()=>({description:'简介 beta',reuseNotes:['复用点 A'],tuningPoints:['精调点 B']});
  const merged=mergeAssetDetails(index,new Map([['alpha',alphaDetail()],['beta',betaDetail()]]));
  assert.notEqual(merged,index);
  assert.notEqual(merged[0],index[0]);
  assert.equal(merged[0].description,'简介 alpha');
  assert.equal(index[0].description,undefined);
  assert.deepEqual(merged[0].reuseNotes,['复用点 A']);
  assert.equal(index[0].reuseNotes,undefined);
  assert.equal(mergeAssetDetails(merged,new Map([['alpha',alphaDetail()]])),merged);
  const betaBefore=merged[1];
  const one=mergeAssetDetails(merged,new Map([['alpha',{...alphaDetail(),description:'新简介'}],['beta',betaDetail()]]));
  assert.notEqual(one,merged);
  assert.equal(one[1],betaBefore);
  assert.equal(one[0].description,'新简介');
  assert.equal(merged[0].description,'简介 alpha');
  // 新描述与列表内容相同时幂等；仅新增可选列表时替换该条目。
  const withNotes=mergeAssetDetails(index,new Map([['alpha',alphaDetail()]]));
  assert.deepEqual(mergeAssetDetails(withNotes,new Map([['alpha',alphaDetail()]])),withNotes);
  const extra=mergeAssetDetails(withNotes,new Map([['alpha',{...alphaDetail(),reuseNotes:['复用点 A','新增']}]]));
  assert.notEqual(extra,withNotes);
  assert.deepEqual(extra[0].reuseNotes,['复用点 A','新增']);
});

test('运行时候选校验接受不含简介的索引记录，并继续拒绝显式空简介',()=>{
  const categories=[{id:'component',label:'组件',symbol:'◩'}];
  const projects=[];
  const index=decodeAssetIndex(JSON.parse(JSON.stringify(encodeAssetIndex([sample('alpha'),sample('beta')]))));
  assert.doesNotThrow(()=>validateRuntimeCatalog(index,categories,projects,{index:true}));
  assert.throws(()=>validateRuntimeCatalog(index,categories,projects),/格式不正确/);
  for(const patch of [{description:''},{description:42},{reuseNotes:'bad'},{description:'不应在索引中'}]){
    assert.throws(()=>validateRuntimeCatalog([{...index[0],...patch}],categories,projects,{index:true}),/格式不正确/);
  }
  assert.throws(()=>validateRuntimeCatalog([{...index[0],description:''}],categories,projects),/格式不正确/);
  assert.throws(()=>validateRuntimeCatalog([{...index[0],description:42}],categories,projects),/格式不正确/);
  assert.throws(()=>validateRuntimeCatalog([{...index[0],reuseNotes:'bad'}],categories,projects),/格式不正确/);
});

test('仓库生成的索引与 16 个分片可无损还原完整资产清单（键序无关）',()=>{
  const indexText=read('content/assets.index.json');
  assert.equal(indexText,formatAssetIndex(decodeAssetManifest(JSON.parse(read('content/assets.json')))));
  const index=decodeAssetIndex(JSON.parse(indexText));
  const full=decodeAssetManifest(JSON.parse(read('content/assets.json')));
  assert.equal(index.length,full.length);
  for(const asset of index)for(const field of DETAIL_FIELDS)assert.equal(Object.hasOwn(asset,field),false);
  let merged=index;
  const buckets=new Set();
  for(let bucket=0;bucket<DETAIL_SHARD_COUNT;bucket++){
    const text=read(detailShardPath(bucket));
    assert.ok(text.length>0);
    const details=decodeAssetDetailShard(JSON.parse(text),bucket);
    for(const id of details.keys()){assert.equal(detailShardOf(id),bucket);buckets.add(bucket);}
    merged=mergeAssetDetails(merged,details);
  }
  assert.equal(buckets.size,DETAIL_SHARD_COUNT);
  const byId=new Map(merged.map(asset=>[asset.id,asset]));
  for(const asset of full)assert.deepEqual(byId.get(asset.id),asset);
  assert.deepEqual(clone(merged).map(asset=>asset.id).sort(),full.map(asset=>asset.id).sort());
});

test('reducer 合并按需详情时同步更新当前选中项，重复分片不产生新状态',()=>{
  const indexA={id:'alpha',title:'Alpha',type:'component',source:'local',preview:'demos/a/index.html',code:'demos/a/index.html',featured:true,created:'2026-11-21',tags:[],technologies:['HTML'],license:'MIT'};
  const indexB={...indexA,id:'beta',title:'Beta',featured:false};
  const initial={...createWorkbenchState(),favorites:new Set(),preferences:{...DEFAULT_SETTINGS},loading:true,versionId:'original'};
  const loaded=workbenchReducer(initial,{type:'catalog',assets:[indexA,indexB],categories:[{id:'component',label:'组件'}],projects:[]});
  assert.equal(loaded.active,indexA);
  assert.equal(loaded.active.description,undefined);
  const details=new Map([['alpha',{description:'Alpha 的简介',reuseNotes:['复用点']}]]);
  const merged=workbenchReducer(loaded,{type:'details',details});
  assert.notEqual(merged,loaded);
  assert.notEqual(merged.active,loaded.active);
  assert.equal(merged.active.id,'alpha');
  assert.equal(merged.active.description,'Alpha 的简介');
  assert.deepEqual(merged.active.reuseNotes,['复用点']);
  assert.equal(merged.assets[1],indexB);
  assert.equal(loaded.active.description,undefined);
  assert.equal(loaded.assets[0],indexA);
  // 相同内容重复合并保持原状态引用；只更新其它分片条目时不替换当前选中项。
  const repeated=workbenchReducer(merged,{type:'details',details:new Map([['alpha',{description:'Alpha 的简介',reuseNotes:['复用点']}]])});
  assert.equal(repeated,merged);
  const other=workbenchReducer(merged,{type:'details',details:new Map([['beta',{description:'Beta 的简介'}]])});
  assert.notEqual(other,merged);
  assert.equal(other.active,merged.active);
  assert.equal(other.assets[1].description,'Beta 的简介');
  // 分片里没有当前选中项或空映射时保持原状态引用。
  assert.equal(workbenchReducer(merged,{type:'details',details:new Map()}),merged);
  assert.equal(workbenchReducer(loaded,{type:'details',details:new Map([['unknown',{description:'未知'}]])}),loaded);
});

test('工作台检索只用索引字段：详情是否已加载不改变命中集合',()=>{
  const items=[
    sample('alpha',{title:'玻璃卡片',description:'包含 独有词甲 的简介',reuseNotes:['复用词乙']}),
    sample('beta',{title:'极简布局',tags:['极简'],description:'包含 共享词 的简介'}),
  ];
  const full=items;
  const index=decodeAssetIndex(JSON.parse(JSON.stringify(encodeAssetIndex(items))));
  for(const term of ['玻璃','独有词甲','复用词乙','共享词']){
    assert.deepEqual(filterAssets(full,{query:term,includeDetail:false}).map(a=>a.id),filterAssets(index,{query:term,includeDetail:false}).map(a=>a.id),term);
    assert.deepEqual(filterAssets(index,{query:term,includeDetail:false}).map(a=>a.id),term==='玻璃'?['alpha']:[],term);
    assert.equal(searchCommandAssets(index,term,{}, {includeDetail:false}).length,term==='玻璃'?1:0,term);
  }
  // 缺省仍兼容完整清单的既有检索（含简介/复用说明）。
  assert.deepEqual(filterAssets(full,{query:'独有词甲'}).map(a=>a.id),['alpha']);
  assert.deepEqual(filterAssets(items.slice(0,1),{query:'复用词乙'}).map(a=>a.id),['alpha']);
  assert.deepEqual(searchCommandAssets(full,'共享词',{}).map(a=>a.id),['beta']);
  // 建议查询也遵循同一范围：索引里搜不到正文词时只给出索引字段可命中的改写。
  const suggestions=suggestSearchQueries(index,'独有词甲',{}, {includeDetail:false});
  assert.ok(suggestions.length>0);
  assert.ok(suggestions.every(query=>searchCommandAssets(index,query,{}, {includeDetail:false}).length>0));
  assert.deepEqual(suggestSearchQueries(full,'独有词甲',{}, {includeDetail:true}),[]);
});
