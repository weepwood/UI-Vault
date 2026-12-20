import type {CatalogAsset,PreviewCapability} from './catalog-types.js';

// 所有 iframe 默认使用 opaque origin；扩展能力必须显式写入已验证的资产元数据。
export const PREVIEW_CAPABILITIES:readonly PreviewCapability[]=Object.freeze(['downloads','popups','fullscreen','webgpu']);
export interface PreviewPolicy {sandbox:string;allow:string|undefined;allowFullScreen:boolean}
export function getPreviewPolicy(asset:Pick<CatalogAsset,'source'|'previewCapabilities'|'privateSnapshot'|'privateLive'>|null|undefined):PreviewPolicy{
 const external=asset?.source==='external';
 const caps=new Set<string>(Array.isArray(asset?.previewCapabilities)?asset.previewCapabilities:[]);
 const sandbox=['allow-scripts'];
 if(external||asset?.privateSnapshot===true&&asset.privateLive===true)sandbox.push('allow-forms');
 if(caps.has('downloads'))sandbox.push('allow-downloads');
 if(caps.has('popups'))sandbox.push('allow-popups','allow-popups-to-escape-sandbox');
 const allow=['webgpu','fullscreen'].filter(item=>caps.has(item)).join('; ')||undefined;
 return {sandbox:sandbox.join(' '),allow,allowFullScreen:caps.has('fullscreen')};
}
