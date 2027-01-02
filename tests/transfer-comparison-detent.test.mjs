import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function openDemo(t, id, width = 320) {
  const window = new Window({width, height: 700, settings: {device: {prefersReducedMotion: 'reduce'}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/components/' + id + '/index.html', import.meta.url), 'utf8');
  const [tag, script] = html.match(/<script>([\s\S]+?)<\/script>/);
  document.write(html.replace(tag, '').replaceAll('@media(', '@media ('));
  document.close();
  window.eval(script);
  const get = selector => document.querySelector(selector);
  const input = (selector, value) => {
    const el = get(selector);
    el.value = value;
    el.dispatchEvent(new window.Event('input', {bubbles: true}));
  };
  return {document, get, input, style: selector => window.getComputedStyle(get(selector))};
}

test('窄屏隐藏勾选不随筛选结果移走，撤销恢复两栏查询和操作焦点', t => {
  const {document, get, input, style} = openDemo(t, 'transfer-picker');
  const left = '#available input[type=search]', right = '#chosen input[type=search]';
  const undo = get('.tools #undo');
  input(right, '海盐');
  get('#available [value="02"]').click();
  input(left, '木刻');
  get('#available .all').click();
  assert.equal(get('#available .hint').textContent, '已选 3，另有 1 件隐藏');
  assert.equal(style('#available .hint').whiteSpace, 'nowrap');
  get('#available .action').click();
  assert.equal(document.activeElement, get('#chosen [value="04"]'));
  assert.equal(get(right).value, '');
  assert.equal(get('#chosen .result #undo'), undo);
  assert.equal(get('#chosen #message').textContent, '已加入 3 件。本期展单共 7 件。');
  assert.equal(style('#undo').minHeight, '44px');
  undo.click();
  assert.equal(get(left).value, '木刻');
  assert.equal(get(right).value, '海盐');
  assert.equal(document.activeElement, get('#available .action'));
  assert.ok(get('#available .all').checked);
  input(left, '');
  assert.ok(get('#available [value="02"]').checked);
  assert.equal(get('.tools #undo'), undo);
  assert.ok(undo.disabled);
});

test('双向连续移动复用唯一的撤销入口，只恢复最近一步，重置清除移动记录', t => {
  const {document, get, input} = openDemo(t, 'transfer-picker');
  const undo = get('#undo');
  get('#chosen .all').click();
  get('#chosen .action').click();
  assert.equal(get('#available .result #undo'), undo);
  assert.ok(get('#chosen [value="01"]').disabled);
  assert.equal(document.activeElement, get('#available [value="07"]'));
  get('#available .all').click();
  input('#available input[type=search]', '12');
  assert.equal(get('#available .hint').textContent, '已选 1，另有 10 件隐藏');
  get('#available .action').click();
  assert.equal(document.querySelectorAll('#undo').length, 1);
  assert.equal(get('#chosen .result #undo'), undo);
  undo.click();
  assert.equal(get('#chosen .total').textContent, '1');
  assert.ok(undo.disabled);
  get('#available .action').click();
  get('#reset').click();
  assert.equal(get('#chosen .total').textContent, '4');
  assert.ok(get('.tools #undo').disabled);
  assert.equal(get('.foot #message').textContent, '本期展单共 4 件。');
});

test('双栏穿梭仍在页首撤销，结果保留在页脚', t => {
  const {get} = openDemo(t, 'transfer-picker', 1440);
  get('#chosen .all').click();
  get('#chosen .action').click();
  assert.equal(get('.tools #undo').disabled, false);
  assert.equal(get('.foot #message').textContent, '已移回 3 件。本期展单共 1 件。');
  get('#undo').click();
  assert.equal(get('#chosen .total').textContent, '4');
});

test('分界深边对两版天空、白芯对深山均有足够对比，裁切和两个端点跟随原生比例', t => {
  const {document, get, input, style} = openDemo(t, 'visual-comparison-slider');
  assert.equal(get('header').firstElementChild.localName, 'h1');
  const marker = style('.divider');
  const edge = marker.getPropertyValue('border-inline').match(/#[0-9a-f]{6}/i)[0];
  assert.equal(marker.backgroundColor, 'white');
  assert.ok(contrastRatio(edge, '#ffffff') >= 3);
  for (const svg of document.querySelectorAll('#stage svg')) {
    const sky = svg.querySelector('rect').getAttribute('fill');
    const mountain = [...svg.querySelectorAll('path[fill^="#"]')].at(-1).getAttribute('fill');
    assert.ok(contrastRatio(edge, sky) >= 3);
    assert.ok(contrastRatio('#ffffff', mountain) >= 3);
  }
  for (const value of [0, 25, 50, 75, 100, 50]) {
    input('#reveal', String(value));
    assert.equal(get('#stage').style.getPropertyValue('--split'), value + '%');
    assert.equal(get('#percentage').textContent, value + '%');
    assert.equal(style('.divider').display === 'none', value === 0 || value === 100);
  }
});

test('停靠读数的单位不拆行，各格下行保留两位小数和同步状态', t => {
  const {document, get, style} = openDemo(t, 'spring-detent-slider');
  assert.deepEqual([...document.querySelectorAll('.metrics span')].map(el => el.textContent),
    ['位置 (段)', '速度 (段/秒)', '状态']);
  for (const index of [1, 2, 3]) {
    const cell = '.metrics div:nth-child(' + index + ')';
    assert.equal(style(cell + ' span').whiteSpace, 'nowrap');
    assert.equal(style(cell).gridTemplateRows, '1fr auto');
  }
  for (const stop of [2, 0, 1]) {
    get('[data-stop="' + stop + '"]').click();
    assert.equal(get('#position').textContent, stop.toFixed(2));
    assert.equal(get('#velocity').textContent, '0.00');
    assert.equal(get('#phase').textContent, '静止');
    assert.equal(get('#knob').getAttribute('aria-valuenow'), String(stop));
  }
});
