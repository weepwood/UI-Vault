import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Window} from 'happy-dom';

function openDemo(t, path, setup) {
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const key = key => document.activeElement.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  setup(window);
  window.eval(script[1]);
  return {window, document, get, all, key};
}

function tabs(t) {
  t.mock.timers.enable({apis: ['Date', 'setTimeout'], now: 1000});
  const demo = openDemo(t, 'curated/tabs-lab', window => Object.assign(window, {Date, setTimeout, clearTimeout}));
  demo.get('#tab-overview').focus();
  return {...demo, tick: ms => t.mock.timers.tick(ms), live: demo.get('#live'), feedback: demo.get('#feedback')};
}

test('tabs-lab 连按不延长 600ms 窗口，每个窗口补报最后一项并跳过禁用标签', t => {
  const {get, all, key, tick, document, live, feedback} = tabs(t);
  const nodes = all('[role=tab],[role=tabpanel]');
  key('ArrowRight');
  assert.match(live.textContent, /气象/);
  tick(300);
  key('ArrowRight');
  tick(299);
  key('ArrowRight');
  assert.match(live.textContent, /气象/);
  assert.match(feedback.textContent, /历史档案/);
  assert.equal(document.activeElement.id, 'tab-archive');
  assert.deepEqual(all('[aria-selected=true]').map(e => e.id), ['tab-archive']);
  assert.deepEqual(all('[role=tabpanel]:not([hidden])').map(e => e.id), ['panel-archive']);
  tick(1);
  assert.equal(live.textContent, feedback.textContent);
  key('Home');
  get('#tab-maintenance').click();
  tick(600);
  assert.match(live.textContent, /尚未接入/);
  assert.equal(get('[aria-selected=true]').id, 'tab-overview');
  assert.ok(nodes.length === 10 && nodes.every(node => node.isConnected));
});

test('tabs-lab 手动移焦与确认分离，切模式、复位都立即覆盖待播提示', t => {
  const {get, all, key, tick, live, feedback, document} = tabs(t);
  const hint = get('#mode-hint');
  assert.equal(get('[role=tablist]').getAttribute('aria-describedby'), hint.id);
  key('ArrowRight');
  key('ArrowRight');
  get('#mode-manual').click();
  assert.match(live.textContent, /手动激活/);
  assert.match(hint.textContent, /空格或回车/);
  tick(650);
  assert.match(live.textContent, /手动激活/);
  get('#tab-astro').focus();
  key('ArrowRight');
  assert.equal(document.activeElement.id, 'tab-archive');
  assert.deepEqual(all('[role=tab][tabindex="0"]').map(e => e.id), ['tab-astro']);
  assert.match(feedback.textContent, /历史档案.*空格/);
  key('Enter');
  tick(600);
  assert.match(live.textContent, /已激活.*历史档案/);
  key('Home');
  get('#mode-auto').click();
  assert.match(live.textContent, /自动激活.*总览/);
  assert.match(hint.textContent, /直接切换/);
  tick(650);
  assert.match(live.textContent, /自动激活.*总览/);
  key('ArrowRight');
  key('End');
  get('.tab-scroll').scrollLeft = 238;
  get('#reset-button').click();
  assert.match(live.textContent, /恢复默认.*总览/);
  tick(1200);
  assert.equal(live.textContent, feedback.textContent);
  assert.equal(get('.tab-scroll').scrollLeft, 0);
  assert.equal(get('[aria-selected=true]').id, 'tab-overview');
});

test('tabs-lab 手动方向键移焦只滚动标签栏，完整露出两侧焦点框', t => {
  const {get, key} = tabs(t);
  const rail = get('.tab-scroll');
  rail.getBoundingClientRect = () => ({left: 17, right: 303});
  get('#tab-weather').getBoundingClientRect = () => ({left: 135, right: 231});
  get('#tab-astro').getBoundingClientRect = () => ({left: 231, right: 327});
  get('#tab-overview').getBoundingClientRect = () => ({left: 15, right: 111});
  get('#mode-manual').click();
  get('#tab-weather').focus();
  key('ArrowRight');
  assert.equal(rail.scrollLeft, 24);
  key('Home');
  assert.equal(rail.scrollLeft, 22);
  assert.equal(get('[aria-selected=true]').id, 'tab-overview');
});

function people(t) {
  const watched = new Set();
  let resize;
  const demo = openDemo(t, 'components/animated-tooltip-people', window => {
    window.ResizeObserver = class {
      constructor(callback) { resize = callback; }
      observe(node) { watched.add(node); }
    };
  });
  const {get, all} = demo;
  const stage = get('#stage'), tip = get('#tip'), buttons = all('.person');
  let width = 288;
  stage.getBoundingClientRect = () => ({left: 16});
  Object.defineProperty(stage, 'clientWidth', {get: () => width});
  Object.defineProperty(tip, 'offsetWidth', {value: 76});
  for (const [i, button] of buttons.entries()) {
    button.getBoundingClientRect = () => ({left: 16 + (width - 276) / 2 + 46 * i, width: 46});
  }
  function setWidth(value) {
    assert.ok(watched.has(stage));
    width = value;
    resize([{target: stage}]);
  }
  return {...demo, buttons, tip, setWidth};
}

test('头像装饰让出命中，点按与键盘都只关联当前岗位，Esc 后调整尺寸不重开', t => {
  const {get, all, key, window, document, tip, buttons, setWidth} = people(t);
  assert.equal(buttons.length, 6);
  for (const b of buttons) {
    const css = window.getComputedStyle(b);
    assert.equal(css.width, '46px');
    assert.ok(!parseFloat(css.marginLeft));
    assert.equal(window.getComputedStyle(b.querySelector('.portrait')).pointerEvents, 'none');
    b.click();
    assert.deepEqual(all('[aria-describedby=tip]').map(node => node.dataset.name), [b.dataset.name]);
    assert.equal(b.getAttribute('aria-label'), b.dataset.name);
    assert.equal(get('#tipName').textContent, b.dataset.name);
    assert.equal(get('#tipRole').textContent, b.dataset.role);
    assert.equal(get('#status').textContent, b.dataset.name + ' · ' + b.dataset.role);
  }
  buttons[0].focus();
  key('Escape');
  setWidth(410);
  assert.ok(tip.hidden && document.activeElement === buttons[0]);
  assert.equal(all('[aria-describedby]').length, 0);
  assert.match(get('#status').textContent, /点按/);
});

test('头像提示随舞台收放重算首尾限位，指针跟随中调整尺寸取消旧帧', t => {
  const {buttons, tip, setWidth, window, document} = people(t);
  const [first, last] = [buttons[0], buttons.at(-1)];
  first.focus();
  assert.match(tip.style.transform, /translateX\(0\.0px\) rotate\(0\.00deg\)/);
  setWidth(410);
  assert.match(tip.style.transform, /translateX\(52\.0px\)/);
  assert.ok(document.activeElement === first && first.getAttribute('aria-describedby') === 'tip');
  const cancel = t.mock.method(window, 'cancelAnimationFrame');
  last.dispatchEvent(new window.PointerEvent('pointerenter', {pointerType: 'mouse'}));
  setWidth(288);
  assert.equal(cancel.mock.calls.length, 1);
  assert.match(tip.style.transform, /translateX\(212\.0px\) rotate\(0\.00deg\)/);
  assert.equal(last.getAttribute('aria-describedby'), 'tip');
  setWidth(410);
  assert.match(tip.style.transform, /translateX\(282\.0px\)/);
});
