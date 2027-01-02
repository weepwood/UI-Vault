import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio, cssSemanticColors} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/otp-input-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openOtp(t, {width = 1024, prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const cells = () => [...document.querySelectorAll('#otpInputStage input')];
  const current = () => get('.cell[aria-current="true"]');
  const value = () => cells().map(cell => cell.value).join('');
  const status = () => get('#resultBox').textContent;
  const count = () => parseInt(get('#roCompletions').textContent, 10);
  const verify = get('#verifyBtn');
  const stage = get('#otpInputStage');
  function caret(i) {
    assert.ok(document.activeElement === cells()[i], '焦点位于第 ' + (i + 1) + ' 格');
    assert.ok(current() === cells()[i]);
    assert.deepEqual(cells().map(cell => cell.tabIndex), cells().map((_, index) => i === index ? 0 : -1));
  }
  function input(text, inputType = 'insertText', data = text) {
    const cell = current();
    cell.value = text;
    cell.dispatchEvent(new window.InputEvent('input', {inputType, data, bubbles: true}));
  }
  function key(key) {
    const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true});
    current().dispatchEvent(event);
    return event.defaultPrevented;
  }
  function paste(text) {
    const clipboardData = new window.DataTransfer();
    clipboardData.setData('text/plain', text);
    const event = new window.ClipboardEvent('paste', {clipboardData, bubbles: true, cancelable: true});
    current().dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  }
  cells()[0].focus();
  return {window, get, cells, current, value, status, count, verify, stage, caret, input, key, paste};
}

test('otp-input-lab 满码、验证与覆盖是三次独立操作，旧成功态不会留在新数字上', t => {
  const {get, cells, value, status, count, verify, stage, caret, input, key} = openOtp(t);
  assert.equal(cells()[0].autocomplete, 'one-time-code');
  assert.equal(get('#resultBox').getAttribute('role'), 'status');
  assert.ok(verify.disabled);
  for (const [i, ch] of [...'012345'].entries()) {
    caret(i);
    input(ch);
    assert.equal(verify.disabled, i !== 5);
  }
  caret(5);
  assert.equal(value(), '012345');
  assert.equal(count(), 1);
  assert.match(status(), /待验证/);
  assert.ok(!get('.result.ok'));
  verify.click();
  assert.ok(stage.classList.contains('verified') && get('.result.ok'));
  assert.match(status(), /验证通过/);
  assert.ok(verify.disabled);
  assert.ok(key('Home') && key('ArrowRight'));
  caret(1);
  assert.match(status(), /验证通过/);
  // 原生光标可能收起选区，插入 9 后输入框临时显示 19。
  input('19', 'insertText', '9');
  assert.equal(value(), '092345');
  caret(2);
  assert.equal(count(), 1);
  assert.ok(!get('.verified,.result.ok,.pulse'));
  assert.match(status(), /待验证/);
  assert.ok(!verify.disabled);
  verify.click();
  input('2');
  assert.match(status(), /待验证/, '同一数字重新输入也要撤销旧结果');
  assert.equal(count(), 1);
});

