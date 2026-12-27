import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {filterAssets} from '../assets/core/catalog.js';
import {getSourceFiles} from '../assets/core/source-files.js';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const assets = decodeAssetManifest(JSON.parse(read('content/assets.json')));
const references = {
  'react-aria':'Apache-2.0', 'ant-transfer':'MIT', 'floating-ui':'MIT', 'radix-colors':'MIT',
  'open-props':'MIT', 'primer-primitives':'MIT', 'tabler-icons':'MIT', 'observable-plot':'ISC',
  'd3-sankey':'BSD-3-Clause', 'ibm-plex':'OFL-1.1', 'rough-js':'MIT', 'classic-98-css':'MIT'
};

test('跨仓筛选可按名称找到新参考，仓库、文档和许可可溯源，不交付上游代码',()=>{
  const entries=filterAssets(assets,{category:'reference',importedOnly:true});
  const repos=new Set();
  for(const [id,license] of Object.entries(references)){
    const item=entries.find(row=>row.id===id);
    assert.ok(item,id);
    assert.equal(item.source,'external');
    assert.equal(item.copyable,false);
    assert.deepEqual(getSourceFiles(item),[]);
    assert.ok(!item.bundleFiles && !item.preview && !item.siteUrl);
    assert.equal(item.originRepo,item.url);
    const project=JSON.parse(read('catalog/projects/'+item.projectId+'.json'));
    assert.equal(project.repository,item.url);
    assert.equal(project.kind,'reference');
    assert.ok(item.license.startsWith(license+' '),id);
    assert.ok(item.reuseNotes.length>=2);
    assert.equal(new URL(item.sourceUrl).protocol,'https:');
    assert.notEqual(item.sourceUrl,item.originRepo);
    assert.ok(filterAssets(assets,{query:item.title,importedOnly:true}).some(hit=>hit.id===id),id);
    repos.add(item.originRepo);
  }
  assert.equal(repos.size,Object.keys(references).length);
});
