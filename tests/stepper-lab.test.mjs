import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/stepper-lab/index.html', import.meta.url), 'utf8');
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
  // 用可推进的帧时钟验证释放后的读数和计数，不依赖机器速度。
  const frames = new Map();
  let id = 0, time = 1;
  window.requestAnimationFrame = fn => {frames.set(++id, fn); return id;};
  window.cancelAnimationFrame = key => frames.delete(key);
  const advance = ms => {
    for (let i = 0; i < ms; i += 20) {
      const batch = [...frames.values()];
      frames.clear();
      for (const fn of batch) fn(time);
      time += 20;
    }
  };
  window.eval(script[1]);
  const get = id => document.getElementById(id);
  const field = get('qty'), inc = get('btn-inc'), dec = get('btn-dec');
  const fill = value => {
    field.focus();
    field.value = value;
    field.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  const key = (key, options) => field.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true, ...options
  }));
  const pointer = (el, type, options) => el.dispatchEvent(new window.PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: 'mouse', button: 0, ...options
  }));
  const stats = () => [...get('stats').querySelectorAll('b')].map(el => el.textContent);
  // 与读数区同序，依次为增加、减少、连发、输入、钳制、回退。
  const counts = () => stats().slice(3).map(Number);
  const current = number => {
    const total = '¥' + number * 268 + '.00';
    const text = number + ' 张，合计 ' + total;
    assert.equal(field.value, String(number));
    assert.equal(field.getAttribute('aria-valuenow'), String(number));
    assert.equal(field.getAttribute('aria-valuetext'), text);
    assert.equal(get('total').textContent, total);
    assert.ok(get('total-note').textContent.includes(number + ' × ¥268.00'));
    assert.deepEqual(stats().slice(0, 3), [String(number), field.getAttribute('aria-valuemax'), total]);
    assert.ok(get('feedback').textContent.includes(text), get('feedback').textContent);
    assert.equal(get('live').textContent, get('feedback').textContent);
  };
  return {window, document, get, field, inc, dec, fill, key, pointer, current, counts, stats, advance, frames};
}

test('直接点按先提交可见整数，即使旧值在上下限也能反向编辑后再步进', t => {
  const {fill, key, pointer, inc, dec, current, counts} = openLab(t);
  fill('6');
  pointer(inc, 'pointerdown');
  pointer(inc, 'pointerup');
  current(7);
  assert.deepEqual(counts(), [1, 0, 1, 1, 0, 0]);
  key('End');
  assert.ok(inc.disabled);
  fill('３');
  assert.ok(!inc.disabled);
  inc.click();
  current(4);
  key('Home');
  assert.ok(dec.disabled);
  fill('+6');
  dec.click();
  current(5);
  fill('12');
  dec.click();
  current(7);
  assert.equal(counts()[4], 1);
});

test('非法草稿回退并解释，本次按住、点击或按键都不能暗中再走一步', t => {
  const {get, fill, key, pointer, inc, dec, current, counts, advance, field} = openLab(t);
  let reverts = 0;
  for (const [raw, reason, step] of [
    ['', /空/, () => inc.click()], ['2.5', /整数/, () => pointer(dec, 'pointerdown')],
    ['7张', /整数/, () => key('ArrowUp')], ['9'.repeat(32), /过大/, () => key('End')]
  ]) {
    fill(raw);
    step();
    advance(2000);
    pointer(dec, 'pointerup');
    field.blur();
    current(2);
    assert.equal(field.getAttribute('aria-invalid'), 'true');
    assert.match(get('feedback').textContent, reason);
    assert.match(get('feedback').textContent, /回退/);
    assert.deepEqual(counts(), [0, 0, 0, 0, 0, ++reverts]);
  }
});

test('连续回车留焦并选中结果，成功、同值和失焦后都无旧错误或重复计数', t => {
  const {get, document, fill, key, field, current, counts} = openLab(t);
  for (const [raw, expected] of [['１２', 8], ['9'.repeat(32), 8], ['4', 4], ['4', 4]]) {
    fill(raw);
    assert.equal(key('Enter'), false);
    current(expected);
    assert.equal(document.activeElement, field);
    assert.deepEqual([field.selectionStart, field.selectionEnd], [0, 1]);
  }
  assert.doesNotMatch(get('feedback').textContent + get('range-note').textContent, /过大|回退|钳制/);
  field.blur();
  assert.deepEqual(counts(), [0, 0, 0, 2, 1, 1]);
  fill('5');
  assert.ok(key('Enter', {isComposing: true}));
  assert.equal(field.getAttribute('aria-valuenow'), '4');
  field.blur();
  current(5);
});

test('按钮固定一张，小步和大步只影响对应按键，草稿与键盘边界同源', t => {
  const {get, fill, key, inc, dec, current} = openLab(t);
  get('step-toggle').click();
  get('bigstep-toggle').click();
  fill('4');
  inc.click();
  current(5);
  key('ArrowUp');
  current(7);
  dec.click();
  current(6);
  fill('5');
  key('ArrowDown');
  current(3);
  for (const [name, expected] of [['PageUp', 8], ['PageDown', 1], ['End', 8], ['Home', 1]]) {
    key(name);
    current(expected);
  }
});

