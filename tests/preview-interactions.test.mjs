import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function demo(t, id, {width = 1440, coarse = false} = {}) {
  const dir = id.endsWith('-lab') ? 'curated' : 'components';
  const html = readFileSync(new URL(`../demos/${dir}/${id}/index.html`, import.meta.url), 'utf8');
  const [script, code] = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width, height: 900});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script, ''));
  document.close();
  const get = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const key = (key, shiftKey = false) => document.activeElement.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, shiftKey, bubbles: true, cancelable: true}));
  const match = window.matchMedia.bind(window);
  // Happy DOM 不能解析带逗号的媒体查询，分别计算两条条件。
  window.matchMedia = query => query.includes('pointer: coarse')
    ? match(coarse ? 'all' : query.split(',')[0]) : match(query);
  const timers = new Map();
  let serial = 0;
  window.setTimeout = (callback, delay) => {
    timers.set(++serial, {callback, delay});
    return serial;
  };
  window.clearTimeout = token => timers.delete(token);
  function fire(delay) {
    assert.equal(timers.size, 1);
    const [[token, task]] = timers;
    assert.equal(task.delay, delay);
    timers.delete(token);
    task.callback();
  }
  window.eval(code);
  return {window, document, get, all, key, timers, fire};
}

test('灯箱正反向循环，换图后 Esc 和关闭键都还焦最初的缩略图', t => {
  const {document, get, all, key} = demo(t, 'image-viewer-lightbox', {width: 320});
  const thumbs = all('.thumb');
  for (const i of [0, 4]) {
    thumbs[i].click();
    assert.ok(get('main').inert);
    assert.equal(document.activeElement.id, 'lbclose');
    get('#next').focus();
    assert.equal(key('Tab'), false);
    assert.equal(document.activeElement.id, 'zoomout');
    assert.equal(key('Tab', true), false);
    assert.equal(document.activeElement.id, 'next');
    key('=');
    assert.match(get('#inner').style.transform, /scale\(1\.3\)/);
    key('ArrowLeft');
    assert.equal(get('#lbcount').textContent, (i || 6) + ' / 6');
    assert.match(get('#inner').style.transform, /scale\(1\)/);
    if (i) get('#lbclose').click();
    else key('Escape');
    assert.equal(get('#lb').classList.contains('open'), false);
    assert.equal(get('main').inert, false);
    assert.equal(document.activeElement, thumbs[i]);
  }
});

test('链接预览在等待、换目标和离开卡片期间均可取消，读数与计时器同步', t => {
  const {window, document, get, all, key, timers, fire} = demo(t, 'link-preview-lab');
  const [first, second] = all('.pv-link');
  const card = get('#previewCard');
  const state = () => get('#statState').textContent;
  assert.equal(get('main a,main input'), first);
  first.focus();
  assert.equal(state(), '待打开');
  key('Escape');
  assert.equal(document.activeElement, first);
  assert.equal(state(), '关闭');
  assert.equal(timers.size, 0);
  assert.equal(get('#statOpens').textContent, '0');
  second.focus();
  first.focus();
  fire(250);
  assert.equal(get('#pvTitle').textContent, first.textContent);
  assert.equal(get('#pvTitle').tagName, 'H3');
  assert.equal(get('#statOpens').textContent, '1');
  first.blur();
  assert.equal(state(), '待关闭');
  card.dispatchEvent(new window.PointerEvent('pointerenter'));
  assert.equal(state(), '打开');
  assert.equal(timers.size, 0);
  card.dispatchEvent(new window.PointerEvent('pointerleave'));
  fire(300);
  assert.equal(card.getAttribute('aria-hidden'), 'true');
  first.focus();
  fire(250);
  second.focus();
  assert.equal(state(), '待打开');
  key('Escape');
  assert.equal(timers.size, 0);
  assert.equal(state(), '关闭');
  assert.equal(get('#statTarget').textContent, '—');
  assert.equal(get('#statSide').textContent, '—');
  assert.equal(document.activeElement, second);
});

