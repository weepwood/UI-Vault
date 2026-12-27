import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {build} from 'esbuild';
import {ROOT} from '../scripts/lib/catalog.mjs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {moduleReferences} from '../scripts/lib/module-graph.mjs';
import {catalogPaths,moduleOwnership,ownershipRows,publicationIssues} from '../scripts/lib/module-ownership.mjs';
import {typedOutputPlan} from '../scripts/lib/typed-outputs.mjs';
import {bundleEntries,cssReferences,pageReferences,publicationEvidence} from '../scripts/lib/site-entries.mjs';

const read=path=>readFileSync(join(ROOT,path),'utf8');
const report=await moduleOwnership();
const byPath=new Map(report.modules.map(row=>[row.path,row]));

test('入口由静态 build 调用配对，注释和其他字符串无效，未知配置及越界路径显式失败',()=>{
  const code=`// build({entryPoints:[]});
    const unused="entryPoints:[resolve(ROOT,'src/unused.js')]";
    build({...shared,outfile:resolve(ROOT,'assets/new.js'),entryPoints:[resolve(ROOT,'demos/new/main.jsx')]});`;
  assert.deepEqual(bundleEntries(code),[{input:'demos/new/main.jsx',output:'assets/new.js',at:'scripts/build-react.mjs:3'}]);
  assert.throws(()=>bundleEntries(code.replace("'demos/new/main.jsx'",'variable')),/静态仓库路径/);
  assert.throws(()=>bundleEntries(code.replace('demos/new','demos/private-registry')),/越界/);
  assert.throws(()=>bundleEntries('build(config)'),/entryPoints/);
  const split="build({entryPoints:{'app':resolve(ROOT,'src/app.tsx')},outdir:resolve(ROOT,'assets'),splitting:true,entryNames:'[name]',chunkNames:'chunks/[name]-[hash]'})";
  assert.deepEqual(bundleEntries(split),[{input:'src/app.tsx',output:'assets/app.js',at:'scripts/build-react.mjs:1'}]);
  for(const invalid of [split.replace("'app'","'../app'"),split.replace('true','false'),split.replace('chunks/','other/'),split.replace("'[name]'","getName()")]){
    assert.throws(()=>bundleEntries(invalid),/分块入口/);
  }
  assert.throws(()=>bundleEntries(split.replace("'assets'","'scripts'")),/越界/);
});

test('页面相对基址、查询参数、CSS 导入与远程及注释中的假引用',()=>{
  const page=`<base href="../../"><!-- <script src="ignored.js"></script> -->
    <link href="./assets/site.css?v=2" rel="stylesheet"><link href="assets/link.js" rel="icon">
    <script>const link='<link rel="stylesheet" href="ignored.css">'</script>
    <script src="assets/site.js#app"></script><script src="//outside.invalid/site.js"></script>`;
  assert.deepEqual(pageReferences('demos/x/index.html',page),[
    {kind:'link',path:'assets/site.css',line:2},{kind:'script',path:'assets/site.js',line:4}
  ]);
  const inline=`<base href="../../"><script type="module">
    import './assets/site.js';
    import('./assets/other.js');
    import(variable);
  </script><script type="application/json">"import('./ignored.js')"</script>`;
  assert.deepEqual(pageReferences('demos/x/index.html',inline),[
    {kind:'import',path:'assets/site.js',line:2},{kind:'dynamic',path:'assets/other.js',line:3},
    {kind:'dynamic',path:null,line:4}
  ]);
  assert.deepEqual(cssReferences('assets/site.css',`/* @import "discard.css"; */
    @import url("./nested/x.css?v=1"); @import 'https://outside.invalid/a.css';`),
  [{kind:'@import',path:'assets/nested/x.css',line:2}]);
});

