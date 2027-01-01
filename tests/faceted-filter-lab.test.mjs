import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Window} from 'happy-dom';

const html = readFileSync(new URL('../demos/curated/faceted-filter-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t, hash = '') {
  const window = new Window({width: 320, url: 'https://example.test/UI-Vault/lab/' + hash});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const find = selector => document.querySelector(selector);
  const key = (key, options) => {
    const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options});
    document.activeElement.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const search = word => {
    const input = find('#keyword');
    input.focus();
    input.value = word;
    input.dispatchEvent(new window.Event('input'));
    key('Enter');
  };
  const results = n => {
    const grid = find('#result-grid');
    const empty = find('#empty-box');
    const summary = '显示 ' + n + ' / 60 条';
    assert.equal(find('#result-count').textContent, summary);
    assert.ok(find('#live').textContent.includes(summary));
    assert.equal(grid.hidden, n === 0);
    assert.equal(window.getComputedStyle(grid).display, n ? 'grid' : 'none');
    assert.equal(grid.querySelectorAll('article').length, n);
    assert.equal(empty.hidden, n > 0);
    assert.equal(empty.hasChildNodes(), n === 0);
  };
  return {window, document, find, key, search, results};
}

test('全量列表连续两次零结果，不残留卡片或旧建议，移除后回到摘要', t => {
  const {document, find, search, results} = openLab(t);
  assert.equal(find('#result-grid').childElementCount, 60);
  search('火星');
  results(0);
  const long = '查询' + 'W'.repeat(38);
  search(long);
  results(0);
  const recover = find('#empty-box li button');
  assert.ok(recover.textContent.includes(long));
  assert.match(recover.textContent, /可恢复 60 条/);
  assert.doesNotMatch(find('#empty-box').textContent, /火星/);
  recover.focus();
  recover.click();
  results(60);
  assert.equal(document.activeElement, find('#result-count'));
  assert.equal(find('#keyword').value, '');
});

test('分面计数忽略同维度选择，或切且清走 8 张卡片，建议按单项恢复数排序', t => {
  const {find, results, window} = openLab(t);
  find('[data-cat="动效"]').click();
  results(12);
  find('[data-tag="键盘"]').click();
  results(6);
  find('[data-tag="拖拽"]').click();
  results(8);
  find('#tagmode-all').click();
  results(0);
  assert.equal(find('[data-tag="键盘"] .cnt').textContent, '6');
  assert.equal(find('[data-tag="拖拽"] .cnt').textContent, '2');
  const suggestions = [...find('#empty-box').querySelectorAll('li strong')].map(node => node.textContent);
  assert.deepEqual(suggestions, ['可恢复 6 条', '可恢复 2 条', '可恢复 2 条']);
  const restored = openLab(t, window.location.hash);
  restored.results(0);
  assert.equal(restored.find('#undo-btn').disabled, true);
  assert.equal(restored.find('#tagmode-all').getAttribute('aria-pressed'), 'true');
  restored.find('#empty-box li button').click();
  restored.results(6);
  find('#undo-btn').click();
  results(8);
  find('#redo-btn').click();
  results(0);
  find('#empty-box li button').click();
  results(6);
  assert.equal(find('[data-tag="拖拽"]').getAttribute('aria-pressed'), 'false');
});

test('复选框和滑杆可用斜杠跳转，关键词框保留输入，Esc 和快捷键按步恢复', t => {
  const {document, find, key, search, results} = openLab(t);
  for (const selector of ['[data-cat]', '#curated-only', '#heat-range', '#opt-debounce']) {
    find(selector).focus();
    assert.equal(key('/'), true, selector);
    assert.equal(document.activeElement, find('#keyword'));
    assert.equal(key('/'), false);
  }
  search('拖拽');
  results(15);
  key('Escape');
  results(60);
  key('z', {ctrlKey: true});
  results(15);
  key('z', {ctrlKey: true, shiftKey: true});
  results(60);
});
