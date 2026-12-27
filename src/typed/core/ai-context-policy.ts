import type {CatalogAsset} from './catalog-types.js';

// 顶栏与按需加载的资料计划共用资格判断。私有源码和临时在线视图都不参与复制。
export function canCopyAIContext(input:CatalogAsset|null|undefined):input is CatalogAsset{
 return Boolean(input&&!input.privateSnapshot&&!input.privateLive&&typeof input.id==='string'&&!input.id.startsWith('private-'));
}

/** 取消会使整次操作失效，不能把之前读到的部分内容交给剪贴板。 */
export class AIContextAbortError extends Error {
 override name='AbortError';
 constructor(readonly code:'cancelled'|'asset-changed'){
  super(code==='cancelled'?'已取消读取 AI 参考资料':'当前资产或版本已变化');
 }
}