test('otp-input-lab 粘贴按光标分发，过滤与截断计数准确，错误可恢复且不泄漏输入', t => {
  const {get, cells, value, status, verify, count, input, key, paste, caret} = openOtp(t);
  paste('a1 2-3');
  assert.equal(value(), '123');
  assert.equal(get('#roFiltered').textContent, '3 个');
  caret(3);
  input('45 67', 'insertReplacementText', null);
  assert.equal(value(), '123456');
  assert.equal(get('#roFiltered').textContent, '4 个');
  assert.equal(get('#roOverflow').textContent, '1 个');
  assert.match(get('#pasteHint').textContent, /过滤非数字 1 个，溢出截断 1 个/);
  verify.click();
  cells()[2].focus();
  paste('98');
  assert.equal(value(), '129856');
  caret(4);
  assert.match(status(), /待验证/);
  assert.equal(count(), 1);
  verify.click();
  paste('<b>');
  assert.equal(value(), '129856');
  assert.ok(verify.disabled && get('.invalid') && get('.result.error'));
  assert.ok(!get('.verified,.result.ok,#pasteHint b'));
  assert.match(status(), /输入无效/);
  assert.ok(cells().every(c => c.getAttribute('aria-invalid') === 'true' && c.getAttribute('aria-describedby') === 'resultBox'));
  key('ArrowLeft');
  assert.match(status(), /输入无效/);
  input('7');
  assert.equal(value(), '129756');
  assert.ok(!get('[aria-invalid],.invalid,.result.error'));
  assert.ok(!verify.disabled);
  verify.click();
  input('x');
  assert.equal(value(), '129756');
  assert.match(status(), /输入无效/);
  key('Delete');
  assert.equal(value(), '12976');
  assert.ok(verify.disabled && !get('.invalid,.result.error,.verified'));
  paste('0');
  assert.equal(value(), '12970');
  assert.equal(count(), 1);
  paste('1');
  assert.equal(value(), '129701');
  assert.equal(count(), 2);
  assert.match(status(), /待验证/);
});

test('otp-input-lab 三种退格、Delete、方向键及软键盘删除保持连续数字和正确焦点', t => {
  const {window, cells, current, value, status, verify, count, caret, input, key, paste} = openOtp(t);
  cells()[5].focus();
  caret(0);
  assert.equal(key('Tab'), false);
  key('ArrowLeft');
  key('ArrowRight');
  caret(0);
  paste('12');
  key('Backspace');
  assert.equal(value(), '1');
  caret(1);
  paste('23456');
  verify.click();
  key('Backspace');
  assert.equal(value(), '12345');
  assert.match(status(), /5 \/ 6/);
  caret(4);
  key('End');
  input('7');
  assert.equal(count(), 2);
  verify.click();
  cells()[1].focus();
  key('Backspace');
  assert.equal(value(), '13457');
  caret(1);
  key('Delete');
  assert.equal(value(), '1457');
  caret(1);
  key('End');
  const event = new window.InputEvent('beforeinput', {inputType: 'deleteContentBackward', cancelable: true});
  current().dispatchEvent(event);
  assert.ok(event.defaultPrevented);
  assert.equal(value(), '145');
  caret(3);
  paste('678');
  verify.click();
  input('', 'deleteContentBackward', null);
  assert.equal(value(), '14567');
  assert.match(status(), /5 \/ 6/);
  assert.ok(verify.disabled);
});

test('otp-input-lab 位数变更按前后完成状态计数，掩码、禁用及清空不产生额外完成事件', t => {
  const {get, cells, current, value, status, verify, count, caret, paste} = openOtp(t, {width: 320});
  paste('1234');
  get('[data-length="4"]').click();
  assert.equal(count(), 1);
  verify.click();
  get('#maskChip').click();
  assert.ok(cells().every(c => c.type === 'password'));
  assert.equal(get('#roValue').textContent, '••••');
  assert.match(status(), /验证通过/);
  get('#disableChip').click();
  assert.equal(current(), null);
  assert.ok(cells().every(c => c.disabled));
  assert.ok(verify.disabled && get('#clearBtn').disabled && get('#lengthChips button').disabled);
  assert.match(status(), /已禁用/);
  get('#disableChip').click();
  caret(3);
  assert.equal(value(), '1234');
  assert.match(status(), /待验证/);
  verify.click();
  get('[data-length="8"]').click();
  assert.equal(cells().length, 8);
  assert.ok(verify.disabled);
  assert.match(status(), /4 \/ 8/);
  cells()[7].focus();
  caret(4);
  paste('5678');
  assert.equal(count(), 2);
  verify.click();
  get('[data-length="6"]').click();
  assert.equal(value(), '123456');
  assert.equal(count(), 2);
  assert.match(status(), /待验证/);
  verify.click();
  get('#clearBtn').click();
  assert.equal(value(), '');
  assert.match(status(), /0 \/ 6/);
  assert.ok(verify.disabled && !get('.ok,.invalid,.filled,.verified,.complete'));
  caret(0);
});

