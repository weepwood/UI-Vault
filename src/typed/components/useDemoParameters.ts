import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {MOTION_DEMOS,isMotionDemo,parameterSchemaFor,normalizeParameters,parameterMessage,validParameterMessage} from '../core/demo-parameters.js';
import {createParameterTransport} from '../core/parameter-transport.js';
import type {CatalogAsset} from '../core/catalog-types.js';
import type {ParameterMessage,ParameterSchema,ParameterValues} from '../core/demo-parameters.js';
import type {LiveJob,ParameterTransport} from '../core/parameter-transport.js';

/** 一次参数请求：apply 携带完整快照，read 省略 snapshot（键仍存在、值为 undefined）。 */
export interface ParameterJob {action:string;snapshot?:ParameterValues|undefined;revision:number}
/** 发送后用于匹配响应的凭据：请求 ID 与目标 iframe。 */
export interface ParameterRequestToken {id:string;frame:HTMLIFrameElement}
export interface ParameterJobResult {values?:ParameterValues|undefined;error?:string}

function previewStatus():string|undefined{return document.querySelector<HTMLIFrameElement>('#preview-stage iframe[data-preview-frame="local"]')?.dataset.previewStatus;}
function subscribePreviewStatus(notify:()=>void):()=>void{const stage=document.querySelector('#preview-stage');if(!stage)return ()=>{};const observer=new MutationObserver(notify);observer.observe(stage,{subtree:true,childList:true,attributes:true,attributeFilter:['data-preview-status']});return ()=>observer.disconnect();}

