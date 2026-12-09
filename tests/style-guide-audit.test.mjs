import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditStyleGuides} from '../scripts/audit-style-guides.mjs';
import {filterAssets} from '../assets/core/catalog.js';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
test('真实原始指南审计记录、受控标签、文件哈希和双语检索',async()=>{
 const report=await auditStyleGuides();
 // 口径（2026-12-09 精选收拢后）：website_designs 保留 24 个风格，审计台账应只剩这 24 条记录；原 >=288 对应收拢前全量审计规模。
 assert.equal(report.reviewed.length,24);assert.ok(report.reviewed.every(row=>/^[0-9a-f]{64}$/.test(row.sha256)));
 assert.ok(!report.untagged.includes('website-style-glassmorphism'));
 const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
 // 精选收拢后仅保留 24 个 website 风格，检索样本即这 24 个保留风格的中文关键词（逐条已用 filterAssets 实测命中）。
 for(const [q,id] of [['3D 空间','3d-immersive'],['像素','8-bit'],['装饰艺术','art-deco'],['包豪斯','bauhaus'],['便当网格','bento-grid'],['粗野主义','brutalist-web-design'],['黏土拟态','claymorphism'],['赛博朋克','cyberpunk'],['暗黑学院','dark-academia'],['扁平设计','flat-design'],['弗鲁提格航空风','frutiger-aero'],['玻璃拟态','glassmorphism'],['水墨画风','ink-wash'],['日式北欧融合风','japandi'],['奢华极简','luxury-minimalism'],['孟菲斯设计','memphis-design'],['中世纪现代主义','mid-century-modern'],['新拟物风','neumorphism'],['拟物设计','skeuomorphism'],['柔和渐变','soft-gradient'],['合成波','synthwave'],['蒸汽波','vaporwave'],['侘寂','wabi-sabi'],['千禧未来风','y2k-futurism']]){
   assert.ok(filterAssets(assets,{query:q}).some(a=>a.id==='website-style-'+id),q);
 }
});
