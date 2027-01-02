import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const html = readFileSync(new URL('../demos/curated/price-range-lab/index.html', import.meta.url), 'utf8');

function openLab(t) {
  const window = new Window();
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const [script, body] = html.match(/<script>([\s\S]*?)<\/script>/);
  document.write(html.replace(script, ''));
  document.close();
  const get = id => document.getElementById(id);
  // 让每个 CSS px 对应一元。实际捕获、命中和 Tab 顺序另用 Chromium 验证。
  get('zone').getBoundingClientRect = () => ({left: 0, width: 1000});
  get('band').setPointerCapture = () => {};
  window.eval(body);
  const change = id => get(id).dispatchEvent(new window.Event('change', {bubbles: true}));
  const key = (id, key, isComposing = false) =>
    get(id).dispatchEvent(new window.KeyboardEvent('keydown', {key, isComposing, bubbles: true}));
  const type = (id, value) => {
    get(id).focus();
    get(id).value = value;
    get(id).dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  const enter = (id, value) => {
    type(id, value);
    key(id, 'Enter');
  };
  const pointer = (type, clientX) => get('band').dispatchEvent(new window.PointerEvent(type, {
    bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, button: 0, clientX
  }));
  const range = (low, high, count) => {
    assert.equal(get('rangeText').textContent, '¥' + low + ' – ¥' + high);
    for (const [end, value] of [['Low', low], ['High', high]]) {
      assert.equal(get('input' + end).value, String(value));
      assert.equal(get('thumb' + end).getAttribute('aria-valuenow'), String(value));
      assert.equal(get('tag' + end).textContent, '¥' + value);
    }
    if (count !== undefined) assert.ok(get('hitText').textContent.startsWith('命中 ' + count + ' / 240 件'));
  };
  const select = (id, value) => {
    get(id).value = String(value);
    change(id);
  };
  return {document, get, range, change, key, enter, type, pointer, select};
}

test('price-range-lab 最高价确认后保持焦点，整段移到 400–600 再失焦仍为 34 件', t => {
  const {document, get, range, select, enter, pointer, change} = openLab(t);
  range(100, 600, 200);
  get('clearBtn').click();
  select('snapSel', 1);
  enter('inputLow', '200');
  enter('inputHigh', '400');
  range(200, 400, 105);
  pointer('pointerdown', 300);
  pointer('pointermove', 500);
  range(400, 600, 34);
  pointer('pointerup', 500);
  assert.equal(document.activeElement, get('inputHigh'));
  change('inputHigh');
  get('clearBtn').focus();
  range(400, 600, 34);
  assert.equal(get('thumbLow').getAttribute('aria-valuemax'), '550');
  assert.equal(get('thumbHigh').getAttribute('aria-valuemin'), '450');
  assert.match(get('live').textContent, /400.*600.*34 件/);
  assert.equal(get('inputHigh').hasAttribute('data-valid'), false);
  const prices = [...document.querySelectorAll('#samples li span:last-child')];
  assert.equal(prices.length, 6);
  assert.ok(prices.every(el => +el.textContent.slice(1) >= 400 && +el.textContent.slice(1) <= 600));
});

test('price-range-lab 先处理未确认草稿再平移，取消回到该次生效的跨度', t => {
  const {get, type, key, pointer, range} = openLab(t);
  type('inputHigh', '513');
  key('inputHigh', 'Enter', true);
  assert.equal(get('inputHigh').value, '513');
  assert.equal(get('rangeText').textContent, '¥100 – ¥600');
  pointer('pointerdown', 300);
  range(100, 510);
  pointer('pointermove', 950);
  range(590, 1000);
  pointer('pointercancel', 950);
  get('inputHigh').blur();
  range(100, 510);
  type('inputLow', '1,5');
  pointer('pointerdown', 300);
  assert.match(get('inputErr').textContent, /最低价仍为 ¥100/);
  range(100, 510);
  pointer('pointermove', 400);
  pointer('pointerup', 400);
  get('inputLow').blur();
  range(200, 610);
});

test('price-range-lab 两端拒绝错分组、内部空格、错位币符、非整数和越界金额，失焦不吞错误', t => {
  const {get, type, enter, select, range, change} = openLab(t);
  select('snapSel', 1);
  const initial = ['hist', 'samples', 'medianText'].map(id => get(id).innerHTML);
  for (const id of ['inputLow', 'inputHigh']) {
    for (const raw of ['1,5', '1 2', '1¥2', '1,2,3', '1，00', ',123', '0,100', '¥¥100', '100￥',
      '1\u00a02', '', 'abc', '-1', '1.5', '1e2', '1001', '1,001', '9'.repeat(400)]) {
      enter(id, raw);
      change(id);
      get(id).blur();
      range(100, 600, 200);
      assert.equal(get(id).getAttribute('aria-invalid'), 'true', raw);
      assert.match(get('inputErr').textContent, /仍为.*整数.*¥1,000/);
      assert.deepEqual(['hist', 'samples', 'medianText'].map(key => get(key).innerHTML), initial);
    }
  }
  type('inputHigh', '1 2');
  get('inputHigh').blur();
  range(100, 600, 200);
  assert.match(get('inputErr').textContent, /最高价仍为 ¥600/);
  get('clearBtn').click();
  range(0, 1000, 240);
  assert.equal(get('inputErr').textContent, '');
});

test('price-range-lab 窄屏失焦报错排在清除按钮之后，首次清除恢复全部商品', t => {
  const {document, get, type, range} = openLab(t);
  const window = document.defaultView;
  const clear = get('clearBtn');
  const error = get('inputErr');
  const order = el => Number(window.getComputedStyle(el).order || 0);
  for (const width of [320, 390, 580]) {
    window.happyDOM.setViewport({width});
    get('presets').children[2].click();
    type('inputHigh', '1,5');
    clear.focus();
    range(200, 500);
    assert.match(error.textContent, /最高价仍为 ¥500/);
    // happy-dom 只检查网格自动排布次序，按下和松开是否命中同一按钮由 Chromium 复测。
    const items = [...clear.parentElement.children].sort((a, b) => order(a) - order(b));
    assert.ok(items.indexOf(clear) < items.indexOf(error), width + 'px');
    clear.click();
    range(0, 1000, 240);
    assert.equal(error.textContent, '');
    assert.equal(get('inputHigh').hasAttribute('aria-invalid'), false);
  }
});

test('price-range-lab 合法千分位受间隔约束，改步长后按生效间隔回写', t => {
  const {get, type, enter, range, select} = openLab(t);
  select('snapSel', 1);
  enter('inputHigh', ' ￥1，000 ');
  enter('inputLow', '¥1,000');
  range(950, 1000);
  assert.ok(get('inputLow').hasAttribute('data-valid'));
  type('inputLow', '¥328');
  get('inputLow').blur();
  range(328, 1000);
  select('snapSel', 50);
  type('gapRange', '30');
  enter('inputHigh', '200');
  range(350, 400);
  assert.equal(get('rules').textContent, '步长 ¥50 · 最小间隔 ¥50');
  assert.equal(get('thumbHigh').getAttribute('aria-valuemin'), '400');
  assert.ok(get('zone').classList.contains('stack'));
});

test('price-range-lab 部分箱按比例填充，换箱数保留金额，同价时保留键盘和空样本恢复', t => {
  const {get, type, enter, range, key, select} = openLab(t);
  select('snapSel', 1);
  const first = get('hist').firstElementChild;
  enter('inputLow', '110');
  enter('inputHigh', '390');
  assert.equal(get('hist').firstElementChild, first);
  const fills = () => [...get('hist').children].map(col => col.firstElementChild.style.height);
  assert.equal(fills().length, 40);
  assert.deepEqual(fills().slice(3, 6), ['0%', '60%', '100%']);
  assert.deepEqual(fills().slice(14, 17), ['100%', '60%', '0%']);
  select('binsSel', 20);
  assert.equal(fills().length, 20);
  assert.equal(fills()[2], '80%');
  range(110, 390);
  type('gapRange', '0');
  key('thumbLow', 'Home');
  key('thumbHigh', 'Home');
  range(0, 0, 0);
  assert.ok(get('zone').classList.contains('stack'));
  assert.match(get('samples').textContent, /没有商品/);
  key('thumbHigh', 'PageUp');
  key('thumbHigh', 'ArrowRight');
  range(0, 101);
  assert.ok(!get('zone').classList.contains('stack'));
  get('presets').children[2].click();
  range(200, 500);
  assert.equal(get('presets').children[2].getAttribute('aria-pressed'), 'true');
});