test('字面量动态导入和 Worker 可追踪，表达式待确认，普通字符串与类型导入不作运行时边',()=>{
  const refs=moduleReferences('demo.ts',`type X=import('./x.js').X;
    const path='assets/core/example.js';
    await import('./literal.js');
    await import(path);
    new Worker(resolveAsset('assets/work.js'));
    await import('dependency');`,{dynamic:true});
  assert.deepEqual(refs,[
    {kind:'literal',specifier:'assets/core/example.js',line:2},
    {kind:'dynamic',specifier:'./literal.js',line:3},
    {kind:'dynamic',specifier:null,line:4},
    {kind:'worker',specifier:'assets/work.js',line:5}
  ]);
});

test('新模块按入口和引用方向分类，不通过规范/兼容映射拼接虚假的主站链',()=>{
  const source='src/typed/core/new.ts',path='assets/core/new.js',leaf='assets/core/leaf.js';
  const graph=new Map([
    ['index.html',[{path:source,kind:'script'}]],[source,[]],
    ['demos/x/index.html',[{path,kind:'script'}]],[path,[{path:leaf,kind:'import'}]],
    [leaf,[{path,kind:'export'}]],['scripts/verify.mjs',[{path,kind:'dynamic'}]]
  ]);
  const input={graph,entries:[],outputs:[{source,destination:path}],files:new Set([path,leaf]),
    pages:new Set(['demos/x/index.html']),sources:new Map([[path,['x']]]),published:new Map(),registry:new Map(),
    rules:{extensions:['.js']},hints:new Map(),unknown:new Set()};
  const rows=()=>new Map(ownershipRows(input).map(row=>[row.path,row]));
  const first=rows();
  assert.deepEqual(first.get(path).roles,['主站','展厅/图鉴','公开源码','工程脚本']);
  assert.deepEqual(first.get(leaf).main,[]);
  assert.deepEqual(first.get(leaf).scripts,[['scripts/verify.mjs',path,leaf]]);
  graph.delete('index.html');
  graph.delete('demos/x/index.html');
  graph.delete('scripts/verify.mjs');
  input.sources.clear();
  assert.deepEqual(rows().get(path).roles,['待确认','历史兼容']);
  assert.deepEqual(rows().get(leaf).roles,['待确认']);
});

test('真实六个入口逐个与 esbuild 内存分析的全部本地输入一致，Worker 只在运行时另行加载',async()=>{
  assert.deepEqual(report.issues,[]);
  assert.equal(report.entries.length,6);
  for(const {input,output} of report.entries){
    const {metafile}=await build({
      absWorkingDir:ROOT,entryPoints:[input],bundle:true,write:false,metafile:true,packages:'external',
      outdir:'dist',jsx:'automatic',format:'esm',tsconfigRaw:{compilerOptions:{}},loader:{'.svg':'text'}
    });
    const paths=report.modules.flatMap(row=>row.bundles).filter(chain=>chain[0]===input).map(chain=>chain.at(-1));
    assert.deepEqual(paths.sort(),Object.keys(metafile.inputs).sort(),input);
    const host=input.startsWith('demos/')?'showcase':'main';
    assert.ok(byPath.get(output)[host].length,output);
    if(output==='assets/showcase/interaction-examples.js'){
      const js=Object.values(metafile.outputs).find(file=>file.entryPoint===input);
      assert.ok(js.inputs['src/components/RegistryAssetPreview.jsx'].bytesInOutput>0);
    }
  }
  const worker=byPath.get('assets/source-highlight-worker.js');
  assert.deepEqual(worker.bundles,[]);
  assert.ok(worker.main.some(chain=>chain.includes('src/typed/components/SourceCode.tsx')));
  assert.ok(byPath.get('assets/core/project-operations.js').main.some(chain=>chain.at(-1)==='src/typed/core/project-operations.ts'));
});

