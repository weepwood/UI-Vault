import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const html = await readFile(new URL('../demos/curated/virtual-scroll-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openList(t, {width = 1024, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 不做命中测试，且 select 取得焦点后仍可能不匹配 :focus-visible。
  // 用等权重的属性模拟指针和键盘模式，焦点由真实 focus/blur 事件驱动。
  document.write(html.replace(script[0], '').replace(/:(hover|active|focus-visible)\b/g, '[data-$1]'));
  document.close();
  document.addEventListener('focus', e => e.target.setAttribute('data-focus-visible', ''), true);
  document.addEventListener('blur', e => e.target.removeAttribute('data-focus-visible'), true);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const style = el => window.getComputedStyle(typeof el === 'string' ? get(el) : el);
  const viewport = get('#viewport');
  const spacer = get('#spacer');
  // 用真实占位高度约束可写的 scrollTop，能发现先滚动、后加高导致的底部截断。
  let height = parseFloat(style(viewport).height) - 2;
  let top = 0;
  const max = () => Math.max(0, parseFloat(spacer.style.height) - height);
  Object.defineProperties(viewport, {
    clientHeight: {get: () => height},
    scrollTop: {
      get: () => Math.min(top, max()),
      set: value => { top = Math.max(0, Math.min(value, max())); }
    }
  });
  viewport.scrollTo = options => {
    assert.equal(options.behavior, 'instant');
    viewport.scrollTop = options.top;
  };
  const frames = new Map();
  let nextFrame = 0;
  window.requestAnimationFrame = callback => {
    frames.set(nextFrame, callback);
    return nextFrame++;
  };
  window.cancelAnimationFrame = id => frames.delete(id);
  const flush = () => {
    const queued = [...frames.values()];
    frames.clear();
    for (const callback of queued) callback();
  };
  const scroll = value => {
    viewport.scrollTop = value;
    viewport.dispatchEvent(new window.Event('scroll'));
  };
  const resize = value => {
    height = value;
    window.dispatchEvent(new window.Event('resize'));
  };
  const key = (name, target = viewport, options = {}) => {
    const event = new window.KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true, ...options});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const change = (selector, value, type = 'input') => {
    const el = get(selector);
    el.value = String(value);
    el.dispatchEvent(new window.Event(type, {bubbles: true}));
  };
  const click = selector => get(selector).click();
  const active = () => viewport.getAttribute('aria-activedescendant');
  const text = selector => get(selector).textContent;
  window.eval(script[1]);
  return {document, get, all, style, viewport, max, frames, flush, scroll, resize, key, change, click, active, text};
}

test('virtual-scroll-lab 初始只渲染 11 个可见行和 6 个缓冲行，行号、日志 ID 与集合位置一致', t => {
  const {get, all, text, active, viewport} = openList(t);
  assert.equal(viewport.getAttribute('role'), 'listbox');
  assert.equal(viewport.tabIndex, 0);
  assert.equal(viewport.getAttribute('aria-describedby'), 'keys');
  assert.match(text('#keys'), /↑ ↓.*PageUp.*PageDown.*Home.*End/);
  assert.equal(get('#spacer').style.height, '440000px');
  assert.equal(get('#window').style.transform, 'translateY(0px)');
  assert.equal(text('#visibleRange'), '1–11');
  assert.equal(text('#windowOut'), '1–17');
  assert.equal(text('#totalRows'), '10,000');
  assert.equal(text('#rendered'), '渲染 17 行');
  assert.equal(text('#domOut'), '17 行（省 99.8%）');
  assert.equal(text('#percentValue'), '0%');
  assert.equal(get('#progress').style.transform, 'scaleX(0)');
  assert.equal(get('.controls').open, false);
  assert.equal(get('#anchorToggle').checked, true);
  assert.equal(active(), 'row-log-1');
  const rows = all('#window .row');
  assert.equal(rows.length, 17);
  rows.forEach((row, i) => {
    assert.equal(row.id, 'row-log-' + (i + 1));
    assert.equal(row.getAttribute('role'), 'option');
    assert.equal(row.getAttribute('aria-setsize'), '10000');
    assert.equal(row.getAttribute('aria-posinset'), String(i + 1));
    assert.equal(row.getAttribute('aria-selected'), String(i === 0));
    assert.equal(row.querySelector('.log-id').textContent, 'ID ' + (i + 1));
    assert.equal(row.tabIndex, -1);
  });
});

