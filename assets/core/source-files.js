// 公开源码文件仅来自显式资产登记；不扫描 Demo 目录，也不获取外部仓库代码。
export const SOURCE_EXTENSIONS=Object.freeze([
  '.html','.css','.js','.mjs','.ts','.tsx','.jsx','.json',
  '.vue','.svelte','.wgsl','.glsl','.vert','.frag','.rs','.md','.svg','.txt'
]);
const LANGUAGES={
  html:'HTML',css:'CSS',js:'JavaScript',mjs:'JavaScript',ts:'TypeScript',
  tsx:'TSX',jsx:'JSX',json:'JSON',vue:'Vue',svelte:'Svelte',
  wgsl:'WGSL',glsl:'GLSL',vert:'GLSL',frag:'GLSL',rs:'Rust',md:'Markdown',svg:'SVG',txt:'Text'
};
const WORKBENCH_REUSE_FILES=Object.freeze([
  'src/components/SearchField.jsx','src/components/WorkbenchSelect.jsx','src/components/Icon.jsx',
  'assets/core/dropdown.js','assets/ui/controls.css','assets/ui/dropdown.css','assets/icons/lucide.svg'
]);
const INTERACTION_EXAMPLE_FILES=Object.freeze(["src/components/RegistryAssetPreview.jsx", "src/components/MaterialColorInput.jsx", "src/components/GradientStopEditor.jsx", "src/components/ShadowLayerEditor.jsx", "src/components/ContinuousDisclosure.jsx", "src/components/SpringDisclosure.jsx", "src/components/AnimatedTabs.jsx", "src/components/SortableList.jsx", "src/components/material-contract.js", "src/components/material-history.js", "src/components/spring-motion.js", "src/components/dnd-kit-react19.js", "assets/core/demo-parameters.js", "assets/ui/continuous-disclosure.css", "assets/ui/layout-motion.css", "assets/ui/dialog.css"]);
export function safeSourcePath(path,assetId){
  if(typeof path!=='string'||path.toLowerCase().startsWith('demos/private-registry/')||String(assetId||'').startsWith('private-'))return false;
  if(assetId==='interaction-examples'&&INTERACTION_EXAMPLE_FILES.includes(path))return true;
  if(assetId==='workbench-components'&&WORKBENCH_REUSE_FILES.includes(path))return true;
  return typeof path==='string'&&(path.startsWith('demos/')||path.startsWith('subprojects/'))&&!/[\\?#]/.test(path)&&
    path.split('/').every(part=>part&&!part.startsWith('.')&&/^[a-zA-Z0-9_.-]+$/.test(part));
}
export function getSourceFiles(asset){
  if(asset?.source!=='local'||asset.privateSnapshot||String(asset.id||'').startsWith('private-'))return [];
  // 仅显式允许单文件交付时回退到 code；其它资产必须登记公开源码文件。
  const entries=Array.isArray(asset.sourceFiles)?asset.sourceFiles:
    asset.copyable===true&&asset.code?[{path:asset.code}]:[];
  const seen=new Set();
  return entries.map(item=>{
    const path=item?.path;
    if(!safeSourcePath(path,asset.id)||seen.has(path))return null;
    const name=path.split('/').at(-1);
    const extension=name.slice(name.lastIndexOf('.')).toLowerCase();
    if(!SOURCE_EXTENSIONS.includes(extension))return null;
    seen.add(path);
    return {path,name,label:item.label||name,language:LANGUAGES[extension.slice(1)]||'Text'};
  }).filter(Boolean);
}
export function downloadSourceText(text,filename,{doc=globalThis.document,urlAPI=globalThis.URL}={}){
  if(!doc?.body||typeof urlAPI?.createObjectURL!=='function')throw new Error('当前环境不支持文件下载');
  const name=String(filename||'source.txt').split(/[\\/]/).at(-1).replace(/[^a-zA-Z0-9._-]/g,'_')||'source.txt';
  const url=urlAPI.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  try{
    const anchor=doc.createElement('a');
    anchor.href=url;
    anchor.download=name;
    doc.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }finally{
    setTimeout(()=>urlAPI.revokeObjectURL(url),1000);
  }
  return name;
}

// These two first-party demo groups have explicit reviewed source paths.
export function approvedReferenceSource(path,assetId){
  if(assetId==='interaction-examples')return INTERACTION_EXAMPLE_FILES.includes(path)||['demos/components/interaction-examples/index.html','demos/components/interaction-examples/demo.jsx','demos/components/interaction-examples/demo.css'].includes(path);
  if(assetId==='workbench-components')return (WORKBENCH_REUSE_FILES.includes(path)&&!path.endsWith('.svg'))||path==='demos/components/workbench-system/reuse-theme.css';
  return false;
}

// Public source reading: bounded and cancellable; never follow a redirect.
export async function readSourceText(path,{assetId,fetcher=globalThis.fetch,base=globalThis.document?.baseURI,signal,max=2*1024*1024,timeout=15000}={}){
 if(!safeSourcePath(path,assetId))throw Error('非公开源码路径');
 const controller=new AbortController(),abort=()=>controller.abort(signal?.reason);
 if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(()=>controller.abort(new Error('文件读取超时')),timeout);
 try{
 const url=new URL(path,base);
 if(url.origin!==new URL(base).origin)throw Error('非本站路径');
 controller.signal.throwIfAborted();
 const response=await fetcher(url.href,{signal:controller.signal,cache:'no-cache',redirect:'error'});
 controller.signal.throwIfAborted();
 if(!response.ok)throw Error('HTTP '+response.status);
 if(Number(response.headers?.get('content-length'))>max)throw Error('文件超过大小上限');
 if(response.body?.getReader){
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let count=0,text='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;controller.signal.throwIfAborted();count+=value.byteLength;if(count>max)throw Error('文件超过大小上限');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return text;}
  finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 }
 const text=await response.text();controller.signal.throwIfAborted();if(new TextEncoder().encode(text).length>max)throw Error('文件超过大小上限');return text;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}

// Start clipboard.write within the click, even if source text must be fetched.
export async function writePreparedClipboard(prepared,{signal,clipboard=globalThis.navigator?.clipboard,Item=globalThis.ClipboardItem}={}){
  const text=Promise.resolve(prepared).then(value=>{signal?.throwIfAborted();return value;});
  text.catch(()=>{});
  signal?.throwIfAborted();
  if(typeof Item==='function'&&typeof clipboard?.write==='function'){
    const blob=text.then(value=>new Blob([value],{type:'text/plain'}));
    blob.catch(()=>{});
    await clipboard.write([new Item({'text/plain':blob})]);
  }else if(typeof clipboard?.writeText==='function'){
    await clipboard.writeText(await text);
  }else throw Error('浏览器不支持剪贴板写入');
  signal?.throwIfAborted();
}
