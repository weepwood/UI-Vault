import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/catalog.mjs';

async function readDemo(id) {
  return readFile(join(ROOT, 'demos/curated', id, 'index.html'), 'utf8');
}

function inlineScript(html) {
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 1);
  return scripts[0][1];
}

test('10P 多光标主光标只驱动编辑器内部滚动', async () => {
  const html = await readDemo('multi-cursor-lab');
  assert.match(html, /--muted:#6e6659/);
  assert.match(html, /#editorWrap\{[^}]*max-width:100%;overflow:auto;overscroll-behavior:contain/);
  assert.match(html, /function ensureMainCursorVisible\(\)/);
  assert.match(html, /setTimeout\(ensureMainCursorVisible,0\)/);
  assert.match(html, /wrap\.scrollLeft/);
  assert.match(html, /wrap\.scrollTop/);
  assert.doesNotMatch(html, /editor\.scrollIntoView|main\.scrollIntoView/);
  assert.doesNotThrow(() => new Script(inlineScript(html), { filename: 'multi-cursor-lab.js' }));
});

test('10P 分步表单修改资料会取消旧确认，回看保持确认', async () => {
  const html = await readDemo('multi-step-form-lab');
  assert.match(html, /<main class="wrap">/);
  assert.match(html, /<dl class="summary" id="summary"><\/dl>/);
  assert.match(html, /dl\.append\(dt, dd\)/);
  assert.match(html, /\.link-btn\{[^}]*min-width:44px;min-height:44px/);
  assert.match(html, /let agreementSnapshot = null/);
  assert.match(html, /const substantiveFields = new Set\(\["name", "email", "phone", "plan", "interests", "frequency", "notes"\]\)/);
  assert.match(html, /function confirmationSignature\(/);
  assert.match(html, /function invalidateAgreementIfChanged\(/);
  assert.match(html, /field\("agree"\)\.checked = false/);
  assert.match(html, /agreementSnapshot = e\.target\.checked \? confirmationSignature\(\) : null/);
  assert.doesNotThrow(() => new Script(inlineScript(html), { filename: 'multi-step-form-lab.js' }));
});
