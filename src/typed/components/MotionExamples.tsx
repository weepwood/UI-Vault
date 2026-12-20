import {useLayoutEffect,useRef,useState} from 'react';
import {canExportMotion,configuredMotionHtml,rhythms} from '../core/motion-playground.js';
import {downloadSourceText,readSourceText} from '../core/source-files.js';
import {exportDemoParameters} from '../core/demo-parameters.js';
import type {CatalogAsset} from '../core/catalog-types.js';
import type {ParameterValues} from '../core/demo-parameters.js';

export interface MotionExamplesProps {
 asset:CatalogAsset;values:ParameterValues;disabled?:boolean|undefined;
 onChange:(values:ParameterValues)=>void;onCopy:(text:string,message:string)=>void;notify:(message:string)=>void;
}
export function MotionExamples({asset,values,disabled,onChange,onCopy,notify}:MotionExamplesProps){
  const pending=useRef<AbortController|null>(null);
  const [saving,setSaving]=useState(false);
  useLayoutEffect(()=>()=>pending.current?.abort(),[asset.id,asset.preview]);
  async function download(){
    if(pending.current||!canExportMotion(asset))return;
    const controller=new AbortController();
    pending.current=controller;
    setSaving(true);
    try{
      const html=await readSourceText(asset.code,{assetId:asset.id,signal:controller.signal});
      if(controller.signal.aborted)return;
      downloadSourceText(configuredMotionHtml(asset,values,html),asset.id+'-custom.html');
      notify('已导出含当前参数的独立 HTML');
    }catch{
      if(!controller.signal.aborted)notify('导出失败，请重新加载后再试');
    }finally{
      pending.current=null;
      if(!controller.signal.aborted)setSaving(false);
    }
  }
  return <div className="motion-examples demo-parameter-actions" role="group" aria-label="效果示例">
    <span>示例</span>
    {rhythms[asset.id]?.map(([name,patch])=><button type="button" key={name} disabled={disabled}
      aria-pressed={Object.entries(patch).every(([key,value])=>values[key]===value)}
      onClick={()=>onChange({...values,...patch})}>{name}</button>)}
    <button className="motion-copy" type="button" disabled={disabled}
      onClick={()=>onCopy(exportDemoParameters(asset,values),'已复制参数 JSON')}>复制参数</button>
    {canExportMotion(asset)&&<button type="button" className="motion-download" onClick={download}
      disabled={disabled||saving} title="将当前编辑值写入可独立打开的单文件示例">{saving?'准备中…':'下载当前 HTML'}</button>}
  </div>;
}
