import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT} from '../scripts/lib/catalog.mjs';

// 安全回归守卫：主站所有新标签打开的链接必须带 rel="noopener noreferrer"，
// 防止被打开页面通过 window.opener 反向操控工作台（reverse tabnabbing）。
// 范围与 eslint.config.js 的主站口径一致：src/、静态外壳与 assets/core；
// demos/ 与 subprojects/ 是独立 Demo，不在主站约束内。
// 已知限制：锚点标签按 `<a ...>` 文本扫描，若将来在 <a> 属性表达式中写箭头函数，
// 需要改用 JSX AST 扫描；当前主站 <a> 上没有这类写法（window.open 亦未使用）。

function collect(dir, suffixes, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), {withFileTypes: true})) {
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) collect(rel, suffixes, out);
    else if (entry.isFile() && suffixes.some(s => entry.name.endsWith(s))) out.push(rel);
  }
  return out;
}

test('主站 target=_blank 链接全部带 noopener noreferrer', () => {
  const files = [
    'index.html',
    'settings.html',
    ...collect('src', ['.js', '.jsx']),
    ...collect('assets/core', ['.js']),
  ];
  const offenders = [];
  for (const file of files) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    for (const match of text.matchAll(/<a\b[\s\S]*?>/g)) {
      const tag = match[0];
      if (!/target\s*=\s*\{?\s*["']_blank["']/.test(tag)) continue;
      const rel = tag.match(/rel\s*=\s*\{?\s*["']([^"']*)["']/);
      const tokens = rel ? rel[1].split(/\s+/) : [];
      if (!tokens.includes('noopener') || !tokens.includes('noreferrer')) {
        offenders.push(`${file}: ${tag.slice(0, 120)}`);
      }
    }
  }
  assert.deepEqual(offenders, [], '以下新标签链接缺少 rel="noopener noreferrer"：\n  ' + offenders.join('\n  '));
});

test('主站源码不使用 window.open（新窗口统一走带 rel 的锚点）', () => {
  const files = [...collect('src', ['.js', '.jsx']), ...collect('assets/core', ['.js']), 'assets/app.js'];
  const offenders = files.filter(file => readFileSync(join(ROOT, file), 'utf8').includes('window.open'));
  assert.deepEqual(offenders, [], '以下文件使用了 window.open：\n  ' + offenders.join('\n  '));
});
