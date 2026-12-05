import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {ROOT} from '../scripts/lib/catalog.mjs';

// 性能预算（Issue #55 的轻量落地）：只约束已入库的首屏关键资源与目录清单，
// 阈值在 2026-12-06 实测值之上保留约 20%–30% 余量，防止无感知膨胀；
// 真正要突破预算时应先拆分/懒加载，而不是直接调高阈值。
// 构建产物（react-workbench.js、字体子集）被 .gitignore 忽略，干净检出时不存在，
// 因此仅在文件存在（本地已构建）时才断言，不改变 CI 中「测试先于构建」的顺序。

const KiB = 1024;
const MiB = 1024 * 1024;

function bytes(...parts) {
  return statSync(join(ROOT, ...parts)).size;
}

function treeBytes(dir, suffix) {
  let total = 0;
  for (const entry of readdirSync(join(ROOT, dir), {withFileTypes: true})) {
    if (entry.isDirectory()) total += treeBytes(join(dir, entry.name), suffix);
    else if (entry.isFile() && entry.name.endsWith(suffix)) total += bytes(dir, entry.name);
  }
  return total;
}

test('首屏静态外壳 index.html 不超过 32 KiB 预算', () => {
  const size = bytes('index.html');
  assert.ok(size <= 32 * KiB, `index.html 为 ${size} 字节，超过 32 KiB 预算；新增静态回退 DOM 前先评估首屏成本`);
});

test('主站 CSS（styles.css 与 assets/ui）总量不超过 240 KiB 预算', () => {
  const total = bytes('assets', 'styles.css') + treeBytes('assets/ui', '.css');
  assert.ok(total <= 240 * KiB, `主站 CSS 总量为 ${total} 字节，超过 240 KiB 预算；优先删除重复声明或按需拆分`);
});

test('入口与核心纯函数 JS（app.js 与 assets/core）总量不超过 224 KiB 预算', () => {
  const total = bytes('assets', 'app.js') + treeBytes('assets/core', '.js');
  assert.ok(total <= 224 * KiB, `入口与核心 JS 总量为 ${total} 字节，超过 224 KiB 预算`);
});

test('目录清单 content/assets.json 不超过 1.25 MiB 预算', () => {
  const size = bytes('content', 'assets.json');
  assert.ok(size <= 1.25 * MiB, `content/assets.json 为 ${size} 字节，超过 1.25 MiB 预算；目录继续增长时应考虑按分类拆分或压缩字段`);
});

test('已构建的主站 bundle 与字体子集不超过预算（未构建时跳过）', (t) => {
  const bundle = join(ROOT, 'assets', 'react-workbench.js');
  if (!existsSync(bundle)) { t.skip('assets/react-workbench.js 尚未构建'); return; }
  const raw = readFileSync(bundle);
  assert.ok(raw.length <= 600 * KiB, `react-workbench.js 为 ${raw.length} 字节，超过 600 KiB 预算`);
  const gzipped = gzipSync(raw).length;
  assert.ok(gzipped <= 192 * KiB, `react-workbench.js gzip 后为 ${gzipped} 字节，超过 192 KiB 预算`);

  const fontsDir = join(ROOT, 'assets', 'fonts');
  if (!existsSync(fontsDir)) { t.skip('assets/fonts 尚未构建'); return; }
  const fontTotal = treeBytes('assets/fonts', '.woff2');
  assert.ok(fontTotal <= 3 * MiB, `字体 WOFF2 子集总量为 ${fontTotal} 字节，超过 3 MiB 预算（按 unicode-range 分片加载，仍应控制总量）`);
});