test('virtual-scroll-lab End 后插入保留末行节点和首行偏移，向上取消旧选中，Home 卸载旧窗口', t => {
  const {get, all, click, text, key, viewport, active, max} = openList(t);
  viewport.focus();
  assert.ok(key('End'));
  assert.equal(active(), 'row-log-10000');
  assert.equal(viewport.scrollTop, max());
  const last = get('#row-log-10000');
  const first = get('#row-log-9990');
  const offset = viewport.scrollTop % 44;
  click('#prependBtn');
  assert.ok(last === get('#row-log-10000') && first === get('#row-log-9990'));
  assert.equal(viewport.scrollTop, max());
  assert.equal(viewport.scrollTop % 44, offset);
  assert.equal(active(), last.id);
  assert.equal(last.getAttribute('aria-posinset'), '10050');
  assert.equal(last.getAttribute('aria-setsize'), '10050');
  assert.equal(text('#row-log-10000 .seq'), '#10050 02:46:40');
  assert.equal(text('#row-log-10000 .log-id'), 'ID 10000');
  assert.equal(text('#visibleRange'), '10040–10050');
  assert.equal(text('#percentValue'), '100%');
  assert.equal(get('#progress').style.transform, 'scaleX(1)');
  assert.match(text('#live'), /已锚定首行 ID 9990/);
  assert.ok(key('ArrowUp'));
  assert.equal(active(), 'row-log-9999');
  assert.ok(last.isConnected);
  assert.equal(last.getAttribute('aria-selected'), 'false');
  assert.ok(key('Home'));
  assert.equal(active(), 'row-log-10001');
  assert.equal(last.isConnected, false);
  assert.equal(viewport.scrollTop, 0);
  assert.ok(all('#window .row').length < 50);
});

test('virtual-scroll-lab 连续插入保留首行及小数像素偏移，关闭锚定后仅保留原滚动值', t => {
  const {get, click, text, scroll, flush, viewport, active} = openList(t);
  scroll(4321 * 44 + 43.75);
  flush();
  const first = get('#row-log-4322');
  click('#row-log-4327 .msg');
  for (let i = 1; i <= 4; i++) {
    click('#prependBtn');
    assert.equal(viewport.scrollTop, (4321 + i * 50) * 44 + 43.75);
    assert.ok(get('#row-log-4322') === first);
    assert.equal(first.getAttribute('aria-posinset'), String(4322 + i * 50));
    assert.equal(active(), 'row-log-4327');
    assert.equal(text('#selection'), '选中第 ' + (4327 + i * 50) + ' 行');
  }
  click('#anchorToggle');
  const before = viewport.scrollTop;
  click('#prependBtn');
  assert.equal(viewport.scrollTop, before);
  assert.equal(first.isConnected, false);
  assert.equal(active(), null);
  assert.match(text('#selection'), /4577 行（视口外）/);
  assert.match(text('#live'), /未锚定/);
});

test('virtual-scroll-lab 滚动与缩放合帧，进度只取最新可滚距离，边缘附近不提前报首尾', t => {
  const {scroll, resize, frames, flush, max, get, text, active, key} = openList(t);
  const visible = get('#visibleRange');
  scroll(1);
  flush();
  assert.equal(text('#percentValue'), '<0.1%');
  scroll(2000);
  scroll(10000);
  resize(440);
  scroll(max() / 2);
  assert.equal(frames.size, 1);
  flush();
  assert.equal(frames.size, 0);
  assert.ok(get('#visibleRange') === visible);
  assert.equal(text('#visibleRange'), '4996–5005');
  assert.equal(text('#windowOut'), '4990–5011');
  assert.equal(text('#percentValue'), '50.0%');
  assert.equal(get('#progress').style.transform, 'scaleX(0.5)');
  assert.equal(get('#window').style.transform, 'translateY(219516px)');
  assert.equal(active(), null);
  assert.equal(text('#live'), '');
  scroll(max() - 1);
  flush();
  assert.equal(text('#percentValue'), '>99.9%');
  scroll(9000);
  key('Home');
  assert.equal(frames.size, 0);
  assert.equal(text('#percentValue'), '0%');
});

