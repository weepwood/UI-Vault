import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/components/multi-select-tags/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openTags(t) {
  const window = new Window({settings: {device: {prefersReducedMotion: 'reduce'}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const input = get('#input');
  const list = get('#list');
  const selected = () => get('#readout').textContent;
  const status = () => get('#status').textContent;
  const fill = value => {
    input.value = value;
    input.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  const compose = type => input.dispatchEvent(new window.CompositionEvent(type, {bubbles: true}));
  const key = (key, options) => input.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true, ...options
  }));
  const checkActive = (id, open = true) => {
    assert.equal(list.hidden, !open);
    assert.equal(input.getAttribute('aria-expanded'), String(open));
    assert.equal(input.getAttribute('aria-activedescendant'), id);
    assert.deepEqual([...list.querySelectorAll('.active')].map(option => option.id), id ? [id] : []);
    if (id) assert.equal(document.getElementById(id).getAttribute('role'), 'option');
  };
  input.focus();
  return {document, get, input, list, selected, status, fill, compose, key, checkActive};
}

test('多选标签组词中的确认不会反选或新增，组合结束后普通 Enter 切换一次', t => {
  const {input, selected, status, fill, compose, key, checkActive} = openTags(t);
  for (const query of ['交互', '品牌']) {
    const before = selected();
    const message = status();
    compose('compositionstart');
    fill(query);
    checkActive('opt-0');
    assert.ok(key('Enter', {isComposing: true}), '输入法保留确认键');
    assert.ok(key('Enter'), '组合事件仍在进行');
    assert.ok(key('Escape'));
    assert.equal(selected(), before);
    assert.equal(input.value, query);
    compose('compositionend');
    assert.ok(key('Enter', {isComposing: true}));
    assert.ok(key('Enter', {keyCode: 229}));
    assert.equal(selected(), before);
    assert.equal(status(), message);
    checkActive('opt-0');
    key('Enter');
    assert.equal(selected(), query === '交互' ? '已选 1 / 5：动效设计' : '已选 2 / 5：动效设计、品牌设计');
    assert.equal(input.value, '');
    checkActive(null);
  }
});

test('多选标签取消组词回到空查询，普通 Enter 不会反选首项', t => {
  const {compose, selected, fill, key, checkActive} = openTags(t);
  const before = selected();
  compose('compositionstart');
  fill('品牌');
  assert.ok(key('Escape', {isComposing: true}));
  fill('');
  compose('compositionend');
  checkActive(null);
  key('Enter');
  assert.equal(selected(), before);
  key('ArrowDown');
  checkActive('opt-0');
});

test('多选标签 Esc 和离焦均收起并清空活动项，Enter 和旧候选点击不能改写已选', t => {
  const {input, get, selected, fill, key, checkActive} = openTags(t);
  const before = selected();
  for (const query of ['品牌', '交互']) {
    fill(query);
    const option = get('.opt.active');
    key('Escape');
    checkActive(null, false);
    key('Enter');
    option.click();
    assert.equal(selected(), before);
    assert.equal(input.value, query);
    checkActive(null, false);
    key('ArrowDown');
    checkActive('opt-0');
    input.blur();
    checkActive(null, false);
    input.focus();
  }
});

test('多选标签空结果与失效目标不响应 Enter，重新过滤后恢复高亮和选择', t => {
  const {input, get, selected, fill, key, checkActive} = openTags(t);
  const before = selected();
  fill('用户');
  const stale = get('.opt.active');
  stale.remove();
  key('Enter');
  assert.equal(selected(), before);
  fill('无匹配'.repeat(24));
  assert.equal(get('.empty').textContent, '没有匹配的候选标签');
  assert.equal(get('.empty').getAttribute('role'), 'option');
  assert.equal(get('.empty').getAttribute('aria-disabled'), 'true');
  get('.empty').click();
  for (const action of ['ArrowUp', 'ArrowDown', 'Enter']) {
    key(action);
    checkActive(null);
  }
  assert.equal(selected(), before);
  fill('视觉');
  stale.click();
  assert.equal(input.value, '视觉');
  assert.equal(get('.opt.active mark').textContent, '视觉');
  key('Enter');
  assert.equal(selected(), '已选 3 / 5：交互设计、动效设计、视觉设计');
});

test('多选标签方向键只滚动候选列表，活动引用与高亮同步，候选不进入 Tab 序列', t => {
  const {input, list, document, key, checkActive} = openTags(t);
  const options = [...list.querySelectorAll('.opt')];
  assert.equal(options.length, 12);
  assert.ok(options.every(o => o.tabIndex === -1));
  // happy-dom 没有布局。模拟列表内的触屏行高和可视区，真实几何另用 Chromium 核对。
  Object.defineProperty(list, 'clientHeight', {value: 262});
  options.forEach((o, i) => Object.defineProperties(o, {
    offsetTop: {value: 6 + 44 * i}, offsetHeight: {value: 44}
  }));
  for (const direction of ['ArrowDown', 'ArrowUp']) {
    for (let i = 0; i < 12; i++) {
      key(direction);
      const index = direction === 'ArrowDown' ? i : Math.max(0, 10 - i);
      const row = options[index];
      checkActive(row.id);
      assert.ok(row.offsetTop >= list.scrollTop);
      assert.ok(row.offsetTop + row.offsetHeight <= list.scrollTop + list.clientHeight);
      assert.ok(document.activeElement === input);
    }
  }
});

test('多选标签保留三项平铺和折叠清单，满额拒绝保留查询，可点选反选并回焦', t => {
  const {document, input, get, selected, status, fill, key, checkActive} = openTags(t);
  for (const query of ['视觉', '用户', '原型']) {
    fill(query);
    key('Enter');
  }
  const full = '已选 5 / 5：交互设计、动效设计、视觉设计、用户研究、原型制作';
  assert.equal(selected(), full);
  assert.equal(document.querySelectorAll('.chip').length, 3);
  assert.equal(get('.more').textContent, '+2 个');
  assert.equal(get('.more').title, '用户研究、原型制作');
  fill('品牌');
  key('Enter');
  assert.equal(selected(), full);
  assert.match(status(), /最多选 5 个.*移除/);
  assert.equal(input.value, '品牌');
  checkActive('opt-0');
  fill('视觉');
  assert.equal(get('.opt').getAttribute('aria-selected'), 'true');
  get('.opt').click();
  assert.ok(document.activeElement === input);
  assert.equal(selected(), '已选 4 / 5：交互设计、动效设计、用户研究、原型制作');
  assert.equal(get('.more').title, '原型制作');
  assert.equal(get('#opt-1').getAttribute('aria-selected'), 'false');
  checkActive(null);
});

test('多选标签仅空输入且组合结束后退格删除末项', t => {
  const {selected, status, compose, key, fill} = openTags(t);
  const before = selected();
  fill('动');
  key('Backspace');
  fill('');
  compose('compositionstart');
  key('Backspace');
  compose('compositionend');
  key('Backspace', {isComposing: true});
  key('Backspace', {keyCode: 229});
  assert.equal(selected(), before);
  key('Backspace');
  assert.equal(selected(), '已选 1 / 5：交互设计');
  assert.match(status(), /已移除 动效设计.*还可选 4 个/);
});
