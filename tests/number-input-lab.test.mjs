import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/number-input-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t, motion = 'no-preference') {
  const window = new Window({width: 320, height: 700, settings: {device: {prefersReducedMotion: motion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const field = get('#numField');
  const fill = value => {
    field.focus();
    field.value = value;
    field.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  const key = (key, options) => field.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true, ...options
  }));
  const value = (number, display = number + ' 件') => {
    assert.equal(field.getAttribute('aria-valuenow'), String(number));
    assert.equal(get('#roValue').textContent, String(number));
    assert.equal(field.getAttribute('aria-valuetext'), display);
    assert.equal(get('#roDisplay').textContent, display);
  };
  const counts = (invalid, clamped = 0, rejected = 0) => {
    assert.equal(get('#roInvalid').textContent, invalid + ' 次');
    assert.equal(get('#roClamped').textContent, clamped + ' 次');
    assert.equal(get('#roRejected').textContent, rejected + ' 次');
  };
  return {window, document, get, field, fill, key, value, counts};
}

test('异常分组、数字内空格与非十进制草稿逐笔回滚，原文、原因与数量可核对', t => {
  const {field, get, fill, key, value, counts} = openLab(t);
  get('#incBtn').click();
  let invalid = 0;
  for (const [reason, samples] of [
    [/千分/, ['1,5', '1,2,3', '1,00 件', '0,123', '01,000', '1,', ',123', '1,,234', '1234,567', '1.2,345']],
    [/空/, ['1 2', '1\u00a0000', '1, 000 件', '+ 2']],
    [/十进制/, ['0x10', '1e2', '0b11', '0o12', 'Infinity', 'NaN', '1.2.3']],
    [/单位/, ['42 kg', '2 件件']]
  ]) {
    for (const raw of samples) {
      fill(raw);
      value(129);
      counts(invalid);
      key('Enter');
      value(129);
      counts(++invalid);
      assert.equal(field.value, '129');
      assert.ok(get('#eventLog').textContent.includes(raw));
      assert.match(get('#eventLog').textContent, reason);
      assert.match(get('#stateHint').textContent, reason);
      field.blur();
      counts(invalid);
    }
  }
  for (const raw of ['', '   ', '件', '9'.repeat(400)]) {
    fill(raw);
    field.blur();
    value(129);
    counts(++invalid);
    assert.match(get('#eventLog').textContent, /回滚/);
  }
});

test('完整千分分组与当前单位可失焦提交，格式化文本仅用于展示', t => {
  const {field, get, fill, value, counts} = openLab(t);
  fill(' 1,000 件 ');
  value(128);
  field.blur();
  value(1000, '1,000 件');
  assert.equal(field.value, '1,000 件');
  assert.equal(get('#roPos').textContent, '100.0%');
  get('#unitChips [data-value="kg"]').click();
  value(1000, '1,000 kg');
  field.focus();
  assert.equal(field.value, '1000');
  fill('+34kg');
  field.blur();
  value(34, '34 kg');
  counts(0);
  fill('1,000 件');
  field.blur();
  value(34, '34 kg');
  counts(1);
  get('#unitChips [data-value=""]').click();
  fill('1,000');
  field.blur();
  value(1000, '1,000');
  counts(1);
});

test('小数精度独立决定舍入和步长，两位精度也须先通过分组校验', t => {
  const {get, fill, key, value, counts} = openLab(t);
  fill('12.75');
  key('Enter');
  value(13);
  counts(0);
  get('#decimalChips [data-value="2"]').click();
  fill('12.75 件');
  key('Enter');
  value(12.75);
  assert.equal(get('#roStep').textContent, '0.01');
  key('ArrowUp');
  value(12.76);
  counts(0);
  fill('1,2,3');
  key('Enter');
  value(12.76);
  counts(1);
  fill('1,000.00 件');
  key('Enter');
  value(1000, '1,000.00 件');
  counts(1);
});

test('普通 Enter、Esc 与回滚都选中最新原始数值，可直接续写，失焦不重复计数', t => {
  const {document, field, get, fill, key, value, counts} = openLab(t);
  for (const [raw, action, expected, invalid] of [
    ['42', 'Enter', /提交/, 0], ['23', 'Escape', /取消/, 0], ['1,5', 'Enter', /回滚/, 1]
  ]) {
    fill(raw);
    assert.equal(key(action), false);
    value(42);
    assert.equal(document.activeElement.id, 'numField');
    assert.equal(field.value, '42');
    assert.deepEqual([field.selectionStart, field.selectionEnd], [0, 2]);
    assert.match(get('#eventLog').textContent, expected);
    counts(invalid);
  }
  field.blur();
  assert.equal(field.value, '42 件');
  counts(1);
});

test('组词 Enter 交给输入法，结束后失焦才提交', t => {
  const {window, field, fill, key, value, counts} = openLab(t);
  field.focus();
  field.dispatchEvent(new window.CompositionEvent('compositionstart'));
  fill('42');
  assert.ok(key('Enter'));
  field.dispatchEvent(new window.CompositionEvent('compositionend'));
  assert.ok(key('Enter', {isComposing: true}));
  assert.ok(key('Enter', {keyCode: 229}));
  value(128);
  assert.equal(field.value, '42');
  field.blur();
  value(42);
  counts(0);
});

test('步进前先校验，非法草稿中止本次步进，合法值提交后再加减', t => {
  const {window, field, get, fill, key, value, counts} = openLab(t);
  fill('1,5');
  key('ArrowUp');
  value(128);
  counts(1);
  assert.match(get('#eventLog').textContent, /千分/);
  fill('1 2');
  field.dispatchEvent(new window.WheelEvent('wheel', {deltaY: -1}));
  value(128);
  counts(2);
  fill('42 件');
  key('ArrowUp', {shiftKey: true});
  value(52);
  key('PageUp');
  value(152);
  key('Home');
  value(0);
  key('End');
  field.blur();
  value(1000, '1,000 件');
  counts(2);
});

test('合法越界仍走钳制与拒绝，减少动效关抖动，重置保留计数', t => {
  const {window, get, fill, key, value, counts} = openLab(t, 'reduce');
  const checkBound = selector => {
    const button = get(selector);
    const style = window.getComputedStyle(button);
    assert.ok(button.classList.contains('at-bound') && !button.disabled);
    assert.equal(style.color, window.getComputedStyle(get('#stateHint')).color);
    assert.equal(Number(style.opacity || 1), 1);
  };
  fill('1,001 件');
  key('Enter');
  value(1000, '1,000 件');
  checkBound('#incBtn');
  counts(0, 1);
  key('ArrowUp');
  counts(0, 1, 1);
  assert.ok(!get('#numberInputStage').classList.contains('shake'));
  fill('-2');
  key('Enter');
  value(0);
  checkBound('#decBtn');
  counts(0, 2, 1);
  get('#resetBtn').click();
  value(128);
  counts(0, 2, 1);
});

test('触摸按下后的零次计数 click 不重复步进，键盘激活仍生效', t => {
  const {window, get, value} = openLab(t);
  const button = get('#incBtn');
  button.setPointerCapture = () => {};
  for (const type of ['pointerdown', 'pointerup', 'click']) {
    button.dispatchEvent(new window.PointerEvent(type, {pointerType: 'touch', isPrimary: true, detail: 0}));
  }
  value(129);
  button.click();
  value(130);
});

test('草稿提示和回滚日志可在连续长串中换行，完整原文仍可读', t => {
  const {window, get, fill, key, value, counts} = openLab(t);
  const raw = 'Z'.repeat(96);
  fill(raw);
  assert.ok(get('#stateHint').textContent.includes(raw));
  key('Enter');
  value(128);
  counts(1);
  assert.ok(get('#eventLog').textContent.includes(raw));
  for (const id of ['#stateHint', '#eventLog']) {
    assert.equal(window.getComputedStyle(get(id)).overflowWrap, 'anywhere');
  }
});

test('点击重置时先等按钮命中，再收起长草稿并结算一次回滚', t => {
  const {window, document, get, fill, value, counts} = openLab(t);
  get('#incBtn').click();
  fill('Z'.repeat(96));
  const reset = get('#resetBtn');
  const press = new window.MouseEvent('mousedown', {button: 0, bubbles: true, cancelable: true});
  reset.dispatchEvent(press);
  assert.ok(press.defaultPrevented);
  value(129);
  counts(0);
  reset.click();
  assert.equal(document.activeElement.id, 'resetBtn');
  value(128);
  counts(1);
  assert.equal(get('#numField').value, '128 件');
});