test('卡宽设为 360px 时按实际卡宽和换行后高度定位，窗口变化时重新贴合链接', t => {
  const {window, document, get, all, fire} = demo(t, 'link-preview-lab', {width: 320});
  const card = get('#previewCard');
  const slider = get('#cardWidth');
  const links = all('.pv-link');
  // Happy DOM 没有排版引擎。给出两档实测量级的边框盒，实际 CSS 限宽由浏览器复核。
  let width = 320;
  Object.defineProperties(document.documentElement, {
    clientWidth: {get: () => width}, clientHeight: {value: 700}
  });
  Object.defineProperties(card, {
    offsetWidth: {get: () => width === 320 ? 304 : 360},
    offsetHeight: {get: () => width === 320 ? 150 : 120}
  });
  slider.value = '360';
  slider.dispatchEvent(new window.Event('input'));
  assert.equal(card.style.width, '360px');
  for (const [link, left] of [[links[0], 12], [links.at(-1), 211]]) {
    width = 320;
    link.getBoundingClientRect = () => ({left, width: 90, top: 155, bottom: 199});
    link.focus();
    fire(250);
    assert.equal(card.style.left, '8px');
    assert.equal(card.style.top, '209px');
    assert.equal(get('#statSide').textContent, '下方');
    width = 390;
    window.dispatchEvent(new window.Event('resize'));
    assert.equal(card.style.left, left === 12 ? '8px' : '22px');
    assert.equal(card.style.top, '25px');
    assert.equal(get('#statSide').textContent, '上方');
  }
});

test('桌面行激活不进入触屏模式，离开列表清除浮图、延迟场景和播报', t => {
  const {window, document, get, all, key, timers} = demo(t, 'hover-preview-list-lab');
  const rows = all('.project-row');
  const visible = () => get('#previewPanel').classList.contains('is-visible');
  rows[0].focus();
  key('ArrowDown');
  assert.equal(rows.indexOf(document.activeElement), 1);
  key('End');
  assert.equal(rows.indexOf(document.activeElement), rows.length - 1);
  key('Home');
  rows[0].click();
  assert.equal(get('#modeReadout').textContent, 'keyboard');
  assert.equal(get('[aria-expanded]'), null);
  assert.ok(visible());
  assert.match(get('#live').textContent, /当前项目.*雾港/);
  get('#reset').focus();
  assert.ok(!visible());
  assert.equal(get('#activeReadout').textContent, '-1');
  assert.equal(get('#live').textContent, '');
  const move = () => new window.PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse'});
  rows[0].dispatchEvent(move());
  rows[2].dispatchEvent(move());
  assert.equal(get('#displayedReadout').textContent, '0');
  assert.equal(timers.size, 1);
  get('#projectList').dispatchEvent(new window.PointerEvent('pointerleave'));
  assert.equal(timers.size, 0);
  assert.equal(get('#modeReadout').textContent, 'idle');
  assert.ok(!visible());
});

for (const [width, coarse] of [[768, true], [320, false]]) {
  test(`${width}px 项目索引先于调参，行内状态、图与展开播报一致`, t => {
    const {window, get, all} = demo(t, 'hover-preview-list-lab', {width, coarse});
    const rows = all('.project-row');
    assert.ok(get('main button,main input') === rows[0]);
    assert.ok(get('.stage.is-inline'));
    rows[0].focus();
    assert.equal(rows[0].getAttribute('aria-expanded'), 'false');
    for (const i of [0, 2]) {
      rows[i].dispatchEvent(new window.MouseEvent('click', {detail: 1}));
      assert.equal(get('.is-expanded button'), rows[i]);
      assert.equal(all('[aria-expanded=true]').length, 1);
      assert.ok(get('[aria-expanded=true]') === rows[i]);
      assert.equal(get('#previewPanel.is-visible'), null);
      assert.equal(get('#activeReadout').textContent, String(i));
      assert.equal(get('#displayedReadout').textContent, String(i));
      assert.match(get('#live').textContent, /已展开/);
      for (const selector of ['.index', '.project-desc', '.meta']) {
        const color = window.getComputedStyle(get('.is-active ' + selector)).color;
        const hex = color.startsWith('#') ? color : '#' + color.match(/\d+/g).map(n => Number(n).toString(16).padStart(2, '0')).join('');
        assert.ok(contrastRatio(hex, '#f6e2d7') >= 4.5, selector + ' ' + color);
      }
    }
    rows[2].click();
    assert.equal(get('.is-expanded'), null);
    assert.equal(get('#activeReadout').textContent, '-1');
    assert.match(get('#live').textContent, /已收起/);
  });
}