test('指针捕获、按钮外释放、取消、丢失捕获和失焦均停止后续帧', t => {
  const {window, document, get, inc, dec, pointer, advance, frames, current, counts} = openLab(t);
  const captures = [];
  inc.setPointerCapture = dec.setPointerCapture = id => captures.push(id);
  for (const stop of [
    () => pointer(get('total-note'), 'pointerup'),
    btn => pointer(btn, 'pointercancel'),
    btn => pointer(btn, 'lostpointercapture'),
    () => window.dispatchEvent(new window.Event('blur')),
    () => window.dispatchEvent(new window.Event('pagehide')),
    () => document.dispatchEvent(new window.Event('visibilitychange'))
  ]) {
    const up = captures.length % 2 === 0;
    const button = up ? inc : dec;
    pointer(button, 'pointerdown');
    assert.equal(captures.at(-1), 7);
    pointer(button, 'pointerup', {pointerId: 12});
    advance(600);
    current(up ? 4 : 2);
    stop(button);
    const atRelease = counts();
    advance(1600);
    current(up ? 4 : 2);
    assert.deepEqual(counts(), atRelease);
    assert.equal(frames.size, 0);
  }
});

test('到界停止重复计数，按住每一步的反馈、价格和实时区一致', t => {
  const {get, inc, pointer, current, counts, advance, frames} = openLab(t);
  pointer(inc, 'pointerdown');
  advance(400);
  current(3);
  advance(200);
  current(4);
  advance(1600);
  current(8);
  assert.ok(inc.disabled);
  const atBound = counts();
  assert.deepEqual(atBound, [6, 0, 6, 0, 0, 0]);
  advance(1500);
  pointer(inc, 'pointerup');
  assert.deepEqual(counts(), atBound);
  assert.equal(frames.size, 0);
  get('stock-inc').click();
  advance(800);
  current(8);
});

test('保留 400ms 延迟、三段加速阈值和后台长帧上限', () => {
  // 默认库存会先耗尽，直接测逻辑时钟覆盖最后一段。
  const logic = script[1].split('// === LOGIC END ===')[0];
  const clock = runInNewContext(logic + '\n({state, holdStart, stepFrame, holdIntervalFor})');
  assert.deepEqual([0, 1199, 1200, 2999, 3000].map(clock.holdIntervalFor), [160, 160, 90, 90, 45]);
  clock.holdStart(1);
  assert.equal(clock.stepFrame(5000).fired, 0);
  assert.equal(clock.state.hold.heldMs, 100);
  for (let i = 0; i < 3; i++) assert.equal(clock.stepFrame(100).fired, 0);
  assert.equal(clock.state.hold.acc, 0);
  assert.equal(clock.stepFrame(100).fired, 0);
  assert.equal(clock.stepFrame(60).fired, 1);
  clock.state.hold.heldMs = 3000;
  assert.equal(clock.stepFrame(90).fired, 2);
});

test('触摸的零次计数 click 不重复步进，非主指针和右键不启动长按', t => {
  const {inc, pointer, current, advance} = openLab(t);
  pointer(inc, 'pointerdown', {button: 2});
  pointer(inc, 'pointerdown', {isPrimary: false});
  advance(800);
  for (const type of ['pointerdown', 'pointerup', 'click']) pointer(inc, type, {pointerType: 'touch', detail: 0});
  current(3);
  inc.click();
  current(4);
});

test('系统减动效下按住只走一步，页内开关可中止进行中的连发', t => {
  for (const mode of ['reduce', 'no-preference']) {
    const {get, pointer, inc, advance, current, frames} = openLab(t, mode);
    pointer(inc, 'pointerdown');
    if (mode === 'no-preference') get('reduced-toggle').click();
    advance(2000);
    current(3);
    assert.equal(frames.size, 0);
    pointer(inc, 'pointerup');
  }
});

test('库存收紧、售罄和补货时没有倒置区间或虚假总价，上限来源可切换', t => {
  const {get, key, field, inc, dec, current, stats} = openLab(t);
  key('End');
  for (let n = 7; n >= 1; n--) {
    get('stock-dec').click();
    current(n);
    assert.equal(field.getAttribute('aria-valuemax'), String(n));
    assert.match(get('range-note').textContent, /库存/);
  }
  get('stock-dec').click();
  assert.ok(field.disabled && inc.disabled && dec.disabled);
  assert.match(get('range-note').textContent, /无可售区间/);
  assert.doesNotMatch(get('range-note').textContent, /1–0/);
  assert.equal(field.getAttribute('role'), null);
  for (const name of ['min', 'max', 'now', 'text']) assert.ok(!field.hasAttribute('aria-value' + name));
  assert.equal(get('total').textContent, '—');
  assert.deepEqual(stats().slice(0, 3), ['—', '0', '—']);
  assert.equal(get('live').textContent, get('feedback').textContent);
  assert.doesNotMatch(get('live').textContent + get('total-note').textContent, /¥/);
  get('stock-inc').click();
  current(1);
  assert.equal(field.getAttribute('role'), 'spinbutton');
  assert.ok(!field.disabled && inc.disabled && dec.disabled);
  for (let i = 1; i <= 24; i++) get('stock-inc').click();
  key('End');
  current(20);
  assert.equal(field.getAttribute('aria-valuemax'), '20');
  assert.match(get('range-note').textContent, /硬上限/);
});
