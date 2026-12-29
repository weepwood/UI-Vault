import {lstat,mkdir,mkdtemp,open,readFile,rename,rm,rmdir,writeFile} from 'node:fs/promises';
import {dirname,isAbsolute,join,relative,sep} from 'node:path';

export async function withCatalogWriteLock(root,action){
  const lock=join(root,'.catalog-write-lock');
  try{await mkdir(lock);}
  catch(error){
    if(error.code==='EEXIST')throw Error('目录正在被另一条命令更新，请稍后重试（.catalog-write-lock）',{cause:error});
    throw error;
  }
  try{return await action();}
  finally{await rmdir(lock);}
}

async function ensureParents(root,target,created){
  const path=relative(root,dirname(target));
  if(isAbsolute(path)||path==='..'||path.startsWith('..'+sep))throw Error('目录文件必须位于仓库内：'+target);
  let current=root;
  for(const part of path.split(sep).filter(Boolean)){
    current=join(current,part);
    try{await mkdir(current);created.add(current);}
    catch(error){
      if(error.code!=='EEXIST')throw error;
      if(!(await lstat(current)).isDirectory())throw Error('目标的父路径不是普通目录：'+relative(root,current),{cause:error});
    }
  }
}

export async function withNewCatalogFiles(root,files,finish){
  const created=[],folders=new Set();
  try{
    for(const {path,contents} of files){
      await ensureParents(root,path,folders);
      let handle;
      try{handle=await open(path,'wx');}
      catch(error){
        if(error.code==='EEXIST')throw Error('文件已存在，未覆盖：'+relative(root,path),{cause:error});
        throw error;
      }
      // A write can fail after the handle is opened. Own the file before writing.
      created.push(path);
      try{await handle.writeFile(contents,'utf8');}
      finally{await handle.close();}
    }
    return await finish();
  }catch(error){
    const cleanup=[];
    for(const path of created.reverse()){
      try{await rm(path,{force:true});}
      catch(failure){cleanup.push(failure);}
    }
    for(const path of [...folders].reverse()){
      try{await rmdir(path);}
      catch(failure){if(!['ENOENT','ENOTEMPTY','EEXIST'].includes(failure.code))cleanup.push(failure);}
    }
    if(cleanup.length)throw new AggregateError([error,...cleanup],'创建失败：'+error.message+'；清理未完成：'+cleanup.map(e=>e.message).join('；'),{cause:error});
    throw error;
  }
}

// 暂存全部清单或待迁移的资产，替换失败时按相反顺序恢复。调用方持有目录写锁。
export async function replaceCatalogManifests(directory,files){
  if(!(await lstat(directory)).isDirectory())throw Error('清单目标必须为普通目录：'+directory);
  const names=new Set();
  for(const {name} of files){
    if(typeof name!=='string'||!name||name==='.'||name==='..'||/[\\/]/.test(name)||names.has(name))
      throw Error('清单文件名无效或重复：'+name);
    names.add(name);
  }
  const staged=await mkdtemp(join(directory,'.catalog-next-'));
  const changes=[],applied=[];
  let preserve=false;
  try{
    for(const [index,{name,contents}] of files.entries()){
      const destination=join(directory,name);
      let previous;
      try{
        if(!(await lstat(destination)).isFile())throw Error('清单目标必须是普通文件：'+name);
        previous=await readFile(destination);
      }catch(error){if(error.code!=='ENOENT')throw error;}
      if(previous?.equals(Buffer.from(contents)))continue;
      const next=join(staged,'next-'+index+'-'+name),backup=join(staged,'backup-'+index+'-'+name);
      await writeFile(next,contents,'utf8');
      if(previous!==undefined)await writeFile(backup,previous);
      changes.push({destination,next,backup,existed:previous!==undefined});
    }
    try{
      for(const change of changes){
        await rename(change.next,change.destination);
        applied.push(change);
      }
    }catch(error){
      const restore=[];
      for(const change of applied.reverse()){
        try{
          if(change.existed)await rename(change.backup,change.destination);
          else await rm(change.destination,{force:true});
        }catch(failure){restore.push(failure);}
      }
      if(restore.length){
        preserve=true;
        throw new AggregateError([error,...restore],'替换清单失败，无法完全恢复；请检查备份：'+staged,{cause:error});
      }
      throw error;
    }
  }finally{
    if(!preserve){
      try{await rm(staged,{recursive:true,force:true});}
      catch(error){console.warn('未能清理清单暂存目录：'+error.message);}
    }
  }
}
