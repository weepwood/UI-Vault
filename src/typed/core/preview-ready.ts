import type {CatalogAsset} from './catalog-types.js';

// 有限合作协议：只有显式登记的本地 Foundation Demo；不扩大 iframe sandbox 权限。
export const READY_CHANNEL='ui-vault:preview-ready';
export interface ReadyRequest {channel:string;version:number;action:string;assetId:string;nonce:string}
export type ReadyChallenge = Pick<ReadyRequest,"nonce"|"assetId">;
/** 外站检测记录（由外站状态检测写入；字段随检测进度逐步补齐）。 */
export interface ExternalEvidenceRow {kind?:string;stale?:boolean;framePolicy?:string;http?:string}
export interface ReadyReplyEvent {data?:unknown;source?:unknown;origin?:string}
export function supportsPreviewReady(asset: CatalogAsset|null|undefined): boolean {
  return Boolean(asset?.source==='local'&&asset.id==='ui-foundation-kit'&&asset.preview==='demos/experiments/ui-foundation-kit/index.html');
}
export function readyRequest(nonce: string, assetId: string): ReadyRequest {
  return {channel:READY_CHANNEL,version:1,action:'probe',assetId,nonce};
}
export function isReadyReply(event: ReadyReplyEvent|null|undefined, frame: {contentWindow: Window|null}|null|undefined, challenge: ReadyChallenge|null|undefined): boolean {
  const data=event?.data;
  // data 来自 postMessage，按 unknown 处理；仅当它是对象时才按键读取。
  const record=data!==null&&typeof data==='object'?data as Record<string, unknown>:null;
  return Boolean(frame?.contentWindow&&challenge&&event&&event.source===frame.contentWindow&&event.origin==='null'&&
    record?.channel===READY_CHANNEL&&record.version===1&&record.action==='ready'&&
    record.assetId===challenge.assetId&&record.nonce===challenge.nonce&&/^[0-9a-f]{32}$/.test(record.nonce));
}
export function externalPreviewEvidence(row: ExternalEvidenceRow|null|undefined): string {
  if(!row||row.stale)return '外站状态未核实；iframe 可交互性未知';
  if(row.framePolicy==='blocked')return '发现禁止嵌入的响应头；请在原站查看';
  if(row.http==='missing')return '最近检测返回 404/410；请检查原站';
  if(row.http==='reachable')return '最近检测 HTTP 可达；iframe 可交互性仍未知';
  return '外站状态未核实；iframe 可交互性未知';
}


// 响应头快照只是最近一次检测，离线、过期或不可达都不能推断禁止嵌入。
export function hasRecentEmbedBlock(asset: CatalogAsset|null|undefined, row: ExternalEvidenceRow|null|undefined): boolean {
  return asset?.source==='external'&&Boolean(asset.siteUrl)&&row?.kind==='external-site'&&
    row.stale===false&&row.framePolicy==='blocked';
}
export function previewRecoveryCopy(status: string, external: unknown): {title:string;detail:string}|null {
  if(status==='timeout')return {title:'预览还没有响应',detail:'暂未收到加载信号。可以重试，也可以单独打开。'};
  if(status==='error')return {title:'预览加载异常',detail:'浏览器报告此预览未能加载。请重试或单独打开。'};
  if(status==='loaded'&&external)return {title:'预览空白？',detail:'本站无法确认外部页面在预览框内是否可用。可重试或到原站查看。'};
  return null;
}
