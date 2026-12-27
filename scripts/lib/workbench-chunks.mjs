import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {lstatSync,readFileSync,realpathSync} from 'node:fs';
import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {join,posix,relative,sep} from 'node:path';
import {moduleReferences} from './module-graph.mjs';

export const workbenchEntry='assets/react-workbench.js';
const isChunk=path=>/^assets\/chunks\/[\w-]+-[A-Z0-9]{8}\.js$/.test(path);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function regular(path){
  const info=lstatSync(path,{throwIfNoEntry:false});
  if(!info)return false;
  assert.ok(info.isFile()&&realpathSync(path)===path,'构建路径不是普通文件：'+path);
  return true;
}

// 所有依赖均以工作台入口为起点。动态入口可再引用共享块，静态和动态重复引用只计一次。
export function workbenchGraph(root,{revision}={}){
  const files=new Map(),edges=new Map(),initial=new Set([workbenchEntry]);
  const base=realpathSync(root),all=new Set(initial);
  for(const file of all){
    const path=join(base,file);
    regular(path);
    const body=readFileSync(path);
    files.set(file,body);
    const refs=moduleReferences(file,body.toString(),{dynamic:true,allSpecifiers:true});
    const eager=[];
    for(const {kind,specifier} of refs){
      if(!['import','export','dynamic'].includes(kind))continue;
      assert.ok(specifier,'无法核对工作台动态导入：'+file);
      const [name]=specifier.split(/[?#]/,1);
      if(revision){
        const retry=specifier.endsWith('&retry=')?'&retry=':'';
        assert.equal(specifier,name+'?v='+revision+retry,'工作台引用版本不一致：'+specifier);
      }
      const target=posix.join(posix.dirname(file),name);
      assert.ok(isChunk(target)&&name.startsWith('./')&&!name.includes('..'),'引用发布目录外或未经登记的分块：'+specifier);
      if(kind!=='dynamic')eager.push(target);
      all.add(target);
    }
    edges.set(file,eager);
  }
  for(const file of initial)for(const target of edges.get(file))initial.add(target);
  return {files,initial,lazy:new Set([...all].filter(file=>!initial.has(file)))};
}

// 浏览器会缓存失败的 ESM 请求。只在用户再次调用失败入口时换查询串，
// 成功后继续复用同一 URL。按语法位置替换 esbuild 的本地字面量导入，不触碰示例字符串。
export function withChunkRetry(file,body){
  const source=body.toString();
  if(!source.includes('import('))return body;
  const refs=moduleReferences(file,source,{dynamic:true,allSpecifiers:true,positions:true})
    .filter(ref=>ref.kind==='dynamic').reverse();
  let code=source;
  const helpers=[];
  for(const {specifier,start,end} of refs){
    assert.ok(specifier&&isChunk(posix.join(posix.dirname(file),specifier))&&specifier.startsWith('./'),'拒绝未知动态导入');
    const name='__vaultLoad'+helpers.length;
    const count=name+'Retry';
    const original=source.slice(start,end);
    const retry=JSON.stringify(specifier+'?retry=');
    helpers.push('let '+count+'=0;function '+name+'(){const attempt='+count+';return (attempt?import('+retry+'+attempt):'+original+').catch(e=>{'+count+'=attempt+1;throw e})}');
    code=code.slice(0,start)+name+'()'+code.slice(end);
  }
  return helpers.length?Buffer.from(code+'\n'+helpers.join('\n')+'\n'):body;
}

async function replace(path,bytes){
  regular(path);
  const tmp=path+'.'+randomUUID()+'.tmp';
  try{
    await writeFile(tmp,bytes,{flag:'wx'});
    await rename(tmp,path);
  }finally{await rm(tmp,{force:true});}
}

// 先写入内容寻址的分块，最后切换入口。仅移除上次生成、且内容未被手工改动的旧文件。
export async function installWorkbench(root,outputFiles){
  const base=realpathSync(root);
  const cache=join(base,'.cache','workbench-chunks.json');
  const outputs=new Map(outputFiles.map(({path,contents})=>[relative(root,path).split(sep).join('/'),Buffer.from(contents)]));
  assert.ok(outputs.has(workbenchEntry),'缺少工作台入口');
  assert.ok([...outputs.keys()].every(file=>file===workbenchEntry||isChunk(file)),'工作台生成路径越界');
  for(const dir of ['assets','assets/chunks','.cache']){
    const path=join(base,dir);
    await mkdir(path,{recursive:true});
    assert.equal(realpathSync(path),path,'构建目录存在符号链接：'+dir);
  }
  for(const [file,body] of outputs)outputs.set(file,withChunkRetry(file,body));
  const previous=regular(cache)?JSON.parse(await readFile(cache,'utf8')):{};
  const next={};
  for(const [file,body] of outputs){
    if(file===workbenchEntry)continue;
    const path=join(base,file);
    if(regular(path)){
      const old=await readFile(path);
      if(!old.equals(body)){
        assert.equal(digest(old),previous[file],'拒绝覆盖已有同名分块：'+file);
        await replace(path,body);
      }
    }else await writeFile(path,body,{flag:'wx'});
    next[file]=digest(body);
  }
  await replace(join(base,workbenchEntry),outputs.get(workbenchEntry));
  for(const [file,hash] of Object.entries(previous)){
    if(!isChunk(file)||outputs.has(file))continue;
    const path=join(base,file);
    if(regular(path)&&digest(await readFile(path))===hash)await rm(path);
  }
  await replace(cache,JSON.stringify(next));
}
