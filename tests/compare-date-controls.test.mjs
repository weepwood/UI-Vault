import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function openDemo(t, path, setup, theme = 'light') {
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const [script, body] = html.match(/<script>([\s\S]*?)<\/script>/);
  // Happy DOM 不解析 light-dark()，只展开此页的双色字面量。
  document.write(html.replace(script, '').replace(/light-dark\((#[\da-f]+),(#[\da-f]+)\)/gi, theme === 'light' ? '$1' : '$2'));
  document.close();
  const get = selector => document.querySelector(selector);
  const text = selector => get(selector).textContent;
  const key = (el, value, options = {}) => el.dispatchEvent(new window.KeyboardEvent('keydown', {
    key: value, bubbles: true, cancelable: true, ...options
  }));
  setup?.(window, get);
  window.eval(body);
  return {window, document, get, text, key};
}

test('compare-slider-lab 一次只排一帧，收敛后停帧，换景和重算像素保留分割位置', t => {
  let width = 272, resize, motion, nextId = 0;
  const frames = new Map();
  const {get, text, key} = openDemo(t, 'curated/compare-slider-lab', (window, find) => {
    Object.defineProperty(find('#compareStage'), 'clientWidth', {get: () => width});
    window.ResizeObserver = class {
      constructor(callback) { resize = callback; }
      observe(target) { assert.equal(target, find('#compareStage')); }
    };
    window.matchMedia = () => ({matches: false, addEventListener: (_, listener) => { motion = listener; }});
    window.requestAnimationFrame = callback => {
      frames.set(++nextId, callback);
      return nextId;
    };
    window.cancelAnimationFrame = id => frames.delete(id);
  });
  function settle(percent, pixels) {
    for (let i = 0; i < 24 && frames.size; i++) {
      assert.equal(frames.size, 1);
      const [[id, frame]] = frames;
      frames.delete(id);
      frame();
    }
    assert.equal(frames.size, 0);
    assert.equal(get('#compareHandle').getAttribute('aria-valuenow'), String(percent));
    assert.equal(text('#statPos'), percent + '%');
    assert.equal(text('#statPx'), pixels + 'px');
  }
  const handle = get('#compareHandle');
  assert.equal(frames.size, 0);
  settle(50, 136);
  get('[data-pos="0.25"]').click();
  get('#pairNight').click();
  settle(25, 68);
  assert.equal(text('#tagLeft'), '夜');
  assert.match(get('#layerTop').style.clipPath, /75%/);
  key(handle, 'ArrowRight', {shiftKey: true});
  key(handle, 'ArrowLeft');
  settle(34, 92);
  width = 600;
  resize();
  settle(34, 204);
  key(handle, 'End');
  assert.equal(frames.size, 1);
  motion({matches: true});
  assert.equal(frames.size, 0);
  settle(100, 600);
  assert.equal(handle.style.left, '556px');
  key(handle, 'Home');
  assert.equal(frames.size, 0);
  settle(0, 0);
  assert.equal(handle.style.left, '0px');
  assert.equal(get('#tagLeft').style.opacity, '0');
});

test('date-input-lab 就地说明四种错误，保留原文和上次成功日期，改范围不提交', t => {
  const {window, document, get, text, key} = openDemo(t, 'curated/date-input-lab');
  const input = get('#date-input');
  const enter = raw => {
    input.focus();
    input.value = raw;
    input.dispatchEvent(new window.InputEvent('input'));
    assert.equal(text('#date-input-error'), '');
    key(input, 'Enter');
    assert.equal(document.activeElement, input);
  };
  assert.equal(input.getAttribute('aria-describedby'), 'date-input-error entry-status fmt-help');
  assert.equal(get('#feedback').previousElementSibling, input.parentElement);
  assert.ok(get('#feedback').contains(get('#date-input-error')));
  enter('2024年2月29日');
  for (const [raw, reason] of [
    ['2026-02-29', /该月只有 28 天/], ['2026/13/01', /1–12/],
    ['12/07/2026', /年份/], ['20261208', /范围/]
  ]) {
    enter(raw);
    assert.equal(input.value, raw);
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.match(text('#date-input-error'), reason);
    assert.match(text('#live'), reason);
    assert.match(text('#entry-status'), /已录入 2024-02-29 · 星期四/);
    assert.equal(get('#history').children.length, 2);
  }
  get('[value="any"]').click();
  assert.match(text('#entry-status'), /2026-12-08 可录入.*已录入 2024-02-29/);
  assert.equal(text('#date-input-error'), '');
  assert.equal(input.value, '20261208');
  assert.equal(text('#big-iso'), '2024-02-29');
  assert.match(text('#reject-line'), /bad-format 1 .*bad-month 1 .*bad-day 1 .*out-of-range 1/);
  get('#commit-btn').click();
  assert.equal(text('#big-iso'), '2026-12-08');
  assert.equal(get('#history').children.length, 3);
});

test('date-input-lab 样例可直接录入，两端清空可区分，边界错误不覆盖录入错误', t => {
  const {window, document, get, text} = openDemo(t, 'curated/date-input-lab');
  const samples = [...document.querySelectorAll('#chips button')];
  assert.equal(samples.length, 9);
  for (const sample of samples) {
    const css = window.getComputedStyle(sample);
    assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44);
  }
  samples.find(b => b.textContent === '2026-02-29').click();
  get('#range-start').value = '2026-12-09';
  get('#set-start').click();
  get('#range-end').value = '2026-12-01';
  get('#set-end').click();
  assert.match(text('#range-end-error'), /晚于/);
  assert.match(text('#range-status'), /2026-12-09 ～ 不限/);
  assert.match(text('#date-input-error'), /28 天/);
  assert.equal(get('#clear-start').getAttribute('aria-label'), '清空起始日期');
  assert.equal(get('#clear-end').getAttribute('aria-label'), '清空结束日期');
  get('#clear-end').click();
  assert.equal(text('#range-end-error'), '');
  assert.match(text('#date-input-error'), /28 天/);
  get('#reset-all').click();
  assert.equal(document.querySelector('[aria-invalid=true], [data-valid]'), null);
  assert.match(text('#entry-status'), /预置日期 2026-12-01/);
});

for (const theme of ['light', 'dark']) {
  test('date-range-picker 预设紧邻读数，范围底带、文字及禁用占位格 · ' + theme, t => {
    const {window, document, get, text} = openDemo(t, 'components/date-range-picker', undefined, theme);
    assert.equal(get('.presets').nextElementSibling, get('#readout'));
    assert.equal(get('#readout').nextElementSibling, get('#months'));
    get('[data-preset=next7]').click();
    assert.match(text('#readout'), /7 天.*含起止日/);
    const count = selector => document.querySelectorAll(selector).length;
    assert.equal(count('.day[aria-selected=true]'), 7);
    assert.equal(count('.day[tabindex="0"]'), 1);
    assert.equal(count('.day.inrange'), 5);
    assert.equal(count('.day.endpoint'), 2);
    assert.ok(count('.other:disabled') > 0);
    assert.equal(count('.other:not(:disabled),.other.inrange,.other.endpoint,.other[aria-selected=true]'), 0);
    const band = window.getComputedStyle(get('.day.inrange'));
    const surface = window.getComputedStyle(get('.panel')).backgroundColor;
    for (const fill of [band.backgroundColor, band.getPropertyValue('--hover-fill'), band.getPropertyValue('--press-fill')]) {
      assert.ok(contrastRatio(fill, surface) >= 3, fill);
      assert.ok(contrastRatio(band.color, fill) >= 4.5, fill);
    }
    get('[data-preset=clear]').click();
    assert.equal(count('.inrange,.endpoint'), 0);
  });
}
