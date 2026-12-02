import {mkdir,mkdtemp,rename,rm,rmdir} from 'node:fs/promises';
import {dirname,join} from 'node:path';

/**
 * Build away from the public directory. A short lock protects the final moves
 * only. Keep the previous directory recoverable even if installing it back fails.
 */
export async function withStagedOutput(destination,build){
  const workspace=await mkdtemp(join(dirname(destination),'.ui-vault-build-'));
  const next=join(workspace,'next'),previous=join(workspace,'previous');
  const lock=destination+'.publish-lock';
  let preserveWorkspace=false;
  try{
    await mkdir(next);
    await build(next);
    try{await mkdir(lock);}
    catch(error){
      if(error.code==='EEXIST')throw Error('发布目录已被另一个构建锁定：'+lock,{cause:error});
      throw error;
    }
    try{
      let hasPrevious;
      try{await rename(destination,previous);hasPrevious=true;}
      catch(error){if(error.code!=='ENOENT')throw error;}
      try{await rename(next,destination);}
      catch(error){
        if(hasPrevious){
          try{await rename(previous,destination);}
          catch(restore){
            preserveWorkspace=true;
            throw new AggregateError([error,restore],'发布失败且未能自动恢复；上一份产物保留在：'+previous,{cause:restore});
          }
        }
        throw error;
      }
    }finally{
      await rmdir(lock);
    }
  }finally{
    if(!preserveWorkspace)await rm(workspace,{recursive:true,force:true});
  }
}
