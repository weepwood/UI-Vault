import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const file=rel=>readFileSync(join(root,rel),'utf8');
const plan=JSON.parse(file('catalog/imports/landfolio.json'));
const assets=decodeAssetManifest(JSON.parse(file('content/assets.json')));
const projects=JSON.parse(file('content/projects.json'));
const byId=new Map(assets.map(a=>[a.id,a]));
const base='demos/experiments/landfolio/';
// 2026-12-09 精选收拢：86 个本地新增资产只保留这 12 个代表作，其余转设计资源索引。
const keptNew=new Set(['academic','arctic','bakery','circuit-board','comic-book','japanese-street','marble-stone','ocean','origami','retro-cassette','terrazzo','watercolor'].map(s=>'landfolio-style-'+s));

test('Landfolio 201 个模板按风格而非实现去重，86 新增、115 个附加版本',()=>{
  assert.equal(plan.total,201);
  assert.equal(plan.entries.length,201);
  assert.equal(plan.matchedExisting,103);
  assert.equal(plan.groupedNew,12);
  assert.equal(plan.newStyles,86);
  assert.equal(plan.entries.filter(x=>x.kind==='new').length,86);
  assert.equal(plan.entries.filter(x=>x.kind==='variant').length,115);
  // 新增独立 Demo 不能使历史 Landfolio 导入测试失效。
  // 基线随 2026-12-09 精选收拢（Landfolio 86→12、website-style 同批收拢）更新为收拢后总数。
  assert.ok(assets.length>=496,'资产数不应低于精选收拢后的基线');
  assert.equal(assets.filter(a=>a.type==='design-style').length,37);
  assert.equal(assets.filter(a=>a.id.startsWith('landfolio-style-')).length,12);
  // 附加版本只计仍登记在存续资产上的：89 个版本的宿主资产已在同批收拢中移除。
  assert.equal(assets.reduce((sum,a)=>sum+(a.versions?.length||0),0),26);
  assert.equal(new Set(assets.flatMap(a=>(a.versions||[]).map(v=>v.preview))).size,26);
  assert.ok(projects.some(p=>p.id==='ref-ctlsim-landfolio'&&p.repository==='https://github.com/ctlsim/landfolio'));
});

test('Landfolio 保留内容文件与登记一致，收拢移除项不再发布',()=>{
  const paths=new Set();
  const registeredPreviews=new Set(assets.flatMap(a=>(a.versions||[]).map(v=>v.preview)));
  let kept=0,removed=0,variants=0,orphans=0;
  for(const row of plan.entries){
    const html=base+row.source;
    const guide=base+'designs/'+row.source.split('/').at(-1).replace(/\.html$/i,'.md');
    // 201 份本地索引文档全部保留（移除项转索引条目，靠它回溯）。
    assert.ok(existsSync(join(root,guide)),guide+' 不存在');
    assert.match(file(guide),/^# /);
    const asset=byId.get(row.targetId);
    if(row.kind==='new'&&!keptNew.has(row.targetId)){
      // 收拢移除的新增风格：资产与 Demo 必须一并下架，不许只删一半。
      assert.ok(!asset,row.targetId+' 已收拢移除，不应仍在目录中');
      assert.ok(!existsSync(join(root,html)),html+' 已收拢移除，不应仍发布');
      removed++;
      continue;
    }
    assert.ok(!paths.has(html),html+' 重复');paths.add(html);
    if(row.kind==='variant'&&!asset){
      // 宿主资产已在同批收拢中移除的附加版本：不许再登记在任何资产上。
      assert.ok(!registeredPreviews.has(html),html+' 的宿主资产已移除，不应仍登记为版本');
      orphans++;
      continue;
    }
    assert.ok(existsSync(join(root,html)),html+' 不存在');
    assert.ok(file(html).trim().toLowerCase().startsWith('<!doctype html'),html+' 不是有效 HTML 入口');
    assert.ok(asset,row.targetId+' 目标资产不存在');
    if(row.kind==='new'){
      assert.equal(asset.preview,html);
      assert.equal(asset.designGuidePath,guide);
      assert.equal(asset.projectId,'ref-ctlsim-landfolio');
      kept++;
    }else{
      const variant=asset.versions.find(v=>v.preview===html);
      assert.ok(variant,html+' 未登记为可切换版本');
      assert.equal(variant.designGuidePath,guide);
      assert.equal(variant.projectId,'ref-ctlsim-landfolio');
      assert.ok(variant.sourceUrl.includes('/blob/'+plan.sourceCommit+'/'));
      variants++;
    }
  }
  assert.equal(kept,12);
  assert.equal(removed,74);
  assert.equal(variants,26);
  assert.equal(orphans,89);
  assert.equal(paths.size,127);
  assert.equal(readdirSync(join(root,base+'themes')).filter(n=>n.endsWith('.html')).length,38);
  assert.equal(readdirSync(join(root,base+'designs')).filter(n=>n.endsWith('.md')).length,201);
  assert.match(file(base+'LICENSE.txt'),/MIT License/);
});

test('UI-Vault 版本选择包含预览、源码、文档与同源发布路径',()=>{
  const toolbar=file('src/typed/components/PreviewToolbar.tsx');
  const frame=file('src/typed/components/PreviewFrame.tsx');
  const react=file('src/typed/react-workbench.tsx');
  const build=file('scripts/build.mjs');
  const dist=file('scripts/check-dist.mjs');
  assert.match(toolbar,/id="asset-version"/);
  assert.match(react,/selectAssetVersion/);
  assert.match(frame,/before.asset\?\.preview===after.asset\?\.preview/);
  assert.match(build,/for\(const version of a\.versions\|\|\[\]\)/);
  assert.match(dist,/for\(const version of a\.versions\|\|\[\]\)/);
});