test('交互示例真实使用 RegistryAssetPreview，两个组件展厅、图鉴及共享脚本和样式均可追踪',()=>{
  const preview=byPath.get('src/components/RegistryAssetPreview.jsx');
  assert.deepEqual(preview.main,[]);
  assert.deepEqual(preview.showcase,[['demos/components/interaction-examples/index.html',
    'assets/showcase/interaction-examples.js','demos/components/interaction-examples/demo.jsx',preview.path]]);
  assert.ok(preview.roles.includes('展厅/图鉴'));
  assert.deepEqual(preview.sourceFiles,['interaction-examples']);
  assert.deepEqual(preview.copiedBy,['sourceFiles']);
  assert.equal(preview.excludedFromAssets,false);
  for(const path of ['assets/showcase/interaction-examples.js','assets/showcase/workbench-system.js',
    'assets/core/project-operations.js','assets/core/workbench-state.js','assets/source-highlight-worker.js']){
    assert.deepEqual(byPath.get(path).copiedBy,['assets'],path);
  }
  assert.ok(byPath.get('src/components/SearchField.jsx').showcase.some(chain=>chain.includes('demos/components/workbench-system/demo.jsx')));
  assert.ok(byPath.get('assets/ui/controls.css').showcase.some(chain=>chain.includes('assets/styles.css')));
  for(const ext of ['css','js']){
    const shared=byPath.get('assets/style-atlas/reference-shell.'+ext);
    assert.ok(shared.showcase.length>2);
    assert.deepEqual(shared.main,[]);
  }
});

test('公开源码逐条匹配目录及资产 ID，隐式 code、脚本字符串和历史 Registry 登记不产生交付资格',()=>{
  const items=decodeAssetManifest(JSON.parse(read('content/assets.json')));
  const expected=items.flatMap(item=>(item.sourceFiles??[]).map(file=>[file.path,item.id]));
  const found=report.modules.flatMap(row=>row.sourceFiles.map(id=>[row.path,id]));
  assert.ok(expected.length>0);
  assert.deepEqual(found.sort(),expected.sort());
  for(const [path] of expected)assert.ok(byPath.get(path).copiedBy.includes('sourceFiles'),path);
  const shared=byPath.get('assets/core/demo-parameters.js');
  assert.deepEqual(shared.copiedBy,['assets','sourceFiles']);
  assert.ok(shared.registryFiles.length>0);
  const item={source:'local',id:'new',preview:'demos/x/index.html',code:'demos/x/index.html',copyable:true};
  assert.equal(catalogPaths([item]).sources.size,0);
  for(const change of [{privateSnapshot:true},{id:'private-x'},{preview:'demos/private-registry/x.html'},
    {publish:['demos/../secret.js']},{sourceFiles:[{path:'assets/core/new.js'}]}]){
    assert.throws(()=>catalogPaths([{...item,...change}]));
  }
});

test('仅排除十二条历史 JS 的公开静态地址，保留规范源码、兼容产物及工程依赖',()=>{
  const candidates=['design-plan','knowledge-composition','design-plan-style','registry-browser','knowledge-template',
    'knowledge-record','knowledge-search','design-registry-delivery','reuse-manifest','project-health','design-material','registry-profiles'];
  const paths=candidates.map(name=>'assets/core/'+name+'.js').sort();
  assert.deepEqual([...report.rules.excludedCore].sort(),paths);
  assert.deepEqual(report.modules.filter(row=>row.excludedFromAssets).map(row=>row.path),paths);
  const outputs=typedOutputPlan(ROOT);
  for(const name of candidates){
    const row=byPath.get('assets/core/'+name+'.js');
    assert.equal(row.source,'src/typed/core/'+name+'.ts');
    assert.deepEqual(outputs.filter(item=>item.source===row.source).map(item=>[item.kind,item.destination]),
      [['runtime',row.path]],name);
    assert.ok(!byPath.get(row.source)?.copiedBy.length,name);
    for(const key of ['main','showcase','bundles','sourceFiles','publish','registryFiles'])assert.deepEqual(row[key],[],name+' '+key);
    assert.deepEqual(row.copiedBy,[],name);
    assert.ok(row.roles.includes('历史兼容')&&row.tests.length>0,name);
    assert.equal(row.scripts.length>0,name!=='knowledge-template',name);
  }
  const dynamic=paths.flatMap(path=>byPath.get(path).references.filter(ref=>ref.kind==='dynamic').map(ref=>[path,ref.from]));
  assert.deepEqual(dynamic,[
    ['assets/core/design-plan-style.js','scripts/verify-registry-frameworks.mjs'],
    ['assets/core/knowledge-composition.js','tests/product-registry.test.mjs'],
    ['assets/core/registry-profiles.js','scripts/verify-registry-frameworks.mjs']
  ]);
  const search=byPath.get('assets/core/knowledge-search.js');
  assert.ok(search.tests.some(chain=>chain.join(' ')==='tests/knowledge-search.test.mjs scripts/search-knowledge.mjs '+search.path));
  assert.ok(!search.references.some(ref=>ref.from==='src/typed/core/knowledge-template.ts'));
  const material=byPath.get('assets/core/design-material.js');
  assert.ok(material.scripts.some(chain=>chain.includes('assets/core/design-plan.js')));
  assert.ok(byPath.get('assets/core/knowledge-template.js').references.some(r=>r.from==='src/typed/components/KnowledgeRecord.tsx'));
});

