import type {VirtualScrollAnchor} from './virtual-window.js';

export const DIRECTORY_SESSION_KEY='ui-vault:directory-session:v1';
export type DirectoryStorage=Pick<Storage,'getItem'|'setItem'>;
const validKey=(key:unknown):key is string=>typeof key==='string'&&/^[a-z-]{1,32}$/.test(key);
const valid=(a:unknown):a is VirtualScrollAnchor=>{
 if(typeof a!=='object'||a===null)return false;
 return 'id' in a&&typeof a.id==='string'&&a.id.length<=200&&
  'index' in a&&typeof a.index==='number'&&Number.isSafeInteger(a.index)&&a.index>=0&&
  'offset' in a&&typeof a.offset==='number'&&Number.isFinite(a.offset)&&a.offset>=0&&
  'rowHeight' in a&&typeof a.rowHeight==='number'&&[48,60].includes(a.rowHeight)&&a.offset<a.rowHeight;
};
export function readDirectoryAnchor(key:unknown,storage?:DirectoryStorage|null):VirtualScrollAnchor|null{
 try{if(!validKey(key))return null;const target=storage===undefined?globalThis.sessionStorage:storage;const parsed:unknown=JSON.parse(target?.getItem(DIRECTORY_SESSION_KEY)||'{}');if(typeof parsed!=='object'||parsed===null||!Object.hasOwn(parsed,key))return null;const value:unknown=Reflect.get(parsed,key);return valid(value)?value:null;}catch{return null;}
}
export function saveDirectoryAnchor(key:unknown,anchor:unknown,storage?:DirectoryStorage|null):boolean{
 try{if(!validKey(key)||!valid(anchor))return false;const target=storage===undefined?globalThis.sessionStorage:storage;if(!target)return false;
 let data:Record<string,unknown>={};try{const parsed:unknown=JSON.parse(target.getItem(DIRECTORY_SESSION_KEY)||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))data=parsed as Record<string,unknown>;}catch{}
 const safe=Object.fromEntries(Object.entries(data).filter(([k,v])=>validKey(k)&&valid(v)).slice(0,16));target.setItem(DIRECTORY_SESSION_KEY,JSON.stringify({...safe,[key]:anchor}));return true;}catch{return false;}
}
