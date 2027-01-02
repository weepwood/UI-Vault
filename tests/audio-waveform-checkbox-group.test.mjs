import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Window} from 'happy-dom';

function openLab(t, id, reduced = false) {
  const html = readFileSync(new URL('../demos/curated/' + id + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 320, height: 700,
    settings: {device: {prefersReducedMotion: reduced ? 'reduce' : 'no-preference'}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  const get = id => document.getElementById(id);
  const key = (element, key, options) => element.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options})
  );
  return {window, document, get, key, script: script[1]};
}

function waveform(t, reduced = true) {
  const {window, get, key, script} = openLab(t, 'audio-waveform-lab', reduced);
  let paints = 0;
  get('waveCanvas').getContext = () => ({
    clearRect() { paints++; }, setTransform() {}, fillRect() {}, beginPath() {},
    moveTo() {}, lineTo() {}, closePath() {}, fill() {}
  });
  const frames = new Map();
  let id = 0;
  window.requestAnimationFrame = fn => {
    frames.set(++id, fn);
    return id;
  };
  window.cancelAnimationFrame = id => frames.delete(id);
  const tick = stamp => {
    assert.equal(frames.size, 1);
    const [frame] = frames.values();
    frames.clear();
    frame(stamp);
  };
  const state = window.eval(script + '\nstate');
  get('synthToggle').click();
  const press = (k, options) => key(get('waveWrap'), k, options);
  const position = () => Number(get('waveWrap').getAttribute('aria-valuenow'));
  function setSpeed(value) {
    get('speedSelect').value = String(value);
    get('speedSelect').dispatchEvent(new window.Event('change'));
  }
  return {get, state, tick, press, position, frames, setSpeed, paints: () => paints};
}

test('减动效下逐帧推进，跨过 250ms 刷新一次，保留绘制余量，暂停后续播不多算间隔', t => {
  const {get, state, tick, press, position, frames, paints} = waveform(t);
  get('playSelectionBtn').click();
  const initial = paints();
  for (let time = 0; time <= 240; time += 16) tick(time);
  assert.equal(paints(), initial);
  assert.equal(position(), 18);
  tick(256);
  assert.equal(position(), 18.3);
  for (let time = 272; time < 1000; time += 16) tick(time);
  tick(1000);
  assert.equal(paints() - initial, 4);
  assert.equal(position(), 19);
  assert.equal(get('roPlayhead').textContent, '0:19.0');
  tick(1110);
  press(' ');
  assert.equal(frames.size, 0);
  assert.equal(position(), 19.1);
  press(' ');
  tick(9000);
  tick(9250);
  assert.ok(Math.abs(state.playhead - 19.36) < 1e-8);
  assert.equal(position(), 19.4);
  get('stopBtn').click();
  assert.equal(position(), 18);
  assert.equal(frames.size, 0);
});

for (const reduced of [true, false]) {
  test('半秒选区跨多次循环保留余量，倍速与到尾停止 · ' + (reduced ? '减动效' : '常规'), t => {
    const {state, get, press, tick, frames, position, setSpeed} = waveform(t, reduced);
    press('Escape');
    press('Home');
    press('ArrowRight', {shiftKey: true});
    press(' ');
    for (let ms = 0; ms <= 1100; ms += 20) tick(ms);
    assert.equal(get('roLoops').textContent, '2 次');
    assert.equal(position(), reduced ? 0 : 0.1);
    setSpeed(2);
    tick(1875);
    assert.equal(state.loops, 5);
    assert.ok(Math.abs(state.playhead - 0.15) < 1e-8);
    assert.equal(get('live').textContent, '选区已循环 5 次');
    press('l');
    tick(2050);
    assert.equal(frames.size, 0);
    assert.equal(get('live').textContent, '选区播放结束');
    assert.equal(position(), 0.5);
    get('stopBtn').click();
    assert.equal(get('roLoops').textContent, '0 次');
    assert.equal(position(), 0);
  });
}

test('最短选区 2× 播放遇到长帧，逐圈计数且不把手动跳到末尾算作播放时长', t => {
  const {press, tick, setSpeed, state, get} = waveform(t);
  press('Escape');
  press('ArrowRight', {shiftKey: true, altKey: true});
  setSpeed(2);
  press(' ');
  tick(0);
  tick(1030);
  assert.equal(get('roLoops').textContent, '10 次');
  assert.ok(Math.abs(state.playhead - 18.06) < 1e-8);
  press('End');
  tick(1050);
  assert.equal(state.loops, 11);
  assert.ok(Math.abs(state.playhead - 18.04) < 1e-8);
});