test('排除项若被页面、打包入口、公开源码或保留的独立模块重新使用则报告冲突',()=>{
  const path='assets/core/design-plan.js';
  const changed=patch=>report.modules.map(row=>row.path===path?{...row,...patch}:row);
  for(const patch of [{main:[['index.html',path]]},{showcase:[['demos/x/index.html',path]]},
    {bundles:[['src/main.js',path]]},{copiedBy:['sourceFiles']},{copiedBy:['publish']},{registryFiles:['x']},
    {references:[{from:'assets/core/catalog.js',kind:'dynamic',at:'assets/core/catalog.js:1'}]}]){
    assert.ok(publicationIssues(changed(patch),report.rules).some(issue=>issue.includes('冲突')&&issue.includes(path)));
  }
  assert.ok(publicationIssues(report.modules.filter(row=>row.path!==path),report.rules).some(issue=>issue.includes('缺少')&&issue.includes(path)));
});

test('公开构建保留私有拒绝规则及冻结包排除断言，目录拷贝不含内部声明',()=>{
  const {rules}=report;
  assert.ok(rules.extensions.includes('.js'));
  assert.ok(!rules.extensions.includes('.ts'));
  assert.ok(!byPath.has('assets/core/workbench-state.d.ts'));
  for(const path of ['registry','content/knowledge-index.json','content/project-health.json','downloads/ui-foundation-kit-project.zip','demos/private-registry']){
    assert.ok(rules.excluded.includes(path),path);
    assert.ok(!report.modules.some(m=>m.path===path||m.path.startsWith(path+'/')),path);
  }
  const buildText=read('scripts/build.mjs'),checkText=read('scripts/check-dist.mjs');
  assert.throws(()=>publicationEvidence(buildText.replace('a.privateSnapshot','false'),checkText),/私有资产/);
  assert.throws(()=>publicationEvidence(buildText.replace("a.id.startsWith('private-')",'false'),checkText),/私有资产/);
  assert.throws(()=>publicationEvidence(buildText.replace('rel.toLowerCase()','rel'),checkText),/私有路径/);
  assert.throws(()=>publicationEvidence(buildText.replace('workbench-state.d.ts','other.d.ts'),checkText),/内部声明/);
  assert.throws(()=>publicationEvidence(buildText.replace('./lib/public-assets.mjs','./other.mjs'),checkText),/清单来源/);
  assert.throws(()=>publicationEvidence(buildText.replace('EXCLUDED_CORE_MODULES.includes(rel)&&file.isFile()','true'),checkText),/历史模块递归复制/);
  assert.throws(()=>publicationEvidence(buildText.replace('EXCLUDED_CORE_MODULES.includes(rel)','false'),checkText),/登记冲突/);
  assert.throws(()=>publicationEvidence(buildText,checkText.replace('lstat(join(out,path))','lstat(other)')),/历史模块排除断言/);
  assert.throws(()=>publicationEvidence(buildText,checkText.replace('assert.rejects(stat(join(out,path))','assert.rejects(stat(other)')),/发布目录排除断言/);
});
