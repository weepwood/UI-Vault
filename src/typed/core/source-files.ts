import type {CatalogAsset,SourceFileEntry} from './catalog-types.js';

// 公开源码文件仅来自显式资产登记；不扫描 Demo 目录，也不获取外部仓库代码。
export const SOURCE_EXTENSIONS:readonly string[]=Object.freeze([
  '.html','.css','.js','.mjs','.ts','.tsx','.jsx','.json',
  '.vue','.svelte','.wgsl','.glsl','.vert','.frag','.rs','.md','.svg','.txt'
]);
const LANGUAGES:Record<string,string>={
  html:'HTML',css:'CSS',js:'JavaScript',mjs:'JavaScript',ts:'TypeScript',
  tsx:'TSX',jsx:'JSX',json:'JSON',vue:'Vue',svelte:'Svelte',
  wgsl:'WGSL',glsl:'GLSL',vert:'GLSL',frag:'GLSL',rs:'Rust',md:'Markdown',svg:'SVG',txt:'Text'
};
const WORKBENCH_REUSE_FILES:readonly string[]=Object.freeze([
  'src/components/SearchField.jsx','src/components/WorkbenchSelect.jsx','src/components/Icon.jsx',
  'assets/core/dropdown.js','assets/ui/controls.css','assets/ui/dropdown.css','assets/icons/lucide.svg'
]);
const INTERACTION_EXAMPLE_FILES:readonly string[]=Object.freeze(["src/components/RegistryAssetPreview.jsx", "src/components/MaterialColorInput.jsx", "src/components/GradientStopEditor.jsx", "src/components/ShadowLayerEditor.jsx", "src/components/ContinuousDisclosure.jsx", "src/components/SpringDisclosure.jsx", "src/components/AnimatedTabs.jsx", "src/components/SortableList.jsx", "src/components/material-contract.js", "src/components/material-history.js", "src/components/spring-motion.js", "src/components/dnd-kit-react19.js", "assets/core/demo-parameters.js", "assets/ui/continuous-disclosure.css", "assets/ui/layout-motion.css", "assets/ui/dialog.css"]);

/** 公开源码文件条目：路径、文件名、展示标签与高亮语言。 */
export interface SourceFile {path:string;name:string;label:string;language:string}
export interface DownloadSourceOptions {
  /** 文档对象；默认 globalThis.document。 */
  doc?:Pick<Document,'body'|'createElement'>|null|undefined;
  /** URL 构造器；默认 globalThis.URL。 */
  urlAPI?:Pick<typeof URL,'createObjectURL'|'revokeObjectURL'>|null|undefined;
}
export interface ReadSourceOptions {
  assetId?:unknown;
  /** 取数函数；默认 globalThis.fetch。 */
  fetcher?:typeof fetch|undefined;
  /** 解析相对路径的基址；默认 document.baseURI。 */
  base?:string|undefined;
  signal?:AbortSignal|undefined;
  max?:number;
  timeout?:number;
}
export interface ClipboardSourceOptions {
  signal?:AbortSignal|undefined;
  /** 剪贴板对象；默认 navigator.clipboard。 */
  clipboard?:Pick<Clipboard,'write'|'writeText'>|null|undefined;
  Item?:typeof ClipboardItem|null|undefined;
}
/** 资产参数只读取与源码登记相关的字段。 */
export type SourceAsset=Partial<CatalogAsset>|null|undefined;

export function isPrivateSourceAsset(asset:SourceAsset):boolean{
  return Boolean(asset?.privateSnapshot||asset?.privateLive||String(asset?.id||'').startsWith('private-'));
}

