import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/password-input-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openPassword(t) {
  const window = new Window({width: 390, settings: {device: {prefersReducedMotion: 'reduce'}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const fill = value => {
    const input = get('#pw-input');
    input.value = value;
    input.dispatchEvent(new window.InputEvent('input', {bubbles: true, data: value}));
  };
  return {window, get, fill};
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

test('password-input-lab 节流后补报最后摘要，清空与恢复默认取消旧播报', async t => {
  const {get} = openPassword(t);
  const live = get('#live');
  get('#example-compliant').click();
  get('#example-passphrase').click();
  await wait(980);
  assert.match(live.textContent, /已输入 27 个字符/);

  get('#example-compliant').click();
  get('#reset-button').click();
  const resetMessage = live.textContent;
  assert.match(resetMessage, /已恢复默认/);
  await wait(980);
  assert.equal(live.textContent, resetMessage);

  get('#example-compliant').click();
  get('#clear-button').click();
  const clearMessage = live.textContent;
  assert.match(clearMessage, /密码未变化|已输入 0 个字符/);
  await wait(980);
  assert.equal(live.textContent, clearMessage);
});

test('password-input-lab 明确区分 UTF-16 长度与 ASCII 字符类范围', t => {
  const {get, fill} = openPassword(t);
  assert.match(get('#pw-units').textContent, /UTF-16 码元/);
  assert.match(get('#pw-units').textContent, /ASCII/);
  assert.match(get('#pw-units').textContent, /中文与 emoji/);
  fill('Ab1😀');
  assert.equal(get('#stat-length').textContent, '5 码元');
  assert.match(get('#rules-list').textContent, /当前 5 个 UTF-16 码元/);
  assert.match(get('#strength-detail').textContent, /ASCII 分类/);
  assert.match(get('#strength-detail').textContent, /符号类 1/);
});
