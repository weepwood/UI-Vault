import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const source = readFileSync(new URL('../demos/components/hold-to-confirm-button/index.html', import.meta.url), 'utf8');

function openDemo(t) {
  const window = new Window({width: 390, settings: {
    navigator: {maxTouchPoints: 1},
    device: {prefersColorScheme: 'light', prefersReducedMotion: 'no-preference'}
  }});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(source.replace(/<script>[\s\S]*?<\/script>/, '').replace(/<style>[\s\S]*?<\/style>/, ''));
  document.close();

  let nextFrame = 0;
  const frames = new Map();
  window.requestAnimationFrame = callback => {
    const id = ++nextFrame;
    frames.set(id, callback);
    return id;
  };
  window.cancelAnimationFrame = id => frames.delete(id);
  window.eval(source.match(/<script>([\s\S]*?)<\/script>/)[1]);

  const btn = document.querySelector('#holdBtn');
  const reset = document.querySelector('#resetBtn');
  btn.setPointerCapture = () => {};
  btn.getBoundingClientRect = () => ({left: 100, top: 100, right: 330, bottom: 152});
  const frame = timestamp => {
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach(callback => callback(timestamp));
  };
  const dispatch = (type, properties = {}) => {
    const event = new window.Event(type, {bubbles: true, cancelable: true});
    for (const [key, value] of Object.entries(properties)) Object.defineProperty(event, key, {value});
    btn.dispatchEvent(event);
  };
  return {window, document, btn, reset, frame, dispatch};
}

test('指针移出后立即取消，移回不恢复，重新按下才可完成', t => {
  const {document, btn, reset, frame, dispatch} = openDemo(t);
  dispatch('pointerdown', {isPrimary: true, button: 0, pointerId: 1, clientX: 200, clientY: 120});
  frame(0);
  frame(300);
  assert.match(document.querySelector('#holdPercent').textContent, /25%/);
  dispatch('pointermove', {pointerId: 1, clientX: 12, clientY: 12});
  dispatch('pointermove', {pointerId: 1, clientX: 200, clientY: 120});
  frame(1500);
  assert.equal(reset.hidden, true);
  assert.equal(btn.classList.contains('holding'), false);
  dispatch('pointerup', {pointerId: 1, clientX: 200, clientY: 120});

  dispatch('pointerdown', {isPrimary: true, button: 0, pointerId: 2, clientX: 200, clientY: 120});
  frame(2000);
  frame(3200);
  assert.equal(reset.hidden, false);
  assert.equal(btn.disabled, true);
});

test('Esc 取消键盘长按，重复键与后续松开不会重新启动或完成', t => {
  const {window, btn, reset, frame, dispatch} = openDemo(t);
  dispatch('keydown', {key: 'Enter', repeat: false});
  frame(0);
  frame(180);
  dispatch('keydown', {key: 'Enter', repeat: true});
  dispatch('keydown', {key: 'Escape', repeat: false});
  frame(1600);
  dispatch('keyup', {key: 'Enter'});
  assert.equal(reset.hidden, true);
  assert.equal(btn.classList.contains('holding'), false);

  dispatch('pointerdown', {isPrimary: true, button: 0, pointerId: 5, clientX: 200, clientY: 120});
  frame(1700);
  frame(1850);
  window.dispatchEvent(new window.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  frame(3200);
  assert.equal(reset.hidden, true);
  assert.equal(btn.classList.contains('holding'), false);

  dispatch('keydown', {key: ' ', repeat: false});
  frame(3400);
  frame(4600);
  assert.equal(reset.hidden, false);
  assert.equal(btn.disabled, true);
});

test('pointercancel、失焦和重置都保持零次完成并恢复主键焦点', t => {
  const {window, document, btn, reset, frame, dispatch} = openDemo(t);
  dispatch('pointerdown', {isPrimary: true, button: 0, pointerId: 3, clientX: 200, clientY: 120});
  frame(0);
  frame(500);
  dispatch('pointercancel', {pointerId: 3});
  frame(1500);
  assert.equal(reset.hidden, true);

  dispatch('pointerdown', {isPrimary: true, button: 0, pointerId: 4, clientX: 200, clientY: 120});
  frame(1600);
  frame(1700);
  window.dispatchEvent(new window.Event('blur'));
  frame(2500);
  assert.equal(reset.hidden, true);

  dispatch('keydown', {key: 'Enter', repeat: false});
  frame(3000);
  frame(4200);
  assert.equal(reset.hidden, false);
  reset.click();
  assert.equal(reset.hidden, true);
  assert.equal(btn.disabled, false);
  assert.equal(document.activeElement, btn);
});

test('完成前不显示满格，锁定后焦点移到重置，长按余下的重复键不会触发重置', t => {
  const {window, document, btn, reset, frame, dispatch} = openDemo(t);
  const percent = document.querySelector('#holdPercent');
  btn.focus();
  dispatch('keydown', {key: 'Enter'});
  frame(0);
  frame(1199);
  assert.equal(percent.textContent, '99%');
  assert.equal(reset.hidden, true);
  frame(1200);
  assert.equal(percent.textContent, '100%');
  assert.equal(btn.disabled, true);
  assert.equal(document.activeElement, reset);
  assert.doesNotMatch(document.querySelector('.record').textContent, /尚未执行删除/);
  for (const key of ['Enter', ' ']) {
    const repeat = new window.KeyboardEvent('keydown', {key, repeat: true, cancelable: true});
    reset.dispatchEvent(repeat);
    assert.equal(repeat.defaultPrevented, true);
  }
  reset.click();
  assert.equal(document.activeElement, btn);
  assert.equal(percent.textContent, '0%');
});

test('取消后立即换键从零开始，上一键迟到的 keyup 不打断新手势', t => {
  const {document, btn, frame, dispatch} = openDemo(t);
  const percent = document.querySelector('#holdPercent');
  dispatch('keydown', {key: ' '});
  frame(0);
  frame(1140);
  assert.equal(percent.textContent, '95%');
  dispatch('keydown', {key: 'Escape'});
  dispatch('keydown', {key: 'Enter'});
  assert.equal(percent.textContent, '0%');
  frame(1150);
  dispatch('keyup', {key: ' '});
  frame(1750);
  assert.equal(percent.textContent, '50%');
  assert.equal(btn.disabled, false);
  frame(2350);
  assert.equal(btn.disabled, true);
});

test('取消当帧的时间戳早于事件时间时，回退进度也不会反增', t => {
  const {window, document, frame, dispatch} = openDemo(t);
  const percent = document.querySelector('#holdPercent');
  Object.defineProperty(window.performance, 'now', {value: () => 1150});
  dispatch('keydown', {key: 'Enter'});
  frame(0);
  frame(1140);
  dispatch('keydown', {key: 'Escape'});
  frame(1145);
  assert.equal(percent.textContent, '95%');
  frame(1330);
  assert.equal(percent.textContent, '0%');
});
