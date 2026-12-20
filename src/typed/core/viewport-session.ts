import {isPreviewMode,normalizeCustomWidth,isValidCustomWidth} from './preview.js';
import type {PreviewMode} from './preview.js';

export const VIEWPORT_SESSION_KEY='ui-vault:viewport-session:v1';

/** localStorage 替身；传入 null 表示没有可用存储。 */
export type ViewportStorage=Pick<Storage,'getItem'|'setItem'>|null|undefined;
export interface ViewportSession {mode:PreviewMode;width:number}

export function readViewportSession(storage?:ViewportStorage):ViewportSession|null{
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    const raw=target?.getItem(VIEWPORT_SESSION_KEY);
    if(!raw)return null;
    // 存储中的 JSON 属于外部数据：仅按键读取，mode / width 在下方逐一校验。
    const value=JSON.parse(raw) as {mode?:unknown;width?:unknown}|null|undefined;
    if(!value||typeof value!=='object'||!isPreviewMode(value.mode))return null;
    return {mode:value.mode,width:normalizeCustomWidth(value.width)};
  }catch{return null;}
}
export function saveViewportSession(value:{mode?:unknown;width?:unknown}|null|undefined,storage?:ViewportStorage):boolean{
  if(!value||!isPreviewMode(value.mode)||!isValidCustomWidth(value.width))return false;
  try{
    const target=storage===undefined?globalThis.localStorage:storage;
    if(!target)return false;
    target.setItem(VIEWPORT_SESSION_KEY,JSON.stringify({mode:value.mode,width:value.width}));
    return true;
  }catch{return false;}
}