test('otp-input-lab 重发和输入法开始均撤销旧结果，倒计时刷新不覆盖候选文字或重放验证', t => {
  const {window, get, current, status, verify, count, value, paste, key} = openOtp(t);
  let tick;
  t.mock.method(window, 'setInterval', (callback, delay) => {
    assert.equal(delay, 1000);
    tick = callback;
    return 1;
  });
  paste('987654');
  verify.click();
  get('#resendBtn').click();
  assert.match(status(), /待验证/);
  assert.ok(get('#resendBtn').disabled);
  verify.click();
  key('Home');
  const field = current();
  field.dispatchEvent(new window.Event('compositionstart'));
  assert.ok(verify.disabled && !get('.ok,.verified'));
  assert.match(status(), /正在输入/);
  field.value = '候选';
  field.dispatchEvent(new window.InputEvent('input', {isComposing: true, data: field.value}));
  tick();
  assert.equal(field.value, '候选');
  assert.equal(get('#roValue').textContent, '987654');
  const commit = new window.Event('compositionend');
  Object.defineProperty(commit, 'data', {value: '12'});
  field.dispatchEvent(commit);
  assert.equal(value(), '127654');
  assert.equal(count(), 1);
  assert.match(status(), /待验证/);
  assert.ok(!verify.disabled);
  for (let second = 1; second < 30; second++) tick();
  assert.equal(get('#resendBtn').disabled, false);
  assert.match(status(), /待验证/);
});

test('otp-input-lab 重发后把键盘焦点送回当前可编辑格，粘贴起点在操作前可见', t => {
  const {window, get, current, paste} = openOtp(t);
  assert.match(get('#pasteHint').textContent, /从当前格开始/);
  assert.match(get('#pasteHint').textContent, /先回首格/);
  paste('123');
  get('#resendBtn').focus();
  get('#resendBtn').click();
  assert.equal(window.document.activeElement, current());
  assert.notEqual(window.document.activeElement, window.document.body);
});

test('otp-input-lab 减少动效时不触发完成脉冲，窄屏八位分组，数字与结果色满足 AA', t => {
  for (const prefersReducedMotion of ['no-preference', 'reduce']) {
    const {window, get, stage, paste} = openOtp(t, {width: 320, prefersReducedMotion});
    get('[data-length="8"]').click();
    paste('12345678');
    assert.equal(stage.classList.contains('pulse'), prefersReducedMotion !== 'reduce');
    assert.equal(stage.dataset.length, '8');
    assert.match(window.getComputedStyle(stage).gridTemplateColumns, /repeat\(4,/);
    assert.equal(window.getComputedStyle(get('.cell')).fontVariantNumeric, 'tabular-nums');
    assert.equal(window.getComputedStyle(get('.btn')).minHeight, '44px');
    if (prefersReducedMotion === 'reduce') assert.equal(window.getComputedStyle(get('.cell')).transition, 'none');
  }
  const palette = cssSemanticColors(html);
  for (const bg of ['slot', 'current', 'invalid-bg', 'verified-bg', 'control', 'panel']) {
    assert.ok(contrastRatio(palette.ink, palette[bg]) >= 4.5, '数字 / ' + bg);
    assert.ok(contrastRatio(palette.muted, palette[bg]) >= 4.5, '辅助文字 / ' + bg);
  }
  for (const [fg, bg] of [['ok','panel'], ['error','panel'], ['focus','panel'], ['accent-ink','accent']]) {
    assert.ok(contrastRatio(palette[fg], palette[bg]) >= 4.5, fg + ' / ' + bg);
  }
});
