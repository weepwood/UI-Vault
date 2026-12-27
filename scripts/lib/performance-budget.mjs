import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';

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

// 以发布目录而非工作区为准，缺失产物必须失败；字体包含未登记的额外分片。
export function readBudgetedAssets(out) {
  const bundle = readFileSync(join(out, 'assets', 'react-workbench.js'));
  assert.ok(bundle.length <= 600 * 1024, `react-workbench.js 为 ${bundle.length} 字节，超过 600 KiB 预算`);
  const gzipBytes = gzipSync(bundle).length;
  assert.ok(gzipBytes <= 192 * 1024, `react-workbench.js gzip 后为 ${gzipBytes} 字节，超过 192 KiB 预算`);
  const {fontBytes, firstScreenFontBytes} = readFontBudget(out);
  return {bundle, gzipBytes, fontBytes, firstScreenFontBytes};
}
