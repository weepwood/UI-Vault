import test from 'node:test';
import assert from 'node:assert/strict';
import {supportsPreviewReady,readyRequest,isReadyReply,externalPreviewEvidence,hasRecentEmbedBlock,previewRecoveryCopy} from '../assets/core/preview-ready.js';
test('合作协议只接受明确登记的本地资产及当前 opaque iframe 的挑战响应',()=>{
 const asset={id:'ui-foundation-kit',source:'local',preview:'demos/experiments/ui-foundation-kit/index.html'};
 assert.ok(supportsPreviewReady(asset));assert.ok(!supportsPreviewReady({...asset,source:'external'}));
 const frame={contentWindow:{}},challenge={assetId:asset.id,nonce:'ab'.repeat(16)};
 const event={source:frame.contentWindow,origin:'null',data:{...readyRequest(challenge.nonce,challenge.assetId),action:'ready'}};
 assert.ok(isReadyReply(event,frame,challenge));
 for(const invalid of [{...event,source:{}},{...event,origin:'https://example.com'},{...event,data:{...event.data,nonce:'0'.repeat(32)}},{...event,data:{...event.data,assetId:'different'}}])assert.ok(!isReadyReply(invalid,frame,challenge));
 assert.ok(!isReadyReply(event,frame,null));
});
test('外部 HTTP、响应头和交互证据严格区分，过期证据降级',()=>{
 assert.match(externalPreviewEvidence({http:'reachable',framePolicy:'unverified'}),/仍未知/);
 assert.match(externalPreviewEvidence({framePolicy:'blocked'}),/禁止嵌入/);
 assert.match(externalPreviewEvidence({framePolicy:'blocked',stale:true}),/未核实/);
});

test('仅外部资产的明确且新鲜响应头证据阻止内嵌',()=>{
 const asset={source:'external',siteUrl:'https://example.org/'};
 const row={kind:'external-site',stale:false,framePolicy:'blocked'};
 assert.equal(hasRecentEmbedBlock(asset,row),true);
 for(const candidate of [null,{...row,stale:true},{...row,stale:undefined},{...row,framePolicy:'unverified'},
   {...row,kind:'local-static'},{...row,http:'missing',framePolicy:'unverified'}])
   assert.equal(hasRecentEmbedBlock(asset,candidate),false);
 assert.equal(hasRecentEmbedBlock({...asset,source:'local'},row),false);
 assert.equal(hasRecentEmbedBlock({...asset,siteUrl:null},row),false);
});
test('加载事件不证实外站可用，明确错误和未响应提供不同说明',()=>{
 assert.equal(previewRecoveryCopy('pending',true),null);
 assert.equal(previewRecoveryCopy('loaded',false),null);
 assert.match(previewRecoveryCopy('loaded',true).detail,/无法确认/);
 assert.match(previewRecoveryCopy('timeout',true).title,/还没有响应/);
 assert.match(previewRecoveryCopy('error',false).title,/加载异常/);
});
