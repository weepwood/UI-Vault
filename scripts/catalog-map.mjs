import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {ROOT,inspectCatalog} from './lib/catalog.mjs';
import {componentFamilyOf} from '../assets/core/component-families.js';
import {filterAssets} from '../assets/core/catalog.js';
import {directoryGroups,directoryRows,consolidatedThemeOf} from '../assets/core/catalog-consolidation.js';
import {getAssetDeliveryLabel} from '../assets/core/project-delivery.js';
import {parameterSchemaFor} from '../assets/core/demo-parameters.js';
import {canExportMotion,motionGroupFor} from '../assets/core/motion-playground.js';

// 先校验公开目录和生成清单。仅读取登记的本地入口，不访问外链或遍历私有工作区。
const {items,projects,categories,errors}=await inspectCatalog();
if(errors.length)throw Error(errors.join('\n'));
const names=new Map(projects.map(project=>[project.id,project.name]));
const types=new Map(categories.map(category=>[category.id,category.label]));
const sorted=filterAssets(items);
const index=directoryGroups(sorted);
const visible=new Set(directoryRows(sorted,index).map(item=>item.id));
const rows=[];
const hashes=new Map();
for(const item of items){
  const local=item.source==='local';
  const group=consolidatedThemeOf(item);
  if(local){
    let hash=hashes.get(item.preview);
    if(!hash){
      hash=createHash('sha256').update(await readFile(resolve(ROOT,item.preview))).digest('hex');
      hashes.set(item.preview,hash);
    }
  }
  rows.push({
    id:item.id,title:item.title,category:types.get(item.type),projectId:item.projectId,project:names.get(item.projectId),
    section:index.heads.get(index.parents.get(item.id)||item.id)?.section,
    family:componentFamilyOf(item)?.name,theme:group?.name,primary:index.parents.get(item.id)||group?.primary,visible:visible.has(item.id),
    source:item.source,entry:local?item.preview:item.url,guide:item.designGuidePath,stage:item.curationStage,
    delivery:getAssetDeliveryLabel(item),adjustable:Boolean(parameterSchemaFor(item)),
    custom:canExportMotion(item),group:motionGroupFor(item)
  });
}
function duplicates(key){
  return Array.from(Map.groupBy(rows,key).values()).filter(group=>group.length>1).map(group=>group.map(row=>row.id));
}
const review={
  titles:duplicates(row=>row.title),
  entries:duplicates(row=>row.entry),
  localContents:duplicates(row=>row.source==='local'?hashes.get(row.entry):row.id),
  missingGuides:rows.filter(row=>row.source==='local'&&!row.guide).map(row=>row.id)
};
const summary={
  total:rows.length,projects:projects.length,defaultRows:visible.size,
  local:rows.filter(row=>row.source==='local').length,external:rows.filter(row=>row.source!=='local').length,
  families:new Set(rows.map(row=>row.family).filter(Boolean)).size,linked:rows.filter(row=>row.family).length,
  adjustable:rows.filter(row=>row.adjustable).length,custom:rows.filter(row=>row.custom).length
};
if(process.argv.includes('--json')){
  console.log(JSON.stringify({summary,review,rows},null,2));
}else{
  console.log('公开资产 '+summary.total+' 项，来源项目 '+summary.projects+' 个，默认展示 '+summary.defaultRows+' 行。');
  console.log('组件家族 '+summary.families+' 组，覆盖 '+summary.linked+' 项。主站调参 '+summary.adjustable+' 项，定制导出 '+summary.custom+' 项。');
  console.table(categories.map(({label})=>{
    const list=rows.filter(row=>row.category===label);
    return {分类:label,总量:list.length,本地:list.filter(row=>row.source==='local').length,
      默认展示:list.filter(row=>row.visible).length,调参:list.filter(row=>row.adjustable).length,定制导出:list.filter(row=>row.custom).length};
  }));
  console.log('人工复核项（只比对精确标题、入口和本地入口文件字节，不判定语义重复）');
  console.log(JSON.stringify(review,null,2));
}
