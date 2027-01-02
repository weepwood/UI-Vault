import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const upload = 'curated/drop-upload-lab';
const selection = 'components/file-selection-queue';

async function openQueue(t, path) {
  const html = await readFile(new URL(`../demos/${path}/index.html`, import.meta.url), 'utf8');
  const [tag, script] = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(tag, ''));
  document.close();
  // 手动推进模拟上传，避免依赖运行机器的计时。
  let tick;
  window.setInterval = callback => { tick = callback; return 1; };
  window.eval(script);
  const get = selector => document.querySelector(selector);
  const click = selector => {
    const button = get(selector);
    assert.ok(button && !button.disabled, selector);
    button.focus();
    button.click();
  };
  const focused = selector => assert.ok(document.activeElement.matches(selector), selector);
  const advance = count => { for (let i = 0; i < count; i++) tick(); };
  const choose = entries => {
    const input = get('input[type=file]');
    Object.defineProperty(input, 'files', {configurable: true, value: entries});
    input.dispatchEvent(new window.Event('change'));
  };
  const range = (selector, value) => {
    const input = get(selector);
    input.value = String(value);
    input.dispatchEvent(new window.Event('input'));
  };
  const style = selector => window.getComputedStyle(get(selector));
  return {get, click, focused, advance, choose, range, style};
}

test('全局暂停覆盖已有单项暂停，新增和调参不启动，行内全部继续按并发恢复', async t => {
  const {get, click, focused, advance, range} = await openQueue(t, upload);
  click('#demo-btn');
  advance(1);
  click('[data-focus-key="pause-1"]');
  focused('[data-focus-key="resume-1"]');
  click('#pause-all');
  focused('#resume-all');
  assert.ok(get('#pause-all').disabled);
  assert.match(get('#pause-note').textContent, /只能全部继续/);
  assert.equal(get('#pause-note').hidden, false);
  assert.equal(get('[data-focus-key^="resume-"]'), null);
  const first = '[data-focus-key="resumeAll-1"]';
  assert.equal(get(first).textContent, '全部继续');
  assert.equal(get(first).getAttribute('aria-describedby'), 'pause-note');
  const progress = get('.item .bar').getAttribute('aria-valuenow');
  click('#demo-btn');
  range('#concurrency', 1);
  advance(5);
  assert.equal(get('.is-uploading'), null);
  assert.equal(get('.item .bar').getAttribute('aria-valuenow'), progress);
  assert.equal(get('.is-queued .status').textContent, '等待全部继续');
  click(first);
  focused('[data-focus-key="pause-1"]');
  assert.equal(get('#pause-note').hidden, true);
  assert.equal(get('.is-paused'), null);
  assert.equal(get('#queue').querySelectorAll('.is-uploading').length, 1);
  advance(1);
  assert.ok(Number(get('.item .bar').getAttribute('aria-valuenow')) > Number(progress));
  click('#pause-all');
  click('#resume-all');
  focused('#pause-all');
  assert.ok(get('#resume-all').disabled);
});

test('单项继续、62% 断点重试、清除完成和连续移除保留可操作焦点', async t => {
  const {get, click, focused, advance, style} = await openQueue(t, upload);
  click('#demo-btn');
  click('[data-focus-key="pause-1"]');
  click('[data-focus-key="resume-1"]');
  advance(40);
  const progress = () => get('[data-id="3"] .bar').getAttribute('aria-valuenow');
  assert.equal(progress(), '62');
  assert.equal(get('#total-track').getAttribute('aria-valuenow'), '79');
  assert.ok(parseFloat(style('[data-focus-key="retry-3"]').minHeight) >= 44);
  click('[data-focus-key="retry-3"]');
  assert.equal(progress(), '62');
  advance(40);
  assert.equal(progress(), '100');
  focused('[data-focus-key="remove-3"]');
  click('#clear-done');
  click('[data-focus-key="remove-4"]');
  focused('[data-focus-key="remove-5"]');
  click('[data-focus-key="remove-5"]');
  focused('#pick-btn');
  assert.equal(get('#total-text').textContent, '队列为空');
});

test('上限在入口同步，只校验新文件，移除中间和末项依次聚焦下一行和上一行', async t => {
  const {get, click, focused, choose, range} = await openQueue(t, upload);
  assert.equal(get('#pick-btn').getAttribute('aria-describedby'), 'limit-hint');
  assert.equal(get('#current-limit').textContent, '10 MB');
  click('#pause-all');
  choose([{name: 'a.pdf', size: 2 * 1024 * 1024}]);
  range('#max-size', 1);
  assert.equal(get('#current-limit').textContent, '1 MB');
  choose([{name: 'b.pdf', size: 2 * 1024 * 1024}, {name: 'c.txt', size: 1}]);
  assert.ok(get('[data-id="1"].is-queued'));
  assert.match(get('.is-rejected .reason').textContent, /超过单文件上限 1 MB/);
  click('[data-focus-key="remove-2"]');
  focused('[data-focus-key="remove-3"]');
  click('[data-focus-key="remove-3"]');
  focused('[data-focus-key="remove-1"]');
});

test('文件预检区分新增和存量，全部重复只报告跳过，按四项元数据判重', async t => {
  const {get, click, choose} = await openQueue(t, selection);
  const notice = () => get('#notice').textContent;
  click('#demo');
  assert.equal(notice(), '本次新增 3 项，1 项通过，2 项未通过。队列共 3 项。');
  click('#demo');
  assert.equal(notice(), '本次选择中，3 项重复，已跳过。队列共 3 项。');
  const entry = {name: '浅色卡片.png', type: 'image/png', size: 24576, lastModified: 0};
  choose([entry, {...entry, lastModified: 1}, {...entry, size: 0}, {...entry, type: 'text/plain'}]);
  assert.equal(notice(), '本次新增 3 项，1 项通过，2 项未通过，1 项重复，已跳过。队列共 6 项。');
  assert.equal(get('#queue').children.length, 6);
});

test('预检满 12 项区分重复与超量，移除回执保留完整长名纯文本、剩余数和相邻焦点', async t => {
  const {get, click, focused, choose, style} = await openQueue(t, selection);
  const name = '设计稿<img>' + 'A'.repeat(100) + '.png';
  const entry = {name, type: 'image/png', size: 2 * 1024 * 1024, lastModified: 1};
  choose([entry, ...Array.from({length: 13}, (_, i) => ({...entry, name: i + '.png'})), entry]);
  assert.match(get('#notice').textContent, /12 项通过.*1 项重复.*2 项超出队列上限。队列共 12 项/);
  click('#queue button');
  assert.equal(get('#notice').textContent, '已移除 ' + name + '。剩余 11 项。');
  assert.equal(style('#notice').overflowWrap, 'anywhere');
  assert.equal(get('#notice img'), null);
  focused('button[data-id="2"]');
  for (let id = 12; id >= 2; id--) {
    click(`button[data-id="${id}"]`);
    focused(id === 2 ? '#file' : `button[data-id="${id - 1}"]`);
  }
  assert.ok(get('#queue').hidden);
});
