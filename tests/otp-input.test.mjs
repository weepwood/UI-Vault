import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const html = await readFile(new URL('../demos/components/otp-input/index.html', import.meta.url), 'utf8');
const [script, source] = html.match(/<script>([\s\S]*?)<\/script>/);

function openOtp(t, {width = 1024, prefersReducedMotion = 'no-preference', theme} = {}) {
  const window = new Window({width, settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  // happy-dom 不解析 light-dark()，按主题展开后让 CSSOM 决定各状态的实际用色。
  const markup = html.replace(script, '');
  document.write(theme ? markup.replace(/light-dark\((#[a-f0-9]+),\s*(#[a-f0-9]+)\)/gi, theme === 'light' ? '$1' : '$2') : markup);
  document.close();
  window.eval(source);
  const get = selector => document.querySelector(selector);
  const cells = [...document.querySelectorAll('#otp input')];
  const value = () => cells.map(cell => cell.value).join('');
  const verify = get('#verify');
  function check(message, enabled = false, done = false) {
    assert.match(get('#status').textContent, message);
    assert.equal(verify.disabled, !enabled);
    assert.equal(get('#otp').classList.contains('done'), done);
    assert.equal(get('#status').textContent.includes('通过'), done);
    assert.ok(cells.every(cell => cell.classList.contains('filled') === Boolean(cell.value)));
  }
  function caret(index) {
    assert.ok(document.activeElement === cells[index]);
    assert.ok(get('input[aria-current="true"]') === cells[index]);
    assert.deepEqual(cells.map(cell => cell.tabIndex), cells.map((_, i) => i === index ? 0 : -1));
  }
  function input(text, data = text, inputType = 'insertText') {
    const field = document.activeElement;
    field.value = text;
    field.dispatchEvent(new window.InputEvent('input', {inputType, data, bubbles: true}));
  }
  function key(key) {
    const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true});
    document.activeElement.dispatchEvent(event);
    return event.defaultPrevented;
  }
  function paste(text) {
    const clipboardData = new window.DataTransfer();
    clipboardData.setData('text/plain', text);
    const event = new window.ClipboardEvent('paste', {clipboardData, bubbles: true, cancelable: true});
    document.activeElement.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  }
  return {window, get, cells, value, verify, check, caret, input, key, paste};
}

test('otp-input 填满仅待校验，点击才通过，移动焦点保留结果，覆盖含同值重输须重新校验', t => {
  const {window, get, cells, value, verify, check, caret, input, key} = openOtp(t);
  assert.equal(cells.length, 6);
  assert.equal(cells[0].autocomplete, 'one-time-code');
  assert.equal(get('#status').getAttribute('role'), 'status');
  check(/0 \/ 6/);
  verify.dispatchEvent(new window.Event('click'));
  check(/0 \/ 6/);
  for (const [i, digit] of [...'012345'].entries()) {
    caret(i);
    input(digit);
    if (i < 5) check(new RegExp((i + 1) + ' / 6'));
  }
  check(/待校验/, true);
  verify.click();
  check(/校验通过/, false, true);
  assert.ok(!get('#status').textContent.includes(value()));
  assert.ok(key('Home') && key('ArrowRight'));
  caret(1);
  check(/校验通过/, false, true);
  input('19', '9'); // 触屏收起原生选区后，以本次输入覆盖一格。
  assert.equal(value(), '092345');
  caret(2);
  check(/待校验/, true);
  verify.click();
  input('2');
  check(/待校验/, true);
});

test('otp-input 整串粘贴可从任意格替换，局部粘贴、无效内容和清空均撤销旧结果', t => {
  const {get, cells, verify, value, check, caret, paste, input} = openOtp(t);
  paste('0 1-2');
  check(/3 \/ 6/);
  caret(3);
  input('345', null, 'insertReplacementText');
  check(/待校验/, true);
  verify.click();
  cells[3].focus();
  paste('98 7-6543');
  assert.equal(value(), '987654');
  check(/待校验/, true);
  verify.click();
  cells[1].focus();
  paste('01');
  assert.equal(value(), '901654');
  check(/待校验/, true);
  verify.click();
  paste('<b>');
  assert.equal(value(), '901654');
  check(/无效/);
  assert.ok(cells.every(cell => cell.getAttribute('aria-invalid') === 'true' && cell.getAttribute('aria-describedby') === 'status'));
  assert.ok(!get('#status b'));
  input('8');
  check(/待校验/, true);
  assert.ok(!get('[aria-invalid],.err'));
  verify.click();
  input('x');
  check(/无效/);
  assert.equal(value(), '901854');
  paste('901854');
  check(/待校验/, true);
  verify.click();
  get('#clear').click();
  check(/0 \/ 6/);
  assert.equal(value(), '');
  caret(0);
});

test('otp-input 按过滤后的数字位数提示截取或保留，不复述粘贴内容，重新编辑即更新', t => {
  const {get, value, verify, check, caret, paste, input, key} = openOtp(t);
  paste('0 12-34 5678901');
  assert.equal(value(), '012345');
  caret(5);
  check(/^仅取前 6 位数字，待校验。$/, true);
  key('ArrowLeft');
  check(/仅取前 6 位/, true);
  verify.click();
  check(/校验通过/, false, true);
  paste('无数字 <b>');
  caret(4);
  assert.equal(value(), '012345');
  check(/^粘贴无效，已保留原值。请输入数字 0–9。$/);
  assert.ok(!get('#status b'));
  paste('4 8 2-9 1 6');
  assert.equal(value(), '482916');
  check(/^已填满 6 位，待校验。$/, true);
  input('x');
  check(/^输入无效，请输入数字 0–9。$/);
  get('#clear').click();
  paste('12');
  paste('—');
  assert.equal(value(), '12');
  check(/已保留原值/);
  input('3');
  check(/^已输入 3 \/ 6 位。$/);
});

test('otp-input 退格、Delete 和软键盘删除同步撤销通过态并更新焦点与进度', t => {
  const {window, cells, verify, value, check, caret, paste, input, key} = openOtp(t);
  cells[5].focus();
  caret(0);
  paste('abc');
  check(/无效/);
  key('Backspace');
  check(/0 \/ 6/);
  paste('123456');
  verify.click();
  assert.ok(key('Backspace'));
  assert.equal(value(), '12345');
  check(/5 \/ 6/);
  caret(4);
  key('End');
  key('Backspace');
  assert.equal(value(), '1234');
  caret(4);
  paste('56');
  verify.click();
  cells[2].focus();
  key('Delete');
  assert.equal(value(), '12456');
  check(/5 \/ 6/);
  caret(2);
  key('End');
  input('0');
  verify.click();
  const event = new window.InputEvent('beforeinput', {inputType: 'deleteContentBackward', cancelable: true});
  cells[5].dispatchEvent(event);
  assert.ok(event.defaultPrevented);
  check(/5 \/ 6/);
  key('End');
  input('7');
  verify.click();
  input('', null, 'deleteContentBackward');
  check(/5 \/ 6/);
  assert.equal(key('Tab'), false);
});

test('otp-input 输入法开始即撤销结果，候选期间禁止校验，确认或取消均不会恢复旧成功', t => {
  const {window, cells, verify, value, check, paste} = openOtp(t);
  paste('123456');
  for (const data of ['', '09']) {
    verify.click();
    const field = cells[0];
    field.focus();
    field.dispatchEvent(new window.Event('compositionstart'));
    check(/正在输入/);
    field.value = '候选';
    field.dispatchEvent(new window.InputEvent('input', {data: field.value, isComposing: true}));
    assert.equal(field.value, '候选');
    const commit = new window.Event('compositionend');
    Object.defineProperty(commit, 'data', {value: data});
    field.dispatchEvent(commit);
    if (data) {
      field.value = data;
      field.dispatchEvent(new window.InputEvent('input', {inputType: 'insertFromComposition', data}));
    }
    assert.equal(value(), data ? '093456' : '123456');
    check(/待校验/, true);
  }
});

test('otp-input 自动填充在单格长度限制前分发，窄屏触控至少 44px，减少动效时取消位移与过渡', t => {
  for (const prefersReducedMotion of ['no-preference', 'reduce']) {
    const {window, get, cells, verify, value, check} = openOtp(t, {width: 320, prefersReducedMotion});
    const style = selector => window.getComputedStyle(get(selector));
    const event = new window.InputEvent('beforeinput', {inputType: 'insertReplacementText', data: '123456', cancelable: true});
    cells[0].dispatchEvent(event);
    assert.ok(event.defaultPrevented);
    assert.equal(value(), '123456');
    check(/待校验/, true);
    verify.click();
    for (const element of [...cells, verify, get('#clear')]) {
      const css = window.getComputedStyle(element);
      assert.ok(parseFloat(css.minWidth) >= 44);
      assert.ok(parseFloat(css.minHeight || css.height) >= 44);
      if (prefersReducedMotion === 'reduce') assert.equal(css.transition, 'none');
    }
    const current = style('[aria-current="true"]');
    assert.equal(current.fontVariantNumeric, 'tabular-nums');
    const rowWidth = cells.length * (parseFloat(current.width) + parseFloat(style('#otp').gap)) + parseFloat(style('.sep').width);
    assert.ok(rowWidth <= 290, '320px 下扣除外边距、面板边框和内边距后应容纳 3+3 分组');
    if (prefersReducedMotion === 'reduce') {
      assert.equal(current.transform, 'none');
      assert.equal(style('#status').animation, 'none');
    } else {
      assert.match(style('#clear').transition, /transform 120ms/);
      assert.match(current.transition, /border-color 120ms.*transform 160ms/);
      assert.match(style('#status').animation, /220ms/);
    }
  }
});

test('otp-input 浅深主题中说明、按钮、数字、当前格及校验反馈对比度均达到 4.5:1', t => {
  for (const theme of ['light', 'dark']) {
    const {window, get, verify, paste} = openOtp(t, {theme});
    const style = selector => window.getComputedStyle(get(selector));
    function readable(selector, backdrop = selector) {
      const fg = style(selector).color;
      const bg = style(backdrop).backgroundColor;
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, theme + ' ' + selector + ' ' + fg + ' / ' + bg + ' = ' + ratio);
    }
    for (const selector of ['h1', '.tag', 'header .muted']) readable(selector, 'body');
    readable('.panel .muted', '.panel');
    readable('#clear');
    readable('#verify');
    assert.equal(style('#verify').opacity, '1');
    readable('#status', '.panel');
    paste('012345');
    readable('#verify');
    const token = name => style(':root').getPropertyValue(name);
    assert.equal(style('#verify').backgroundColor, token('--accent'));
    assert.ok(contrastRatio(style('#verify').color, token('--accent-hover')) >= 4.5);
    assert.ok(contrastRatio(style('#clear').color, token('--current')) >= 4.5);
    readable('#otp input');
    readable('#status', '.panel');
    verify.click();
    readable('#otp input');
    readable('#status', '.panel');
    paste('abc');
    readable('#status', '.panel');
    const auditWindow = createWindow(theme);
    t.after(() => auditWindow.happyDOM.close());
    const rows = auditDemo(auditWindow, html, theme, (...args) => prepare('otp-input', ...args));
    assert.ok(rows.some(row => row.selector === '.otp input[aria-current="true"]' && row.ratio >= 4.5), theme);
  }
});
