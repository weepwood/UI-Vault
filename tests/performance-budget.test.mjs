import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {readBudgetedAssets, readFirstScreenJsonBudget, FIRST_SCREEN_JSON_FILES, treeBytes} from '../scripts/lib/performance-budget.mjs';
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

function writeFontManifest(fonts, entries) {
  writeFileSync(join(fonts, 'manifest.json'), JSON.stringify({fonts: entries}));
}

function writeFirstScreenJson(out) {
  const content = join(out, 'content');
  mkdirSync(content, {recursive: true});
  const values = {
    'assets.index.json': {format: 'ui-vault-assets-index/2', strings: [], assets: []},
    'projects.json': [],
    'categories.json': [],
    'preview-health.json': {version: 1, assets: {}},
    'search-pinyin.json': {version: 1, entries: []},
  };
  for (const file of FIRST_SCREEN_JSON_FILES) {
    writeFileSync(join(out, file), JSON.stringify(values[file.slice('content/'.length)]));
  }
}

test('构建产物强制存在：缺 JS、没有 WOFF2 或缺少字体清单时不能跳过', t => {
  const {out, bundle, fonts} = stage(t);
  assert.throws(() => readBudgetedAssets(out), {code: 'ENOENT'});
  writeFileSync(bundle, 'export {}');
  assert.throws(() => readBudgetedAssets(out), /WOFF2/);
  writeFileSync(join(fonts, 'latin.woff2'), 'wOF2');
  assert.throws(() => readBudgetedAssets(out), /manifest[.]json/);
  writeFontManifest(fonts, [{file: 'latin.woff2', bytes: 4, group: 'latin', initial: true}]);
  assert.equal(readBudgetedAssets(out).firstScreenFontBytes, 4);
});

test('预算含边界：主包 600 KiB、所有子目录字体共 3 MiB；统计真实 gzip 字节数', t => {
  const {out, bundle, fonts} = stage(t);
  const bytes = Buffer.alloc(600 * KiB, 32);
  writeFileSync(bundle, bytes);
  writeFileSync(join(fonts, 'latin.woff2'), Buffer.alloc(1000));
  writeFileSync(join(fonts, 'tail.woff2'), Buffer.alloc(2 * MiB));
  mkdirSync(join(fonts, 'nested'));
  writeFileSync(join(fonts, 'nested', 'common.woff2'), Buffer.alloc(MiB - 1000));
  writeFontManifest(fonts, [
    {file: 'latin.woff2', bytes: 1000, group: 'latin', initial: true},
    {file: 'tail.woff2', bytes: 2 * MiB, group: 'ui-tail', initial: false},
    {file: 'nested/common.woff2', bytes: MiB - 1000, group: 'common', initial: false},
  ]);
  const result = readBudgetedAssets(out);
  assert.equal(result.bundle.length, bytes.length);
  assert.equal(result.gzipBytes, gzipSync(bytes).length);
  assert.equal(result.fontBytes, 3 * MiB);
  assert.equal(result.firstScreenFontBytes, 1000);
  writeFileSync(join(fonts, 'extra.woff2'), 'x');
  assert.throws(() => readBudgetedAssets(out), /3 MiB/);
});

test('首屏字体预算只统计 initial 分组：500 KiB 含边界，长尾分片不计入', t => {
  const {out, bundle, fonts} = stage(t);
  writeFileSync(bundle, 'export {}');
  const latin = 30 * KiB;
  const core = 470 * KiB;
  writeFileSync(join(fonts, 'latin.woff2'), Buffer.alloc(latin));
  writeFileSync(join(fonts, 'ui-core.woff2'), Buffer.alloc(core));
  writeFileSync(join(fonts, 'ui-tail.woff2'), Buffer.alloc(200 * KiB));
  const entries = [
    {file: 'latin.woff2', bytes: latin, group: 'latin', initial: true},
    {file: 'ui-core.woff2', bytes: core, group: 'ui-core', initial: true},
    {file: 'ui-tail.woff2', bytes: 200 * KiB, group: 'ui-tail', initial: false},
  ];
  writeFontManifest(fonts, entries);
  assert.equal(readBudgetedAssets(out).firstScreenFontBytes, 500 * KiB);
  writeFileSync(join(fonts, 'ui-core.woff2'), Buffer.alloc(core + 1));
  entries[1].bytes = core + 1;
  writeFontManifest(fonts, entries);
  assert.throws(() => readBudgetedAssets(out), /首屏 WOFF2.*500 KiB/);
});

test('字体清单必须声明首屏分组，且字节字段必须是数字', t => {
  const {out, bundle, fonts} = stage(t);
  writeFileSync(bundle, 'export {}');
  writeFileSync(join(fonts, 'latin.woff2'), 'wOF2');
  writeFontManifest(fonts, [{file: 'latin.woff2', bytes: 4, group: 'latin', initial: false}]);
  assert.throws(() => readBudgetedAssets(out), /首屏/);
  writeFontManifest(fonts, [{file: 'latin.woff2', bytes: '4', group: 'latin', initial: true}]);
  assert.throws(() => readBudgetedAssets(out), /字节数无效/);
});

test('字体清单不得重复、虚报字节或把首屏分组移到长尾', t => {
  const {out, bundle, fonts} = stage(t);
  writeFileSync(bundle, 'export {}');
  writeFileSync(join(fonts, 'latin.woff2'), 'wOF2');
  const file = {file:'latin.woff2', bytes:4, group:'latin', initial:true};
  for (const [rows, expected] of [
    [[file, file], /重复/],
    [[{...file,bytes:1}], /实际大小/],
    [[{...file,bytes:-4}], /字节数无效/],
    [[{...file,initial:false}], /首屏/]
  ]) {
    writeFontManifest(fonts, rows);
    assert.throws(() => readBudgetedAssets(out), expected);
  }
});