test('无选区时按全长回绕，关循环后停在 48 秒，末次刷新不等下一次重绘', t => {
  const {press, get, tick, frames, position} = waveform(t);
  press('Escape');
  press('End');
  press('ArrowLeft');
  press(' ');
  tick(0);
  tick(750);
  assert.equal(get('roLoops').textContent, '1 次');
  assert.equal(position(), 0.3);
  press('l');
  press('End');
  tick(770);
  assert.equal(frames.size, 0);
  assert.equal(get('live').textContent, '播放结束');
  assert.equal(position(), 48);
});

function subscriptions(t) {
  const {window, document, get, key, script} = openLab(t, 'checkbox-group-lab');
  window.eval(script);
  const box = id => document.querySelector('[data-id="' + id + '"]');
  const check = (id, value) => assert.equal(box(id).getAttribute('aria-checked'), value, id);
  function verify(total, all, counts) {
    assert.equal(get('stat-total').textContent, total);
    assert.equal(get('stat-counts').textContent, counts);
    check('all', all);
    for (const id of ['soil', 'satellite']) {
      check(id, 'false');
      assert.equal(box(id).tabIndex, -1);
      assert.equal(box(id).getAttribute('aria-disabled'), 'true');
    }
  }
  function space(id) {
    box(id).focus();
    key(box(id), ' ');
    assert.equal(document.activeElement, box(id));
  }
  return {box, get, key, check, verify, space};
}

test('复选组先呈现订阅，默认分母排除禁用项，禁用拦截不改变可用项或批量次数', t => {
  const {box, get, check, verify, space} = subscriptions(t);
  const stage = get('stage');
  assert.ok(stage.compareDocumentPosition(get('denominator-toggle')) & stage.DOCUMENT_POSITION_FOLLOWING);
  verify('5 / 11', 'mixed', '0 / 0 / 0');
  space('weather');
  check('weather', 'true');
  verify('7 / 11', 'mixed', '2 / 1 / 0');
  box('soil').click();
  assert.match(get('feedback').textContent, /传感器维护中/);
  verify('7 / 11', 'mixed', '2 / 1 / 1');
  space('weather');
  check('weather', 'false');
  verify('3 / 11', 'mixed', '6 / 2 / 1');
  box('all').click();
  verify('11 / 11', 'true', '14 / 3 / 1');
  box('all').click();
  verify('0 / 11', 'false', '25 / 4 / 1');
});

test('分母对照只改变展示，11 / 13 可用空格一键全清，随后可再全选', t => {
  const {box, get, key, verify, space} = subscriptions(t);
  space('all');
  get('denominator-toggle').click();
  verify('11 / 13', 'mixed', '6 / 1 / 0');
  key(box('all'), 'Enter');
  verify('11 / 13', 'mixed', '6 / 1 / 0');
  space('all');
  verify('0 / 13', 'false', '17 / 2 / 0');
  assert.match(get('feedback').textContent, /全清.*11 项变更.*2 项不可选/);
  box('all').click();
  verify('11 / 13', 'mixed', '28 / 3 / 0');
  assert.match(get('feedback').textContent, /可用项已全选.*11 项变更/);
  get('reset-button').click();
  verify('5 / 13', 'mixed', '0 / 0 / 0');
  get('denominator-toggle').click();
  verify('5 / 11', 'mixed', '0 / 0 / 0');
});

test('对照模式中各组独立全清和补选，单项切换会重新派生下一次操作', t => {
  const {box, get, check, verify, space} = subscriptions(t);
  get('denominator-toggle').click();
  box('all').click();
  space('weather');
  verify('7 / 13', 'mixed', '10 / 2 / 0');
  check('weather', 'false');
  check('astro', 'mixed');
  check('station', 'true');
  space('rain');
  space('weather');
  check('weather', 'mixed');
  verify('11 / 13', 'mixed', '14 / 3 / 0');
  assert.match(get('feedback').textContent, /3 项变更/);
  box('astro').click();
  check('astro', 'false');
  verify('8 / 13', 'mixed', '17 / 4 / 0');
  box('satellite').click();
  assert.match(get('feedback').textContent, /数据源尚未接入/);
  verify('8 / 13', 'mixed', '17 / 4 / 1');
});