export function safeSourcePath(path:unknown,assetId:unknown):path is string{
  if(typeof path!=='string'||path.toLowerCase().startsWith('demos/private-registry/')||String(assetId||'').startsWith('private-'))return false;
  if(assetId==='interaction-examples'&&INTERACTION_EXAMPLE_FILES.includes(path))return true;
  if(assetId==='workbench-components'&&WORKBENCH_REUSE_FILES.includes(path))return true;
  return typeof path==='string'&&(path.startsWith('demos/')||path.startsWith('subprojects/'))&&!/[\\?#]/.test(path)&&
    path.split('/').every(part=>part&&!part.startsWith('.')&&/^[a-zA-Z0-9_.-]+$/.test(part));
}
export function getSingleFilePath(asset:SourceAsset):string|null{
  return asset?.source==='local'&&!isPrivateSourceAsset(asset)&&asset.copyable===true&&
    safeSourcePath(asset.code,asset.id)&&asset.code.endsWith('.html')?asset.code:null;
}
export function getSourceFiles(asset:SourceAsset):SourceFile[]{
  if(asset?.source!=='local'||isPrivateSourceAsset(asset))return [];
  // 仅显式允许单文件交付时回退到 code；其它资产必须登记公开源码文件。
  const fallback=asset.sourceFiles===undefined?getSingleFilePath(asset):null;
  const entries:readonly (Partial<SourceFileEntry>|null|undefined)[]=Array.isArray(asset.sourceFiles)?asset.sourceFiles:
    fallback?[{path:fallback}]:[];
  const seen=new Set<string>();
  return entries.map(item=>{
    const path=item?.path;
    if(!safeSourcePath(path,asset.id)||seen.has(path))return null;
    const name=path.split('/').at(-1)??'';
    const extension=name.slice(name.lastIndexOf('.')).toLowerCase();
    if(!SOURCE_EXTENSIONS.includes(extension))return null;
    seen.add(path);
    return {path,name,label:item?.label||name,language:LANGUAGES[extension.slice(1)]??'Text'};
  }).filter((item):item is SourceFile=>Boolean(item));
}
export function downloadSourceText(text:BlobPart,filename:unknown,{doc=globalThis.document,urlAPI=globalThis.URL}:DownloadSourceOptions={}):string{
  if(!doc?.body||typeof urlAPI?.createObjectURL!=='function')throw new Error('当前环境不支持文件下载');
  const name=String(filename||'source.txt').split(/[\\/]/).at(-1)?.replace(/[^a-zA-Z0-9._-]/g,'_')||'source.txt';
  const url=urlAPI.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  try{
    const anchor=doc.createElement('a');
    anchor.href=url;
    anchor.download=name;
    doc.body.appendChild(anchor);
    try{anchor.click();}finally{anchor.remove();}
  }finally{
    setTimeout(()=>urlAPI.revokeObjectURL(url),1000);
  }
  return name;
}

// These two first-party demo groups have explicit reviewed source paths.
export function approvedReferenceSource(path:unknown,assetId:unknown):boolean{
  if(typeof path!=='string')return false;
  if(assetId==='interaction-examples')return INTERACTION_EXAMPLE_FILES.includes(path)||['demos/components/interaction-examples/index.html','demos/components/interaction-examples/demo.jsx','demos/components/interaction-examples/demo.css'].includes(path);
  if(assetId==='workbench-components')return (WORKBENCH_REUSE_FILES.includes(path)&&!path.endsWith('.svg'))||path==='demos/components/workbench-system/reuse-theme.css';
  return false;
}

/** 供上层区分可重试请求和固定限制，避免按浏览器的错误文案猜测原因。 */
export class SourceReadError extends Error {
  constructor(readonly code:'invalid-path'|'file-too-large'|'timeout'|'request-failed'|'invalid-text',message:string){
    super(message);
  }
}

async function readResponse(response:Response,signal:AbortSignal,max:number):Promise<string>{
  signal.throwIfAborted();
  // 请求的是完整文件。空响应或分段响应也可能带有成功状态，不能用来复制或下载源码。
  const incomplete=!response.ok||[204,205,206].includes(response.status);
  if(incomplete||Number(response.headers?.get('content-length'))>max){
    void response.body?.cancel?.().catch(()=>{});
    if(incomplete)throw new SourceReadError('request-failed','HTTP '+response.status);
    throw new SourceReadError('file-too-large','文件超过大小上限');
  }
  if(!response.body?.getReader){
    const text=await response.text();
    signal.throwIfAborted();
    if(new TextEncoder().encode(text).length>max)throw new SourceReadError('file-too-large','文件超过大小上限');
    return text;
  }
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  const cancel=()=>{void reader.cancel().catch(()=>{});};
  signal.addEventListener('abort',cancel,{once:true});
  let count=0,text='';
  try{
    for(;;){
      const {done,value}=await reader.read();
      signal.throwIfAborted();
      if(!done){
        count+=value.byteLength;
        if(count>max)throw new SourceReadError('file-too-large','文件超过大小上限');
      }
      try{text+=decoder.decode(value,{stream:!done});}
      catch{throw new SourceReadError('invalid-text','非有效文本');}
      if(done)return text;
    }
  }finally{
    signal.removeEventListener('abort',cancel);
    if(!signal.aborted)cancel();
    reader.releaseLock();
  }
}

// 只读本站白名单路径，拒绝重定向。请求或响应流未及时响应 abort 时也要按时退出。
export async function readSourceText(path:unknown,{assetId,fetcher=globalThis.fetch,base=globalThis.document?.baseURI,signal,max=2*1024*1024,timeout=15000}:ReadSourceOptions={}):Promise<string>{
  if(!safeSourcePath(path,assetId))throw new SourceReadError('invalid-path','非公开源码路径');
  signal?.throwIfAborted();
  const url=new URL(path,base);
  if(url.origin!==new URL(base).origin)throw new SourceReadError('invalid-path','非本站路径');
  const controller=new AbortController(),abort=()=>controller.abort(signal?.reason);
  signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(()=>controller.abort(new SourceReadError('timeout','文件读取超时')),timeout);
  const stopped=new Promise<never>((_,reject)=>{
    controller.signal.addEventListener('abort',()=>reject(controller.signal.reason),{once:true});
  });
  try{
    const request=async()=>{
      const response=await fetcher(url.href,{signal:controller.signal,cache:'no-cache',redirect:'error'});
      return readResponse(response,controller.signal,max);
    };
    return await Promise.race([request(),stopped]);
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
  }
}

// Start clipboard.write within the click, even if source text must be fetched.
export async function writePreparedClipboard(prepared:string|Promise<string>,{signal,clipboard=globalThis.navigator?.clipboard,Item=globalThis.ClipboardItem}:ClipboardSourceOptions={}):Promise<void>{
  const text=Promise.resolve(prepared);
  text.catch(()=>{});
  signal?.throwIfAborted();
  if(typeof Item==='function'&&typeof clipboard?.write==='function'){
    const blob=text.then(value=>{signal?.throwIfAborted();return new Blob([value],{type:'text/plain'});});
    blob.catch(()=>{});
    await clipboard.write([new Item({'text/plain':blob})]);
  }else if(typeof clipboard?.writeText==='function'){
    const value=await text;
    signal?.throwIfAborted();
    await clipboard.writeText(value);
  }else throw Error('浏览器不支持剪贴板写入');
  signal?.throwIfAborted();
}
