import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

function openDemo(t, name, reduced = true) {
  const section = name === 'alert-dialog-lab' ? 'curated' : 'components';
  const html = readFileSync(new URL('../demos/' + section + '/' + name + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 320, height: 700, settings: {
    device: {prefersReducedMotion: reduced ? 'reduce' : 'no-preference'},
    navigator: {maxTouchPoints: 1}
  }});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  t.mock.timers.enable({apis: ['Date', 'setTimeout'], now: 1000});
  window.setTimeout = setTimeout;
  window.clearTimeout = clearTimeout;
  Object.defineProperty(window, 'performance', {value: {now: () => Date.now()}});
  window.eval(script[1]);
  const get = s => document.querySelector(s);
  const tick = ms => t.mock.timers.tick(ms);
  function key(key, shiftKey = false) {
    const event = new window.KeyboardEvent('keydown', {key, shiftKey, cancelable: true, bubbles: true});
    document.activeElement.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  }
  function focus(s) {
    assert.ok(get(s) && document.activeElement === get(s), '焦点应在 ' + s);
  }
  return {window, document, get, tick, key, focus};
}

test('警告框先给出台账，连续 Esc、遮罩拦截都回取消，Tab 双向循环，明确确认才登记', t => {
  const {window, document, get, key, focus} = openDemo(t, 'alert-dialog-lab');
  assert.ok(get('button') === get('#btn-delete-record'));
  assert.ok(!get('#item-table').closest('details').open);
  get('#esc-block').click();
  get('#btn-delete-record').click();
  focus('#ad-cancel');
  assert.ok(get('#app-grid').inert && !get('#ad-hint').hidden);
  assert.match(get('#alert-dialog').getAttribute('aria-describedby'), /ad-hint/);
  key('Tab', true);
  focus('#ad-confirm');
  key('Escape');
  focus('#ad-cancel');
  const shade = get('#overlay');
  document.elementFromPoint = () => shade;
  for (const pointerType of ['mouse', 'touch']) {
    key('Tab', true);
    for (const type of ['pointerdown', 'pointerup']) {
      shade.dispatchEvent(new window.PointerEvent(type, {pointerType, pointerId: 8, isPrimary: true, button: 0}));
    }
    shade.click();
    focus('#ad-cancel');
    assert.match(get('#ad-hint').textContent, /遮罩.*拦截.*取消/);
    assert.ok(!shade.hidden && !get('#log-list li'));
  }
  assert.match(get('#item-table').textContent, /dismiss-blocked[^0-9]+3/);
  key('Tab', true);
  key('Tab');
  focus('#ad-cancel');
  get('#ad-confirm').click();
  focus('#result-title');
  assert.ok(!get('#btn-delete-record') && !get('#app-grid').inert);
  assert.equal(document.querySelectorAll('#log-list li').length, 1);
  assert.match(get('#log-list').textContent, /R-1042.*缺口/);
});

test('警告框快速关闭以最终结果为准，复位不重放打开提示', t => {
  const {get, tick, key, focus} = openDemo(t, 'alert-dialog-lab');
  get('#btn-clear-log').click();
  key('Escape');
  focus('#btn-clear-log');
  tick(500);
  assert.match(get('#live').textContent, /已取消.*清空运行日志/);
  assert.equal(get('#live').textContent, get('#feedback').textContent);
  get('#btn-delete-record').click();
  get('#ad-cancel').click();
  focus('#btn-delete-record');
  assert.ok(!get('#log-list li'));
  get('#btn-reset-device').click();
  get('#ad-confirm').click();
  focus('#btn-reset-device');
  assert.match(get('#live').textContent, /已确认.*重置/);
  get('#reset-all').click();
  tick(500);
  assert.match(get('#live').textContent, /已全部复位/);
  assert.ok(!get('#log-list li'));
});

test('非模态抽屉三档隔离入口，关闭时先启用再还焦，档位按钮始终可用', t => {
  const {window, document, get, focus} = openDemo(t, 'bottom-sheet');
  const open = get('#openBtn');
  let restores = 0;
  open.addEventListener('focus', () => {
    if (!open.disabled && open.getAttribute('aria-expanded') === 'false') restores++;
  });
  assert.ok(get('#sheet').inert);
  open.click();
  focus('#closeBtn');
  for (const mode of ['half', 'full', 'peek']) {
    const button = get('[data-detent="' + mode + '"]');
    button.focus();
    button.click();
    assert.ok(open.disabled && !get('#sheet').inert);
    assert.equal(get('#sheet').getAttribute('aria-modal'), 'false');
    assert.equal(get('#sheetBody').hidden, mode === 'peek');
    assert.equal(button.getAttribute('aria-pressed'), 'true');
    assert.ok(!button.disabled && !button.closest('[inert]'));
    open.focus();
    focus('[data-detent="' + mode + '"]');
    if (mode === 'half') get('#closeBtn').click();
    if (mode === 'full') get('#backdrop').click();
    if (mode === 'peek') document.dispatchEvent(new window.KeyboardEvent('keydown', {key: 'Escape'}));
    focus('#openBtn');
    assert.ok(!open.disabled && get('#sheet').inert);
  }
  assert.equal(restores, 3);
});

