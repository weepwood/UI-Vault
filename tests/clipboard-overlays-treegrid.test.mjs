import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function openDemo(t, id) {
  const dir = id === 'anchored-overlays' ? 'components' : 'curated';
  const html = readFileSync(new URL('../demos/' + dir + '/' + id + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 390, height: 300});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  t.mock.timers.enable({apis: ['Date', 'setTimeout', 'setInterval'], now: 1000});
  Object.assign(window, {Date, setTimeout, clearTimeout, setInterval, clearInterval});
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const key = (key, options = {}) => document.activeElement.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options}));
  return {window, document, get, all, key, tick: ms => t.mock.timers.tick(ms)};
}

test('剪贴板写入成功才显示绿字，实际文字对行底至少 4.5:1，重复写入重计时且切项让位', async t => {
  const {window, get, all, tick} = openDemo(t, 'clipboard-lab');
  const [a, b] = all('.copy-btn');
  const writes = [];
  Object.defineProperty(window, 'isSecureContext', {value: true});
  Object.defineProperty(window.navigator, 'clipboard', {value: {
    writeText: value => new Promise(resolve => writes.push({value, resolve}))
  }});
  async function finish(i) {
    writes[i].resolve();
    await new Promise(resolve => setImmediate(resolve));
  }
  a.click();
  assert.equal(a.getAttribute('aria-busy'), 'true');
  assert.ok(!get('[data-state=copied]'));
  await finish(0);
  assert.equal(writes[0].value, get('input').value);
  const row = get('[data-state=copied]');
  const ink = window.getComputedStyle(get('.feedback-line strong')).color;
  assert.ok(contrastRatio(ink, window.getComputedStyle(row).backgroundColor) >= 4.5);
  tick(1600);
  a.click();
  await finish(1);
  tick(500);
  assert.equal(row.dataset.state, 'copied');
  assert.match(get('#log').textContent, /再次复制/);
  b.click();
  assert.equal(row.dataset.state, 'idle');
  await finish(2);
  assert.equal(b.closest('article').dataset.state, 'copied');
  tick(2000);
  assert.equal(all('[data-state=idle]').length, 4);
});

test('手动复制完整选中原文并定位整行，长按和键盘路径在失焦、重试后仍准确', async t => {
  const {document, get, all} = openDemo(t, 'clipboard-lab');
  get('#forceFallbackBtn').click();
  for (const row of all('article')) {
    const input = row.querySelector('input');
    const button = row.querySelector('button');
    let scrolls = 0;
    row.scrollIntoView = options => {
      assert.equal(options.block, 'nearest');
      scrolls++;
    };
    for (let n = 1; n <= 2; n++) {
      button.click();
      await Promise.resolve();
      assert.equal(scrolls, n);
      assert.ok(document.activeElement === input && input.readOnly);
      assert.deepEqual([input.selectionStart, input.selectionEnd], [0, input.value.length]);
      assert.match(button.getAttribute('aria-label'), /重试复制/);
      button.focus();
      const hint = document.getElementById(input.getAttribute('aria-describedby'));
      assert.ok(row.contains(hint));
      for (const node of [hint, get('#log')]) {
        assert.match(node.textContent, /未自动复制.*长按.*复制.*Ctrl\/⌘\+C/);
        assert.doesNotMatch(node.textContent, /已选中|已复制/);
      }
    }
  }
  assert.equal(all('input[aria-describedby]').length, 1);
});

