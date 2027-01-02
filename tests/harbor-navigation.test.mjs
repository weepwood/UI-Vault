import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

function openLab(t, name, reduced = false) {
  const window = new Window({width:320, height:740});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/curated/' + name + '/index.html', import.meta.url), 'utf8');
  const [tag, script] = html.match(/<script>([\s\S]*?)<\/script>/);
  document.write(html.replace(tag, ''));
  document.close();
  const get = id => document.getElementById(id);
  const text = id => get(id).textContent;
  const key = key => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles:true}));
  const media = new window.EventTarget();
  media.matches = reduced;
  window.matchMedia = () => media;
  let resize;
  window.ResizeObserver = class {
    constructor(callback) { resize = callback; }
    observe() {}
  };
  const frames = new Map();
  let id = 0;
  window.requestAnimationFrame = cb => { frames.set(++id, cb); return id; };
  window.cancelAnimationFrame = key => frames.delete(key);
  function tick(ms) {
    assert.equal(frames.size, 1);
    const [cb] = frames.values();
    frames.clear();
    cb(ms);
  }
  // 字区覆盖与真实点击用浏览器检查。这里验证测量值、逻辑坐标及反馈之间的关系。
  const canvas = document.querySelector('canvas');
  const drawn = new Map();
  const ctx = {
    beginPath() {}, moveTo() {}, arcTo() {}, arc() {}, closePath() {}, fill() {}, fillRect() {},
    stroke() {}, clearRect() {}, lineTo() {}, quadraticCurveTo() {}, strokeText() {},
    createLinearGradient() { return {addColorStop() {}}; },
    setTransform(scale) { this.scale = scale; },
    fillText(text) { drawn.set(text, parseFloat(this.font.split(' ')[1]) * this.scale * 264 / canvas.width); }
  };
  canvas.getContext = () => ctx;
  canvas.getBoundingClientRect = () => ({left:28, top:60, width:264, height:252});
  if (get('gooeyNav')) {
    get('stageArea').getBoundingClientRect = () => ({width:268,height:134});
    get('gooeyNav').getBoundingClientRect = () => ({left:34,width:252,height:52});
    const box = window.HTMLButtonElement.prototype.getBoundingClientRect;
    window.HTMLButtonElement.prototype.getBoundingClientRect = function() {
      const i = [...get('gooeyNav').children].indexOf(this);
      if (i < 0) return box.call(this);
      return {left:[34,82,138,186,242][i],width:[44,52,44,52,44][i],height:52};
    };
  }
  const model = window.eval(script + '\n({get state(){return state}, point:typeof stagePoint==="function" ? stagePoint : null})');
  function reduce() {
    media.matches = true;
    const e = new window.Event('change');
    e.matches = true;
    media.dispatchEvent(e);
  }
  return {get, text, key, tick, frames, reduce, model, drawn, resize};
}

test('粘性导航从实际按钮投影，同项不重启，静态选择立即播报落定', t => {
  const {get, text, key, frames, model} = openLab(t, 'gooey-nav-lab', true);
  const nav = get('gooeyNav');
  const {state} = model;
  nav.children[0].focus();
  key('ArrowRight');
  const target = state.targets[1];
  assert.ok(Math.abs((target.center - 87) * 252 / 546 - 74) < 1e-6);
  assert.ok(Math.abs(target.width * 252 / 546 - 52) < 1e-6);
  assert.equal(state.head.center, target.center);
  assert.equal(state.tail.width, target.width);
  nav.children[3].click();
  nav.children[3].click();
  assert.equal(nav.querySelectorAll('[aria-current=true]').length, 1);
  assert.equal(nav.querySelector('[aria-current=true]').textContent, '雾港观测站');
  assert.equal(text('countSettle'), '2');
  assert.equal(text('countSame'), '1');
  assert.equal(text('countSimSteps'), '0');
  key('End');
  assert.match(text('liveRegion'), /已落定.*关于/);
  assert.equal(frames.size, 0);
  get('resetBtn').click();
  assert.equal(state.head.center, state.targets[0].center);
});

