import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cp,mkdir,mkdtemp,readFile,rm,symlink,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ROOT,checkEntry,checkCategories} from '../scripts/lib/catalog.mjs';
import {checkProject} from '../scripts/lib/projects.mjs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {withNewCatalogFiles,replaceCatalogManifests} from '../scripts/lib/catalog-write.mjs';

const categories=[{id:'reference',label:'参考',symbol:'◇'}];
const project={id:'example',name:'Example',kind:'reference',repository:'https://github.com/example/ui'};
const asset={id:'example',title:'示例',description:'外部参考',type:'reference',source:'external',
  tags:[],technologies:['HTML'],license:'MIT',featured:false,created:'2026-11-21',projectId:'example',url:project.repository};

test('元数据错误保留实际文件路径和精确的字段位置',()=>{
  const malformed={...asset,source:'local',preview:42,code:42,copyable:true,versions:{},tags:'不应为文本',sourceFiles:[{}]};
  const problems=checkEntry(malformed,categories,'example.json').join('\n');
  for(const field of ['/preview','/code','/versions','/tags','/sourceFiles/0/path']){
    assert.ok(problems.includes('catalog/assets/example.json: Schema '+field+' '),field);
  }
  assert.match(problems,/\/code type 应为字符串/);
  assert.match(problems,/\/sourceFiles\/0\/path required 缺少必填字段/);
  assert.match(checkEntry({...asset,'bad/name~':1},categories,'example.json').join('\n'),/Schema \/bad~1name~0 additionalProperties/);
  assert.match(checkProject(null,'broken.json').join('\n'),/catalog\/projects\/broken\.json: Schema \/ type 应为对象/);
  assert.match(checkProject({...project,repository:[]},'example.json').join('\n'),/\/repository type 应为字符串/);
  assert.match(checkCategories([null,{},categories[0],categories[0]]).join('\n'),/content\/categories\.json: \/3\/id 重复的分类/);
});

