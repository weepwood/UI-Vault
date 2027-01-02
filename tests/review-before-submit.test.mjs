import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/experiments/review-before-submit/index.html', import.meta.url), 'utf8');
const [script, source] = html.match(/<script>([\s\S]*?)<\/script>/);

function openReview(t, width = 1280, touch = false) {
  const window = new Window({width, settings: {navigator: {maxTouchPoints: touch ? 5 : 0}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script, ''));
  document.close();
  window.eval(source);
  const get = selector => document.querySelector(selector);
  const input = get('#text-value');
  const note = get('#paste-note');
  const frame = () => new Promise(resolve => window.requestAnimationFrame(resolve));
  function paste(text, inserted) {
    const clipboardData = new window.DataTransfer();
    clipboardData.setData('text/plain', text);
    const event = new window.ClipboardEvent('paste', {clipboardData, bubbles: true, cancelable: true});
    input.dispatchEvent(event);
    assert.equal(event.defaultPrevented, false);
    // happy-dom 不执行原生粘贴。显式给出浏览器实际插入的片段，满额可无 input。
    if (inserted !== undefined) {
      input.setRangeText(inserted, input.selectionStart, input.selectionEnd, 'end');
      input.dispatchEvent(new window.InputEvent('input', {inputType: 'insertFromPaste', bubbles: true}));
    }
  }
  return {window, document, get, input, note, frame, paste};
}

test('复核名称在编辑时明示上限，99、100 字不误报，101 字提示并只保存实际草稿', async t => {
  const {document, get, input, note, frame, paste} = openReview(t);
  const edit = get('[data-key=name]');
  const saved = get('[data-value=name]');
  edit.click();
  assert.equal(input.maxLength, 100);
  assert.equal(get('#text-limit').textContent, '最多 100 字');
  assert.equal(input.getAttribute('aria-describedby'), 'text-limit paste-note edit-error');
  assert.equal(note.getAttribute('aria-live'), 'polite');
  const prefix = '甲'.repeat(99);
  for (const text of [prefix, prefix + '乙', prefix + '丙丁']) {
    input.select();
    paste(text, text.slice(0, 100));
    await frame();
    assert.equal(note.textContent, text.length > 100 ? '粘贴超限，已保留 100 字。' : '');
    assert.equal(saved.textContent, '月度用量卡片');
  }
  get('#save').click();
  assert.equal(saved.textContent, prefix + '丙');
  assert.ok(document.activeElement === edit);
  assert.equal(note.textContent, '');
  get('#confirm').click();
  assert.equal(saved.textContent, prefix + '丙');
  get('#reset').click();
  assert.equal(saved.textContent, '月度用量卡片');
});

test('复核按选区计算剩余容量，满额无输入也提示，改写和切换字段清除提示', async t => {
  const {window, get, input, note, frame, paste} = openReview(t);
  get('[data-key=name]').click();
  input.value = '甲'.repeat(100);
  input.setSelectionRange(4, 6);
  paste('乙丙', '乙丙');
  await frame();
  assert.equal(note.textContent, '');
  input.setSelectionRange(4, 6);
  paste('丁戊己', '丁戊');
  await frame();
  assert.match(note.textContent, /本次保留 2 字，共 100 字/);
  paste('庚');
  await frame();
  assert.match(note.textContent, /本次保留 0 字，共 100 字/);
  input.value = '';
  input.dispatchEvent(new window.InputEvent('input', {inputType: 'deleteContentBackward'}));
  assert.equal(note.textContent, '');
  get('#save').click();
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  paste('甲'.repeat(101), '甲'.repeat(100));
  assert.equal(get('#edit-error').textContent, '');
  get('#cancel').click();
  get('[data-key=scope]').click();
  await frame();
  assert.equal(note.textContent, '');
  assert.ok(get('.field-heading').hidden && input.hidden);
  assert.equal(get('[data-value=name]').textContent, '月度用量卡片');
});

test('复核按钮在粗指针平板及窄屏至少 44px，桌面细指针保持 36px', t => {
  for (const [width, touch, expected] of [[1280, false, 36], [768, true, 44], [390, false, 44], [320, true, 44]]) {
    const {window, document} = openReview(t, width, touch);
    for (const button of document.querySelectorAll('button')) {
      assert.equal(window.getComputedStyle(button).minHeight, expected + 'px', width + ' ' + button.textContent);
    }
  }
});
