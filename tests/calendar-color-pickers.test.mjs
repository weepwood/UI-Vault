import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio, relativeLuminance} from '../scripts/lib/contrast.mjs';

function openPicker(t, path) {
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 320, height: 700, settings: {device: {prefersReducedMotion: 'reduce'}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // 固定本地正午，避免跨时区或跨月运行改变 1 月 1 日的禁用态。
  window.Date = class extends window.Date {
    constructor(...args) {
      super(...(args.length ? args : [2027, 0, 2, 12]));
    }
  };
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => {
    const element = document.querySelector(selector);
    assert.ok(element, selector);
    return element;
  };
  const key = (element, key) => element.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true})
  );
  return {window, document, get, key};
}

function calendar(t) {
  const demo = openPicker(t, 'components/calendar-picker');
  const day = (month, date) => demo.get('.day[aria-label^="2027 年 ' + month + ' 月 ' + date + ' 日 "]');
  const readout = () => demo.get('#readout').textContent;
  return {...demo, day, readout};
}

test('日历从二月回到一月，过去日和邻月残格都不能用回车或空格提交缓存日期', t => {
  const {get, document, day, readout, key} = calendar(t);
  get('#next').click();
  day(2, 1).click();
  get('#prev').click();
  assert.equal(readout(), '已选 2027 年 2 月 1 日 星期一。');
  const before = readout();
  for (const cell of [day(1, 1), day(2, 1), day(2, 7)]) {
    assert.equal(cell.getAttribute('aria-disabled'), 'true');
    cell.focus();
    assert.equal(document.activeElement, cell);
    cell.click();
    for (const action of ['Enter', ' ']) {
      key(cell, action);
      assert.equal(readout(), before);
      assert.equal(document.activeElement, cell);
      assert.equal(get('.day[tabindex="0"]'), day(1, 2));
    }
  }
});

test('日历七列均能按日期提交，切月夹取与 Home 只改变焦点', t => {
  const {document, day, readout, key} = calendar(t);
  assert.equal(document.querySelectorAll('.day').length, 42);
  for (let d = 4; d <= 10; d++) {
    day(1, d).click();
    assert.equal(document.activeElement, day(1, d));
    assert.equal(day(1, d).getAttribute('aria-selected'), 'true');
    assert.ok(readout().includes('1 月 ' + d + ' 日 '));
  }
  day(1, 31).click();
  const before = readout();
  for (const [action, month, date] of [['PageDown', 2, 28], ['ArrowRight', 3, 1], ['Home', 1, 2]]) {
    key(document.activeElement, action);
    assert.equal(document.activeElement, day(month, date));
    assert.equal(document.querySelectorAll('.day[tabindex="0"]').length, 1);
    assert.equal(readout(), before);
  }
});

function colorPicker(t) {
  const demo = openPicker(t, 'curated/color-picker-lab');
  const field = demo.get('#hex-input');
  const apply = (code, enter = true) => {
    field.value = code;
    if (enter) demo.key(field, 'Enter');
    else demo.get('#hex-apply').click();
  };
  const history = () => Array.from(demo.document.querySelectorAll('[data-history]'), b => b.title);
  return {...demo, apply, history};
}

test('HEX 输入、色块、RGB、亮度、历史与三种背景的四项判定使用同一原色', t => {
  const {get, apply, history, document} = colorPicker(t);
  const rows = () => [...document.querySelectorAll('#contrast-table tr')].slice(1);
  for (const [index, code] of ['#6E7A7A', '#0F62FE', '#010101', '#FF0001'].entries()) {
    apply(code, index % 2 === 0);
    assert.equal(get('#big-hex').textContent, code);
    assert.equal(history()[0], code);
    const rgb = 'rgb(' + [...Buffer.from(code.slice(1), 'hex')].join(', ') + ')';
    assert.ok(get('#big-fmt').textContent.includes(rgb));
    assert.ok(get('#big-fmt').textContent.includes(relativeLuminance(code).toFixed(4)));
    assert.ok(get('#feedback').textContent.includes(code));
    const backgrounds = ['#FFFFFF', '#151923', '#1064FE'];
    assert.equal(rows().length, backgrounds.length);
    rows().forEach((row, i) => {
      const [label, value, ...tags] = Array.from(row.querySelectorAll('td'), cell => cell.textContent);
      const ratio = contrastRatio(code, backgrounds[i]);
      assert.ok(label.includes(backgrounds[i]));
      assert.equal(value, ratio.toFixed(2) + ':1');
      assert.deepEqual(tags, [4.5, 3, 7, 4.5].map(limit => ratio >= limit ? '通过' : '未达'));
      assert.equal(document.querySelectorAll('.sample-pair')[i].textContent, code + ' / ' + backgrounds[i]);
    });
  }
});

test('纸面白的显示值同为 4.50 时，正文 AA 和大文本 AAA 仍按原始比值判定', t => {
  const {apply, get} = colorPicker(t);
  for (const [code, verdict] of [['#5A7C86', '通过'], ['#5A7C87', '未达']]) {
    apply(code);
    const row = get('#contrast-table tr:nth-child(2)');
    assert.equal(row.querySelector('.num').textContent, '4.50:1');
    assert.equal(row.querySelector('td:nth-child(3)').textContent, verdict);
    assert.equal(row.querySelector('td:last-child').textContent, verdict);
    const table = get('#contrast-table').textContent;
    get('#raw-samples').click();
    assert.equal(get('#contrast-table').textContent, table);
    get('#raw-samples').click();
  }
});

test('回取、重复提交和拒绝坏输入保留原色，步进往返不量化未改通道', t => {
  const {apply, get, history, document} = colorPicker(t);
  apply(' 6e7a7a ');
  apply('#6E7A7A', false);
  apply('F09');
  apply('xy123');
  assert.equal(get('#hex-input').value, 'xy123');
  assert.deepEqual(history(), ['#FF0099', '#6E7A7A']);
  assert.equal(get('#big-hex').textContent, '#FF0099');
  get('[title="#6E7A7A"]').click();
  assert.equal(document.activeElement.title, '#6E7A7A');
  assert.deepEqual(history(), ['#6E7A7A', '#FF0099']);
  get('[data-ch="h"][data-step="1"]').click();
  get('[data-ch="h"][data-step="-1"]').click();
  assert.equal(get('#big-hex').textContent, '#6E7A7A');
  assert.equal(history().filter(code => code === '#6E7A7A').length, 1);
});
