import {readFile,readdir,realpath} from 'node:fs/promises';
import {join} from 'node:path';

// Keep the repository-relative path even when JSON has no usable ID.
export async function readMetadataJson(root,file){
  let raw;
  try{raw=await readFile(join(root,file),'utf8');}
  catch(error){return {error:file+': 无法读取文件（'+(error.code||error.message)+'）'};}
  try{return {value:JSON.parse(raw)};}
  catch(error){return {error:file+': JSON 语法无效：'+error.message};}
}

export async function readMetadataDirectory(root,directory){
  let files;
  try{
    const target=join(root,directory);
    if(await realpath(target)!==join(await realpath(root),directory))
      return {entries:[],errors:[directory+': 元数据目录路径不能包含符号链接']};
    files=await readdir(target,{withFileTypes:true});
  }
  catch(error){return {entries:[],errors:[directory+': 无法读取目录（'+(error.code||error.message)+'）']};}
  const results=await Promise.all(files.filter(file=>file.name.endsWith('.json'))
    .sort((a,b)=>a.name.localeCompare(b.name,'en')).map(async file=>{
      const path=directory+'/'+file.name;
      if(!file.isFile())return {error:path+': 元数据必须为普通文件，不允许子目录或符号链接'};
      const result=await readMetadataJson(root,path);
      return result.error?result:{path,fileName:file.name,entry:result.value};
    }));
  return {entries:results.filter(result=>!result.error),errors:results.filter(result=>result.error).map(result=>result.error)};
}