test('virtual-scroll-lab 点击行内文字后聚焦列表，方向键和翻页保持单选可见，首尾钳制且 Tab 可退出', t => {
  const {get, all, document, click, key, viewport, active} = openList(t);
  click('#row-log-11 .time');
  assert.ok(document.activeElement === viewport);
  assert.equal(viewport.scrollTop, 6);
  assert.equal(active(), 'row-log-11');
  for (const [name, index] of [['PageDown', 20], ['PageUp', 11], ['ArrowDown', 12], ['ArrowUp', 11],
    ['Home', 1], ['ArrowUp', 1], ['End', 10000], ['ArrowDown', 10000]]) {
    assert.ok(key(name));
    assert.equal(active(), 'row-log-' + index);
    assert.equal(all('[aria-selected="true"]').length, 1);
    assert.equal(get('[aria-selected="true"]').id, active());
    assert.ok((index - 1) * 44 >= viewport.scrollTop && index * 44 <= viewport.scrollTop + viewport.clientHeight);
  }
  assert.equal(key('Tab'), false);
  assert.equal(key('Home', viewport, {altKey: true}), false);
  assert.equal(active(), 'row-log-10000');
});

test('virtual-scroll-lab 拖离活动行后不保留悬空引用，重新聚焦从完整可见行继续', t => {
  const {get, all, viewport, scroll, flush, active, key, text} = openList(t);
  scroll(44 * 2);
  flush();
  assert.equal(active(), 'row-log-1');
  assert.match(text('#selection'), /视口外/);
  scroll(44 * 100 + 17);
  flush();
  assert.equal(active(), null);
  assert.equal(all('[aria-selected="true"]').length, 0);
  const top = viewport.scrollTop;
  viewport.focus();
  assert.equal(active(), 'row-log-102');
  assert.equal(viewport.scrollTop, top);
  assert.equal(text('#selection'), '选中第 102 行');
  scroll(44 * 300 + 17);
  key('ArrowDown');
  assert.equal(active(), 'row-log-302');
  assert.ok(get('#row-log-302').isConnected);
});

test('virtual-scroll-lab 首尾按钮、插入后居中跳行和 Enter 交接焦点，越界回填，非法值保留现场', t => {
  const {get, document, change, click, key, viewport, active, text, max} = openList(t);
  const input = get('#jumpInput');
  click('#bottomBtn');
  assert.equal(viewport.scrollTop, max());
  click('#prependBtn');
  click('#topBtn');
  assert.equal(active(), 'row-log-10001');
  input.focus();
  assert.ok(key('Enter', input));
  assert.equal(viewport.scrollTop, 4999 * 44 - (viewport.clientHeight - 44) / 2);
  assert.equal(active(), 'row-log-4950');
  assert.ok(input.hasAttribute('data-valid'));
  assert.ok(document.activeElement === viewport);
  key('ArrowDown');
  assert.equal(active(), 'row-log-4951');
  const before = viewport.scrollTop;
  for (const value of ['', '1.2', '9007199254740992']) {
    change('#jumpInput', value);
    assert.ok(!input.hasAttribute('data-valid'));
    assert.equal(get('#jumpError').hidden, true);
    click('#jumpBtn');
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.ok(document.activeElement === input);
    assert.equal(get('#' + input.getAttribute('aria-errormessage')).hidden, false);
    assert.match(text('#live'), /整数行号/);
    assert.equal(active(), 'row-log-4951');
    assert.equal(viewport.scrollTop, before);
  }
  change('#jumpInput', -2);
  assert.equal(input.hasAttribute('aria-invalid'), false);
  click('#jumpBtn');
  assert.equal(input.value, '1');
  change('#jumpInput', 30000);
  click('#jumpBtn');
  assert.equal(input.value, '10050');
  assert.ok(input.hasAttribute('data-valid'));
  assert.equal(active(), 'row-log-10000');
  change('#totalCount', 10000, 'change');
  assert.ok(!input.hasAttribute('data-valid'));
});

