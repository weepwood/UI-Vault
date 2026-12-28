import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {auditDemo,createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const html = await readFile(new URL('../demos/curated/sudoku-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(script);

function openSudoku(t, {width = 1200, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings:{device:{prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [], timers = new Map();
  let id = 0;
  window.addEventListener('error', event => errors.push(event.message));
  window.setInterval = (callback, delay) => {
    timers.set(++id, {callback, delay});
    return id;
  };
  window.clearInterval = timer => timers.delete(timer);
  t.after(async () => {
    timers.clear();
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 没有命中测试。只模拟瞬时伪类，保留原始焦点、按键和点击事件。
  document.write(html.replace(script[0], '').replace(/:(hover|active|focus-visible)\b/g, '[data-$1]'));
  document.close();
  document.addEventListener('focus', e => e.target.setAttribute('data-focus-visible',''), true);
  document.addEventListener('blur', e => e.target.removeAttribute('data-focus-visible'), true);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const cell = i => get('[data-cell="' + i + '"]');
  const style = target => window.getComputedStyle(typeof target === 'string' ? get(target) : target);
  const key = (name, options = {}) => {
    const event = new window.KeyboardEvent('keydown', {key:name,bubbles:true,cancelable:true,...options});
    document.activeElement.dispatchEvent(event);
    return event;
  };
  window.eval(script[1]);
  return {window, document, timers, get, all, cell, style, key};
}

test('sudoku-lab 9 行 9 列，外框与宫线加粗，格线和数字保持独立层级', t => {
  const {get, all, cell, style} = openSudoku(t);
  const rows = all('#board[role="grid"] > [role="row"]');
  assert.equal(rows.length, 9);
  for (const row of rows) assert.equal(row.querySelectorAll(':scope > [role="gridcell"]').length, 9);
  assert.equal(style('#board').borderTopWidth, '3px');
  assert.equal(style(cell(0)).borderRightWidth, '1px');
  assert.equal(style(cell(0)).borderBottomWidth, '1px');
  assert.notEqual(style(cell(0)).borderRightColor, style(cell(2)).borderRightColor);
  for (const i of [2,5,20,50,74,77]) assert.equal(style(cell(i)).borderRightWidth, '3px');
  for (const i of [18,26,45,53]) assert.equal(style(cell(i)).borderBottomWidth, '3px');
  assert.equal(all('.box-r').length, 18);
  assert.equal(all('.box-b').length, 18);
  assert.equal(all('.given').length, 30);
  assert.equal(all('.peer').length, 20);
  assert.equal(get('#board').getAttribute('aria-describedby'), 'keyboard-help');
  for (const selector of ['.cell','.stats b','.pad button','.pad small','#progress-info','#feedback']) {
    assert.equal(style(selector).fontVariantNumeric, 'tabular-nums', selector);
  }
});

test('sudoku-lab 402px 起可容纳九个 44px 格子，窄屏保留九列和大号数字键', t => {
  for (const width of [320,390,402,521,768,900]) {
    const {style, all} = openSudoku(t,{width});
    assert.match(style('[role="row"]').gridTemplateColumns, /^repeat\(9,/);
    assert.match(style('.pad').gridTemplateColumns, width <= 520 ? /^repeat\(3,/ : /^repeat\(9,/);
    assert.equal(style('.grid').gridTemplateColumns.includes('300px'), width >= 900);
    for (const target of all('button:not(.cell),.selected,.given:first-child')) {
      const min = width < 402 && target.matches('.cell') ? 0 : 44;
      assert.equal(parseFloat(style(target).minWidth), min, target.className);
      assert.equal(parseFloat(style(target).minHeight), min, target.className);
    }
  }
});

test('sudoku-lab 方向键和数字键复用同一焦点，边界不跨行，保留浏览器组合键', t => {
  const {document, all, get, cell, style, key} = openSudoku(t);
  const selected = i => {
    assert.ok(document.activeElement === cell(i));
    assert.ok(get('.cell.selected[aria-selected="true"]') === cell(i));
    assert.equal(all('#board [tabindex="0"]').length, 1);
    assert.equal(cell(i).tabIndex, 0);
  };
  const first = cell(2);
  first.focus();
  selected(2);
  assert.equal(style(first).outlineStyle, 'dashed');
  assert.match(style(first).boxShadow, /inset.*3px/);
  assert.ok(key('ArrowRight').defaultPrevented);
  selected(3);
  key('ArrowDown');
  selected(12);
  key('ArrowUp');
  key('ArrowLeft');
  assert.equal(key('4',{ctrlKey:true}).defaultPrevented, false);
  assert.equal(first.textContent, '');
  key('4');
  selected(2);
  assert.ok(first === cell(2));
  assert.equal(first.textContent, '4');
  key('Backspace');
  assert.equal(first.textContent, '');
  cell(0).click();
  key('ArrowLeft');
  key('ArrowUp');
  selected(0);
  key('1');
  assert.equal(cell(0).textContent, '5');
  assert.match(get('#live').textContent, /不可修改/);
  cell(80).click();
  key('ArrowRight');
  key('ArrowDown');
  selected(80);
});

test('sudoku-lab 同数下划线、冲突角标和选中框能共存，错误与冲突分开计数', t => {
  const {get, all, cell, key, style} = openSudoku(t);
  cell(2).focus();
  key('1');
  assert.ok(cell(2).matches('.wrong:not(.conflict)'));
  assert.match(cell(2).getAttribute('aria-label'), /与答案不符/);
  assert.equal(all('.conflict').length, 0);
  key('5');
  assert.equal(all('.conflict').length, 2);
  assert.ok(cell(2).matches('.selected.conflict'));
  assert.ok(cell(0).matches('.given.same.conflict'));
  assert.match(style(cell(0)).textDecoration, /underline/);
  assert.match(cell(0).getAttribute('aria-label'), /同数，冲突/);
  assert.match(cell(2).getAttribute('aria-label'), /冲突，与答案不符/);
  assert.match(style(cell(2)).boxShadow, /inset.*3px/);
  assert.match(html, /\.cell\.conflict::after\{content:"!"/);
  assert.match(html, /\.cell\.wrong::after\{content:"×"/);
  assert.deepEqual(all('#stats b').slice(1).map(node => node.textContent), ['2','0','2']);
  key('U');
  assert.equal(all('.conflict').length, 0);
  assert.equal(cell(2).textContent, '1');
  key('Delete');
  assert.equal(cell(2).textContent, '');
  assert.match(get('#feedback').textContent, /擦除/);
});

test('sudoku-lab 笔记清理、提示锁定与撤销还原候选和焦点', t => {
  const {document, get, cell, key, style} = openSudoku(t);
  cell(2).focus();
  key('N');
  key('4');
  key('6');
  assert.equal(get('#notes-mode').getAttribute('aria-pressed'), 'true');
  assert.equal(get('.notes').textContent, '46');
  assert.equal(style('.notes i').fontVariantNumeric, 'tabular-nums');
  key('ArrowRight');
  key('n');
  key('6');
  assert.equal(get('.notes').textContent, '4');
  key('u');
  assert.equal(get('.notes').textContent, '46');
  key('ArrowLeft');
  key('h');
  assert.ok(document.activeElement === cell(2));
  assert.equal(cell(2).textContent, '4');
  assert.equal(cell(2).getAttribute('aria-readonly'), 'true');
  assert.match(cell(2).getAttribute('aria-label'), /提示 4，已锁定/);
  key('0');
  assert.match(get('#live').textContent, /不可擦除/);
  key('H');
  assert.ok(document.activeElement === cell(3));
  key('u');
  key('u');
  assert.equal(get('.notes').textContent, '46');
  assert.equal(cell(2).getAttribute('aria-readonly'), 'false');
});

test('sudoku-lab 难度、关卡和数字键盘操作后焦点稳定，完成时停表且可撤销', t => {
  const {get, all, document, timers} = openSudoku(t);
  for (const selector of ['[data-level="hard"]','[data-puzzle="s6"]','[data-digit="3"]']) {
    const button = get(selector);
    button.focus();
    button.click();
    assert.ok(button === document.activeElement && button === get(selector), selector);
  }
  assert.equal(all('.puzzle').length, 2);
  assert.equal(all('.given').length, 21);
  assert.match(get('#board-title').textContent, /雾岭一局/);
  get('#reset').click();
  assert.equal(all('.puzzle').length, 6);
  assert.equal(get('#undo').disabled, true);
  get('#toggle-timer').click();
  const hint = get('#hint');
  hint.focus();
  for (let n=0; n<51; n++) hint.click();
  assert.equal(timers.size, 0);
  assert.match(get('.feedback.ok').textContent, /完成/);
  assert.equal(get('#progress-bar').style.width, '100%');
  assert.ok(document.activeElement === get('.selected'));
  assert.equal(all('.pad button.done:disabled').length, 9);
  assert.equal(get('#advance-timer').disabled, true);
  get('#undo').click();
  assert.equal(hint.disabled, false);
  assert.match(get('#progress-info').textContent, /还差 1 格/);
});

test('sudoku-lab 三档动效、按钮状态和减少动效下的手动计时', t => {
  for (const reduced of [false,true]) {
    const {window, get, style, timers} = openSudoku(t, {prefersReducedMotion:reduced?'reduce':'no-preference'});
    const digit = get('[data-digit="4"]');
    const normal = style(digit).backgroundColor;
    digit.setAttribute('data-hover','');
    assert.notEqual(style(digit).backgroundColor, normal);
    digit.setAttribute('data-active','');
    assert.equal(style(digit).transform, reduced?'none':'translateY(1px)');
    digit.focus();
    assert.equal(style(digit).outlineStyle, 'solid');
    assert.equal(style('#undo').cursor, 'not-allowed');
    assert.equal(style('#undo').borderStyle, 'dashed');
    if (reduced) {
      for (const selector of ['.cell','.chip','.puzzle','.pad button','#notes-mode','#progress-bar']) {
        assert.equal(style(selector).transition, 'none', selector);
      }
    } else {
      assert.match(style('.cell').transition, /background-color 120ms/);
      assert.match(style(digit).transition, /transform 160ms/);
      assert.match(style('.cell').transition, /box-shadow 220ms/);
      assert.match(style('#progress-bar').transition, /width 220ms/);
    }
    // happy-dom 的 MediaQueryList 在首次 resize 时才记录初始偏好。
    window.dispatchEvent(new window.Event('resize'));
    get('#toggle-timer').click();
    if (!reduced) {
      assert.equal(timers.size, 1);
      const timer = [...timers.values()][0];
      assert.equal(timer.delay, 1000);
      timer.callback();
      assert.equal(get('#stats b').textContent, '00:01');
      window.happyDOM.settings.device.prefersReducedMotion = 'reduce';
      window.dispatchEvent(new window.Event('resize'));
      assert.match(get('#live').textContent, /手动/);
    }
    assert.equal(timers.size, 0);
    get('#advance-timer').click();
    assert.equal(get('#stats b').textContent, reduced?'00:10':'00:11');
    window.happyDOM.settings.device.prefersReducedMotion = 'no-preference';
    window.dispatchEvent(new window.Event('resize'));
    assert.equal(timers.size, 1);
    get('#toggle-timer').click();
    assert.equal(timers.size, 0);
  }
});

test('sudoku-lab 浅深主题下普通、同数、冲突、候选、完成与控件文字对比度 ≥ 4.5:1', t => {
  for (const prefersColorScheme of ['light','dark']) {
    const {get, all, cell, key, style} = openSudoku(t, {prefersColorScheme});
    const check = (target, background = target, property = 'color') => {
      const ink = style(target)[property], paper = style(background).backgroundColor;
      const ratio = contrastRatio(ink, paper);
      assert.ok(ratio >= 4.5, [prefersColorScheme, target.className || target, ink, paper, ratio].join(' '));
    };
    for (const selector of ['h1','.sub','.muted','#keyboard-help','.stats b','.stats span','footer','footer a']) {
      check(selector,'body');
    }
    check('#board-title','.play');
    check('#board-help','.play');
    check('#feedback');
    for (const button of all('.act,.pad button,.chip,.puzzle')) {
      for (const state of ['', 'hover','active','focus-visible']) {
        if (state) button.setAttribute('data-' + state,'');
        const surface = style(button).backgroundColor === 'transparent' ? 'body' : button;
        check(button, surface);
        for (const text of button.querySelectorAll('small,b,span')) check(text, surface);
        if (state) button.removeAttribute('data-' + state);
      }
    }
    cell(2).focus();
    key('n');
    key('4');
    check('.notes i',cell(2));
    check('#notes-mode');
    key('ArrowRight');
    check('.notes i',cell(2));
    key('n');
    key('2');
    check('.wrong');
    key('5');
    check('.feedback.bad');
    check('.same.conflict');
    check('.selected.conflict');
    key('h');
    check('.hinted');
    check('.same');
    for (const target of all('.cell')) {
      check(target);
      check(cell(0),target,'borderRightColor');
      check(cell(2),target,'borderRightColor');
    }
    for (let n=0; n<50; n++) get('#hint').click();
    check('.feedback.ok');
    check('.pad .done');
    check('.pad .done small','.pad .done');
  }
});

test('sudoku-lab 选中样本覆盖给定、手填、提示、冲突、错数及笔记，保留关卡与模式选择', t => {
  for (const theme of ['light','dark']) {
    const window = createWindow(theme);
    t.after(() => window.happyDOM.close());
    const rows = auditDemo(window, html, theme, (...args) => prepare('sudoku-lab', ...args));
    for (const row of rows) assert.ok(row.ratio >= 4.5, theme + ' ' + JSON.stringify(row));
    for (const selector of ['.cell.selected','.cell[aria-selected="true"]']) {
      assert.equal(rows.filter(row => row.selector === selector).length, 5, theme + ' ' + selector);
      assert.ok(rows.some(row => row.selector === selector + ' i'));
    }
    for (const selector of ['.chip[aria-pressed="true"]','button.act[aria-pressed="true"]',
      '.puzzle[aria-pressed="true"] b','.puzzle[aria-pressed="true"] span']) {
      assert.ok(rows.some(row => row.selector === selector), theme + ' ' + selector);
    }
  }
});