test('主包原始大小与 gzip 大小分别强制执行', t => {
  const {out, bundle, fonts} = stage(t);
  writeFileSync(join(fonts, 'latin.woff2'), 'wOF2');
  writeFontManifest(fonts, [{file: 'latin.woff2', bytes: 4, group: 'latin', initial: true}]);
  writeFileSync(bundle, Buffer.alloc(600 * KiB + 1, 32));
  assert.throws(() => readBudgetedAssets(out), /600 KiB/);
  // 固定的难压缩数据，原始体积低于 600 KiB，压缩后仍超过 150 KiB。
  writeFileSync(bundle, createHash('shake256', {outputLength: 256 * KiB}).update('budget').digest());
  assert.throws(() => readBudgetedAssets(out), /gzip.*150 KiB/);
});

test('首屏目录 JSON 按 gzip 合计强制 140 KiB 预算，缺文件或损坏直接失败', t => {
  const {out} = stage(t);
  assert.throws(() => readFirstScreenJsonBudget(out), /首屏目录 JSON 缺失：content\/assets[.]index[.]json/);
  writeFirstScreenJson(out);
  const {total, perFile} = readFirstScreenJsonBudget(out);
  assert.equal(Object.keys(perFile).sort().join(','), [...FIRST_SCREEN_JSON_FILES].sort().join(','));
  assert.ok(total > 0 && total <= 140 * KiB);
  assert.equal(readFirstScreenJsonBudget(out, FIRST_SCREEN_JSON_FILES, total).total, total);
  assert.throws(() => readFirstScreenJsonBudget(out, FIRST_SCREEN_JSON_FILES, total - 1), /首屏目录 JSON gzip 合计.*超过 .*预算/);
  // 随机字节不可压缩：约 141 KiB 的载荷必然击穿 gzip 预算。
  writeFileSync(join(out, 'content', 'assets.index.json'), JSON.stringify({payload: createHash('shake256', {outputLength: 141 * KiB}).update('json-budget').digest('hex')}));
  assert.throws(() => readFirstScreenJsonBudget(out), /首屏目录 JSON gzip 合计.*超过 140 KiB.*预算/);
  writeFileSync(join(out, 'content', 'assets.index.json'), '{');
  assert.throws(() => readFirstScreenJsonBudget(out), /无法解析/);
  writeFileSync(join(out, 'content', 'assets.index.json'), 'null');
  assert.throws(() => readFirstScreenJsonBudget(out), /结构无效/);
});

test('首屏 JS 预算只统计入口与静态共享块，动态懒加载块不计入', t => {
  const {out, bundle, fonts} = stage(t);
  const chunks = join(out, 'assets', 'chunks');
  mkdirSync(chunks, {recursive: true});
  writeFileSync(join(fonts, 'latin.woff2'), 'wOF2');
  writeFontManifest(fonts, [{file: 'latin.woff2', bytes: 4, group: 'latin', initial: true}]);
  const shared = join(chunks, 'shared-AAAAAAAA.js');
  writeFileSync(shared, 'export const shared=1;');
  const lazy = join(chunks, 'lazy-BBBBBBBB.js');
  writeFileSync(lazy, Buffer.alloc(300 * KiB, 32));
  writeFileSync(bundle, 'import{a}from"./chunks/shared-AAAAAAAA.js?v=0123456789abcdef";import("./chunks/lazy-BBBBBBBB.js?v=0123456789abcdef");console.log(a);');
  const result = readBudgetedAssets(out);
  assert.deepEqual(result.initialFiles.sort(), ['assets/chunks/shared-AAAAAAAA.js', 'assets/react-workbench.js']);
  assert.equal(result.gzipBytes, gzipSync(readFileSync(bundle)).length + gzipSync(readFileSync(shared)).length);
  assert.equal(result.rawBytes, readFileSync(bundle).length + readFileSync(shared).length);
  assert.equal(result.bundle.length, statSync(bundle).size);
  // 副作用导入属于首屏；越界静态引用必须失败。
  writeFileSync(bundle, 'import"./chunks/shared-AAAAAAAA.js";import("./chunks/lazy-BBBBBBBB.js");');
  assert.deepEqual(readBudgetedAssets(out).initialFiles.sort(), ['assets/chunks/shared-AAAAAAAA.js', 'assets/react-workbench.js']);
  // 懒加载不能绕开全量预算。用合法 JS 固定压缩前后体积所在的区间。
  const noise=createHash('shake256',{outputLength:208*KiB}).update('lazy').digest('base64');
  writeFileSync(lazy,'export const data="'+noise+'";');
  assert.throws(()=>readBudgetedAssets(out),/全部分块 gzip.*192 KiB/);
  writeFileSync(lazy,Buffer.alloc(600*KiB,32));
  assert.throws(()=>readBudgetedAssets(out),/全部分块.*600 KiB/);
  writeFileSync(bundle, 'import{x}from"../outside.js";');
  assert.throws(() => readBudgetedAssets(out), /发布目录外/);
  writeFileSync(bundle, 'import"./chunks/missing-CCCCCCCC.js";');
  assert.throws(() => readBudgetedAssets(out), {code: 'ENOENT'});
});