test('virtual-scroll-lab 更改行高保留相对偏移，零缓冲到最大缓冲只渲染对应窗口，重建后清空旧节点', t => {
  const {get, all, click, change, scroll, flush, text, viewport, active, style} = openList(t);
  click('summary');
  scroll(124.5 * 44);
  flush();
  const first = get('#row-log-125');
  for (const height of [64, 32, 44]) {
    change('#rowHeight', height);
    assert.equal(viewport.scrollTop, 124.5 * height);
    assert.ok(get('#row-log-125') === first);
    assert.equal(style(first).height, height + 'px');
    assert.equal(text('#rowHeightOut'), height + 'px');
    assert.equal(get('#spacer').style.height, 10000 * height + 'px');
  }
  change('#overscan', 0);
  assert.equal(text('#visibleRange'), '125–136');
  assert.equal(text('#windowOut'), text('#visibleRange'));
  assert.equal(all('.row').length, 12);
  change('#overscan', 20);
  assert.equal(text('#windowOut'), '105–156');
  assert.equal(all('.row').length, 52);
  assert.equal(text('#overscanOut'), '20 行');
  change('#totalCount', 1000, 'change');
  assert.equal(first.isConnected, false);
  assert.equal(active(), 'row-log-1');
  assert.equal(viewport.scrollTop, 0);
  assert.equal(text('#totalRows'), '1,000');
  assert.match(viewport.getAttribute('aria-label'), /1000 条/);
  change('#totalCount', 30000, 'change');
  click('#bottomBtn');
  assert.equal(active(), 'row-log-30000');
  assert.equal(get('#row-log-30000').getAttribute('aria-setsize'), '30000');
  assert.equal(text('#percentValue'), '100%');
  assert.equal(all('.row').length, 31);
  change('#overscan', 0);
  assert.equal(text('#domOut'), '11 行（省 >99.9%）');
});

test('virtual-scroll-lab 320–1440px 工具栏、视口和列按断点切换，默认行高与控件触控区至少 44px', t => {
  for (const width of [320, 390, 560, 561, 768, 900, 901, 1440]) {
    const {get, all, style, click, change} = openList(t, {width});
    const narrow = width <= 560;
    assert.equal(style('.toolbar').display, narrow ? 'grid' : 'flex');
    assert.equal(style('#viewport').height, width > 900 ? '480px' : narrow ? '380px' : '420px');
    assert.equal(style('#viewport').overflow, 'auto');
    assert.equal(style('.svc').display === 'none', narrow);
    assert.equal(style('.row').height, '44px');
    assert.ok(parseFloat(style('.row').gridTemplateColumns) >= 60);
    assert.equal(style('.msg').textOverflow, 'ellipsis');
    for (const el of all('button,#jumpInput,summary,.switch,.ctl input,select,footer a')) {
      assert.ok(parseFloat(style(el).minHeight) >= 44, el.id || el.tagName);
    }
    for (const el of all('button,#jumpInput,.seq,.time,.log-id,.position,.status,output,.readout')) {
      assert.equal(style(el).fontVariantNumeric, 'tabular-nums');
    }
    click('#bottomBtn');
    click('#prependBtn');
    change('#rowHeight', 32);
    assert.equal(style('.row').height, '32px');
    assert.equal(get('#row-log-10000 .seq').firstChild.data.trim(), '#10050');
    const line = selector => parseFloat(style(selector).lineHeight);
    assert.ok(line('.seq') + line('.time') <= 31);
    if (narrow) assert.ok(line('.msg') + line('.log-id') <= 31);
  }
});

test('virtual-scroll-lab 三档反馈与减少动效均不推迟定位、窗口位移和进度，选中条保留', t => {
  const {style} = openList(t);
  assert.match(style('.row').transition, /background-color 120ms/);
  assert.match(style('.seq').transition, /color 160ms/);
  assert.equal(style(':root').getPropertyValue('--motion-slow'), '220ms');
  // happy-dom 不计算伪元素的样式，单独检查选中条和减少动效规则。
  assert.match(html, /\.row::before\s*\{[^}]*border-left:4px solid[^}]*scaleY\(0\)/);
  assert.match(html, /\[aria-selected="true"\]::before\s*\{[^}]*scaleY\(1\)[^}]*transition:transform var\(--motion-slow\)/);
  assert.match(html, /prefers-reduced-motion:reduce\)\s*\{\s*\*,\*::before,\*::after\{transition:none/);
  for (const selector of ['#window', '#progress', '#viewport']) assert.ok(!style(selector).transition);
  const reduced = openList(t, {prefersReducedMotion: 'reduce'});
  reduced.click('#bottomBtn');
  assert.equal(reduced.active(), 'row-log-10000');
  assert.equal(reduced.text('#percentValue'), '100%');
  assert.equal(reduced.style('#viewport').outlineWidth, '3px');
  assert.equal(reduced.style('[aria-selected="true"] .msg').fontWeight, '700');
  for (const selector of ['.row', '.seq', '.btn', '#jumpInput', 'select', '#window', '#progress', '#viewport']) {
    assert.equal(reduced.style(selector).transition, 'none');
  }
});