// 一次挂载对应一个资产版本。只有当前 iframe 对当前请求的确认才能替换编辑值。
export function useDemoParameters(asset:CatalogAsset,liveEditing?:boolean){
  const fields=parameterSchemaFor(asset);
  const motion=liveEditing&&isMotionDemo(asset);
  const frameStatus=useSyncExternalStore(subscribePreviewStatus,previewStatus);
  const waitingForPreview=frameStatus==='pending';
  const [values,setValues]=useState<ParameterValues|null|undefined>(null);
  const [confirmationRequired,setConfirmationRequired]=useState(false);
  const [status,setStatus]=useState('尚未连接参数接口');
  const [busy,setBusy]=useState(false),[blocking,setBlocking]=useState(false);
  const [drafts,setDrafts]=useState<Record<string,string>>({});
  const transportRef=useRef<ParameterTransport<ParameterJob,ParameterRequestToken,ParameterJobResult>|null>(null),revision=useRef(0),fileGeneration=useRef({value:0});
  const [autoApply,setAutoApply]=useState<boolean|undefined>(liveEditing);
  useEffect(()=>{
    const fileLifecycle=fileGeneration.current;
    let acknowledged:(ParameterRequestToken & {revision:number})|null=null,queued=false;
    const transport=createParameterTransport<ParameterJob,ParameterRequestToken,ParameterJobResult>({
      send(job){
        const frame=document.querySelector<HTMLIFrameElement>('#preview-stage iframe[data-preview-frame="local"]');
        if(frame?.dataset.previewStatus==='pending')throw Error('预览正在加载，请在加载完成后读取参数');
        const expected=new URL(asset.preview??'',document.baseURI);
        const actual=frame?.dataset.previewUrl?new URL(frame.dataset.previewUrl,document.baseURI):null;
        if(!frame?.contentWindow||!actual||actual.origin!==expected.origin||actual.pathname!==expected.pathname)throw Error('当前预览不支持此参数接口');
        const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-');
        frame.contentWindow.postMessage(parameterMessage(job.action,id,job.snapshot,asset.id),'*');
        return {id,frame};
      },
      onState(state){
        if(state.busy||state.queued)setStatus('正在同步最新参数…');
        else if(queued)setStatus('参数已编辑 · 尚未应用');
        queued=state.queued;setBusy(state.busy||state.queued);setBlocking(state.blocking);
      },
      onResult(job:LiveJob<ParameterJob>,result:ParameterJobResult,{queued}:{queued:boolean}){
        if(job.revision===revision.current&&!queued){setValues(result.values);setConfirmationRequired(false);setDrafts({});setStatus('已连接 · 参数已同步');}
        else if(!queued)setStatus('参数已编辑 · 尚未应用');
      },
      onFailure(job:LiveJob<ParameterJob>,message:string){if(job.live)setAutoApply(false);setStatus(message+'；编辑值已保留');}
    });
    transportRef.current=transport;
    function receive(event:MessageEvent<unknown>){
      const entry=transport.current(),request=entry?.token;
      // message 事件数据属于外部输入：先按键读取，随后由 validParameterMessage 逐字段校验。
      const data=event.data as Partial<ParameterMessage>|null|undefined;
      // 原生控件仅可请求一次回读。未应用的草稿、导入快照和排队中的编辑有优先权。
      if(!request&&!queued&&motion&&MOTION_DEMOS[asset.id]?.nativeControls&&acknowledged&&
        acknowledged.revision===revision.current&&event.origin==='null'&&
        event.source===acknowledged.frame.contentWindow&&acknowledged.frame.isConnected&&
        document.querySelector('#preview-stage iframe[data-preview-frame="local"]')===acknowledged.frame&&
        validParameterMessage(event.data,['changed'],asset.id)&&data?.requestId===acknowledged.id){
        acknowledged=null;
        fileLifecycle.value++;
        transport.manual({action:'read',revision:revision.current});
        return;
      }
      if(!request||event.source!==request.frame.contentWindow||event.origin!=='null'||!request.frame.isConnected||
        document.querySelector('#preview-stage iframe[data-preview-frame="local"]')!==request.frame||
        !data||!validParameterMessage(data,['state','error'],asset.id)||data.requestId!==request.id)return;
      try{
        if(data.action==='error')throw Error('Demo 拒绝了参数请求');
        // fields 为空时原 JS 同样在 normalizeParameters 内抛出 TypeError，并由下方 catch 转为错误结果。
        const next=normalizeParameters(fields as ParameterSchema,data.values,{complete:true});
        acknowledged={...request,revision:entry.job.revision};
        transport.complete(request,{values:next});
      }catch(error){acknowledged=null;
        transport.complete(request,{error:(error instanceof Error?error.message:'')||'返回参数无效'});}
    }
    window.addEventListener('message',receive);
    return ()=>{fileLifecycle.value++;window.removeEventListener('message',receive);transport.dispose();transportRef.current=null;};
  },[fields,asset.id,asset.preview,motion]);
  useEffect(()=>{
    if(motion&&frameStatus==='loaded'&&!values&&revision.current===0){
      transportRef.current?.manual({action:'read',revision:0});
    }
  },[motion,frameStatus,values]);
  function request(action:string,snapshot:ParameterValues|null|undefined=values){
    if(!fields||(action==='apply'&&!snapshot))return;
    let validated:ParameterValues|undefined;
    if(action==='apply'){try{validated=normalizeParameters(fields,snapshot,{complete:true});}catch{setStatus('参数不合法');return;}}
    fileGeneration.current.value++;
    transportRef.current?.manual({action,snapshot:validated,revision:revision.current});
  }
  function scheduleLive(next:unknown,needsConfirmation=confirmationRequired){
    // 实时请求包含完整快照。手动确认前，编辑单个字段也不能把导入值一起发给预览。
    if(needsConfirmation){cancelQueued();setStatus('导入内容尚未确认，请手动应用参数');return;}
    if(!autoApply){cancelQueued();return;}
    try{
      // fields 为空时原 JS 同样在 normalizeParameters 内抛出 TypeError，并由下方 catch 转为状态提示。
      const snapshot=normalizeParameters(fields as ParameterSchema,next,{complete:true});
      transportRef.current?.enqueue({action:'apply',snapshot,revision:revision.current});
    }catch{
      cancelQueued();
      setStatus('参数不合法');
    }
  }
  // Latest file selection wins across both import entry points. Do not let a
  // delayed file replace a newer manual edit/read or a newer file selection.
  async function readImport<T>(file:File,maxBytes:number,parse:(raw:string)=>T,apply:(value:T)=>void,errorMessage:string){
    const generation=++fileGeneration.current.value,initialRevision=revision.current;
    try{
      if(file.size>maxBytes)throw Error('文件过大');
      const raw=await file.text();
      if(fileGeneration.current.value!==generation)return;
      if(revision.current!==initialRevision){setStatus('读取期间参数已变化，请重新导入');return;}
      apply(parse(raw.replace(/^\uFEFF/,'')));
    }catch{
      if(fileGeneration.current.value!==generation)return;
      if(revision.current!==initialRevision){setStatus('读取期间参数已变化，请重新导入');return;}
      setStatus(errorMessage);
    }
  }
  function markEdited(){revision.current++;}
  const cancelQueued=()=>transportRef.current?.cancelQueued();
  return {
    fields,motion,waitingForPreview,values,setValues,status,setStatus,busy,blocking,drafts,setDrafts,
    markEdited,readImport,autoApply,setAutoApply,request,scheduleLive,cancelQueued,
    confirmationRequired,setConfirmationRequired
  };
}
