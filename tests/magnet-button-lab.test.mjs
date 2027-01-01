import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const html = readFileSync(new URL('../demos/curated/magnet-button-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function openLab(t, reduced = false) {
  const window = new Window();
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(/<script>[\s\S]*?<\/script>/, '').replace(/<style>[\s\S]*?<\/style>/, ''));
  document.close();
  const get = id => document.getElementById(id);
  const stage = get('magnetStage');
  const rect = {left: 20, top: 10, width: 600, height: 480};
  stage.getBoundingClientRect = () => rect;
  const ring = get('zoneRing');
  ring.getBoundingClientRect = () => {
    const width = parseFloat(ring.style.width), height = parseFloat(ring.style.height);
    return {left: rect.left + (rect.width - width) / 2, top: rect.top + (rect.height - height) / 2, width, height};
  };
  let resize;
  window.ResizeObserver = class {
    constructor(callback) { resize = callback; }
    observe(node) { assert.equal(node, stage); }
  };
  const media = new window.EventTarget();
  media.matches = reduced;
  window.matchMedia = () => media;
  const frames = new Map();
  let id = 0;
  window.requestAnimationFrame = callback => {
    frames.set(++id, callback);
    return id;
  };
  window.cancelAnimationFrame = key => frames.delete(key);
  const state = window.eval(script + '\nstate');
  const check = () => {
    for (const point of [state.pointer, state.target, state.offset].filter(Boolean)) {
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    }
    assert.doesNotMatch(document.querySelector('.stats').textContent, /NaN|Infinity/);
    assert.doesNotMatch(get('magnetWrap').style.transform, /NaN|Infinity/);
  };
  const tick = () => {
    assert.equal(frames.size, 1);
    const [callback] = frames.values();
    frames.clear();
    callback();
    check();
  };
  const settle = () => {
    for (let n = 0; n < 160 && frames.size; n++) tick();
    assert.equal(frames.size, 0);
    check();
  };
  const point = (x, y = 0, pointerType = 'mouse') => {
    const e = new window.Event('pointermove');
    Object.assign(e, {pointerType, clientX: rect.left + rect.width / 2 + x, clientY: rect.top + rect.height / 2 + y});
    stage.dispatchEvent(e);
    check();
  };
  const set = (name, value) => {
    get(name).value = String(value);
    get(name).dispatchEvent(new window.Event('input'));
  };
  const reduce = matches => media.dispatchEvent(Object.assign(new window.Event('change'), {matches}));
  const leave = () => stage.dispatchEvent(new window.Event('pointerleave'));
  return {get, stage, state, frames, tick, settle, point, set, reduce, leave, rect, resize};
}

test('中心右侧 75px 产生有限目标，实体逐帧逼近，非法输入与移出均能回位', t => {
  const {get, state, frames, point, tick, settle, leave} = openLab(t);
  assert.equal(frames.size, 0);
  point(75);
  assert.equal(state.target.x, 26.25);
  assert.equal(state.target.y, 0);
  tick();
  assert.equal(state.offset.x, 4.2);
  assert.match(get('magnetInner').style.transform, /-1\.05px/);
  settle();
  assert.equal(state.offset.x, 26.25);
  assert.equal(get('statOff').textContent, '26.3, 0');
  assert.equal(get('statMag').textContent, '26.3 px');
  point(75);
  assert.equal(frames.size, 0);
  for (const invalid of [NaN, Infinity, -Infinity]) {
    point(10, invalid);
    assert.equal(state.pointer, null);
    settle();
    assert.equal(state.offset.x, 0);
    point(75);
    settle();
    assert.equal(state.offset.x, 26.25);
  }
  leave();
  assert.equal(state.target.x, 0);
  settle();
  assert.equal(get('statOff').textContent, '0, 0');
});

