import {join} from 'node:path';
import {ROOT,inspectCatalog} from './lib/catalog.mjs';
import {withCatalogWriteLock,replaceCatalogManifests} from './lib/catalog-write.mjs';

await withCatalogWriteLock(ROOT,async()=>{
  const {errors,pinyinManifest}=await inspectCatalog({checkGenerated:false});
  if(errors.length)throw Error(errors.join('\n'));
  await replaceCatalogManifests(join(ROOT,'content'),[{name:'search-pinyin.json',contents:pinyinManifest}]);
  console.log('已生成拼音搜索索引：'+JSON.parse(pinyinManifest).entries.length+' 条资产。');
});
