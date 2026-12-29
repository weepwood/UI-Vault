import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {extname} from 'node:path';
import {execFile} from 'node:child_process';
import {resolvePython} from './lib/python.mjs';
import {ROOT,safeRelativePath,checkEntry} from './lib/catalog.mjs';
import {safeSourcePath} from '../assets/core/source-files.js';
import {mime,staticFile} from './serve-static.mjs';

const root=await realpath(ROOT);
const publicPath=path=>['index.html','settings.html','favicon.svg'].includes(path)||
  ['assets/','content/','media/','demos/','subprojects/'].some(prefix=>safeRelativePath(path,prefix))||
  (path.startsWith('src/')&&['interaction-examples','workbench-components'].some(id=>safeSourcePath(path,id)));
// 开发时也使用正式打包器，只读取当前登记的资源，不回退到旧 dist。
const pendingBundles=new Map();
async function devBundle(id){
  const path=await staticFile(root,'catalog/assets/'+id+'.json');
  const asset=JSON.parse(await readFile(path,'utf8'));
  if(!asset.bundleFiles||checkEntry(asset,[],id+'.json').length)return null;
  if(pendingBundles.has(id))return pendingBundles.get(id);
  const python=resolvePython();
  if(!python)throw Error('生成独立演示包需要 Python 3');
  const pending=new Promise((resolve,reject)=>{
    const child=execFile(python,['scripts/build-bundles.py','--dev-zip'],
      {cwd:root,encoding:'buffer',maxBuffer:32*1024*1024,timeout:30000},
      (error,stdout)=>error?reject(error):resolve(stdout));
    child.stdin.on('error',reject);
    child.stdin.end(JSON.stringify(asset));
  }).finally(()=>pendingBundles.delete(id));
  pendingBundles.set(id,pending);
  return pending;
}
const port=Number(process.env.PORT||4173);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('端口无效');
const hosts=new Set(['localhost','127.0.0.1'].map(name=>port===80?name:name+':'+port));
createServer(async(req,res)=>{
  res.setHeader('cache-control','no-store');
  if(!hosts.has(req.headers.host)||!['GET','HEAD'].includes(req.method)){res.writeHead(403).end('Forbidden');return;}
  let url;
  try{url=new URL(req.url,'http://localhost');}catch{res.writeHead(400).end('Bad request');return;}
  let pathname;
  try{pathname=decodeURIComponent(url.pathname);}catch{res.writeHead(400).end('Bad request');return;}
  if(pathname.includes('\\')||pathname.split('/').includes('..')||pathname.includes('\0')){res.writeHead(400).end('Bad request');return;}
  const path=pathname.slice(1)+(pathname.endsWith('/')?'index.html':'');
  const ext=extname(path).toLowerCase();
  const bundle=/^downloads\/([a-z0-9]+(?:-[a-z0-9]+)*)\.zip$/.exec(path);
  if(bundle){
    try{
      const body=await devBundle(bundle[1]);
      if(!body){res.writeHead(404).end('Not found');return;}
      res.writeHead(200,{'content-type':mime[ext],'content-length':body.length,'x-content-type-options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:body);
    }catch(error){
      if(error.code==='ENOENT'){res.writeHead(404).end('Not found');return;}
      console.error('独立演示包生成失败',error);
      res.writeHead(500).end('Could not prepare bundle');
    }
    return;
  }
  if(!mime[ext]||!publicPath(path)){res.writeHead(404).end('Not found');return;}
  try{
    const target=await staticFile(root,path);
    const body=req.method==='HEAD'?undefined:await readFile(target);
    res.writeHead(200,{'content-type':mime[ext],'x-content-type-options':'nosniff'});
    res.end(body);
  }
  catch{res.writeHead(404).end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('UI Vault → http://localhost:'+port));
