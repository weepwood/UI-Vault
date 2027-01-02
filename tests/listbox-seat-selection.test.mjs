import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

function openDemo(t, path, width = 320) {
  const window = new Window({width, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const [script, body] = html.match(/<script>([\s\S]*?)<\/script>/);
  document.write(html.replace(script, ''));
  document.close();
  window.eval(body);
  const find = selector => document.querySelector(selector);
  const key = (target, value, options = {}) => target.dispatchEvent(new window.KeyboardEvent('keydown', {
    key: value, bubbles: true, cancelable: true, ...options
  }));
  return {window, document, find, key};
}

for (const route of ['roving', 'descendant']) {
  test('listbox-lab 手动滚动只改读数，空格先定位，再次按下才切换 · ' + route, t => {
    const {window, document, find, key} = openDemo(t, 'curated/listbox-lab');
    find('[data-route=' + route + ']').click();
    const list = find('#listbox');
    const first = find('#opt-lin-yuan');
    const target = route === 'roving' ? first : list;
    const selected = () => [...list.querySelectorAll('[aria-selected=true]')].map(el => el.dataset.id);
    const scroll = top => {
      list.scrollTop = top;
      list.dispatchEvent(new window.Event('scroll'));
      return find('#stat-scroll').textContent;
    };
    target.focus();
    assert.equal(scroll(0), '0px / 第 1–7 项');
    assert.equal(scroll(71), '71px / 第 2–9 项');
    assert.equal(scroll(352), '352px / 第 9–15 项');
    assert.equal(list.scrollTop, 352);
    assert.equal(document.activeElement, target);
    assert.equal(find('#stat-anchor').textContent, '周宁');
    assert.deepEqual(selected(), ['lin-yuan', 'zhou-ning']);
    assert.equal(key(target, ' '), false);
    assert.equal(list.scrollTop, 0);
    assert.equal(find('#stat-scroll').textContent, '0px / 第 1–7 项');
    assert.match(find('#feedback').textContent, /林远.*选择未变/);
    assert.equal(find('#stat-counts').textContent, '0 / 0 / 0 / 0');
    key(target, ' ', {repeat: true});
    assert.deepEqual(selected(), ['lin-yuan', 'zhou-ning']);
    key(target, ' ');
    assert.deepEqual(selected(), ['zhou-ning']);
    assert.equal(find('#stat-selected').textContent, '1 人');
    assert.equal(find('#stat-anchor').textContent, '周宁');
    assert.equal(first, find('#opt-lin-yuan'));
  });

  test('listbox-lab End 跳过末两项，滚动事件到达前也保护屏外目标 · ' + route, t => {
    const {document, find, key} = openDemo(t, 'curated/listbox-lab');
    find('[data-route=' + route + ']').click();
    const list = find('#listbox');
    const last = find('#opt-he-ping');
    const target = route === 'roving' ? last : list;
    key(list, 'End');
    assert.equal(document.activeElement, target);
    assert.equal(list.getAttribute('aria-activedescendant'), route === 'roving' ? null : last.id);
    assert.equal(list.scrollTop, 264);
    assert.equal(find('#stat-scroll').textContent, '264px / 第 7–13 项');
    for (const [value, options] of [['Enter', {}], [' ', {shiftKey: true}]]) {
      list.scrollTop = 0;
      key(target, value, options);
      assert.equal(list.scrollTop, 264);
      assert.equal(find('#stat-selected').textContent, '2 人');
    }
    key(target, ' ', {shiftKey: true});
    assert.equal(find('#stat-selected').textContent, '11 人');
    assert.equal(list.querySelectorAll('[aria-disabled=true][aria-selected=true]').length, 0);
    key(target, 'Home');
    assert.equal(list.scrollTop, 0);
    assert.equal(find('#stat-focus').textContent, '林远');
    assert.equal(find('#stat-selected').textContent, '11 人');
  });
}

for (const width of [320, 390, 1440]) {
  test('flight-seat-map 座位不缩窄，选前可见分区价格，汇总提示紧邻舱图 · ' + width, t => {
    const {window, find} = openDemo(t, 'components/flight-seat-map', width);
    const seat = find('.seat');
    // 这里核对 CSS 约束，实际命中、遮挡与提示位置另在 Chromium 中测量。
    const css = window.getComputedStyle(seat);
    assert.equal(css.flexShrink, '0');
    assert.ok(parseFloat(css.width) >= 44 && parseFloat(css.height) >= 44);
    assert.match(find('header').textContent, /1–2 排.*¥180.*3–10 排.*¥60/);
    assert.match(find('.exit-tag').textContent, /¥60/);
    const booking = find('#cabin').previousElementSibling;
    assert.equal(window.getComputedStyle(booking).position, 'sticky');
    for (const id of ['#countNote', '#total', '#status']) assert.ok(booking.contains(find(id)));
    seat.click();
    for (const selector of ['.chip', '#clear']) {
      assert.ok(parseFloat(window.getComputedStyle(find(selector)).minHeight) >= 44);
    }
  });
}

test('flight-seat-map 拒绝第五座后保留四席与金额，取消后能改选，清空归还焦点', t => {
  const {document, find, key} = openDemo(t, 'components/flight-seat-map');
  const seat = id => find('.seat[data-id="' + id + '"]');
  const chosen = () => [...document.querySelectorAll('.seat[aria-pressed=true]')].map(el => el.dataset.id);
  const chips = () => [...document.querySelectorAll('.chip b')].map(el => el.textContent);
  key(seat('1A'), 'ArrowRight');
  assert.equal(document.activeElement, seat('1C'));
  for (const id of ['10F', '1C', '6C', '1A', '1D']) seat(id).click();
  assert.equal(find('#status').getAttribute('role'), 'status');
  assert.match(find('#status').textContent, /1D.*最多选 4.*先取消/);
  assert.deepEqual(chosen(), ['1A', '1C', '6C', '10F']);
  assert.deepEqual(chips(), chosen());
  assert.equal(find('#countNote').textContent, '（4 / 4）');
  assert.equal(find('#total').textContent, '¥480');
  assert.equal(find('.seat[tabindex="0"]'), seat('1D'));
  find('.chip').click();
  assert.equal(find('#total').textContent, '¥300');
  assert.equal(document.activeElement, find('.chip'));
  seat('1D').click();
  assert.deepEqual(chosen(), ['1C', '1D', '6C', '10F']);
  assert.match(find('#status').textContent, /已选 1D/);
  assert.equal(find('#total').textContent, '¥480');
  find('#clear').click();
  assert.equal(document.activeElement, seat('1D'));
  assert.deepEqual(chosen(), []);
  assert.equal(find('#total').textContent, '¥0');
});
