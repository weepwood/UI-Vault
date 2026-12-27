import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runPython} from '../scripts/lib/python.mjs';
import {decodeAssetManifest,encodeAssetManifest,MANIFEST_FORMAT,INTERN_FIELDS,INTERN_VERSION_FIELDS} from '../assets/core/catalog-manifest.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const fixtures=JSON.parse(readFileSync(new URL('./fixtures/catalog-manifest.json',import.meta.url),'utf8'));
const formatError='未知的资产清单格式：应为资产数组或 ui-vault-assets/2 信封';

// Python 直接读取同一文件并核对同一预期，只有列明差异的异常输入使用 python 预期。
test('Python 与 TS 共用格式、驻留字段和业务预期',()=>{
  const result=runPython(['-B','-X','utf8','tests/helpers/check-manifest.py',MANIFEST_FORMAT,
    INTERN_FIELDS.join(','),INTERN_VERSION_FIELDS.join(',')],{cwd:root,timeout:10000});
  assert.ifError(result.error);
  assert.equal(result.status,0,'Python 清单夹具核对失败');
});

test('TS 兼容产物按共用夹具解码 v1、v2，固定异常输入的原有处理',async t=>{
  for(const fixture of fixtures){
    await t.test(fixture.name,()=>{
      const {input,expected,error}=fixture;
      const copy=structuredClone(input);
      if(error)assert.throws(()=>decodeAssetManifest(input),{message:error==='format'?formatError:error});
      else{
        const decoded=decodeAssetManifest(input);
        assert.deepEqual(decoded,expected);
        if(Array.isArray(input))assert.equal(decoded,input);
      }
      assert.deepEqual(input,copy);
    });
  }
});

test('v2 多版本来源字段经 TS 编码再解码仍保持原业务内容',()=>{
  const fixture=fixtures.find(item=>item.expected?.some(asset=>asset.versions?.length===2));
  const encoded=encodeAssetManifest(fixture.expected);
  assert.deepEqual(decodeAssetManifest(encoded),fixture.expected);
  assert.equal(encoded.assets[0].license,encoded.assets[1].license);
  assert.ok(Number.isInteger(encoded.assets[0].versions[0].sourceUrl));
});
