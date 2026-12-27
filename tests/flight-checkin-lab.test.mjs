import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/flight-checkin-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openCabin(t, {width = 1440, prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  for (const id of ['confirmDoc', 'confirmDanger', 'nextBtn']) document.getElementById(id).click();
  return window;
}

function hex(color) {
  return color.replace(/^#([\da-f])([\da-f])([\da-f])$/i, '#$1$1$2$2$3$3');
}

function assertReadable(style, label) {
  const ratio = contrastRatio(hex(style.color), hex(style.backgroundColor));
  assert.ok(ratio >= 4.5, `${label}文字对比度仅 ${ratio.toFixed(2)}:1`);
}

for (const [width, fontSize] of [[320, '12px'], [1440, '14px']]) {
  test(`flight-checkin-lab 在 ${width}px 下四个分区的可选与选中座位文字均满足 AA`, t => {
    const window = openCabin(t, {width});
    const {document} = window;
    // 确认媒体查询确实参与了样式计算，避免两个视口都只测到桌面规则。
    assert.equal(window.getComputedStyle(document.querySelector('.seat')).fontSize, fontSize);
    for (const zone of ['exit', 'extra', 'front', 'free']) {
      const seat = document.querySelector(`.seat[data-zone="${zone}"]:not([disabled])`);
      assert.ok(seat, `${zone} 分区应有可选座位`);
      const id = seat.dataset.seat;
      const normal = window.getComputedStyle(seat);
      assertReadable(normal, `${id} 可选`);
      const normalWeight = normal.fontWeight;
      seat.click();
      // 点选会重绘机舱。移走焦点，检查持久选中态，避免交互时的临时颜色掩盖错误。
      document.getElementById('randomSeat').focus();
      const selection = document.querySelectorAll('.seat[aria-selected="true"]');
      assert.equal(selection.length, 1);
      const selected = selection[0];
      assert.equal(selected.dataset.seat, id);
      const style = window.getComputedStyle(selected);
      assertReadable(style, `${id} 选中`);
      assert.notEqual(style.fontWeight, normalWeight, '选中与可选座位还应有字重差异');
      assert.equal(!!document.getElementById('exitAck'), zone === 'exit');
    }
  });
}

test('flight-checkin-lab 焦点跨过已占用的 7B，保留 7A 的选择', t => {
  const window = openCabin(t);
  const {document} = window;
  const seat = id => document.querySelector(`[data-seat="${id}"]`);
  const style = id => window.getComputedStyle(seat(id));
  assert.ok(seat('7B').disabled);
  assert.match(seat('7B').getAttribute('aria-label'), /已占用/);
  assert.equal(style('7B').textDecoration, 'line-through');
  assert.notEqual(style('7A').textDecoration, 'line-through');
  seat('7A').click();
  assert.equal(document.activeElement.dataset.seat, '7A');
  assert.equal(style('7A').outlineStyle, 'solid');
  assertReadable(style('7A'), '7A 选中并聚焦');

  seat('7A').dispatchEvent(new window.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}));
  assert.equal(document.activeElement.dataset.seat, '7C');
  assert.equal(document.querySelectorAll('.seat[tabindex="0"]').length, 1);
  assert.equal(seat('7C').tabIndex, 0);
  assert.equal(style('7C').outlineStyle, 'solid');
  assert.notEqual(style('7A').outlineStyle, 'solid');
  assert.equal(seat('7C').getAttribute('aria-selected'), 'false');
  assert.equal(seat('7A').getAttribute('aria-selected'), 'true');
});

test('flight-checkin-lab 选中座位以图例中的对勾标记，再次点选可取消', t => {
  const {document} = openCabin(t);
  assert.match(document.querySelector('.legend').textContent, /对勾为已选/);
  // happy-dom 不绘制伪元素，检查选中态专用的两段勾形描边。
  const mark = [...document.styleSheets[0].cssRules]
    .find(rule => rule.selectorText === '.seat[aria-selected="true"]::after')?.style;
  assert.equal(mark?.content, '""');
  assert.ok(parseFloat(mark.borderLeftWidth) > 0 && parseFloat(mark.borderBottomWidth) > 0);
  assert.match(mark.transform, /rotate\(-45deg\)/);
  document.querySelector('[data-seat="7A"]').click();
  document.querySelector('.seat[aria-selected="true"]').click();
  assert.equal(document.querySelector('.seat[aria-selected="true"]'), null);
  assert.equal(document.getElementById('exitAck'), null);
});

test('flight-checkin-lab 出口排在选座前后均关联协助提示，换座后需重新确认', t => {
  const {document} = openCabin(t);
  const exit = () => document.querySelector('[data-seat="7A"]');
  const hint = () => document.getElementById(exit().getAttribute('aria-describedby'));
  assert.match(exit().getAttribute('aria-label'), /紧急出口排/);
  assert.match(hint().textContent, /协助机组/);
  exit().click();
  assert.match(hint().textContent, /协助机组/);
  assert.match(document.getElementById('live').textContent, /7A.*紧急出口排/);
  document.getElementById('nextBtn').click();
  assert.equal(document.activeElement.id, 'exitAck');
  assert.match(document.getElementById('err').textContent, /紧急出口排/);
  document.getElementById('exitAck').click();
  document.querySelector('[data-seat="7C"]').click();
  assert.equal(document.getElementById('exitAck').checked, false);
  document.getElementById('exitAck').click();
  document.getElementById('nextBtn').click();
  assert.ok(document.querySelector('[data-stepper]'));
});

test('flight-checkin-lab 减少动效时关闭按钮过渡与位移，保留选座和焦点提示', t => {
  const window = openCabin(t, {width: 320, prefersReducedMotion: 'reduce'});
  const {document} = window;
  document.querySelector('[data-seat="7A"]').click();
  const selected = document.querySelector('.seat[aria-selected="true"]');
  for (const button of [selected, document.getElementById('nextBtn')]) {
    const style = window.getComputedStyle(button);
    assert.equal(style.transition, 'none');
    assert.equal(style.transform, 'none');
  }
  assert.equal(window.getComputedStyle(selected).outlineStyle, 'solid');
  assertReadable(window.getComputedStyle(selected), '7A 减少动效时选中');
});