async function checkoutFixture(t){
  const root=await mkdtemp(join(tmpdir(),'ui-vault-catalog-test-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const dirs=['scripts','assets','content','catalog/assets','catalog/projects'];
  for(const dir of dirs)await mkdir(join(root,dir),{recursive:true});
  await cp(join(ROOT,'scripts/lib'),join(root,'scripts/lib'),{recursive:true});
  await cp(join(ROOT,'assets/core'),join(root,'assets/core'),{recursive:true});
  for(const relative of ['scripts/catalog.mjs','scripts/validate.mjs','scripts/new-demo.mjs','scripts/new-reference.mjs','catalog/asset.schema.json','catalog/project.schema.json','catalog/tag-vocabulary.json','catalog/tag-migrations.json']){
    await cp(join(ROOT,relative),join(root,relative));
  }
  await symlink(join(ROOT,'node_modules'),join(root,'node_modules'),'junction');
  const write=(file,data)=>writeFile(join(root,file),JSON.stringify(data,null,2)+'\n');
  await write('content/categories.json',categories);
  await write('catalog/assets/example.json',asset);
  await write('catalog/projects/example.json',project);
  const run=(script,...args)=>spawnSync(process.execPath,[script,...args],{cwd:root,encoding:'utf8',timeout:10000});
  const read=file=>readFile(join(root,file),'utf8');
  return {root,run,write,read};
}

test('CLI 一次列出多个源文件的错误；同步失败不覆盖现有清单',async t=>{
  const {root,run,write,read}=await checkoutFixture(t);
  const sync=()=>run('scripts/catalog.mjs','sync');
  const initial=sync();
  assert.equal(initial.status,0,initial.stderr);
  const manifestPaths=['content/assets.json','content/projects.json'];
  const original=await Promise.all(manifestPaths.map(read));
  await write('catalog/projects/example.json',{...project,name:'不应提前写入清单的名称'});
  await writeFile(join(root,'catalog/assets/bad-json.json'),'{\n  "title": }');
  await write('catalog/assets/bad-shape.json',{...asset,id:'bad-shape',sourceFiles:[{}]});
  await write('catalog/projects/bad-project.json',null);
  const validation=run('scripts/validate.mjs');
  const diagnostics=[
    /catalog\/assets\/bad-json\.json: JSON 语法无效/,
    /catalog\/assets\/bad-shape\.json: Schema \/sourceFiles\/0\/path required/,
    /catalog\/projects\/bad-project\.json: Schema \/ type/
  ];
  assert.equal(validation.status,1,validation.stdout);
  for(const expected of diagnostics)assert.match(validation.stderr,expected);
  assert.doesNotMatch(validation.stderr,/TypeError|\n\s+at |项目与资产清单一致/);
  const failed=sync();
  assert.equal(failed.status,1,failed.stdout);
  assert.deepEqual(await Promise.all(manifestPaths.map(read)),original);

  await rm(join(root,'catalog/projects/bad-project.json'));
  // Even with valid changed project metadata, a bad asset must not write it early.
  assert.equal(sync().status,1);
  assert.deepEqual(await Promise.all(manifestPaths.map(read)),original);
  for(const file of ['bad-json','bad-shape'])await rm(join(root,'catalog/assets',file+'.json'));
  const fixed=sync();
  assert.equal(fixed.status,0,fixed.stderr);
  assert.match(await read('content/projects.json'),/不应提前写入清单的名称/);
  assert.equal(run('scripts/validate.mjs').status,0);
});

test('中途撞到已存在的源文件，只撤销自己写入的文件和空目录',async t=>{
  const {root,read}=await checkoutFixture(t);
  const next=join(root,'demos/components/test-entry/index.html');
  const conflicting=join(root,'catalog/assets/example.json');
  const original=await read('catalog/assets/example.json');
  await assert.rejects(withNewCatalogFiles(root,[
    {path:next,contents:'本次新建'},
    {path:conflicting,contents:'不能覆盖'}
  ],()=>assert.fail('冲突后不应生成清单')),/文件已存在，未覆盖/);
  assert.equal(await read('catalog/assets/example.json'),original);
  await assert.rejects(readFile(join(root,'demos/components/test-entry/index.html')),{code:'ENOENT'});
  await assert.rejects(readFile(join(root,'demos')),{code:'ENOENT'});
});

test('后续同步失败只撤销本次新增文件，并保留原目录中的工作文件',async t=>{
  const {root,read}=await checkoutFixture(t);
  await mkdir(join(root,'demos/components/working'),{recursive:true});
  await writeFile(join(root,'demos/components/working/notes.md'),'未提交手稿');
  const next=join(root,'demos/components/working/index.html');
  await assert.rejects(withNewCatalogFiles(root,[{path:next,contents:'new'}],async()=>{
    throw Error('模拟同步失败');
  }),/模拟同步失败/);
  await assert.rejects(readFile(next),{code:'ENOENT'});
  assert.equal(await read('demos/components/working/notes.md'),'未提交手稿');
});

test('任一清单目标不合格时，不替换另一份清单',async t=>{
  const {root,read}=await checkoutFixture(t);
  const dir=join(root,'content');
  await writeFile(join(dir,'projects.json'),'原项目清单');
  await mkdir(join(dir,'assets.json'));
  await assert.rejects(replaceCatalogManifests(dir,[
    {name:'projects.json',contents:'新项目清单'},{name:'assets.json',contents:'新资产清单'}
  ]),/清单目标必须是普通文件：assets.json/);
  assert.equal(await read('content/projects.json'),'原项目清单');
});

test('三个 CLI 共用写入锁，释放后可新增 Demo 和独立来源项目',async t=>{
  const {root,run,write,read}=await checkoutFixture(t);
  const lock=join(root,'.catalog-write-lock');
  await write('content/categories.json',[...categories,{id:'component',label:'组件',symbol:'◇'}]);
  await write('catalog/projects/ui-vault.json',{id:'ui-vault',name:'UI-Vault',kind:'workspace',repository:'https://github.com/weepwood/UI-Vault'});
  const startup=run('scripts/catalog.mjs','sync');assert.equal(startup.status,0,startup.stderr);
  await mkdir(lock);
  const actions=[
    ['scripts/catalog.mjs','sync'],
    ['scripts/new-demo.mjs','components','demo-entry','作品 <稿>'],
    ['scripts/new-reference.mjs','new-reference','https://github.com/another/hello','新来源']
  ];
  for(const args of actions){
    const blocked=run(...args);
    assert.equal(blocked.status,1);
    assert.match(blocked.stderr,/另一条命令更新/);
  }
  await rm(lock,{recursive:true});
  for(const args of actions.slice(1)){
    const success=run(...args);
    assert.equal(success.status,0,success.stderr);
  }
  assert.match(await read('demos/components/demo-entry/index.html'),/作品 &lt;稿&gt;/);
  const stored=decodeAssetManifest(JSON.parse(await read('content/assets.json')));
  assert.equal(stored.find(entry=>entry.id==='new-reference').projectId,'ref-another-hello');
  assert.ok(JSON.parse(await read('content/projects.json')).some(entry=>entry.id==='ref-another-hello'));
  assert.equal(run('scripts/validate.mjs').status,0);
  assert.equal(run(...actions[1]).status,1);
  assert.match(await read('demos/components/demo-entry/index.html'),/作品 &lt;稿&gt;/);
});
