import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {aiContextPlan} from '../assets/core/ai-context.js';
import {resolveVersionId,selectAssetVersion} from '../assets/core/asset-versions.js';
const src={id:'alpha',title:'Bauhaus',preview:'demos/a.html',code:'demos/a.html',description:'old',projectId:'old',source:'local',sourceFiles:[{path:'demos/a.html'}],designGuidePath:'demos/a.md',versions:[{id:'landfolio-bauhaus',label:'Landfolio · Bauhaus',preview:'demos/b.html',code:'demos/b.html',description:'new',projectId:'ref-ctlsim-landfolio',designGuidePath:'demos/b.md',sourceUrl:'https://github.com/ctlsim/landfolio/blob/main/themes/bauhaus.html',originRepo:'https://github.com/ctlsim/landfolio',license:'MIT'}]};
test('版本无效时回退 V1，原资源保持不变',()=>{
 assert.equal(resolveVersionId(src,'unknown'),'original');
 assert.equal(selectAssetVersion(src,'unknown'),src);
 assert.equal(src.preview,'demos/a.html');
});
test('选择 V2 后切换预览和源码且不更换主条目 ID',()=>{
 const next=selectAssetVersion(src,'landfolio-bauhaus');
 assert.equal(next.id,src.id);
 assert.equal(next.preview,'demos/b.html');
 assert.equal(next.sourceFiles[0].path,'demos/b.html');
 assert.equal(next.designGuidePath,'demos/b.md');
 assert.equal(next.projectId,'ref-ctlsim-landfolio');
 assert.equal(src.preview,'demos/a.html');
});
test('原始单文件复制许可不能自动继承至其他视觉版本',()=>{
 const original={...src,copyable:true,bundleFiles:['demos/a.html'],publish:['demos/a.css']};
 const variant=selectAssetVersion(original,'landfolio-bauhaus');
 assert.equal(variant.copyable,false);
 assert.equal(variant.bundleFiles,undefined);
 assert.equal(variant.publish,undefined);
 assert.equal(original.copyable,true);
});

const [version]=src.versions;
const project={id:version.projectId,repository:version.originRepo,name:'landfolio · ctlsim',homepage:'https://example.org/landfolio/'};
const host={...src,originRepo:'https://github.com/example/original',originName:'原版署名',originDemoUrl:'https://example.org/original/'};

test('同一来源的署名复用不依赖 Landfolio 项目或版本命名',()=>{
 const variant={...version,id:'alternate',label:'备选',projectId:host.projectId,originRepo:host.originRepo,
  sourceUrl:host.originRepo+'/blob/main/b.html'};
 const selected=selectAssetVersion({...host,versions:[variant]},variant.id);
 assert.equal(selected.originName,host.originName);
 assert.equal(selected.originDemoUrl,host.originDemoUrl);
 assert.equal(selected.sourceUrl,variant.sourceUrl);
});

test('同项目同仓库的版本沿用明确署名，跨项目展示地址取自版本所属项目，AI 再选不丢失',()=>{
 const local={...host,projectId:project.id,originRepo:project.repository};
 const same=selectAssetVersion(local,version.id,[project]);
 assert.equal(same.originName,local.originName);
 assert.equal(same.originDemoUrl,local.originDemoUrl);
 const other=selectAssetVersion(host,version.id,[project]);
 assert.equal(other.originName,'ctlsim / landfolio');
 assert.equal(other.originDemoUrl,project.homepage);
 assert.equal(other.sourceUrl,version.sourceUrl);
 const plan=aiContextPlan(other,version.id);
 assert.ok(plan.prompt.includes(project.homepage));
 assert.ok(!plan.prompt.includes(host.originDemoUrl));
 assert.deepEqual([...plan.approvedFiles],[]);
});

test('旧调用方和缺失、不匹配、私有或无效的项目记录仍使用已核实的 Landfolio 地址',()=>{
 for(const projects of [undefined,[],[{...project,homepage:undefined}],[{...project,id:host.projectId}],
  [{...project,repository:host.originRepo}],[{...project,privateSnapshot:true}],
  [{...project,homepage:'https://'}],[{...project,homepage:'http://example.org/'}],[{...project,homepage:'https://user@example.org/'}]]){
  const selected=selectAssetVersion(host,version.id,projects);
  assert.equal(selected.originName,'ctlsim / landfolio');
  assert.equal(selected.originDemoUrl,'https://ctlsim.github.io/landfolio/');
 }
});

test('版本来源不完整或不一致时不套用宿主署名、Landfolio 署名或其他项目主页',()=>{
 for(const fields of [{projectId:undefined},{originRepo:undefined},{projectId:host.projectId},
  {originRepo:host.originRepo},{projectId:'unrelated',originRepo:'https://github.com/example/unrelated'}]){
  const variant={...version,...fields};
  const unrelated={...project,id:variant.projectId,repository:variant.originRepo};
  const selected=selectAssetVersion({...host,versions:[variant]},variant.id,[unrelated]);
  assert.equal(selected.originName,undefined);
  assert.equal(selected.originDemoUrl,undefined);
  const plan=aiContextPlan(selected,variant.id);
  assert.ok(!plan.prompt.includes(host.originDemoUrl));
  assert.ok(!plan.prompt.includes(project.homepage));
  assert.ok(!plan.prompt.includes('https://ctlsim.github.io/landfolio/'));
 }
});

test('当前 22 项多版本资产的原版和 26 个附加版本保持各自来源、预览及 AI 参考边界',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../content/'+name+'.json',import.meta.url),'utf8'));
 const assets=decodeAssetManifest(read('assets')).filter(item=>item.versions?.length);
 const projects=read('projects');
 assert.equal(assets.length,22);
 assert.equal(assets.flatMap(item=>item.versions).length,26);
 for(const asset of assets){
  assert.equal(selectAssetVersion(asset,'original'),asset);
  assert.equal(selectAssetVersion(asset,'missing'),asset);
  for(const version of asset.versions){
   const key=asset.id+' / '+version.id;
   const selected=selectAssetVersion(asset,version.id,projects);
   assert.deepEqual(selected,selectAssetVersion(asset,version.id),key);
   assert.equal(selected.id,asset.id,key);
   assert.equal(selected.originName,'ctlsim / landfolio',key);
   assert.equal(selected.originDemoUrl,'https://ctlsim.github.io/landfolio/',key);
   assert.equal(selected.originRepo,'https://github.com/ctlsim/landfolio',key);
   assert.equal(selected.projectId,'ref-ctlsim-landfolio',key);
   const project=projects.find(row=>row.id===selected.projectId);
   assert.equal(selected.originRepo,project.repository,key);
   assert.equal(selected.originDemoUrl,project.homepage,key);
   for(const field of ['preview','code','sourceUrl','designGuidePath','license']){
    assert.equal(selected[field],version[field],key+' '+field);
   }
   assert.deepEqual(selected.sourceFiles,[{path:version.code,label:version.label+' HTML 源码'}],key);
   assert.equal(selected.copyable,false,key);
   assert.equal(selected.bundleFiles,undefined,key);
   assert.equal(selected.publish,undefined,key);
   const plan=aiContextPlan(asset,version.id);
   assert.deepEqual(aiContextPlan(selected,version.id),plan,key);
   assert.equal(plan.guide,version.designGuidePath,key);
   assert.equal(plan.approvedFiles.size,0,key);
   assert.ok(plan.prompt.includes('?asset='+asset.id+'&variant='+version.id),key);
   assert.ok(plan.prompt.includes(selected.originDemoUrl),key);
   assert.ok(plan.prompt.includes(version.sourceUrl),key);
  }
 }
});
