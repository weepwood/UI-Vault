import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Window } from 'happy-dom';

async function openLab(t, name, prepare) {
  const html = await readFile(new URL(`../demos/curated/${name}-lab/index.html`, import.meta.url), 'utf8');
  const window = new Window({ width: 320, height: 740, url: 'http://localhost/' });
  t.after(() => window.happyDOM.close());
  const { document } = window;
  const script = /<script>([\s\S]*?)<\/script>/.exec(html);
  document.write(html.replace(script[0], ''));
  document.close();
  const get = selector => document.querySelector(selector);
  prepare?.(get);
  window.eval(script[1]);
  const key = key => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
  return { window, document, get, key };
}

function rect(left, top, width, height) {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

test('12H 巡演按实测宽高排卡，导航侧放或下排，卡高变化后重新选位', async t => {
  const { window, get } = await openLab(t, 'guided-tour');
  let width = 640;
  let height = 152;
  get('.mock-app').getBoundingClientRect = () => rect(20, 90, width, 380);
  get('#mockNav').getBoundingClientRect = () => rect(20, 136, 120, 334);
  get('#tourCard').getBoundingClientRect = () => rect(0, 0, Math.min(width - 16, 276), height);
  get('#startBtn').click();
  get('#tourNext').click();
  const card = get('#tourCard');
  assert.ok(parseFloat(card.style.left) >= 126);
  assert.ok(!card.classList.contains('docked'));
  const resize = () => window.dispatchEvent(new window.Event('resize'));
  width = 252;
  resize();
  assert.ok(card.classList.contains('docked'));
  width = 640;
  height = 400;
  resize();
  assert.ok(card.classList.contains('docked'));
  height = 152;
  resize();
  assert.ok(!card.classList.contains('docked'));
});

test('12H 巡演只放行本步目标，Esc、跳过和完成均回焦且分开计数', async t => {
  const { document, get, key } = await openLab(t, 'guided-tour');
  const start = get('#startBtn'), next = get('#tourNext');
  const targets = [get('#mockPublish'), get('#mockExport')];
  const check = allowed => {
    for (const button of targets) {
      assert.equal(button.inert, button !== allowed);
      assert.equal(button.classList.contains('is-interactive'), button === allowed);
    }
  };
  const ended = () => {
    assert.equal(document.activeElement, start);
    assert.equal(get('#tourCard').hidden, true);
    assert.ok(targets.every(button => !button.inert));
  };
  start.click();
  assert.equal(get('#tourPrev').disabled, true);
  next.click();
  next.click();
  assert.equal(document.activeElement, get('#tourCard'));
  check(null);
  get('#passthroughBtn').click();
  check(targets[0]);
  next.click();
  check(targets[1]);
  get('#tourPrev').click();
  check(targets[0]);
  assert.equal(get('#statFurthest').textContent, '4');
  key('Escape');
  ended();
  start.click();
  assert.equal(get('#statFurthest').textContent, '1');
  get('#tourSkip').click();
  ended();
  start.click();
  for (let i = 0; i < 4; i++) next.click();
  ended();
  assert.deepEqual(['Esc', 'Skip', 'Furthest'].map(id => get('#stat' + id).textContent), ['1', '1', '4']);
});

async function openPanels(t, width) {
  return openLab(t, 'floating-panel', get => Object.defineProperties(get('#panelStage'), {
    clientWidth: { value: width }, clientHeight: { value: width < 420 ? 648 : 478 }
  }));
}

test('12H 初始窗口与重置布局在窄屏、嵌入和桌面均不交叠', async t => {
  for (const width of [244, 314, 420, 460, 577]) {
    const { document, get, key } = await openPanels(t, width);
    const panels = [...document.querySelectorAll('.fpanel')];
    const boxes = () => panels.map(({ style: s }) =>
      rect(...[s.left, s.top, s.width, s.height].map(parseFloat)));
    const initial = boxes();
    for (const [i, a] of initial.entries()) {
      assert.ok(a.left >= 0 && a.right <= width);
      for (const b of initial.slice(i + 1)) {
        assert.ok(a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left);
      }
    }
    panels[0].focus();
    key('ArrowDown');
    assert.equal(boxes()[0].top, initial[0].top + 8);
    get('#resetLayoutBtn').click();
    assert.deepEqual(boxes(), initial);
  }
});

test('12H 反向进入笔记子按钮置顶一次，最小化只改变显示高度', async t => {
  const { get, key } = await openPanels(t, 244);
  const notes = get('[data-id="notes"]'), button = notes.querySelector('button');
  const devices = get('[data-id="devices"]');
  notes.focus();
  for (let i = 0; i < 20; i++) key('ArrowDown');
  assert.equal(notes.style.top, devices.style.top, '手动叠放两个同宽窗口');
  devices.focus();
  assert.ok(devices.classList.contains('is-active'));
  button.focus();
  const z = notes.style.zIndex;
  const height = notes.style.height;
  assert.ok(notes.classList.contains('is-active'));
  assert.ok(Number(z) > Number(devices.style.zIndex));
  assert.equal(get('#readActive').textContent, '值班笔记');
  notes.focus();
  button.focus();
  assert.equal(notes.style.zIndex, z);
  const stored = get('#readStateRect').textContent;
  button.click();
  assert.equal(notes.style.height, '56px');
  assert.equal(get('#readStateRect').textContent, stored);
  assert.equal(button.getAttribute('aria-label'), '还原面板 值班笔记');
  button.click();
  assert.equal(notes.style.height, height);
  assert.equal(notes.style.zIndex, z);
});

test('12H 每个提及 Esc 后原生激活可重开，紧随的链接返回同一提及', async t => {
  const { document, get, key } = await openLab(t, 'hover-card');
  const card = get('#hoverCard'), link = get('#cardLink');
  for (const trigger of document.querySelectorAll('.mention')) {
    trigger.focus();
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    key('Escape');
    assert.equal(document.activeElement, trigger);
    assert.equal(card.hidden, true);
    trigger.click();
    assert.equal(trigger.nextElementSibling, card);
    assert.equal(card.hidden, false);
    assert.equal(get('#cardName').textContent, trigger.textContent.replace('@', ''));
    assert.equal(link.getAttribute('href'), '#' + trigger.id);
    link.focus();
    key('Escape');
    assert.equal(document.activeElement, trigger);
    assert.equal(card.hidden, true);
    trigger.click();
    link.focus();
    link.click();
    assert.equal(document.activeElement, trigger);
    assert.equal(card.hidden, true);
  }
});

test('12H 跨任务的触摸聚焦不会冒充键盘或重复开关，取消后键盘仍可用', async t => {
  const { window, get } = await openLab(t, 'hover-card');
  const trigger = get('[data-trigger="lin"]');
  const event = (type, element = trigger) =>
    element.dispatchEvent(new window.PointerEvent(type, { bubbles: true, pointerType: 'touch' }));
  event('pointerdown');
  event('pointerup');
  await new Promise(resolve => window.setTimeout(resolve, 0));
  trigger.focus();
  assert.equal(get('#hoverCard').hidden, true);
  event('click');
  assert.match(get('#log').textContent, /触摸点击打开/);
  assert.equal(get('#hoverCard').hidden, false);
  event('pointerdown');
  event('click');
  assert.equal(get('#hoverCard').hidden, true);
  event('pointerdown');
  event('click');
  const link = get('#cardLink');
  event('pointerdown', link);
  link.focus();
  event('click', link);
  assert.equal(window.document.activeElement, trigger);
  const input = [...window.document.querySelectorAll('#readout dt')].find(dt => dt.textContent === '输入方式');
  assert.equal(input.nextElementSibling.textContent, 'touch');
  trigger.blur();
  event('pointerdown');
  event('pointercancel');
  trigger.focus();
  assert.match(get('#log').textContent, /键盘聚焦/);
});