for (const prefersColorScheme of ['light', 'dark']) {
  test('virtual-scroll-lab ' + prefersColorScheme + ' 文字、焦点环和滚动指示 ≥ 4.5∶1，家族样本与渲染行逐色一致', t => {
    const {document, get, all, style, scroll, flush, click, change} = openList(t, {prefersColorScheme});
    assert.equal(style(':root').colorScheme, prefersColorScheme);
    const page = style('body').backgroundColor;
    const surface = style('.stage').backgroundColor;
    let textMinimum = Infinity;
    function check(fg, bg, isText = true) {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
      if (isText) textMinimum = Math.min(textMinimum, ratio);
      return ratio;
    }
    function checkBox(el) {
      const css = style(el);
      check(css.color, css.backgroundColor);
    }
    click('summary');
    for (const el of all('h1,.source,.sub,summary,.ctl label,output,.switch,.readout,.readout strong,footer,footer a')) {
      check(style(el).color, page);
    }
    for (const el of all('.toolbar label,.position,#visibleRange,#totalRows,#percentValue,.status,.status strong,.note')) {
      check(style(el).color, surface);
    }
    const trackRatio = check(style('#progress').backgroundColor, style('.track').backgroundColor, false);
    for (const el of all('button,input,select,summary,footer a,#viewport')) {
      el.focus();
      assert.ok(document.activeElement === el, el.id || el.tagName);
      const css = style(el);
      assert.equal(css.outlineWidth, '3px', el.id || el.tagName);
      assert.equal(css.outlineStyle, 'solid');
      check(css.outlineColor, el.closest('.stage') ? surface : page, false);
    }
    for (const el of all('button,select,#jumpInput')) {
      checkBox(el);
      el.dataset.hover = '';
      checkBox(el);
      el.dataset.active = '';
      checkBox(el);
      delete el.dataset.active;
      delete el.dataset.hover;
    }
    change('#jumpInput', '1.2');
    click('#jumpBtn');
    checkBox('#jumpInput');
    check(style('#jumpError').color, surface);

    // 此段虚构日志有四种级别，逐行实际选中，并对比静态扫描命中的每组文字及底色。
    scroll(36 * 44);
    flush();
    const actual = new Set();
    const backgrounds = new Set();
    for (const kind of ['info', 'ok', 'warn', 'error']) {
      const row = get('.level.' + kind).closest('.row');
      const msg = row.querySelector('.msg');
      const normalWeight = Number(style(msg).fontWeight);
      for (const selected of [false, true]) {
        if (selected) row.click();
        assert.equal(row.getAttribute('aria-selected'), String(selected));
        for (const hover of [false, true]) {
          row.toggleAttribute('data-hover', hover);
          const bg = style(row).backgroundColor;
          backgrounds.add(bg);
          assert.equal(Number(style(msg).fontWeight) > normalWeight, selected);
          assert.equal(style(msg).textDecoration.includes('underline'), hover);
          check(style(':root').getPropertyValue('--accent'), bg, false);
          for (const el of row.querySelectorAll('.seq,.time,.level,.svc,.msg,.log-id')) {
            const fg = style(el).color;
            const paper = el.matches('.level') ? style(el).backgroundColor : bg;
            check(fg, paper);
            if (selected && !hover) actual.add([el.classList[0], fg, paper].join(' '));
          }
        }
        row.removeAttribute('data-hover');
      }
    }
    assert.equal(backgrounds.size, 4);
    const auditWindow = createWindow(prefersColorScheme);
    t.after(() => auditWindow.happyDOM.close());
    const results = auditDemo(auditWindow, html, prefersColorScheme, (...args) => prepare('virtual-scroll-lab', ...args));
    const samples = results.filter(r => r.selector.startsWith('.row[aria-selected="true"] span.'));
    assert.equal(samples.length, 9);
    assert.deepEqual(new Set(samples.map(r => [r.selector.split(' span.')[1], r.fg, r.bg].join(' '))), actual);
    t.diagnostic('最低文字对比度 ' + textMinimum.toFixed(3) + '∶1，滚动指示 ' + trackRatio.toFixed(3) +
      '∶1，选中样本 ' + Math.min(...samples.map(r => r.ratio)).toFixed(3) + '∶1');
  });
}
