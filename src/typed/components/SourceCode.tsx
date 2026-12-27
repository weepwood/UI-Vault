import {useEffect,useState} from 'react';
import {languageForHighlight,MAX_HIGHLIGHT_LENGTH,validHighlightTokens} from '../source-highlight.js';
import type {HighlightToken} from '../source-highlight.js';
import {resolveAsset} from '../core/render.js';

interface HighlightResult {text:string;language:unknown;tokens:HighlightToken[]|null}
export interface SourceCodeProps {id?:string;text:string;language?:unknown;enabled?:boolean}

export function SourceCode({id='source-code',text,language,enabled}:SourceCodeProps){
  const supported=Boolean(languageForHighlight(language)&&text.length<=MAX_HIGHLIGHT_LENGTH);
  const active=Boolean(enabled&&supported);
  const [result,setResult]=useState<HighlightResult|null>(null);
  useEffect(()=>{
    if(!active)return;
    let worker:Worker|null=null,timer:ReturnType<typeof setTimeout>|null=null,disposed=false;
    function finish(tokens:unknown){
      if(disposed)return;
      disposed=true;
      if(timer!==null)clearTimeout(timer);
      worker?.terminate();
      // Worker 消息属于外部数据：validHighlightTokens 已逐项校验结构与文本一致性，之后才按 HighlightToken[] 读取。
      setResult({text,language,tokens:validHighlightTokens(tokens,text)?tokens as HighlightToken[]:null});
    }
    try{
      worker=new Worker(resolveAsset('assets/source-highlight-worker.js'));
      worker.onmessage=event=>finish(event.data?.tokens);
      worker.onerror=()=>finish(null);
      timer=setTimeout(()=>finish(null),2000);
      worker.postMessage({text,language});
    }catch{finish(null);}
    return ()=>{disposed=true;if(timer!==null)clearTimeout(timer);worker?.terminate();};
  },[active,text,language]);
  const current=active&&result?.text===text&&result?.language===language?result:null;
  const tokens=current?.tokens;
  const state=!enabled?'off':!supported?'unsupported':current?(tokens?'ready':'fallback'):'loading';
  return <code id={id} data-highlight-state={state}>{tokens?tokens.map((token,index)=>token.kind?<span key={index} className={'syntax-'+token.kind}>{token.text}</span>:token.text):text}</code>;
}