function banners(t, reduced) {
  const demo = openDemo(t, 'animated-alert-banner', reduced);
  const {window, document, get} = demo;
  const push = type => get('[data-fire="' + type + '"]').click();
  const close = type => get('.b-' + type + ' .x');
  const order = () => Array.from(document.querySelectorAll('.banner'), e => e.dataset.type);
  const hover = yes => get('#stack').dispatchEvent(new window.PointerEvent(yes ? 'pointerenter' : 'pointerleave'));
  function hidden(value) {
    Object.defineProperty(document, 'hidden', {configurable: true, value});
    document.dispatchEvent(new window.Event('visibilitychange'));
  }
  return {...demo, push, close, order, hover, hidden};
}

for (const first of ['pointer', 'focus']) {
  test('横幅先离开 ' + first + ' 时仍暂停，后台恢复后只用剩余时间，错误常驻', t => {
    const {get, push, close, order, hover, hidden, tick} = banners(t);
    push('error');
    tick(3100);
    close('info').focus();
    hover(true);
    const blur = () => get('#rotateBtn').focus();
    if (first === 'pointer') hover(false);
    else blur();
    tick(8400);
    assert.deepEqual(order(), ['info', 'error']);
    hidden(true);
    if (first === 'pointer') blur();
    else hover(false);
    tick(12000);
    hidden(false);
    tick(4899);
    assert.deepEqual(order(), ['info', 'error']);
    tick(1);
    assert.deepEqual(order(), ['error']);
    assert.match(get('#status').textContent, /自动收起信息.*还剩 1/);
    tick(60000);
    assert.equal(get('.banner').getAttribute('role'), 'alert');
  });
}

test('横幅按顺序补位并继承暂停，焦点先向后再向前，最后回到同类推送入口', t => {
  const {get, push, close, order, tick, focus} = banners(t);
  assert.ok(get('button') === get('[data-fire=info]'));
  push('success');push('warning');push('info');push('error');
  assert.match(get('#status').textContent, /排队 2 条/);
  close('info').focus();
  close('info').click();
  focus('.b-success .x');
  assert.match(get('#status').textContent, /已关闭信息.*信息通知已补位.*排队 1 条/);
  tick(20000);
  assert.deepEqual(order(), ['success', 'warning', 'info']);
  close('warning').focus();
  close('warning').click();
  focus('.b-info .x');
  assert.deepEqual(order(), ['success', 'info', 'error']);
  close('error').focus();
  close('error').click();
  focus('.b-info .x');
  close('info').click();
  focus('.b-success .x');
  close('success').click();
  focus('[data-fire=success]');
  assert.deepEqual(order(), []);
  assert.match(get('#status').textContent, /已关闭成功.*暂无通知/);
});

test('正常动效收起期间焦点可用，补位与超时回退只结算一次，离区后的警告保持 12 秒', t => {
  const {window, get, push, close, order, tick, focus} = banners(t, false);
  push('success');push('error');push('warning');push('info');
  close('info').focus();
  close('info').click();
  focus('.b-success .x');
  const leaving = get('.leaving');
  assert.ok(leaving.inert);
  leaving.dispatchEvent(new window.Event('animationend'));
  tick(15000);
  assert.deepEqual(order(), ['success', 'error', 'warning']);
  get('#rotateBtn').focus();
  tick(8000);
  tick(340);
  assert.deepEqual(order(), ['error', 'warning', 'info']);
  tick(3659);
  assert.ok(!get('.leaving'));
  tick(1);
  assert.ok(get('.b-warning.leaving'));
});

test('自动轮换同样按剩余时间暂停，关闭轮换不会继续推送或抢走焦点', t => {
  const {get, hidden, hover, order, tick, focus} = banners(t);
  const rotate = get('#rotateBtn');
  rotate.focus();
  rotate.click();
  tick(2400);
  hover(true);hidden(true);hover(false);
  tick(12000);
  hidden(false);
  tick(1599);
  assert.deepEqual(order(), ['info']);
  tick(1);
  assert.deepEqual(order(), ['info', 'info']);
  rotate.click();
  tick(4000);
  assert.deepEqual(order(), ['info']);
  focus('#rotateBtn');
  assert.equal(rotate.getAttribute('aria-pressed'), 'false');
});
