import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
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

// 以发布目录而非工作区为准，缺失产物必须失败；字体包含未登记的额外分片。
export function readBudgetedAssets(out) {
  const bundle = readFileSync(join(out, 'assets', 'react-workbench.js'));
  assert.ok(bundle.length <= 600 * 1024, `react-workbench.js 为 ${bundle.length} 字节，超过 600 KiB 预算`);
  const gzipBytes = gzipSync(bundle).length;
  assert.ok(gzipBytes <= 192 * 1024, `react-workbench.js gzip 后为 ${gzipBytes} 字节，超过 192 KiB 预算`);
  const fontBytes = treeBytes(join(out, 'assets', 'fonts'), '.woff2');
  assert.ok(fontBytes > 0, '发布目录缺少 WOFF2 字体子集');
  assert.ok(fontBytes <= 3 * 1024 * 1024, `字体 WOFF2 子集总量为 ${fontBytes} 字节，超过 3 MiB 预算`);
  return {bundle, gzipBytes, fontBytes};
}