test('短窗重开舒展时整行进入浮层滚动区，键盘回首项不滚外页，取消还原已提交值', t => {
  const {window, document, get, all, key} = openDemo(t, 'anchored-overlays');
  const trigger = get('#open');
  const panel = get('#popover');
  const [first, , last] = all('input');
  // happy-dom 不计算布局。模拟 112px 可见高度和实际选项相对浮层的布局坐标。
  Object.defineProperty(panel, 'clientHeight', {value: 112});
  all('label').forEach((row, i) => Object.defineProperties(row, {
    offsetTop: {value: 40 + 48 * i}, offsetHeight: {value: 44}
  }));
  trigger.click();
  last.click();
  get('#apply').click();
  assert.equal(get('#sample').dataset.density, '舒展');
  panel.scrollTop = 0;
  trigger.click();
  assert.ok(document.activeElement === last && last.checked);
  assert.ok(panel.scrollTop + panel.clientHeight >= 180 && panel.scrollTop <= 136);
  first.focus();
  first.click();
  assert.ok(panel.scrollTop <= 40 && panel.scrollTop + panel.clientHeight >= 84);
  assert.equal(window.scrollY, 0);
  key('Escape');
  assert.ok(panel.hidden && document.activeElement === trigger);
  trigger.click();
  assert.ok(last.checked && document.activeElement === last);
  key('Tab', {shiftKey: true});
  assert.ok(panel.hidden && document.activeElement === trigger);
  trigger.click();
  get('#apply').focus();
  key('Tab');
  assert.ok(panel.hidden && document.activeElement === get('#tip'));
});

test('指针斜向移入说明可短暂离开问号，Escape 和真正移出后均关闭', t => {
  const {window, get, key, tick} = openDemo(t, 'anchored-overlays');
  const tooltip = get('#tooltip');
  const pointer = type => get('#tip-wrap').dispatchEvent(new window.PointerEvent(type, {pointerType: 'mouse'}));
  pointer('pointerenter');
  pointer('pointerleave');
  tick(80);
  assert.ok(!tooltip.hidden);
  pointer('pointerenter');
  tick(200);
  assert.ok(!tooltip.hidden);
  key('Escape');
  assert.ok(tooltip.hidden);
  pointer('pointerleave');
  pointer('pointerenter');
  assert.ok(!tooltip.hidden);
  pointer('pointerleave');
  tick(200);
  assert.ok(tooltip.hidden);
});

test('树表父行提供 44px 独立收展区，名称点击只移焦，横移后仍给出设备路径与无下级提示', t => {
  const {window, get, all, key} = openDemo(t, 'treegrid-lab');
  const root = '[data-row="site-north"][data-col="0"]';
  get('#collapse-all').click();
  get(root).click();
  assert.equal(all('[aria-level]').length, 3);
  const arrow = get(root + ' [data-toggle]');
  const style = window.getComputedStyle(arrow);
  assert.equal(style.width, '44px');
  assert.equal(style.lineHeight, '44px');
  arrow.click();
  assert.equal(all('[aria-level]').length, 5);
  get('#expand-all').click();
  assert.equal(all('[data-toggle]').length, 9);
  assert.equal(all('[aria-expanded]').length, 9);
  key('ArrowDown');
  key('ArrowDown');
  key('End');
  assert.match(get('#current-path').textContent, /北岭主站.*光学组.*一号望远镜.*无下级/);
  assert.ok(!get('#current-path').closest('details,.stagebox'));
  assert.ok(!get('.focusrow [data-toggle]') && !get('.focusrow').hasAttribute('aria-expanded'));
  get('#toggle-focus').click();
  assert.match(get('#live').textContent, /一号望远镜.*无下级/);
  assert.equal(all('[aria-level]').length, 23);
});

test('树表连续收展保留最后一条播报，回退保留列号，复位不重放旧消息', t => {
  const {document, get, all, key, tick} = openDemo(t, 'treegrid-lab');
  function verify(n, message) {
    tick(450);
    assert.equal(all('[aria-level]').length, n);
    assert.equal(all('[data-col][tabindex="0"]').length, 1);
    assert.equal(get('#live').textContent, get('#feedback').textContent);
    assert.match(get('#live').textContent, message);
  }
  get('#expand-all').click();
  tick(450);
  key('Enter');
  key(' ');
  verify(23, /已展开.*北岭主站.*23 \/ 23/);
  key('End');
  key('End', {ctrlKey: true});
  get('#collapse-all').click();
  verify(3, /南坡分站.*更新时间/);
  assert.ok(document.activeElement === get('[data-row="site-south"][data-col="3"]'));
  get('#expand-all').click();
  get('#reset-all').click();
  verify(10, /已全部复位/);
  assert.ok(get('[data-row="site-north"][data-col="0"][tabindex="0"]'));
});
