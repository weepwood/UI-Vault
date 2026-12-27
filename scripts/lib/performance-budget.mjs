import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {workbenchGraph,workbenchEntry} from './workbench-chunks.mjs';
import {gzipSync} from 'node:zlib';

// 首屏目录 JSON：索引 + 分类 + 项目 + 预览健康快照 + 按需拼音索引，按 gzip 传输体积合计。
// 详情正文不在此列：assets.detail-NN.json 仅在选中资产后按分片拉取。
export const FIRST_SCREEN_JSON_FILES = Object.freeze([
  'content/assets.index.json',
  'content/projects.json',
  'content/categories.json',
  'content/preview-health.json',
  'content/search-pinyin.json',
]);
export const FIRST_SCREEN_JSON_BUDGET = 140 * 1024;
export function readFirstScreenJsonBudget(out, files = FIRST_SCREEN_JSON_FILES, budget = FIRST_SCREEN_JSON_BUDGET) {
  const perFile = {};
  let total = 0;
  for (const rel of files) {
    const path = join(out, rel);
    assert.ok(existsSync(path), `首屏目录 JSON 缺失：${rel}`);
    const raw = readFileSync(path);
    let parsed;
    try { parsed = JSON.parse(raw.toString('utf8')); }
    catch { assert.fail(`首屏目录 JSON 无法解析：${rel}`); }
    assert.ok(parsed !== null && typeof parsed === 'object', `首屏目录 JSON 结构无效：${rel}`);
    const gzip = gzipSync(raw).length;
    perFile[rel] = gzip;
    total += gzip;
  }
  assert.ok(total <= budget, `首屏目录 JSON gzip 合计为 ${total} 字节，超过 ${Math.round(budget / 1024)} KiB（${budget} 字节）预算`);
  return {total, perFile};
}

export function treeBytes(dir, suffix) {
  let total = 0;
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) total += treeBytes(path, suffix);
    else if (entry.isFile() && entry.name.endsWith(suffix)) total += statSync(path).size;
  }
  return total;
}

// 首屏字体 = 清单中 initial 标记的分组（latin + ui-core，两档字重）；
// ui-tail 与 common 只在页面出现对应长尾字符时按需加载。
export function readFontBudget(out) {
  const fontsDir = join(out, 'assets', 'fonts');
  const fontBytes = treeBytes(fontsDir, '.woff2');
  assert.ok(fontBytes > 0, '发布目录缺少 WOFF2 字体子集');
  assert.ok(fontBytes <= 3 * 1024 * 1024, `字体 WOFF2 子集总量为 ${fontBytes} 字节，超过 3 MiB 预算`);
  const manifestPath = join(fontsDir, 'manifest.json');
  assert.ok(existsSync(manifestPath), '发布目录缺少字体清单 assets/fonts/manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.ok(Array.isArray(manifest.fonts) && manifest.fonts.length > 0, '字体清单缺少 fonts 列表');
  let firstScreenFontBytes = 0;
  const files = new Set();
  for (const font of manifest.fonts) {
    assert.equal(typeof font.file, 'string', '字体清单条目缺少 file');
    assert.ok(Number.isSafeInteger(font.bytes) && font.bytes > 0, '字体清单条目的字节数无效：'+font.file);
    assert.match(font.file, /^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+[.]woff2$/);
    assert.ok(!files.has(font.file), '字体清单文件重复：'+font.file);
    files.add(font.file);
    assert.equal(statSync(join(fontsDir,font.file)).size, font.bytes, '字体清单声明与实际大小不一致：'+font.file);
    assert.equal(font.initial, ['latin','ui-core'].includes(font.group), '首屏分组标记异常：'+font.file);
    if (font.initial === true) firstScreenFontBytes += font.bytes;
  }
  assert.ok(firstScreenFontBytes > 0, '字体清单缺少标记为首屏（initial）的分组');
  assert.ok(firstScreenFontBytes <= 500 * 1024, `首屏 WOFF2 字体为 ${firstScreenFontBytes} 字节，超过 500 KiB 预算`);
  return {fontBytes, firstScreenFontBytes};
}

// 分离首次打开和全部按需加载的成本。完整 JS 沿用拆包前的上限。
export function readBudgetedAssets(out,options){
  const {files,initial,lazy}=workbenchGraph(out,options);
  let rawBytes=0,gzipBytes=0,totalRawBytes=0,totalGzipBytes=0;
  for(const [file,raw] of files){
    const size=gzipSync(raw).length;
    if(initial.has(file)){rawBytes+=raw.length;gzipBytes+=size;}
    totalRawBytes+=raw.length;
    totalGzipBytes+=size;
  }
  assert.ok(totalRawBytes<=600*1024,'react-workbench.js 含全部分块 '+totalRawBytes+' 字节，超过 600 KiB 预算');
  assert.ok(gzipBytes<=150*1024,'react-workbench.js 初始 JS gzip 合计 '+gzipBytes+' 字节，超过 150 KiB 预算');
  assert.ok(totalGzipBytes<=192*1024,'react-workbench.js 含全部分块 gzip 合计 '+totalGzipBytes+' 字节，超过 192 KiB 预算');
  const {fontBytes,firstScreenFontBytes}=readFontBudget(out);
  return {bundle:files.get(workbenchEntry),files,initialFiles:[...initial],lazyChunks:lazy,
    gzipBytes,rawBytes,totalRawBytes,totalGzipBytes,fontBytes,firstScreenFontBytes};
}
