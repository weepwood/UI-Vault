import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {aiContextPlan,loadAIContext} from '../../assets/core/ai-context.js';
import {downloadSourceText,writePreparedClipboard} from '../../assets/core/source-files.js';
import {Icon} from './Icon.jsx';

export function AIQuickCopy({asset,version,notify,onCopyText}){
 const [busy,setBusy]=useState(false);
 const pending=useRef(null);
 useLayoutEffect(()=>()=>pending.current?.abort(),[]);
 async function copy(){
  if(pending.current)return;
  const controller=new AbortController();pending.current=controller;setBusy(true);
  try{
   const prepared=loadAIContext(asset,version,{signal:controller.signal});
   const message=result=>result.omitted.length?'AI 参考资料已复制（含未附带文件说明）':'AI 参考资料已复制';
   await writePreparedClipboard(prepared.then(result=>result.text),{signal:controller.signal});
   const result=await prepared;
   controller.signal.throwIfAborted();
   notify(message(result));
  }catch(error){if(!controller.signal.aborted){notify('未能复制 AI 资料，请打开项目说明直接复制或下载。'+(error.message?' '+error.message:''));controller.abort();pending.current=null;setBusy(false);}}
  finally{if(!controller.signal.aborted){pending.current=null;setBusy(false);}}
 }
 return <button type="button" id="preview-ai-copy" className="info-action ai-copy-action" aria-label="复制给 AI" title="复制给 AI：设计提示词与可附带源码" disabled={!onCopyText||!aiContextPlan(asset,version)||busy} onClick={copy}><Icon name="copy"/><span className="ai-action-label">{busy?'准备中…':'复制给 AI'}</span><span className="ai-action-short" aria-hidden="true">{busy?'…':'AI'}</span></button>;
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
 const canRetry=!!error||value?.omitted.some(file=>file.retryable);
 return <section className="ai-context-panel" aria-label="AI 参考资料">
  <div className="ai-context-heading"><strong>AI 参考资料</strong><span role="status">{error?'读取失败':value?([value.guideIncluded?'含设计说明':'资产描述',value.sourceCount?'含 '+value.sourceCount+' 份源码':'无附带源码'].join(' · ')):'正在准备…'}{value?.omitted.length?' · '+value.omitted.length+' 份未附带':''}</span></div>
  <div className="source-buttons ai-context-actions">
   <button type="button" className="ai-copy-primary" disabled={!value} onClick={()=>onCopyText(value.text,'AI 参考资料已复制')}><Icon name="copy"/>复制 AI 参考资料</button>
   <button type="button" disabled={!value} onClick={()=>onCopyText(value.prompt,'AI 提示词已复制')}>仅复制提示词</button>
   {value?.sourceText&&<button type="button" onClick={()=>onCopyText(value.sourceText,'参考源码已复制')}>仅复制获准源码</button>}
  </div>
  {canRetry&&<div className="ai-context-recovery"><span>{error||'部分文件读取失败'}</span><button type="button" onClick={()=>setRetry(x=>x+1)}>重新读取资料</button></div>}
  <details className="ai-context-details"><summary>查看资料与下载</summary>
   <div className="source-buttons">
    <button type="button" disabled={!value} onClick={()=>download(value.prompt,'PROMPT.md')}><Icon name="download"/>PROMPT.md</button>
    <button type="button" disabled={!value} onClick={()=>download(value.text,'AI-CONTEXT.md')}>下载参考资料</button>
   </div>
   {value?.omitted.length>0&&<details><summary>未附带文件（{value.omitted.length}）</summary><ul>{value.omitted.map(f=><li key={f.path}>{f.path}：{f.reason}</li>)}</ul></details>}
   <details><summary>查看提示词与设计说明</summary><pre className="source-view source-view-wrap" tabIndex={0} aria-label="AI 提示词">{value?.prompt||plan.prompt}</pre></details>
  </details>
 </section>;
}
