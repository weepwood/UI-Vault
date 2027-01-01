import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {elementCategoryOf} from '../assets/core/element-categories.js';
import {ROOT,inspectCatalog} from './lib/catalog.mjs';

// 这里只规定审查优先级。归类沿用工作台的基础元素规则，不改变导航顺序。
const order=['button','search','input','selection','navigation','feedback',
  'cards','data','pages','text','motion','inspiration'];
const statuses=new Set(['pending','critiqued','implemented','verified','blocked']);

export function buildAuditQueue(items,previous=[]){
  if(!Array.isArray(previous))throw Error('审计队列必须是数组');
  const saved=new Map();
  for(const row of previous){
    if(!row?.id||saved.has(row.id))throw Error('审计队列 ID 缺失或重复：'+row?.id);
    if(!statuses.has(row.status))throw Error('审计状态无效：'+row.id);
    saved.set(row.id,row);
  }

  const seen=new Set();
  const queue=items.map(asset=>{
    const {id,title,source,type}=asset;
    if(seen.has(id))throw Error('Catalog ID 重复：'+id);
    seen.add(id);
    const elementCategory=elementCategoryOf(asset);
    const batch=order.indexOf(elementCategory)+1;
    if(!batch)throw Error('基础元素尚未排入批次：'+elementCategory);
    const previewKind=asset.preview?'local':'external';
    if(previewKind!==source)throw Error('来源与预览不一致：'+id);

    const prior=saved.get(id);
    const row={id,batch,status:prior?.status??'pending',title,elementCategory,source,type,previewKind};
    // 刷新目录时不能静默丢弃人工记录。
    if(prior&&Object.keys(prior).some(key=>!Object.hasOwn(row,key)))throw Error('请先整理队列的额外字段：'+id);
    saved.delete(id);
    return row;
  });
  if(saved.size)throw Error('请先核对已移出 Catalog 的审计记录：'+[...saved.keys()].join('、'));
  return queue.sort((a,b)=>a.batch-b.batch
    ||Number(a.previewKind==='external')-Number(b.previewKind==='external')
    ||a.id.localeCompare(b.id,'en'));
}

export async function syncAuditQueue(items,file,{write=false}={}){
  let previous=[];
  try{
    previous=JSON.parse(await readFile(file,'utf8'));
  }catch(error){
    if(!write||error.code!=='ENOENT')throw error;
  }
  const queue=buildAuditQueue(items,previous);
  if(write)await writeFile(file,JSON.stringify(queue,null,2)+'\n');
  else if(!isDeepStrictEqual(previous,queue)){
    throw Error('审计队列与 Catalog 或批次顺序不一致，请运行 node scripts/design-audit-queue.mjs --write');
  }
  return queue;
}

async function main(args){
  const [mode='--check']=args;
  if(args.length>1||!['--check','--write'].includes(mode))throw Error('用法：node scripts/design-audit-queue.mjs [--check|--write]');
  const {items,errors}=await inspectCatalog();
  if(errors.length)throw Error(errors.join('\n'));
  const write=mode==='--write';
  const queue=await syncAuditQueue(items,join(ROOT,'docs/design-audit-queue.json'),{write});
  const local=queue.filter(row=>row.previewKind==='local').length;
  console.log(`审计队列已${write?'更新':'校验'}，共 ${queue.length} 项，本地 ${local} 项，外部 ${queue.length-local} 项。`);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
}
