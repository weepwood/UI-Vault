import test from 'node:test';
import assert from 'node:assert/strict';
import {collectSiteUrls,collectProjectUrls,classifyHttpStatus,isPublicHttpsUrl} from '../scripts/lib/link-health.mjs';

test('相同站点 URL 去重，但保留关联的多个资产 ID',()=>{
 const list=collectSiteUrls([{id:'a',siteUrl:'https://example.com/'},
   {id:'b',siteUrl:'https://example.com/'},{id:'c',siteUrl:'https://another.example/'}]);
 assert.deepEqual(list,[{url:'https://example.com/',ids:['a','b']},
   {url:'https://another.example/',ids:['c']}]);
});
test('只有明确的 404/410 才标记为失效',()=>{
 for(const n of [200,204,301,304])assert.equal(classifyHttpStatus(n),'ok');
 for(const n of [404,410])assert.equal(classifyHttpStatus(n),'broken');
 for(const n of [401,403,429,500,503])assert.equal(classifyHttpStatus(n),'unverified');
});
test('巡检拒绝明文 HTTP、内网地址、带凭据的 URL',()=>{
 for(const url of ['http://example.com','https://localhost/a','https://127.0.0.1',
   'https://user:pwd@example.com','https://service.internal','https://192.168.0.1'])
   assert.equal(isPublicHttpsUrl(url),false,url);
 assert.equal(isPublicHttpsUrl('https://weepwood.github.io/UI-Vault/'),true);
});

test('来源仓库以 Project 为单位检查一次，资产预览单独检查',()=>{
 const projects=[{id:'a',repository:'https://github.com/weepwood/style-atlas'},
   {id:'b',repository:'https://github.com/weepwood/style-atlas'},
   {id:'c',repository:'https://github.com/weepwood/page-mirror'}];
 assert.deepEqual(collectProjectUrls(projects),[
   {url:'https://github.com/weepwood/style-atlas',ids:['a','b']},
   {url:'https://github.com/weepwood/page-mirror',ids:['c']}
 ]);
});

test('外链巡检在没有 node_modules 的独立目录可读取 v2 清单并生成报告',async()=>{
  const {mkdtemp, mkdir, copyFile, writeFile, readFile, rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join,dirname}=await import('node:path');
  const {execFileSync}=await import('node:child_process');
  const {pathToFileURL}=await import('node:url');
  const root=await mkdtemp(join(tmpdir(),'ui-vault-link-check-'));
  try{
    for(const file of ['scripts/check-links.mjs','scripts/lib/link-health.mjs','assets/core/catalog-manifest.js']){
      const target=join(root,file);
      await mkdir(dirname(target),{recursive:true});
      await copyFile(new URL('../'+file,import.meta.url),target);
    }
    await mkdir(join(root,'content'));
    await writeFile(join(root,'package.json'),'{"type":"module"}');
    await writeFile(join(root,'content/assets.json'),JSON.stringify({format:'ui-vault-assets/2',strings:['https://example.com/'],assets:[{id:'demo',siteUrl:0}]}));
    await writeFile(join(root,'content/projects.json'),'[]');
    execFileSync(process.execPath,['--input-type=module','-e',"globalThis.fetch=async()=>new Response(null,{status:200});await import(process.argv[1])",pathToFileURL(join(root,'scripts/check-links.mjs')).href],{cwd:root});
    const result=JSON.parse(await readFile(join(root,'link-report.json'),'utf8'));
    assert.equal(result.total,1);
    assert.equal(result.counts.ok,1);
    assert.match(await readFile(join(root,'link-report.md'),'utf8'),/正常：1/);
  }finally{await rm(root,{recursive:true,force:true});}
});
