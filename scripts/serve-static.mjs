import {realpath,stat} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {SOURCE_EXTENSIONS} from '../assets/core/source-files.js';

// 已登记的框架源码只按文本返回，不把 JSX、Vue 等当成可执行脚本。
export const mime=Object.freeze({
  ...Object.fromEntries(SOURCE_EXTENSIONS.map(ext=>[ext,'text/plain; charset=utf-8'])),
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.avif':'image/avif','.gif':'image/gif',
  '.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf',
  '.zip':'application/zip','.wasm':'application/wasm','.webm':'video/webm','.mp4':'video/mp4'
});

export async function staticFile(root,path){
  const target=resolve(root,path);
  if(path.split('/').some(part=>part.toLowerCase()==='node_modules')||
     !target.startsWith(root+sep)||await realpath(target)!==target||!(await stat(target)).isFile()){
    throw Error('不安全的静态文件路径');
  }
  return target;
}
