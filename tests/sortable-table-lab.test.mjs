import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/sortable-table-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
const initial = Array.from({length:14}, (_, i) => i + 1);

function openTable(t, {width = 1024, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference', empty = false} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 不做命中测试，悬停和按压用等权重的属性选择器模拟。
  document.write(html.replace(script[0], '').replace(/:(hover|active)\b/g, '[data-$1]'));
  document.close();
  const source = empty ? script[1].replace(/const ROWS=\[[\s\S]*?\];/, 'const ROWS=[];') : script[1];
  const api = window.eval(source + '\n;({ROWS,state,setMode,setSort,summary,columnReadout,tieStatsFor,reduced})');
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const style = el => window.getComputedStyle(typeof el === 'string' ? get(el) : el);
  const header = key => get('[data-sort="' + key + '"]');
  const click = selector => get(selector).click();
  const sort = key => header(key).click();
  const order = () => all('#tbody tr[data-id]').map(tr => Number(tr.dataset.id.slice(4)));
  const keys = () => Array.from(api.state.sortKeys, ({key, dir}) => key + ':' + dir);
  return {window, document, get, all, style, header, click, sort, order, keys, api};
}

test('sortable-table-lab 温度按数值三态切换，升降序同值均保留原序，行和表头节点复用', t => {
  const {get, all, sort, order, api, header, document} = openTable(t);
  const rows = all('#tbody tr');
  const raw = JSON.stringify(api.ROWS);
  const temp = header('temp');
  temp.focus();
  assert.deepEqual(order(), initial);
  assert.equal(all('th[aria-sort]').length, 0);
  sort('temp');
  assert.deepEqual(order(), [5,7,12,14,3,4,8,9,10,13,1,2,11,6]);
  assert.equal(get('th[aria-sort]').getAttribute('aria-sort'), 'ascending');
  assert.equal(temp.querySelector('.ind').textContent, '↑');
  assert.match(temp.getAttribute('aria-label'), /温度读数.*主键.*升序.*降序/);
  sort('temp');
  assert.deepEqual(order(), [6,1,2,11,13,9,10,8,3,4,14,12,5,7]);
  assert.equal(get('th[aria-sort]').getAttribute('aria-sort'), 'descending');
  assert.equal(temp.querySelector('.ind').textContent, '↓');
  sort('temp');
  assert.deepEqual(order(), initial);
  assert.equal(all('th[aria-sort],.rank,.ind.on').length, 0);
  assert.ok(header('temp') === temp && document.activeElement === temp);
  assert.ok(all('#tbody tr').every((row, i) => rows[i] === row));
  assert.equal(JSON.stringify(api.ROWS), raw);
  assert.equal(api.summary().sorts, 3);
});

test('sortable-table-lab 单列替换主键，站点、日期、湿度按列类型排序，原序号与设备对应', t => {
  const {sort, keys, order, get, all, api} = openTable(t);
  sort('site');
  assert.deepEqual(order(), [3,4,8,14,1,2,6,11,9,10,13,5,7,12]);
  assert.equal(api.tieStatsFor('site').groups, 4);
  assert.equal(api.columnReadout('temp').tieRows, 9);
  sort('updated');
  assert.deepEqual(keys(), ['updated:asc']);
  assert.equal(order()[0], 5);
  assert.equal(order().at(-1), 13);
  assert.equal(get('th[aria-sort] button').dataset.sort, 'updated');
  sort('humidity');
  assert.equal(order()[0], 6);
  assert.equal(order().at(-1), 5);
  assert.deepEqual(all('#tbody .orig').map(el => el.textContent), order().map(i => '原 #' + i));
  assert.equal(all('th[aria-sort]').length, 1);
});

test('sortable-table-lab 多列追加与原地翻转，移除主键后顺位提升，切回单列只留主键', t => {
  const {click, sort, keys, order, all, get, header, api} = openTable(t);
  click('[data-mode="multi"]');
  sort('site');
  sort('temp');
  assert.deepEqual(order(), [14,3,4,8,1,2,11,6,9,10,13,5,7,12]);
  assert.equal(all('th[aria-sort]').length, 1);
  assert.equal(header('temp').querySelector('.rank').textContent, '2');
  assert.match(header('temp').getAttribute('aria-label'), /第 2 键，升序/);
  sort('temp');
  assert.deepEqual(keys(), ['site:asc','temp:desc']);
  assert.deepEqual(order().slice(0, 4), [8,3,4,14]);
  sort('site');
  assert.equal(get('th[aria-sort]').getAttribute('aria-sort'), 'descending');
  sort('site');
  assert.equal(get('th[aria-sort] button').dataset.sort, 'temp');
  assert.equal(get('.rank').textContent, '1');
  assert.doesNotMatch(get('#feedback').textContent, /所属站点/);
  sort('humidity');
  sort('updated');
  click('[data-mode="single"]');
  assert.deepEqual(keys(), ['temp:desc']);
  assert.equal(api.summary().truncations, 2);
  assert.equal(all('.rank').length, 0);
  assert.match(get('#feedback').textContent, /舍弃 2 个次键/);
  assert.equal(get('[aria-pressed="true"][data-mode]').dataset.mode, 'single');
});

test('sortable-table-lab 行按设备跟踪，清除只恢复排序，复位同时清除选择与统计', t => {
  const {click, get, sort, api, order, document} = openTable(t);
  const device = get('[data-id="dev-05"]');
  const button = device.querySelector('button');
  device.querySelector('td.num').click();
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  sort('temp');
  assert.ok(get('#tbody tr:first-child') === device && get('#tbody .selected') === device);
  const clear = get('#clear-sort');
  clear.focus();
  clear.click();
  assert.ok(document.activeElement === clear);
  assert.equal(clear.getAttribute('aria-disabled'), 'true');
  clear.click();
  assert.deepEqual(order(), initial);
  assert.equal(api.summary().clears, 1);
  assert.equal(api.state.selectedId, 'dev-05');
  button.click();
  assert.equal(api.state.selectedId, null);
  button.click();
  click('[data-id="dev-03"] button');
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.equal(get('tr.selected').dataset.id, 'dev-03');
  click('#reset-all');
  assert.equal(get('tr.selected'), null);
  assert.equal(api.summary().sorts, 0);
  assert.equal(api.summary().clears, 0);
});

test('sortable-table-lab 未知列和未知方式分别拦截，保持现有排序与统计读数', t => {
  const {api, get, sort, order, keys, click} = openTable(t);
  sort('temp');
  const before = order();
  assert.equal(api.setSort('missing'), false);
  assert.match(get('.feedback.warn').textContent, /bad-column/);
  assert.equal(api.setMode('other'), false);
  assert.match(get('.feedback.warn').textContent, /bad-mode/);
  assert.deepEqual(keys(), ['temp:asc']);
  assert.deepEqual(order(), before);
  assert.equal(api.summary().sorts, 1);
  assert.equal(api.summary().badMode, 1);
  assert.equal(api.summary().badColumn, 1);
  assert.match(get('#stats').textContent, /2 次拦截/);
  click('#reset-all');
  assert.equal(api.summary().rejects, 0);
});

test('sortable-table-lab 表头使用原生按钮，焦点与箭头占位稳定，数值、日期和同值组右对齐', t => {
  const {get, all, header, style, document, sort} = openTable(t);
  assert.deepEqual(all('thead .sort-btn').map(b => b.dataset.sort), ['name','site','temp','humidity','updated']);
  for (const button of all('.sort-btn')) {
    assert.equal(button.tagName, 'BUTTON');
    assert.equal(button.type, 'button');
    assert.equal(button.tabIndex, 0);
    assert.equal(button.closest('th').scope, 'col');
    assert.equal(button.querySelector('.signal').getAttribute('aria-hidden'), 'true');
    assert.match(button.getAttribute('aria-label'), /未排序/);
    assert.equal(style(button.querySelector('.ind')).opacity, '0');
  }
  const button = header('site');
  const signal = button.querySelector('.signal');
  const space = style(signal).flexBasis;
  assert.ok(parseFloat(space) >= 36);
  button.focus();
  button.dataset.hover = '';
  assert.equal(style(signal.querySelector('.ind')).opacity, '1');
  sort('site');
  assert.ok(document.activeElement === button && button.querySelector('.signal') === signal);
  assert.equal(style(signal).flexBasis, space);
  assert.ok(Number(style(button).fontWeight) > Number(style(header('temp')).fontWeight));
  assert.equal(style(button).outlineWidth, '3px');
  assert.equal(style(button).outlineOffset, '-4px');
  assert.equal(style('#data-table').tableLayout, 'fixed');
  for (const cell of all('.num')) {
    assert.equal(style(cell).textAlign, 'right');
    assert.equal(style(cell).fontVariantNumeric, 'tabular-nums');
  }
  assert.equal(all('#tbody td.num').length, 14 * 3);
  assert.equal(get('[data-id="dev-03"] td.num').textContent, '12.0°C');
  assert.equal(get('[data-id="dev-03"] td:nth-child(4)').textContent, '63%');
});

test('sortable-table-lab 160ms 内只播报最终结论，取消最后一个排序键不再宣称已排序', t => {
  const {window, sort, get, click} = openTable(t);
  const pending = new Map();
  let id = 0;
  t.mock.method(window, 'setTimeout', (fn, delay) => {
    pending.set(++id, {fn, delay});
    return id;
  });
  t.mock.method(window, 'clearTimeout', job => pending.delete(job));
  function flush() {
    assert.equal(pending.size, 1);
    const [{fn, delay}] = pending.values();
    assert.equal(delay, 160);
    pending.clear();
    fn();
    return get('#live').textContent;
  }
  assert.equal(get('#live').getAttribute('aria-live'), 'polite');
  assert.equal(get('#live').getAttribute('aria-atomic'), 'true');
  sort('site');
  sort('temp');
  sort('temp');
  assert.equal(get('#live').textContent, '');
  assert.match(flush(), /温度读数 降序.*4 组同值/);
  sort('temp');
  assert.match(flush(), /^未排序/);
  sort('temp');
  click('#clear-sort');
  assert.match(flush(), /已清除排序/);
  click('#clear-sort');
  assert.equal(pending.size, 0);
});

function trackMoves(t, lab) {
  // 模拟行盒和动画中途的实际位置，校验先读取、再取消和重新测量的次序。
  const rows = lab.all('#tbody tr');
  const moves = [];
  for (const row of rows) {
    t.mock.method(row, 'getBoundingClientRect', () => {
      const position = [...row.parentElement.children].indexOf(row);
      return {top:position * 45 + (moves.find(move => move.row === row && !move.cancelled)?.offset ?? 0)};
    });
    t.mock.method(row, 'animate', (frames, options) => {
      const move = {row, frames, options, offset:0, cancelled:false, cancel() {this.cancelled = true;}};
      moves.push(move);
      return move;
    });
  }
  return moves;
}

test('sortable-table-lab 连续改序从当前帧续接，无位移或切换方式不重播，切到减少动效立即停止', t => {
  const lab = openTable(t);
  const {get, sort, click, style, api, window} = lab;
  const moves = trackMoves(t, lab);
  const device = get('[data-id="dev-05"]');
  assert.match(style('.sort-btn').transition, /120ms/);
  assert.match(style('.ind').transition, /160ms/);
  sort('temp');
  const first = moves.find(m => m.row === device);
  assert.equal(first.options.duration, 220);
  assert.equal(first.frames[0].transform, 'translateY(180px)');
  assert.equal(first.frames.at(-1).transform, 'translateY(0)');
  first.offset = 72;
  const count = moves.length;
  click('[data-mode="multi"]');
  assert.equal(moves.length, count);
  assert.equal(first.cancelled, false);
  sort('temp');
  const next = moves.slice(count).find(m => m.row === device);
  assert.ok(first.cancelled);
  assert.equal(next.frames[0].transform, 'translateY(' + (72 - 12 * 45) + 'px)');
  Object.defineProperty(api.reduced, 'matches', {value:true});
  api.reduced.dispatchEvent(new window.Event('change'));
  assert.ok(moves.every(m => m.cancelled));
});

test('sortable-table-lab 减少动效下立即重排，保留方向与焦点反馈', t => {
  const lab = openTable(t, {prefersReducedMotion:'reduce'});
  const {sort, order, header, style} = lab;
  const moves = trackMoves(t, lab);
  header('temp').focus();
  sort('temp');
  assert.equal(order()[0], 5);
  assert.equal(moves.length, 0);
  assert.equal(style('.ind.on').opacity, '1');
  assert.equal(style(header('temp')).outlineWidth, '3px');
  for (const selector of ['.sort-btn','.row-select','.act','.ind','#tbody tr']) {
    assert.equal(style(selector).transition, 'none');
  }
});

test('sortable-table-lab 无记录时保留列标题和空态，排序不可用，读数不虚报行数', t => {
  const {all, get, click, api} = openTable(t, {empty:true});
  assert.equal(get('#record-count').textContent, '0 台设备');
  assert.equal(get('#tbody .empty').colSpan, 5);
  assert.match(get('#tbody .empty').textContent, /暂无设备记录/);
  assert.equal(all('.sort-btn:disabled').length, 5);
  click('[data-sort="temp"]');
  assert.equal(api.setSort('temp'), false);
  assert.equal(api.summary().sorts, 0);
  assert.equal(all('th[aria-sort],.rank,.row-select').length, 0);
  assert.equal(get('#clear-sort').getAttribute('aria-disabled'), 'true');
  assert.equal(get('#item-table').textContent.includes('14 行'), false);
});

test('sortable-table-lab 320 至 1440px 保留独立横向滚动区与 44px 触控目标', t => {
  for (const width of [320,390,600,601,768,1440]) {
    const {all, style, get} = openTable(t, {width});
    assert.equal(style('.toolbar').display, width <= 600 ? 'grid' : 'flex');
    for (const wrapper of all('.table-scroll')) {
      assert.equal(style(wrapper).overflowX, 'auto');
      assert.equal(wrapper.tabIndex, 0);
      assert.ok(wrapper.getAttribute('aria-label'));
    }
    assert.equal(style('#data-table').minWidth, '704px');
    for (const el of all('button, summary, footer a')) {
      assert.ok(parseFloat(style(el).minHeight) >= 44, el.textContent);
      if (el.tagName === 'BUTTON') assert.ok(parseFloat(style(el).minWidth) >= 44);
    }
    assert.ok(get('details').contains(get('#stats')));
    assert.equal(get('details').open, false);
  }
});

for (const prefersColorScheme of ['light', 'dark']) {
  test('sortable-table-lab ' + prefersColorScheme + ' 表头、箭头、键位、行状态、读数及焦点环对比度 ≥ 4.5∶1', t => {
    const {get, all, sort, click, style, api, header} = openTable(t, {prefersColorScheme});
    let minimum = Infinity;
    const aa = (fg, bg) => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
      minimum = Math.min(minimum, ratio);
    };
    const root = style(':root');
    assert.equal(root.colorScheme, prefersColorScheme);
    const page = style('body').backgroundColor;
    const surface = style('.card').backgroundColor;
    const focus = root.getPropertyValue('--accent');
    aa(focus, page);
    aa(focus, surface);
    click('summary');
    for (const node of all('h1,.sub,#record-count,summary,.stats b,.stats span,.muted,footer,footer a,.items th,.items td')) {
      aa(style(node).color, page);
    }
    function checkBox(el, parent) {
      const css = style(el);
      const bg = css.backgroundColor === 'transparent' ? parent : css.backgroundColor;
      aa(css.color, bg);
      return bg;
    }
    checkBox('#clear-sort');
    checkBox('.feedback');
    click('[data-mode="multi"]');
    sort('site');
    sort('temp');
    for (const node of all('.tag,.feedback')) checkBox(node);
    api.setSort('invalid');
    checkBox('.feedback.warn');
    for (const button of all('.sort-btn,.act')) {
      const colors = new Set();
      button.focus();
      for (const mode of ['normal','hover','active']) {
        if (mode !== 'normal') button.dataset[mode] = '';
        const bg = checkBox(button, surface);
        colors.add(bg);
        if (button.matches('.sort-btn')) {
          for (const el of button.querySelectorAll('.ind,.rank')) aa(style(el).color, bg);
          if (mode !== 'normal') {
            assert.equal(style(button).outlineStyle, 'solid');
            aa(style(button).outlineColor, bg);
          }
        }
      }
      assert.ok(colors.size >= 2);
      delete button.dataset.hover;
      delete button.dataset.active;
    }
    assert.ok(Number(style(header('temp')).fontWeight) > Number(style(header('name')).fontWeight));
    const row = get('#tbody tr');
    const selected = row.querySelector('.row-select');
    const backgrounds = new Set();
    function checkRow(tr) {
      const bg = style(tr).backgroundColor;
      backgrounds.add(bg);
      for (const el of tr.querySelectorAll('td,.orig,.row-select')) aa(style(el).color, bg);
      aa(focus, bg);
    }
    checkRow(row);
    checkRow(get('#tbody tr:nth-child(2)'));
    row.dataset.hover = '';
    checkRow(row);
    selected.focus();
    selected.click();
    assert.equal(style(selected).outlineWidth, '3px');
    assert.equal(style(selected.querySelector('.check')).visibility, 'visible');
    checkRow(row);
    delete row.dataset.hover;
    checkRow(row);
    assert.equal(backgrounds.size, 5);
    const empty = openTable(t, {prefersColorScheme, empty:true});
    aa(empty.style('.empty').color, empty.style('#tbody tr').backgroundColor);
    aa(empty.style('.sort-btn').color, empty.style('.sort-btn').backgroundColor);
    t.diagnostic('最低对比度 ' + minimum.toFixed(3) + '∶1');
  });
}
