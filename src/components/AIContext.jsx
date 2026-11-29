import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {aiContextPlan,loadAIContext} from '../../assets/core/ai-context.js';
import {downloadSourceText} from '../../assets/core/source-files.js';
import {Icon} from './Icon.jsx';

export function AIQuickCopy({asset,version,notify,onCopyText}){
 const [busy,setBusy]=useState(false);
 const pending=useRef(null);
 useLayoutEffect(()=>()=>pending.current?.abort(),[]);
 async function copy(){
  if(pending.current)return;
  const controller=new AbortController();pending.current=controller;setBusy(true);
  try{
   const result=await loadAIContext(asset,version,{signal:controller.signal});
   controller.signal.throwIfAborted();
   const copied=await onCopyText(result.text,result.omitted.length?'AI 参考资料已复制（含未附带文件说明）':'AI 参考资料已复制');
   if(copied===false&&!controller.signal.aborted)notify('复制失败，请打开 AI 提示词，直接复制或下载资料。');
  }catch(error){if(!controller.signal.aborted)notify('AI 资料读取失败，请打开项目说明中的 AI 提示词。'+(error.message?' '+error.message:''));}
  finally{if(!controller.signal.aborted){pending.current=null;setBusy(false);}}
 }
 return <button type="button" id="preview-ai-copy" className="info-action ai-copy-action" aria-label="复制给 AI" title="复制给 AI：设计提示词与可附带源码" disabled={!onCopyText||!aiContextPlan(asset,version)||busy} onClick={copy}><Icon name="copy"/><span>{busy?'准备中…':'复制给 AI'}</span></button>;
}
export function AIContextPanel({asset,version,onCopyText,notify}){
 const plan=aiContextPlan(asset,version);
 const [result,setResult]=useState(null);
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  if(!asset||asset.privateSnapshot)return;
  const controller=new AbortController();
  loadAIContext(asset,version,{signal:controller.signal}).then(value=>{if(!controller.signal.aborted)setResult({retry,value});}).catch(error=>{if(!controller.signal.aborted)setResult({retry,error:error.message});});
  return ()=>controller.abort();
 },[asset,version,retry]);
 if(!plan)return <p>私有源码档案不会自动复制到 AI 上下文。请在原始本地预览中查看资料。</p>;
 const value=result?.retry===retry?result.value:null,error=result?.retry===retry?result.error:null;
 function download(text,name){try{downloadSourceText(text,name);notify('已下载 '+name);}catch{notify('下载失败');}}
 return <div className="ai-context-panel">
  <p>将当前版本的设计说明与参考源码交给 AI，由目标项目自行适配。未附带文件会明确列出。</p>
  <div className="source-buttons">
   <button type="button" className="ai-copy-primary" disabled={!value} onClick={()=>onCopyText(value.text,'AI 参考资料已复制')}><Icon name="copy"/>复制完整 AI 资料</button>
   <button type="button" disabled={!value} onClick={()=>onCopyText(value.prompt,'AI 提示词已复制')}>仅复制提示词</button>
   <button type="button" disabled={!value} onClick={()=>download(value.prompt,'PROMPT.md')}><Icon name="download"/>PROMPT.md</button>
   <button type="button" disabled={!value} onClick={()=>download(value.text,'AI-CONTEXT.md')}>下载完整资料</button>
  </div>
  <p role="status">{error?'读取失败：'+error:value?'已附带 '+value.included.length+' 份文件；未附带 '+value.omitted.length+' 份。':'正在准备当前资产资料…'}</p>
  {(error||value?.omitted.length>0)&&<button type="button" className="ai-retry" onClick={()=>setRetry(x=>x+1)}>重新读取资料</button>}
  {value?.omitted.length>0&&<details><summary>未附带文件</summary><ul>{value.omitted.map(f=><li key={f.path}>{f.path}：{f.reason}</li>)}</ul></details>}
  <pre className="source-view source-view-wrap" tabIndex={0} aria-label="AI 提示词">{value?.prompt||plan.prompt}</pre>
 </div>;
}
