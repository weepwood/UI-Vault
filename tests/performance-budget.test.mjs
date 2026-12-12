import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {readBudgetedAssets, treeBytes} from '../scripts/lib/performance-budget.mjs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {ROOT} from '../scripts/lib/catalog.mjs';

// 性能预算（Issue #55 的轻量落地）：只约束已入库的首屏关键资源与目录清单，
// 阈值在 2026-12-06 实测值之上保留约 20%–30% 余量，防止无感知膨胀；
// 真正要突破预算时应先拆分/懒加载，而不是直接调高阈值。
// 预构建单测用隔离夹具验证边界。npm run build 后由 scripts/check-dist.mjs
// 对 dist/assets 下本次实际产物强制执行同一预算，不读取旧工作区生成物。

const KiB = 1024;
const MiB = 1024 * 1024;

function bytes(...parts) {
  return statSync(join(ROOT, ...parts)).size;
}

test('首屏静态外壳 index.html 不超过 32 KiB 预算', () => {
  const size = bytes('index.html');
  assert.ok(size <= 32 * KiB, `index.html 为 ${size} 字节，超过 32 KiB 预算；新增静态回退 DOM 前先评估首屏成本`);
});

test('主站 CSS（styles.css 与 assets/ui）总量不超过 240 KiB 预算', () => {
  const total = bytes('assets', 'styles.css') + treeBytes(join(ROOT, 'assets/ui'), '.css');
  assert.ok(total <= 240 * KiB, `主站 CSS 总量为 ${total} 字节，超过 240 KiB 预算；优先删除重复声明或按需拆分`);
});

test('入口与核心纯函数 JS（app.js 与 assets/core）总量不超过 224 KiB 预算', () => {
  const total = bytes('assets', 'app.js') + treeBytes(join(ROOT, 'assets/core'), '.js');
  assert.ok(total <= 224 * KiB, `入口与核心 JS 总量为 ${total} 字节，超过 224 KiB 预算`);
});

test('目录清单 content/assets.json 不超过 1.25 MiB 预算', () => {
  const size = bytes('content', 'assets.json');
  assert.ok(size <= 1.25 * MiB, `content/assets.json 为 ${size} 字节，超过 1.25 MiB 预算；目录继续增长时应考虑按分类拆分或压缩字段`);
});

function stage(t) {
  const out = mkdtempSync(join(tmpdir(), 'ui-vault-budget-'));
  t.after(() => rmSync(out, {recursive: true, force: true}));
  const fonts = join(out, 'assets', 'fonts');
  mkdirSync(fonts, {recursive: true});
  const bundle = join(out, 'assets', 'react-workbench.js');
  return {out, bundle, fonts};
}

test('构建产物强制存在：缺 JS 或没有 WOFF2 时不能跳过', t => {
  const {out, bundle} = stage(t);
  assert.throws(() => readBudgetedAssets(out), {code: 'ENOENT'});
  writeFileSync(bundle, 'export {}');
  assert.throws(() => readBudgetedAssets(out), /WOFF2/);
});

test('预算含边界：主包 600 KiB、所有子目录字体共 3 MiB；统计真实 gzip 字节数', t => {
  const {out, bundle, fonts} = stage(t);
  const bytes = Buffer.alloc(600 * KiB, 32);
  writeFileSync(bundle, bytes);
  writeFileSync(join(fonts, 'regular.woff2'), Buffer.alloc(2 * MiB));
  mkdirSync(join(fonts, 'nested'));
  writeFileSync(join(fonts, 'nested', 'bold.woff2'), Buffer.alloc(MiB));
  writeFileSync(join(fonts, 'manifest.json'), '{}');
  const result = readBudgetedAssets(out);
  assert.equal(result.bundle.length, bytes.length);
  assert.equal(result.gzipBytes, gzipSync(bytes).length);
  assert.equal(result.fontBytes, 3 * MiB);
  writeFileSync(join(fonts, 'extra.woff2'), 'x');
  assert.throws(() => readBudgetedAssets(out), /3 MiB/);
});

test('主包原始大小与 gzip 大小分别强制执行', t => {
  const {out, bundle, fonts} = stage(t);
  writeFileSync(join(fonts, 'regular.woff2'), 'wOF2');
  writeFileSync(bundle, Buffer.alloc(600 * KiB + 1, 32));
  assert.throws(() => readBudgetedAssets(out), /600 KiB/);
  // 固定的难压缩数据，原始体积低于 600 KiB，压缩后仍超过 192 KiB。
  writeFileSync(bundle, createHash('shake256', {outputLength: 256 * KiB}).update('budget').digest());
  assert.throws(() => readBudgetedAssets(out), /gzip.*192 KiB/);
});