test('粘性导航改向与重测保留头尾速度，运动中切入减少动效只落定一次', t => {
  const {get, text, tick, reduce, model, resize, frames} = openLab(t, 'gooey-nav-lab');
  const nav = get('gooeyNav');
  nav.children[4].click();
  tick(0);
  tick(100);
  const {state} = model;
  const head = {...state.head};
  assert.ok(head.vCenter > 0 && state.journeyPeak > 0);
  nav.children[1].click();
  resize();
  assert.deepEqual({...state.head}, head);
  assert.ok(nav.hasAttribute('data-moving'));
  assert.equal(text('countRetarget'), '1');
  reduce();
  assert.match(text('liveRegion'), /已落定.*夜航时刻表/);
  assert.equal(text('readBridge'), '0%');
  assert.equal(text('readSpeed'), '0 px/s');
  assert.ok(!nav.hasAttribute('data-moving'));
  assert.equal(text('countSettle'), '1');
  assert.equal(frames.size, 0);
});

test('无限菜单按 CSS 字号绘制，取景缩放与指针互逆，静止时无待绘制帧', t => {
  const {model, text, drawn, frames} = openLab(t, 'infinite-menu-lab');
  assert.equal(text('centerName'), '石滩浴场');
  assert.equal(drawn.get('石滩浴场'), 16);
  assert.equal(drawn.get('#09'), 12);
  assert.deepEqual({...model.point({clientX:160,clientY:186})}, {x:360,y:216});
  assert.deepEqual({...model.point({clientX:245,clientY:101})}, {x:460,y:116});
  assert.equal(frames.size, 0);
});

test('无限菜单暂停时暂存冲量，单步只推进 0.1 秒，恢复与重置反馈同步', t => {
  const {get, key, text, tick, frames, model} = openLab(t, 'infinite-menu-lab');
  get('menuStage').focus();
  key('ArrowRight');
  key(' ');
  tick(100);
  key('ArrowDown');
  const {state} = model;
  assert.equal(state.offset.x, 0);
  assert.equal(state.offset.y, 0);
  assert.equal(text('speedLabel'), '暂存速度');
  assert.equal(text('readPhase'), '已暂停');
  assert.match(text('liveRegion'), /已暂停.*暂存/);
  assert.doesNotMatch(text('liveRegion'), /滑行/);
  assert.equal(frames.size, 0);
  get('stepBtn').click();
  assert.equal(state.stepTotal, 12);
  assert.ok(state.offset.x > 0 && state.offset.y > 0);
  assert.ok(state.paused);
  assert.match(text('liveRegion'), /单步.*已暂停/);
  assert.ok(text('readCenter').startsWith(text('centerName')));
  assert.equal(frames.size, 0);
  get('pauseBtn').click();
  assert.equal(text('speedLabel'), '当前速度');
  assert.equal(text('readPhase'), '惯性滑行');
  assert.equal(frames.size, 1);
  get('resetBtn').click();
  assert.equal(text('centerName'), '石滩浴场');
  assert.equal(text('readSpeed'), '0 px/s');
  assert.equal(text('pauseBtn'), '暂停');
});

test('无限菜单减少动效清除暂存速度，暂停时仍可直接步进及跨周期回绕', t => {
  const {get, text, key, reduce, model, frames} = openLab(t, 'infinite-menu-lab');
  get('menuStage').focus();
  key(' ');
  key('ArrowLeft');
  reduce();
  assert.equal(text('countSuppressed'), '1');
  assert.equal(text('readSpeed'), '0 px/s');
  key('ArrowLeft');
  assert.equal(model.state.offset.x, -84);
  assert.equal(text('countWrapX'), '1');
  assert.equal(text('readPhase'), '已暂停');
  assert.match(text('liveRegion'), /直达.*保持暂停/);
  assert.equal(frames.size, 0);
});
