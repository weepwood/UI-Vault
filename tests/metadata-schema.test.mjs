import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {checkEntry} from '../scripts/lib/catalog.mjs';
import {checkProject} from '../scripts/lib/projects.mjs';
import {checkMetadataShape} from '../scripts/lib/metadata-schema.mjs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
test('现有发布资产、项目与权威 Schema 结构一致',async()=>{
 for(const [kind,path] of [['asset','assets'],['project','projects']]){
  const parsed=JSON.parse(await readFile('content/'+path+'.json','utf8'));
  const values=kind==='asset'?decodeAssetManifest(parsed):parsed;
  for(const value of values)assert.deepEqual(checkMetadataShape(kind,value,value.id),[]);
 }
});
test('拒绝重复标签、非字符串副标题与不完整项目，不放宽语义校验',async()=>{
 const assets=decodeAssetManifest(JSON.parse(await readFile('content/assets.json','utf8'))),categories=JSON.parse(await readFile('content/categories.json','utf8'));
 const original=assets.find(a=>a.tags.length);
 assert.ok(checkEntry({...original,tags:[original.tags[0],original.tags[0]]},categories).some(e=>e.includes('uniqueItems')));
 assert.ok(checkEntry({...original,subtitle:12},categories).some(e=>e.includes('Schema /subtitle type')));
 assert.ok(checkProject({id:'bad',name:'bad',kind:'managed',repository:'https://github.com/other/repo'}).some(e=>e.includes('weepwood')));
 assert.ok(checkMetadataShape('project',{id:'bad'},'bad').some(e=>e.includes('required')));
});
