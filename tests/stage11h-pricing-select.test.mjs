import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { join } from 'node:path';
import { Window } from 'happy-dom';
import { ROOT } from '../scripts/lib/catalog.mjs';

async function readDemo(path) {
  return readFile(join(ROOT, path), 'utf8');
}

function inlineScript(html) {
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 1);
  return scripts[0][1];
}

async function openDemo(t, path, prefersReducedMotion = 'no-preference') {
  const html = await readDemo(path);
  const window = new Window({ settings: { device: { prefersReducedMotion } } });
  t.after(() => window.happyDOM.close());
  window.document.write(html.replace(/<script>[\s\S]*?<\/script>/, ''));
  window.document.close();
  window.eval(inlineScript(html));
  return window;
}

test('11H 定价切换为每张卡取消旧帧并从当前值继续', async () => {
  const html = await readDemo('demos/components/pricing-toggle/index.html');
  const script = inlineScript(html);
  assert.match(script, /const tweens=PLANS\.map\(\(\)=>\(\{frame:null,token:0\}\)\)/);
  assert.match(script, /cancelAnimationFrame\(motion\.frame\)/);
  assert.match(script, /const current=Number\(cards\[i\]\.querySelector\('\.num'\)\.textContent\)/);
  assert.match(script, /if\(token!==motion\.token\|\|version!==renderVersion\)return/);
  assert.match(script, /正在切换至/);
  assert.match(script, /settleStatus\(version\)/);
  assert.doesNotMatch(script, /function tween\(i,from,to\)/);
  assert.doesNotThrow(() => new Script(script, { filename: 'pricing-toggle.js' }));
});

test('11H 选择器只在 click 确认，触屏移动不重绘且禁用项不关闭', async () => {
  const html = await readDemo('demos/curated/select-lab/index.html');
  const script = inlineScript(html);
  assert.match(script, /if \(event\.pointerType === "touch"\) return/);
  assert.match(script, /listbox\.addEventListener\("click", \(event\) => \{/);
  assert.doesNotMatch(script, /listbox\.addEventListener\("pointerdown"/);
  const disabledBranch = /if \(PORTS\[index\]\.disabled\) \{([\s\S]*?)\n {2}\}/.exec(script)?.[1] ?? '';
  assert.match(disabledBranch, /state\.disabledRejectedTotal\+\+/);
  assert.match(disabledBranch, /render\(\);/);
  assert.doesNotMatch(disabledBranch, /closeList\(\)/);
  assert.doesNotMatch(disabledBranch, /outsideCloseTotal/);
  assert.doesNotThrow(() => new Script(script, { filename: 'select-lab.js' }));
});

test('11H 定价反向切换从当前价格续接，最后一张卡结束时只写一次最终状态', async t => {
  const window = await openDemo(t, 'demos/components/pricing-toggle/index.html');
  const { document } = window;
  const frames = new Map();
  let now = 0, id = 0;
  t.mock.method(window.performance, 'now', () => now);
  window.requestAnimationFrame = callback => {
    frames.set(++id, callback);
    return id;
  };
  window.cancelAnimationFrame = handle => frames.delete(handle);
  function advance(ms) {
    now += ms;
    const batch = [...frames.values()];
    frames.clear();
    for (const frame of batch) frame(now);
  }
  const prices = () => [...document.querySelectorAll('.num')].map(el => Number(el.textContent));
  const status = document.getElementById('status');
  const month = document.getElementById('btnMonthly');
  const year = document.getElementById('btnYearly');
  year.click();
  advance(120);
  const midway = prices();
  assert.ok(midway[2] > 79 && midway[2] < 99);
  month.click();
  advance(0);
  assert.deepEqual(prices(), midway);
  assert.match(status.textContent, /正在切换至按月付/);
  // 整数插值会在最后一帧之前就显示目标值，此时仍不能提前或重复播报。
  const writes = t.mock.setter(status, 'textContent');
  advance(400);
  assert.deepEqual(prices(), [25, 49, 99]);
  assert.equal(writes.mock.callCount(), 0);
  advance(80);
  assert.deepEqual(prices(), [25, 49, 99]);
  assert.ok([...document.querySelectorAll('.bill')].every(el => el.textContent === '按月支付，随时取消'));
  assert.equal(frames.size, 0);
  assert.equal(status.textContent, '当前为按月付价格（演示数据）。');
  assert.equal(writes.mock.callCount(), 1);
});

test('11H 减少动效时年付价格、账单与最终状态同步到位', async t => {
  const { document } = await openDemo(t, 'demos/components/pricing-toggle/index.html', 'reduce');
  document.getElementById('btnYearly').click();
  assert.deepEqual([...document.querySelectorAll('.num')].map(el => el.textContent), ['20', '39', '79']);
  assert.deepEqual([...document.querySelectorAll('.bill')].map(el => el.textContent), [
    '按年支付 ¥240，已省 ¥60', '按年支付 ¥468，已省 ¥120', '按年支付 ¥948，已省 ¥240'
  ]);
  assert.match(document.getElementById('status').textContent, /^当前为按年付价格/);
});

test('11H 触屏滑动不提交，拒绝停航项后可直接用方向键和 Esc', async t => {
  const window = await openDemo(t, 'demos/curated/select-lab/index.html');
  const { document } = window;
  const get = id => document.getElementById(id);
  const trigger = get('selectTrigger');
  const press = key => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
  trigger.focus();
  trigger.click();
  const row = get('select-option-port-4');
  for (const type of ['pointerdown', 'pointermove', 'pointercancel']) {
    row.dispatchEvent(new window.PointerEvent(type, { bubbles: true, pointerType: 'touch' }));
  }
  assert.equal(trigger.getAttribute('aria-activedescendant'), 'select-option-port-0');
  assert.equal(get('roCommits').textContent, '0 / 0');
  // Chromium 在按下非焦点行时先移走按钮焦点，再派发 click。
  trigger.blur();
  get('select-option-port-2').click();
  assert.equal(get('roDisabled').textContent, '1');
  assert.equal(get('roCloses').textContent, '0 / 0 / 0 / 0');
  assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  assert.equal(document.activeElement.id, 'selectTrigger');
  press('ArrowDown');
  assert.equal(trigger.getAttribute('aria-activedescendant'), 'select-option-port-1');
  press('Escape');
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(get('roCloses').textContent, '1 / 0 / 0 / 0');
  assert.equal(get('roCommits').textContent, '0 / 0');
  assert.equal(get('selectTriggerValue').textContent, '请选择出发港');
});
