import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const html = readFileSync(new URL('../demos/curated/menu-button-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function openLab(t) {
  const window = new Window({width: 320, height: 700});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(/<script>[\s\S]*?<\/script>/, ''));
  document.close();
  const get = id => document.getElementById(id);
  const button = get('menu-button'), menu = get('menu-list');
  const item = id => menu.querySelector('[data-id="' + id + '"]');
  const timers = new Map();
  let next = 0;
  window.setTimeout = (callback, delay) => {
    timers.set(++next, {callback, delay});
    return next;
  };
  window.clearTimeout = id => timers.delete(id);
  window.eval(script);
  const key = (key, options) => {
    const event = new window.KeyboardEvent('keydown', {bubbles: true, cancelable: true, key, ...options});
    document.activeElement.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const focus = id => {
    assert.equal(document.activeElement, item(id));
    assert.equal(get('stat-focus').textContent, item(id).firstChild.textContent);
  };
  const latest = pattern => {
    assert.match(get('live').textContent, pattern);
    assert.equal(get('live').textContent, get('feedback').textContent);
  };
  button.focus();
  return {document, window, get, button, menu, item, key, focus, latest, timers};
}

test('记录和意图在设置前，菜单保留两组八项、禁用原因、危险提示和触控尺寸', t => {
  const {document, get, button, menu, item, window} = openLab(t);
  assert.equal(document.querySelector('button'), button);
  assert.ok(get('intents').compareDocumentPosition(document.querySelector('[data-ms]')) & window.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.match(document.body.textContent, /输入中文名称开头的字/);
  assert.equal(button.getAttribute('aria-haspopup'), 'menu');
  assert.equal(get(button.getAttribute('aria-controls')), menu);
  assert.equal(menu.getAttribute('aria-labelledby'), button.id);
  assert.equal(menu.hidden, true);
  button.click();
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(menu.hidden, false);
  assert.equal(menu.querySelectorAll('[role=group]').length, 2);
  assert.equal(menu.querySelectorAll('[role=separator]').length, 1);
  const items = [...menu.querySelectorAll('[role=menuitem]')];
  assert.equal(items.length, 8);
  assert.ok(items.every(el => el.tabIndex === -1));
  for (const el of [button, ...items]) assert.ok(parseFloat(window.getComputedStyle(el).minHeight) >= 44);
  assert.equal(item('sync').getAttribute('aria-disabled'), 'true');
  assert.match(item('sync').textContent, /同步服务尚未接入/);
  assert.match(item('delete').textContent, /不可恢复/);
  assert.notEqual(window.getComputedStyle(item('delete')).color, window.getComputedStyle(item('view')).color);
});

test('上下键从两端打开并循环跳过禁用项，首尾、Esc、Tab 和点外各自收起', t => {
  const {document, window, get, button, key, focus, latest} = openLab(t);
  for (const [k, id] of [
    ['ArrowDown', 'view'], ['ArrowUp', 'delete'], ['ArrowUp', 'print'], ['ArrowUp', 'archive'],
    ['ArrowDown', 'print'], ['Home', 'view'], ['End', 'delete'], ['ArrowDown', 'view']
  ]) {
    assert.equal(key(k), true);
    focus(id);
  }
  key('Escape');
  assert.equal(document.activeElement, button);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  latest(/收起.*Esc/);
  key('ArrowUp');
  focus('delete');
  assert.equal(key('Tab'), false);
  latest(/Tab 离开/);
  button.click();
  get('menu-wrap').dispatchEvent(new window.Event('pointerdown', {bubbles: true}));
  latest(/点按菜单外/);
  assert.equal(get('intents').children.length, 0);
  assert.equal(get('stat-focus').textContent, '—');
});

test('禁用项仅计一次拦截，紧接的选择和关闭均覆盖上次播报，日志仅留最近六条意图', t => {
  const {document, get, button, item, menu, key, focus, latest} = openLab(t);
  button.click();
  item('sync').querySelector('.hint').click();
  focus('view');
  assert.equal(menu.hidden, false);
  assert.equal(get('stat-ta').textContent, '0 / 0 / 1');
  assert.equal(get('intents').children.length, 0);
  latest(/同步服务尚未接入/);
  item('trend').click();
  latest(/查看趋势.*未执行.*收起/);
  assert.equal(document.activeElement, button);
  assert.equal(get('intents').children.length, 1);
  button.click();
  item('sync').click();
  key('Escape');
  latest(/收起.*Esc/);
  for (const k of ['Enter', ' ', 'Enter', ' ', 'Enter', ' ']) {
    key('ArrowUp');
    key(k);
    latest(/删除记录.*未执行/);
    assert.equal(document.activeElement, button);
  }
  assert.equal(get('intents').children.length, 6);
  assert.match(get('intents').firstChild.textContent, /#7.*删除记录.*未执行/);
  assert.doesNotMatch(get('intents').textContent, /查看趋势/);
});

for (const ms of [500, 1000, 2000]) {
  test('中文前缀按最后一键计时，超时自动清空且不改变焦点，' + ms + ' ms', t => {
    const {document, button, get, key, focus, timers, latest} = openLab(t);
    const option = document.querySelector('[data-ms="' + ms + '"]');
    option.click();
    assert.equal(option.getAttribute('aria-pressed'), 'true');
    button.click();
    assert.equal(key('d', {isComposing: true}), false);
    assert.equal(timers.size, 0);
    key('导');
    focus('export-data');
    const [first] = timers.keys();
    key('导');
    focus('export-report');
    assert.equal(timers.has(first), false);
    assert.equal(timers.size, 1);
    const [timer] = timers.values();
    assert.equal(timer.delay, ms);
    timer.callback();
    assert.equal(get('stat-buffer').textContent, '（空）');
    focus('export-report');
    for (const ch of '查看趋') key(ch);
    focus('trend');
    assert.equal(get('stat-buffer').textContent, '查看趋');
    key('Escape');
    latest(/Esc/);
    assert.equal(timers.size, 0);
    button.click();
    key('d');
    latest(/没有以「d」开头/);
    focus('view');
    key('Enter');
    assert.equal(timers.size, 0);
    assert.equal(get('stat-buffer').textContent, '（空）');
    button.click();
    key('导');
    get('reset-button').click();
    assert.equal(timers.size, 0);
    assert.equal(get('intents').children.length, 0);
    assert.equal(document.querySelector('[aria-pressed=true]').dataset.ms, '1000');
    latest(/恢复默认/);
  });
}

test('空间不足时切到上方并限制高度，窗口变化与键盘导航只调整菜单滚动', t => {
  const {window, button, menu, item, key, focus} = openLab(t);
  let top = 400;
  button.getBoundingClientRect = () => ({top, bottom: top + 44});
  Object.defineProperties(menu, {
    scrollHeight: {value: 418},
    clientHeight: {get: () => Math.min(418, parseFloat(menu.style.maxHeight) - 2 || 418)},
    offsetHeight: {get: () => menu.clientHeight + 2}
  });
  for (const [i, el] of [...menu.querySelectorAll('[role=menuitem]')].entries()) {
    Object.defineProperties(el, {
      offsetHeight: {value: 44},
      offsetTop: {value: 28 + i * 44 + (i >= 4 ? 32 : 0)}
    });
  }
  key('ArrowUp');
  focus('delete');
  assert.ok(menu.classList.contains('above'));
  assert.equal(menu.style.maxHeight, '386px');
  assert.ok(menu.scrollTop > 0);
  top = 276;
  window.dispatchEvent(new window.Event('resize'));
  assert.ok(!menu.classList.contains('above'));
  assert.equal(menu.style.maxHeight, '366px');
  key('Home');
  assert.equal(menu.scrollTop, 0);
  key('End');
  key('ArrowUp');
  focus('print');
  assert.ok(menu.scrollTop <= item('print').offsetTop);
  assert.ok(menu.scrollTop + menu.clientHeight >= item('print').offsetTop + 44);
  assert.equal(window.scrollY, 0);
});
