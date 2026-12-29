import {useLayoutEffect,useState} from 'react';
import type {Asset} from './workbench-types.js';
import {resolveAsset} from './core/render.js';

type InfoLink=string|{url:string;label?:string;kind?:string};
export interface PageInfo {
 summary?:string;notices?:unknown;palette?:string[];links?:InfoLink[];
 sections?:{title?:string;paragraphs?:unknown;items?:unknown;code?:string}[];
 pattern?:{name?:string;summary?:string;category?:string;platform?:string;density?:string;layout?:string;status?:string;
 characteristics?:string[];interactions?:string[];suitableFor?:string[];cautions?:string[];sources?:InfoLink[]};
}

// postMessage 的数据未经类型检查。拒绝结构损坏的消息，保留上一次可显示的说明。
function isPageInfo(value:unknown):value is PageInfo{
  const record=(item:unknown):item is Record<string,unknown>=>item!==null&&typeof item==='object'&&!Array.isArray(item);
  const text=(item:unknown)=>item===undefined||typeof item==='string';
  const strings=(items:unknown)=>items===undefined||Array.isArray(items)&&items.every(item=>typeof item==='string');
  const links=(items:unknown)=>items===undefined||Array.isArray(items)&&items.every((item:unknown)=>
    typeof item==='string'||record(item)&&typeof item.url==='string'&&text(item.label)&&text(item.kind));
  if(!record(value)||!text(value.summary)||!strings(value.palette)||!links(value.links))return false;
  const {sections,pattern}=value;
  if(sections!==undefined&&(!Array.isArray(sections)||!sections.every((section:unknown)=>
    record(section)&&text(section.title)&&text(section.code))))return false;
  return pattern===undefined||record(pattern)&&links(pattern.sources)&&
    ['name','summary','category','platform','density','layout','status'].every(key=>text(pattern[key]))&&
    ['characteristics','interactions','suitableFor','cautions'].every(key=>strings(pattern[key]));
}

// 预览可能只在启动时发送一次消息，收件监听必须早于项目说明模块加载。
export function usePreviewInfo(asset:Asset|null|undefined){
  const assetId=asset?.id,assetSource=asset?.source,assetPreview=asset?.preview;
  const [pageInfo,setPageInfo]=useState<{id:string;preview:string;info:PageInfo}|null>(null);
  if(pageInfo&&(pageInfo.id!==assetId||pageInfo.preview!==assetPreview||assetSource!=='local'))setPageInfo(null);
  useLayoutEffect(()=>{
    if(!assetId||!assetPreview||assetSource!=='local')return;
    const receive=(event:MessageEvent<{type?:string;path?:string;info?:unknown}>)=>{
      const frame=document.querySelector<HTMLIFrameElement>('#preview-stage iframe[data-preview-frame="local"]');
      if(!frame?.contentWindow||event.source!==frame.contentWindow||event.data?.type!=='ui-vault:page-info')return;
      try{
        const expected=new URL(resolveAsset(assetPreview),document.baseURI).pathname;
        if(event.data.path!==expected)return;
      }catch{return;}
      if(isPageInfo(event.data.info))setPageInfo({id:assetId,preview:assetPreview,info:event.data.info});
    };
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[assetId,assetPreview,assetSource]);
  return pageInfo?.info??null;
}
