import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

function demo(t, id, setup) {
  const folder = id.endsWith('-lab') ? 'curated' : 'components';
  const html = readFileSync(new URL(`../demos/${folder}/${id}/index.html`, import.meta.url), 'utf8');
  const [script, code] = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script, ''));
  document.close();
  setup?.(window);
  window.eval(code);
  const get = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const key = (key, target = document.activeElement) =>
    target.dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  return {window, document, get, all, key};
}

test('面包屑先呈现路径，折叠临界、意图与菜单焦点随操作同步', t => {
  const {document, get, all, key} = demo(t, 'breadcrumb-lab');
  assert.equal(get('main button,main a'), get('.crumb-link'));
  get('#preset-shallow').click();
  assert.equal(get('.ellipsis-btn'), null);
  get('#tail-1').click();
  assert.equal(all('.menu-item').length, 2);
  get('#tail-2').click();
  assert.equal(get('.ellipsis-btn'), null);
  get('#preset-deep').click();
  get('#tail-1').click();
  const toggle = get('.ellipsis-btn');
  const items = all('.menu-item');
  assert.equal(items.length, 6);
  assert.ok(items.every(item => item.tabIndex === -1));
  toggle.focus();
  key('ArrowUp');
  assert.equal(document.activeElement, items.at(-1));
  key('ArrowDown');
  assert.equal(document.activeElement, items[0]);
  key('End');
  assert.equal(document.activeElement, items.at(-1));
  key('Home');
  key('ArrowDown');
  assert.equal(document.activeElement, items[1]);
  key('Escape');
  assert.equal(document.activeElement, toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  toggle.click();
  assert.equal(key('Tab'), true);
  assert.ok(get('#crumb-menu').hidden);
  toggle.click();
  items[1].click();
  assert.equal(document.activeElement, toggle);
  assert.match(get('#intent-line').textContent, /气象观测/);
  assert.equal(get('#live').textContent, get('#feedback').textContent);
  get('.current').click();
  assert.match(get('#feedback').textContent, /不可点/);
  assert.match(get('[aria-current="page"]').textContent, /11 月/);
  get('#tail-3').click();
  assert.match(get('#intent-line').textContent, /气象观测/);
  get('#reset-button').click();
  assert.equal(get('#stat-counts').textContent, '0 / 0 / 0');
});

test('手册中的跳转只记录实际经过的章节，键盘、再次跳转和原生输入能接管', t => {
  const frames = new Map();
  let id = 0;
  const {window, get, all, key} = demo(t, 'anchor-nav-lab', w => {
    w.requestAnimationFrame = callback => { frames.set(++id, callback); return id; };
    w.cancelAnimationFrame = token => frames.delete(token);
  });
  const reader = get('#scroller');
  const nav = all('.navitem');
  const jump = i => nav[i].click();
  function check(y, section, percent) {
    assert.equal(frames.size, 0);
    assert.equal(reader.scrollTop, y);
    assert.equal(get('.navitem[aria-current]'), nav[section]);
    assert.equal(get('#progressbar').getAttribute('aria-valuenow'), String(percent));
  }
  assert.equal(get('#scroller, #pos-slider'), reader);
  jump(5);
  assert.equal(frames.size, 1);
  assert.equal(nav[5].querySelector('.done').hidden, true);
  key('Home', reader);
  check(0, 0, 0);
  jump(3);
  const [[token, advance]] = frames;
  frames.delete(token);
  advance(window.performance.now() + 40);
  assert.ok(reader.scrollTop > 0 && reader.scrollTop < 1380);
  key('End', reader);
  check(2470, 5, 94);
  jump(0);
  jump(2);
  check(990, 2, 38);
  for (const type of ['wheel', 'touchstart', 'pointerdown']) {
    jump(4);
    reader.dispatchEvent(new window.Event(type));
    check(990, 2, 38);
  }
  jump(4);
  get('#mode-manual').click();
  check(990, 2, 38);
  jump(1);
  check(430, 1, 16);
  get('#next-sec').click();
  check(990, 2, 38);
  const slider = get('#pos-slider');
  slider.value = '2640';
  slider.dispatchEvent(new window.Event('input'));
  check(2640, 5, 100);
  get('#reset-read').click();
  check(0, 0, 0);
  assert.equal(all('.done:not([hidden])').length, 1);
});

test('图标坞固定外层按钮，跨行移焦只放大同一行的图形', t => {
  const {get, all, key, document} = demo(t, 'dock-magnifier');
  const buttons = all('#dock button');
  assert.equal(buttons.length, 8);
  buttons.forEach((b, i) => {
    const y = Math.floor(i / 4) * 80;
    Object.defineProperty(b, 'offsetTop', {value: y});
    b.getBoundingClientRect = () => ({left: (i % 4) * 54, top: y, y, width: 44, height: 44});
  });
  buttons[0].focus();
  key('ArrowLeft');
  assert.equal(document.activeElement, buttons.at(-1));
  key('Home');
  key('ArrowDown');
  assert.equal(document.activeElement, buttons[4]);
  assert.match(buttons[4].querySelector('.tile').style.transform, /scale\(1\.55/);
  assert.match(buttons[0].querySelector('.tile').style.transform, /scale\(1\.0/);
  assert.ok(buttons.every(b => !b.style.transform));
  buttons[4].click();
  assert.match(get('#status').textContent, /已打开「音乐」/);
  key('End');
  key('ArrowRight');
  assert.equal(document.activeElement, buttons[0]);
});

test('九槽放大坞换行后仍只有一个漫游入口，曲线、半径和上限只影响同排', t => {
  const {get, all, key, document} = demo(t, 'dock-magnify-lab');
  const buttons = all('.dock-icon');
  all('.slot').forEach((slot, i) => {
    Object.defineProperties(slot, {
      offsetLeft: {value: (i % 5) * 48}, offsetTop: {value: i < 5 ? 0 : 120},
      offsetWidth: {value: 44}, offsetHeight: {value: 44}
    });
  });
  buttons[0].focus();
  key('ArrowLeft');
  assert.equal(document.activeElement, buttons[8]);
  key('ArrowRight');
  key('ArrowDown');
  assert.equal(document.activeElement, buttons[5]);
  assert.deepEqual(all('.dock-icon[tabindex="0"]'), [buttons[5]]);
  for (const curve of all('#curveGroup button')) {
    curve.click();
    for (const max of all('#maxGroup button')) {
      max.click();
      let last = 1;
      for (const radius of all('#radiusGroup button')) {
        radius.click();
        buttons[5].focus();
        const scales = all('.scale-row .val').map(el => Number(el.textContent.slice(1)));
        assert.deepEqual(scales.slice(0, 5), [1, 1, 1, 1, 1]);
        assert.equal(scales[5], Number(max.dataset.value));
        assert.ok(scales[6] > last && scales[6] < scales[5]);
        last = scales[6];
      }
    }
  }
  buttons[5].click();
  assert.match(get('#liveRegion').textContent, /潮汐表.*不跳转/);
  assert.ok(buttons.every(b => !b.style.transform));
  get('#resetCountersBtn').click();
  assert.ok(all('#counters strong').every(el => el.textContent === '0'));
});

test('系统切换到减少动效会停止手册的在途跳转，随后选章直接落位', t => {
  let change;
  const media = {
    matches: false,
    addEventListener(type, callback) {
      assert.equal(type, 'change');
      change = callback;
    }
  };
  let pending = null;
  const {all, get} = demo(t, 'anchor-nav-lab', window => {
    window.matchMedia = () => media;
    window.requestAnimationFrame = callback => { pending = callback; return 1; };
    window.cancelAnimationFrame = () => { pending = null; };
  });
  const nav = all('.navitem');
  nav[5].click();
  assert.equal(typeof pending, 'function');
  media.matches = true;
  change();
  assert.equal(pending, null);
  assert.equal(get('#scroller').scrollTop, 0);
  nav[4].click();
  assert.equal(pending, null);
  assert.equal(get('#scroller').scrollTop, 2000);
  assert.equal(get('#progress-text').textContent, '76%');
  assert.equal(nav[5].querySelector('.done').hidden, true);
});
