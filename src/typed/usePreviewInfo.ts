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

// 预览可能只在启动时发送一次消息，收件监听必须早于项目说明模块加载。
export function usePreviewInfo(asset:Asset|null|undefined){
  const assetId=asset?.id,assetSource=asset?.source,assetPreview=asset?.preview;
  const [pageInfo,setPageInfo]=useState<{id:string;preview:string;info:PageInfo}|null>(null);
  if(pageInfo&&(pageInfo.id!==assetId||pageInfo.preview!==assetPreview||assetSource!=='local'))setPageInfo(null);
  useLayoutEffect(()=>{
    if(!assetId||!assetPreview||assetSource!=='local')return;
    const receive=(event:MessageEvent<{type?:string;path?:string;info?:PageInfo}>)=>{
      const frame=document.querySelector<HTMLIFrameElement>('#preview-stage iframe[data-preview-frame="local"]');
      if(!frame||event.source!==frame.contentWindow||event.data?.type!=='ui-vault:page-info')return;
      try{
        const expected=new URL(resolveAsset(assetPreview),document.baseURI).pathname;
        if(event.data.path!==expected)return;
      }catch{return;}
      if(event.data.info&&typeof event.data.info==='object')setPageInfo({id:assetId,preview:assetPreview,info:event.data.info});
    };
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[assetId,assetPreview,assetSource]);
  return pageInfo?.info??null;
}
