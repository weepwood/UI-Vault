import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = readFileSync(new URL('../demos/curated/combobox-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t) {
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  const get = id => document.getElementById(id);
  const input = get('comboInput'), list = get('comboListbox');
  const timers = new Map();
  let next = 0;
  window.setTimeout = (callback, delay) => {
    timers.set(++next, {callback, delay});
    return next;
  };
  window.clearTimeout = id => timers.delete(id);
  const fire = delay => {
    const entry = [...timers].find(([, timer]) => timer.delay === delay);
    assert.ok(entry, '缺少 ' + delay + 'ms 定时器');
    timers.delete(entry[0]);
    entry[1].callback();
  };
  window.eval(script[1]);
  const fill = value => {
    input.value = value;
    input.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  const key = (key, options) => {
    const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options});
    input.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const point = (type, id) => get('combo-option-station-' + id).querySelector('.opt-name')
    .dispatchEvent(new window.PointerEvent(type, {bubbles: true, cancelable: true}));
  const active = () => input.getAttribute('aria-activedescendant');
  input.focus();
  fire(1390); // 默认 350ms 加空查询的四档乱序延迟
  return {window, get, input, list, timers, fire, fill, key, point, active};
}

test('北岭末项改搜南泽，旧项不能被按键、悬停或点按激活，新结果可回车选定', t => {
  const {window, get, input, list, fire, fill, key, point, active} = openLab(t);
  fill('北岭');
  fire(870);
  key('End');
  assert.equal(active(), 'combo-option-station-5');
  fill('南泽');
  assert.equal(active(), null);
  assert.equal(list.getAttribute('aria-busy'), 'true');
  assert.equal(list.querySelectorAll('[role=option][aria-disabled=true]').length, 6);
  assert.match(get('roStatus').textContent, /上一批/);
  for (const k of ['Enter', 'ArrowDown', 'ArrowUp', 'Home', 'End']) key(k);
  point('pointermove', 1);
  point('pointerdown', 5);
  const touchEnd = new window.Event('touchend', {bubbles: true, cancelable: true});
  list.querySelector('.opt-name').dispatchEvent(touchEnd);
  assert.ok(touchEnd.defaultPrevented);
  assert.equal(window.document.activeElement, input);
  key('Enter');
  assert.equal(input.value, '南泽');
  assert.equal(active(), null);
  assert.equal(list.querySelector('.is-highlighted'), null);
  assert.equal(get('roHighlight').textContent, '无');
  assert.equal(get('roSelection').textContent, '未选定');
  assert.equal(list.hidden, false);
  fire(870);
  assert.equal(active(), 'combo-option-station-6');
  assert.equal(key('Enter'), true);
  assert.equal(input.value, '临渊站');
  assert.equal(get('roSelection').textContent, '临渊站');
  assert.equal(list.hidden, true);
  assert.equal(active(), null);
});

test('防抖窗口内旧响应到达仍作废，改回原词也要等最新结果，合并输入不虚增发出数', t => {
  const {get, input, list, timers, fire, fill, key, point, active} = openLab(t);
  get('debounceToggle').click();
  fill('岚');
  fire(150);
  fire(1130);
  fill('岚山');
  fire(150);
  fill('岚山站');
  fill('岚');
  assert.equal(timers.size, 2);
  assert.equal(list.getAttribute('aria-busy'), 'true');
  assert.equal(active(), null);
  assert.equal(get('roCounts').textContent, '3 / 2 / 0');
  fire(870);
  assert.equal(get('roCounts').textContent, '3 / 2 / 1');
  assert.equal(get('roQuery').textContent, '「岚」 / 「岚」');
  assert.equal(list.querySelector('mark').textContent, '岚');
  key('Enter');
  point('pointerdown', 0);
  assert.equal(input.value, '岚');
  assert.equal(list.hidden, false);
  fire(150);
  assert.equal(active(), null);
  assert.equal(get('roGeneration').textContent, '4 / 4');
  fire(1130);
  point('pointermove', 1);
  assert.equal(active(), 'combo-option-station-1');
  point('pointerdown', 1);
  assert.equal(input.value, '岚江口站');
  assert.equal(get('roCounts').textContent, '4 / 3 / 1');
});

test('组词先于文本变化或晚于响应结束，确认和导航始终交给输入法', t => {
  const {window, get, input, list, fire, fill, key, point, active} = openLab(t);
  fill('北岭');
  fire(870);
  assert.equal(key('Enter', {isComposing: true}), false);
  assert.equal(key('Enter', {keyCode: 229}), false);
  input.dispatchEvent(new window.CompositionEvent('compositionstart'));
  assert.equal(active(), null);
  assert.equal(key('Enter'), false);
  fill('南泽');
  assert.equal(key('Enter', {isComposing: true}), false);
  fire(870);
  for (const k of ['ArrowDown', 'End', 'Escape', 'Enter']) assert.equal(key(k), false);
  point('pointerdown', 6);
  assert.equal(get('roSelection').textContent, '未选定');
  assert.equal(input.value, '南泽');
  assert.equal(list.hidden, false);
  input.dispatchEvent(new window.CompositionEvent('compositionend'));
  assert.equal(active(), 'combo-option-station-6');
  key('Enter');
  assert.equal(input.value, '临渊站');
});

test('乱序迟到只改作废数，保留已选、未选定提示、Tab 和两档 Esc', t => {
  const {get, input, list, fire, fill, key, active} = openLab(t);
  fill('岚');
  fill('岚山');
  fill('岚山站');
  fire(610);
  fire(870);
  fire(1130);
  assert.equal(get('roCounts').textContent, '4 / 2 / 2');
  assert.equal(get('roResultCount').textContent, '1');
  key('Enter');
  fill('无此站');
  key('Enter');
  assert.match(get('roSelection').textContent, /岚山站.*已修改未选定/);
  fire(610);
  assert.equal(get('roStatus').textContent, '空结果');
  assert.equal(active(), null);
  assert.equal(key('Tab'), false);
  assert.equal(list.hidden, true);
  key('ArrowDown');
  key('Escape');
  assert.equal(input.value, '无此站');
  assert.equal(list.hidden, true);
  key('Escape');
  assert.equal(input.value, '');
  assert.equal(get('roSelection').textContent, '未选定');
});

test('防抖中收起重开不重复发送，第二档 Esc 使计时器和在途响应失效', t => {
  const {get, input, timers, fire, fill, key} = openLab(t);
  get('debounceToggle').click();
  fill('南泽');
  key('Escape');
  key('ArrowDown');
  assert.equal(get('roCounts').textContent, '1 / 1 / 0');
  key('Escape');
  key('Escape');
  assert.equal(timers.size, 0);
  fill('南泽');
  fire(150);
  key('Escape');
  key('Escape');
  fire(870);
  assert.equal(input.value, '');
  assert.equal(get('roCounts').textContent, '2 / 1 / 1');
  assert.equal(get('roGeneration').textContent, '2 / 无');
});

test('窄屏点按设置时抬手前列表不移位，零延迟、关闭自动高亮和方向键钳制仍生效', t => {
  const {window, get, list, fill, fire, key, active} = openLab(t);
  const chaos = get('chaosToggle');
  chaos.dispatchEvent(new window.PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch'}));
  assert.equal(list.hidden, false);
  chaos.click();
  assert.equal(chaos.checked, false);
  assert.equal(list.hidden, true);
  const latency = get('latencyRange');
  latency.value = '0';
  latency.dispatchEvent(new window.Event('input', {bubbles: true}));
  assert.equal(get('latencyOutput').textContent, '0ms');
  get('autoHighlightToggle').click();
  get('wrapToggle').click();
  fill('SN');
  fire(0);
  assert.equal(active(), null);
  key('ArrowUp');
  key('ArrowDown');
  assert.equal(active(), 'combo-option-station-5');
});

test('活动项的名称、代码命中均保留深底和可读文字，操作目标至少 44px', t => {
  const {window, get, list, fill, fire} = openLab(t);
  const main = window.document.querySelector('main');
  assert.ok(main?.querySelector('h1') && main.contains(list));
  const style = node => window.getComputedStyle(node);
  for (const [query, delay] of [['岚山站', 610], ['SN', 870]]) {
    fill(query);
    fire(delay);
    const row = list.querySelector('.is-highlighted');
    const mark = row.querySelector('mark');
    assert.equal(mark.textContent, query);
    assert.equal(style(mark).backgroundColor, 'transparent');
    assert.ok(contrastRatio(style(mark).color, style(row).backgroundColor) >= 4.5);
    assert.ok(parseFloat(style(row).minHeight) >= 44);
  }
  for (const id of ['comboClear', 'comboToggle']) {
    const css = style(get(id));
    assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44);
  }
});
