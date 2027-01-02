import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/pagination-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openPager(t, {width = 1024, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const {document} = window;
  // 用同权重的属性模拟指针伪类，保留主题、禁用和当前页的实际层叠关系。
  document.write(html.replace(script[0], '').replace(/:(hover|active)\b/g, '[data-$1]'));
  document.close();
  const animations = [];
  t.mock.method(window.HTMLElement.prototype, 'animate', function (frames, options) {
    const animation = {frames, options, target: this, cancelled: false, cancel() { this.cancelled = true; }};
    animations.push(animation);
    return animation;
  });
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const current = () => get('[aria-current="page"]');
  const style = selector => window.getComputedStyle(get(selector));
  const key = (target, key, options = {}) => {
    const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const input = get('#jump-input');
  function jump(value) {
    input.focus();
    input.value = value;
    assert.ok(key(input, 'Enter'));
  }
  return {get, all, key, current, jump, input, document, style, animations,
    prev: get('[data-kind="prev"]'), next: get('[data-kind="next"]')};
}

test('pagination-lab 大页数窗口恒含首尾与当前页，省略号只出现在断点且最多七项', () => {
  const logic = script[1].split('// === LOGIC END ===')[0];
  const pageWindow = new Function(logic + '\nreturn pageWindow;')();
  for (const total of [1, 5, 7, 8, 12, 24, 1000000, Number.MAX_SAFE_INTEGER]) {
    for (const page of [1, 2, 3, 4, Math.ceil(total / 2), total - 2, total - 1, total]) {
      if (page < 1 || page > total) continue;
      const items = pageWindow(page, total);
      assert.equal(items[0], 1);
      assert.equal(items.at(-1), total);
      assert.ok(items.includes(page) && items.length <= 7);
      if (total <= 7) assert.deepEqual(items, Array.from({length: total}, (_, i) => i + 1));
      if (page > 1) assert.ok(items.includes(page - 1));
      if (page < total) assert.ok(items.includes(page + 1));
      for (const [i, item] of items.entries()) {
        if (item === 'gap') assert.ok(items[i + 1] - items[i - 1] > 1);
        else if (i && items[i - 1] !== 'gap') assert.equal(item, items[i - 1] + 1);
      }
    }
  }
});

test('pagination-lab 首尾真正禁用，键盘翻页保留焦点与唯一当前页，越界只计一次', t => {
  const {get, all, prev, next, key, current, document, input} = openPager(t);
  assert.ok(prev.disabled && !next.disabled);
  prev.click();
  assert.equal(get('#stat-counts').textContent, '0 / 0 / 0');
  current().focus();
  for (const [name, page] of [['ArrowLeft', 1], ['End', 24], ['ArrowRight', 24], ['ArrowLeft', 23], ['Home', 1], ['ArrowRight', 2]]) {
    assert.ok(key(current(), name));
    assert.equal(all('[aria-current]').length, 1);
    assert.equal(current().textContent, String(page));
    assert.ok(document.activeElement === current());
    assert.equal(prev.disabled, page === 1);
    assert.equal(next.disabled, page === 24);
    assert.equal(input.value, String(page));
  }
  assert.equal(get('#stat-counts').textContent, '4 / 0 / 2');
  assert.ok(!key(current(), 'End', {ctrlKey: true}) && !key(input, 'Home'));
  prev.focus();
  prev.click();
  assert.ok(prev.disabled && document.activeElement === current());
  assert.match(get('#live').textContent, /第 1 页/);
});

test('pagination-lab 全角跳转与回填、页长重锚、末页切片、换种子和重置', t => {
  const {get, all, jump, input, current, document} = openPager(t);
  jump(' ０８ ');
  assert.equal(current().textContent, '8');
  assert.ok(document.activeElement === input);
  assert.equal(all('.gap').length, 2);
  for (const gap of all('.gap')) {
    assert.equal(gap.getAttribute('aria-hidden'), 'true');
    assert.equal(gap.tabIndex, -1);
    gap.click();
    assert.equal(current().textContent, '8');
  }
  const anchor = get('.rec .code').textContent;
  get('#size-20').click();
  assert.ok(all('.rec .code').some(node => node.textContent === anchor));
  assert.equal(current().textContent, '4');
  jump('999');
  assert.equal(input.value, '12');
  assert.equal(all('.rec').length, 17);
  for (const bad of ['1.2', '', '9007199254740992']) {
    jump(bad);
    assert.equal(input.value, '12');
    assert.match(get('#live').textContent, /回退/);
  }
  jump('-2');
  assert.equal(input.value, '1');
  get('#size-50').click();
  assert.equal(all('.gap').length, 0);
  assert.equal(all('[data-page]').length, 5);
  const first = get('.rec').textContent;
  get('#seed-button').click();
  assert.notEqual(get('.rec').textContent, first);
  get('#reset-button').click();
  assert.equal(get('.rec').textContent, first);
  assert.equal(all('.rec').length, 10);
  assert.equal(get('#stat-counts2').textContent, '0 / 0 / 0');
});

test('pagination-lab 指示线可中断，同页不重播，减少动效时立即更新', t => {
  const {next, current, animations, style} = openPager(t);
  assert.match(style('.pg').transition, /120ms.*160ms/);
  assert.equal(animations.length, 0);
  next.click();
  const first = animations[0];
  assert.equal(first.options.duration, 220);
  assert.ok(first.target.parentElement === current());
  current().click();
  assert.equal(animations.length, 1);
  next.click();
  assert.ok(first.cancelled);
  assert.equal(animations.length, 2);
  assert.equal(animations[1].frames.at(-1).transform, 'translateX(0)');
  const reduced = openPager(t, {prefersReducedMotion: 'reduce'});
  reduced.next.click();
  assert.equal(reduced.current().textContent, '2');
  assert.equal(reduced.animations.length, 0);
  assert.equal(reduced.style('.pg').transition, 'none');
});

test('pagination-lab 跳转在输入旁说明范围和结果，回填后全选，每次提交只写一次播报', t => {
  const {get, all, input, current, document, key, style} = openPager(t, {width: 320});
  const feedback = get('#feedback');
  assert.ok(get('.pagination-bar').contains(feedback));
  assert.equal(input.getAttribute('aria-describedby'), feedback.id);
  assert.match(feedback.textContent, /1–24/);
  assert.equal(all('[aria-live]').length, 1);
  const live = get('#live');
  get('#size-20').click();
  const observer = new document.defaultView.MutationObserver(() => {});
  observer.observe(live, {childList: true, characterData: true, subtree: true});
  t.after(() => observer.disconnect());
  function submit(value, page, pattern, warning, button = false) {
    input.focus();
    input.value = value;
    input.dispatchEvent(new document.defaultView.Event('input'));
    assert.ok(!feedback.classList.contains('warning'));
    assert.match(feedback.textContent, /1–12/);
    if (button) get('#jump-button').click();
    else assert.ok(key(input, 'Enter'));
    // Happy DOM 将 textContent 替换拆成删除旧节点和插入新节点。
    const writes = observer.takeRecords().filter(record => record.addedNodes.length || record.type === 'characterData');
    assert.equal(writes.length, 1);
    assert.equal(live.textContent, feedback.textContent);
    assert.match(feedback.textContent, pattern);
    assert.equal(feedback.classList.contains('warning'), warning);
    assert.equal(input.value, page);
    assert.equal(current().textContent, page);
    assert.ok(document.activeElement === input);
    assert.deepEqual([input.selectionStart, input.selectionEnd], [0, page.length]);
  }
  submit('99', '12', /超出 1–12.*第 12 页/, true, true);
  assert.ok(contrastRatio(style('#feedback').color, style('.card').backgroundColor) >= 4.5);
  submit('2.4', '12', /1–12.*整数.*回退.*第 12 页/, true);
  submit('99', '12', /超出 1–12.*已在第 12 页/, true);
  submit('０６', '6', /已翻到第 6 页/, false);
  submit('-1', '1', /超出 1–12.*第 1 页/, true);
  get('#size-20').click();
  assert.ok(!feedback.classList.contains('warning'));
  assert.doesNotMatch(feedback.textContent, /超出/);
});

for (const prefersColorScheme of ['light', 'dark']) {
  test('pagination-lab ' + prefersColorScheme + ' 当前页以字重、描边和指示线标记，各按压状态达到 4.5∶1', t => {
    const {current, get, style, prev, next} = openPager(t, {prefersColorScheme});
    const css = () => style('[aria-current]');
    const aa = (fg, bg) => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, fg + ' / ' + bg + ' = ' + ratio);
    };
    assert.equal(style(':root').colorScheme, prefersColorScheme);
    assert.ok(Number(css().fontWeight) > Number(style('[data-page="2"]').fontWeight));
    assert.equal(css().borderWidth, '2px');
    assert.equal(css().borderStyle, 'solid');
    assert.ok(current().querySelector('.page-marker'));
    const colors = new Set();
    const other = new Set();
    const disabled = style('[data-kind="prev"]').backgroundColor;
    for (const mode of ['normal', 'hover', 'active']) {
      if (mode !== 'normal') for (const el of [current(), prev, next]) el.dataset[mode] = '';
      colors.add(css().backgroundColor);
      other.add(style('[data-kind="next"]').backgroundColor);
      assert.equal(style('[data-kind="prev"]').backgroundColor, disabled);
      aa(css().color, css().backgroundColor);
    }
    assert.equal(colors.size, 3);
    assert.equal(other.size, 3);
    aa(style('[data-kind="prev"]').color, disabled);
    aa(style(':root').getPropertyValue('--focus'), style('.card').backgroundColor);
    aa(style('.range-line').color, style('.card').backgroundColor);
    assert.equal(get('#pager-stage').tagName, 'NAV');
  });
}

test('pagination-lab 分页置于记录之前，窄屏操作有名称和 44px 触控区，数字对齐', t => {
  for (const width of [320, 390, 520, 768, 1440]) {
    const {document, get, all, style} = openPager(t, {width});
    assert.ok(get('.pagination-bar').nextElementSibling.matches('.record-header'));
    for (const element of all('.card button,.card input,.diagnostic-body button')) {
      const css = document.defaultView.getComputedStyle(element);
      assert.ok(parseFloat(css.minHeight) >= 44 && parseFloat(css.minWidth) >= 44);
      assert.equal(css.fontVariantNumeric, 'tabular-nums');
    }
    for (const step of all('button.step')) assert.match(step.getAttribute('aria-label'), /[上下]一页/);
    assert.equal(style('.step span').display === 'none', width > 456 && width <= 600);
    assert.equal(style('.range-line').fontVariantNumeric, 'tabular-nums');
  }
});