for (const [radius, strength, ease, parallax] of [[150, 0.35, 0.16, 0.25], [90, 0.6, 0.3, 0.5], [220, 0.2, 0.08, 0]]) {
  test('圆内外各 1px、圆周、斜向上限与回位，半径 ' + radius, t => {
    const {get, state, point, tick, settle, set, leave} = openLab(t);
    set('zoneR', radius);
    set('strength', strength);
    set('ease', ease);
    set('parallax', parallax);
    assert.equal(get('zoneRing').style.width, radius * 2 + 'px');
    for (const d of [radius - 1, radius, radius + 1]) {
      point(d);
      const expected = d > radius ? 0 : Math.min(d * strength, radius * 0.45);
      assert.ok(Math.abs(state.target.x - expected) < 1e-9);
      settle();
      assert.equal(state.offset.x, state.target.x);
    }
    point(-radius * 0.6, radius * 0.8);
    tick();
    assert.equal(state.offset.y, state.target.y * ease);
    settle();
    assert.ok(state.offset.x < 0 && state.offset.y > 0);
    assert.ok(Math.abs(Math.hypot(state.offset.x, state.offset.y) - radius * Math.min(strength, 0.45)) < 1e-9);
    leave();
    settle();
    assert.equal(get('statMag').textContent, '0.0 px');
  });
}

test('圈隐藏后仍以绘制的圆心为准，滑杆变化立即重算静止指针', t => {
  const {get, state, stage, point, set, settle} = openLab(t);
  const rect = stage.getBoundingClientRect();
  stage.getBoundingClientRect = () => ({...rect, width: rect.width + 1 / 64});
  get('ringBtn').click();
  assert.equal(get('zoneRing').style.visibility, 'hidden');
  point(-150);
  settle();
  assert.equal(state.offset.x, -52.5);
  set('strength', 0.6);
  settle();
  assert.equal(state.offset.x, -67.5);
  set('zoneR', 140);
  settle();
  assert.equal(state.offset.x, 0);
});

test('手动与聚焦冻结不再调帧，解除最后一路后按新位置继续或归零', t => {
  const {get, state, stage, frames, point, tick, settle, leave} = openLab(t);
  point(80);
  tick();
  const snapshot = state.offset.x;
  get('pauseBtn').click();
  stage.focus();
  point(-40);
  get('pauseBtn').click();
  assert.equal(frames.size, 0);
  assert.equal(state.offset.x, snapshot);
  assert.equal(state.target.x, 28);
  stage.blur();
  settle();
  assert.equal(state.offset.x, -14);
  get('pauseBtn').click();
  leave();
  assert.equal(frames.size, 0);
  assert.equal(state.offset.x, -14);
  get('pauseBtn').click();
  settle();
  assert.equal(state.offset.x, 0);
});

test('窄舞台半径与滑杆、虚线、触发边界同步，扩宽后恢复所选值', t => {
  const {get, state, rect, resize, point, set, settle} = openLab(t);
  set('zoneR', 220);
  set('strength', 0.6);
  point(219);
  settle();
  assert.equal(state.offset.x, 99);
  for (const [width, limit] of [[358, 160], [288, 130], [600, 220]]) {
    rect.width = width;
    resize();
    assert.equal(get('zoneR').value, String(limit));
    assert.equal(get('zoneRing').style.height, limit * 2 + 'px');
    assert.ok(Math.hypot(state.offset.x, state.offset.y) <= limit * 0.45);
    point(0, limit - 1);
    settle();
    assert.ok(state.offset.y > 0);
    point(0, limit + 1);
    settle();
    assert.equal(state.offset.y, 0);
  }
});

test('初始及动态减少动效清空两个向量，触控不触发吸附，仍可点击计数', t => {
  const {get, state, point, frames, reduce, tick, settle} = openLab(t, true);
  point(75, -60);
  assert.equal(frames.size, 0);
  assert.equal(get('statTarget').textContent, '0, 0');
  reduce(false);
  tick();
  assert.ok(state.offset.y < 0);
  reduce(true);
  assert.equal(frames.size, 0);
  assert.equal(get('statOff').textContent, '0, 0');
  assert.equal(get('statMag').textContent, '0.0 px');
  get('magnetBtn').click();
  assert.equal(get('statClick').textContent, '1');
  reduce(false);
  point(0);
  settle();
  point(40, 25, 'touch');
  assert.equal(frames.size, 0);
  assert.equal(get('statTarget').textContent, '0, 0');
});
