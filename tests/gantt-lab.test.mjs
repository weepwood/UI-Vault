import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const html = await readFile(new URL('../demos/curated/gantt-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(script);

function openGantt(t, {width = 1440, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 没有指针命中测试。仅替换瞬时伪类，焦点与业务事件仍走原脚本。
  document.write(html.replace(script[0], '').replace(/:(hover|active|focus-visible)\b/g, '[data-$1]'));
  document.close();
  document.addEventListener('focus', event => event.target.setAttribute('data-focus-visible', ''), true);
  document.addEventListener('blur', event => event.target.removeAttribute('data-focus-visible'), true);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const style = target => window.getComputedStyle(typeof target === 'string' ? get(target) : target);
  const bar = id => get('[data-task-id="' + id + '"]');
  const key = (name, options = {}) => {
    const event = new window.KeyboardEvent('keydown', {key:name, bubbles:true, cancelable:true, ...options});
    document.activeElement.dispatchEvent(event);
    return event;
  };
  const pointer = (type, clientX, target = window) => target.dispatchEvent(new window.PointerEvent(type, {
    isPrimary:true, button:0, pointerId:1, clientX, bubbles:true, cancelable:true
  }));
  const setWidth = value => {
    get('#dayWidth').value = String(value);
    get('#dayWidth').dispatchEvent(new window.Event('input', {bubbles:true}));
  };
  const live = async () => {
    await new Promise(resolve => window.requestAnimationFrame(resolve));
    return get('#live').textContent;
  };
  window.eval(script[1]);
  return {document, get, all, style, bar, key, pointer, setWidth, live};
}

test('gantt-lab 表头、今日线、任务和依赖按同一日宽与行高定位', t => {
  const {get, all, bar, style, setWidth} = openGantt(t);
  assert.equal(all('.day-head').length, 14);
  assert.equal(all('.weekend-band').length, 4);
  assert.equal(all('.bar').length, 9);
  assert.equal(all('svg.deps > path').length, 10);
  assert.equal(get('.today[aria-current="date"] .dow').textContent, '今天');
  assert.equal(get('.today .date').textContent, '12/10');
  assert.match(style('.today .date').textDecoration, /underline/);
  assert.equal(style('.today-line').borderLeftStyle, 'dashed');
  assert.equal(style('.row-label').position, 'sticky');
  const layers = ['.today-line','svg.deps','.bar','.row-label','.gantt-head'].map(s => Number(style(s).zIndex));
  assert.ok(layers.every((z, i) => !i || z > layers[i-1]));
  assert.equal(Number(get('svg.deps').getAttribute('height')), 9 * parseFloat(style('.row').height));
  for (const width of [44, 84]) {
    setWidth(width);
    assert.equal(get('#dayWidthVal').textContent, width + 'px');
    assert.equal(get('.today-line').style.left, (168 + 3.5 * width - 1) + 'px');
    assert.equal(bar('t4').style.left, 5 * width + 'px');
    assert.equal(bar('t4').style.width, 4 * width + 'px');
    assert.equal(Number(get('svg.deps').getAttribute('width')), 14 * width);
  }
  assert.equal(get('.bar.selected').dataset.taskId, 't4');
  for (const selector of ['.date','.row-label span','.bar','.bar-percent','.pill strong','.readout','.selected-card span','.val','.btn']) {
    assert.equal(style(selector).fontVariantNumeric, 'tabular-nums', selector);
  }
});

test('gantt-lab 窄屏保留关键文字，单日任务、控制按钮和复选框标签至少 44px', t => {
  const {get, all, style, setWidth, bar} = openGantt(t, {width:390});
  setWidth(44);
  assert.equal(get('.head-label').style.width, '108px');
  assert.equal(get('.row-label b').textContent, '关键');
  for (const control of all('button,.ctrl label,#dayWidth')) {
    assert.ok(parseFloat(style(control).minWidth) >= 44, control.className);
    assert.ok(parseFloat(style(control).minHeight) >= 44, control.className);
  }
  get('.row-label').click();
  get('[data-adjust="shorter"]').click();
  assert.equal(bar('t1').style.width, '44px');
  assert.equal(bar('t1').querySelector('.bar-title'), null);
  assert.equal(bar('t1').textContent, '100%');
  assert.match(get('#selectedCard').textContent, /需求梳理.*共 1 天.*100%/);
  assert.equal(bar('t9').textContent, '0%');
  assert.equal(bar('t4').querySelector('.bar-progress').style.width, '35%');
  const original = bar('t4');
  get('#showProgress').click();
  assert.ok(bar('t4') === original);
  assert.equal(style('.bar-progress').transform, 'scaleX(0)');
  assert.equal(bar('t4').querySelector('.bar-percent').textContent, '35%');
  get('#showCritical').click();
  assert.equal(all('.bar.critical,.row-label b,.deps > path.critical').length, 0);
  assert.equal(style('.bar-progress').transform, 'scaleX(0)');
  get('#showProgress').click();
  assert.equal(style('.bar-progress').transform, 'scaleX(1)');
});

test('gantt-lab 定位与方向键保持选中同步，移动、改工期和修复冲突后焦点可用', async t => {
  const {document, get, all, bar, key, live} = openGantt(t);
  const selected = id => {
    assert.ok(document.activeElement === bar(id), id);
    assert.equal(all('.bar.selected[aria-pressed="true"]').length, 1);
    assert.equal(get('.bar.selected').dataset.taskId, id);
    assert.equal(get('.row-label[aria-pressed="true"]').dataset.labelFor, id);
  };
  get('.row-label').click();
  selected('t1');
  const second = bar('t2');
  assert.ok(key('ArrowDown').defaultPrevented);
  selected('t2');
  assert.ok(second === bar('t2'));
  key('ArrowLeft');
  selected('t2');
  assert.match(get('#conflictPill').textContent, /1 处/);
  assert.equal(all('.row-label b.conflict').length, 2);
  assert.equal(get('.bar.selected.conflict .bar-percent').textContent, '70%');
  assert.match(bar('t2').getAttribute('aria-label'), /依赖冲突/);
  assert.match(get('.deps > path.conflict').getAttribute('marker-end'), /depArrowConflict/);
  assert.match(await live(), /1 处依赖冲突/);
  get('#fixBtn').focus();
  get('#fixBtn').click();
  selected('t2');
  assert.equal(get('#fixBtn').disabled, true);
  assert.equal(all('.conflict').length, 0);
  key('ArrowRight', {altKey:true});
  assert.match(get('#selectedCard').textContent, /12月10日 – 12月11日，共 2 天/);
  key('ArrowLeft', {shiftKey:true});
  assert.match(get('#selectedCard').textContent, /12月10日 – 12月10日，共 1 天/);
  key('ArrowUp');
  selected('t1');
  get('#autoShift').click();
  bar('t1').focus();
  key('ArrowRight');
  assert.match(get('#conflictPill').textContent, /1 处/);
  get('#resetBtn').click();
  assert.match(get('#conflictPill').textContent, /无/);
  assert.equal(get('.bar.selected').dataset.taskId, 't4');
});

test('gantt-lab 排期边界阻止越界操作，保留按钮与任务条的焦点和播报', async t => {
  const {document, get, bar, key, live} = openGantt(t);
  get('[data-label-for="t9"]').click();
  const before = bar('t9').getAttribute('aria-label');
  key('ArrowRight', {shiftKey:true});
  assert.ok(document.activeElement === bar('t9'));
  assert.match(await live(), /边界/);
  for (const op of ['later','longer','shorter']) {
    const button = get('[data-adjust="' + op + '"]');
    assert.equal(button.getAttribute('aria-disabled'), 'true');
    button.focus();
    button.click();
    assert.ok(document.activeElement === button);
    assert.match(await live(), /边界/);
    assert.equal(bar('t9').getAttribute('aria-label'), before);
  }
  get('[data-adjust="earlier"]').click();
  assert.equal(get('[data-adjust="longer"]').getAttribute('aria-disabled'), 'false');
  get('[data-adjust="longer"]').click();
  assert.match(get('#selectedCard').textContent, /共 2 天/);
  assert.match(await live(), /1 处依赖冲突/);
});

test('gantt-lab 拖拽按天吸附，取消回滚整条依赖链，两端拉伸可提交', async t => {
  const {document, get, all, bar, pointer, key, live} = openGantt(t);
  const schedule = () => all('.bar').map(node => node.getAttribute('aria-label'));
  const before = schedule();
  pointer('pointerdown', 100, bar('t1'));
  pointer('pointermove', 158);
  assert.equal(bar('t2').style.left, '174px');
  assert.ok(get('.bar.dragging.selected'));
  key('Escape');
  assert.deepEqual(schedule(), before);
  assert.match(await live(), /已取消拖拽/);
  pointer('pointerdown', 100, bar('t2').querySelector('.left'));
  pointer('pointermove', 158);
  assert.match(get('#selectedCard').textContent, /共 2 天/);
  pointer('pointercancel', 158);
  assert.deepEqual(schedule(), before);
  pointer('pointerdown', 100, bar('t2').querySelector('.right'));
  pointer('pointerup', 42);
  assert.ok(document.activeElement === bar('t2'));
  assert.equal(bar('t2').style.left, '116px');
  assert.equal(bar('t2').style.width, '116px');
  assert.equal(get('.bar.dragging'), null);
});

test('gantt-lab 控件反馈、可见焦点与减少动效均保留操作状态', t => {
  for (const reduced of [false,true]) {
    const {get, all, style} = openGantt(t, {width:768, prefersReducedMotion:reduced?'reduce':'no-preference'});
    const reset = get('#resetBtn');
    const normal = style(reset).backgroundColor;
    reset.setAttribute('data-hover', '');
    assert.notEqual(style(reset).backgroundColor, normal);
    reset.setAttribute('data-active', '');
    assert.equal(style(reset).transform, reduced?'none':'translateY(1px)');
    assert.match(style(reset).boxShadow, /inset/);
    assert.equal(style('#fixBtn').cursor, 'not-allowed');
    assert.equal(style('#fixBtn').borderStyle, 'dashed');
    get('.bar.selected').setAttribute('data-hover', '');
    assert.equal(style('.bar.selected .bar-face').transform, reduced?'none':'translateY(-1px)');
    assert.match(style('.bar.selected .bar-face').boxShadow, /3px/);
    if (reduced) {
      for (const selector of ['.btn','.row-label','.bar-face','.bar-progress','.ctrl label']) {
        assert.equal(style(selector).transition, 'none', selector);
      }
    } else {
      assert.match(style(reset).transition, /background-color 120ms/);
      assert.match(style(reset).transition, /transform 160ms/);
      assert.match(style('.bar-face').transition, /box-shadow 220ms/);
      assert.match(style('.bar-progress').transition, /transform 220ms/);
    }
    for (const target of all('#ganttScroll,.row-label,.bar,.btn:not(:disabled),.ctrl input')) {
      target.focus();
      assert.ok(parseFloat(style(target).outlineWidth) >= 2, target.className || target.id);
    }
  }
});

test('gantt-lab 浅深主题的时间轴、进度、冲突与各控件状态文字对比度至少 4.5:1', t => {
  for (const prefersColorScheme of ['light','dark']) {
    const {all, style, bar, key} = openGantt(t, {prefersColorScheme});
    const check = (target, surface = target) => {
      const fg = style(target).color, bg = style(surface).backgroundColor;
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, [prefersColorScheme, target.className || target, fg, bg, ratio].join(' '));
    };
    for (const selector of ['h1','.sub','.source','footer','footer a']) check(selector, 'body');
    for (const selector of ['.note','.pill','.pill strong','.readout','.selected-card span']) check(selector, '.stage');
    for (const selector of ['.legend div','.controls .note','.ctrl label','.val']) check(selector, '.controls');
    for (const selector of ['.dow','.date']) {
      check('.day-head:not(.weekend):not(.today) ' + selector, '.gantt-head');
      check('.weekend ' + selector, '.day-head.weekend');
    }
    check('.day-head.today .date', '.gantt-head');
    check('.day-head.today .dow');
    check('.row-label b');
    for (const button of all('.btn,.row-label')) {
      const texts = button.matches('.row-label') ? button.querySelectorAll('strong,span') : [button];
      for (const state of ['', 'hover','active','focus-visible']) {
        if (state) button.setAttribute('data-' + state, '');
        for (const text of texts) check(text, button);
        if (state) button.removeAttribute('data-' + state);
      }
    }
    bar('t2').focus();
    key('ArrowLeft');
    check('.pill.danger');
    check('.pill.danger strong', '.pill.danger');
    check('.row-label b.conflict');
    check('#fixBtn');
    for (const text of all('.bar-title,.bar-percent')) check(text, text.closest('.bar-face'));
  }
});

test('gantt-lab 选中样本覆盖四类负责人、冲突条和固定列的文字', t => {
  for (const theme of ['light','dark']) {
    const window = createWindow(theme);
    t.after(() => window.happyDOM.close());
    const rows = auditDemo(window, html, theme, (...args) => prepare('gantt-lab', ...args));
    for (const row of rows) assert.ok(row.ratio >= 4.5, theme + ' ' + JSON.stringify(row));
    for (const state of ['.selected','[aria-pressed="true"]']) {
      for (const prefix of ['.bar','.bar.conflict']) {
        for (const text of ['span.bar-title','span.bar-percent']) {
          const selector = prefix + state + ' ' + text;
          assert.equal(rows.filter(row => row.selector === selector).length, 4, theme + ' ' + selector);
        }
      }
    }
    for (const text of ['strong','span','b','b.conflict']) {
      assert.ok(rows.some(row => row.selector === '.row-label[aria-pressed="true"] ' + text), text);
    }
  }
});
