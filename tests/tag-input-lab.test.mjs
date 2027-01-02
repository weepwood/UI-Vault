import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/tag-input-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openTags(t) {
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = id => document.getElementById(id);
  const input = get('tag-input');
  const button = index => get('chips').querySelector('[data-remove="' + index + '"]');
  const focused = () => document.activeElement?.getAttribute('aria-label');
  const key = key => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true
  }));
  const paste = text => {
    input.focus();
    const event = new window.Event('paste', {bubbles: true, cancelable: true});
    event.clipboardData = {getData: () => text};
    input.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  };
  const limit = value => {
    const range = get('maxcount-range');
    range.focus();
    range.value = String(value);
    range.dispatchEvent(new window.Event('input'));
    range.dispatchEvent(new window.Event('change'));
  };
  const check = (count, max = 10) => {
    const free = Math.max(0, max - count);
    assert.equal(get('chips').children.length, count);
    assert.equal(get('stat-count').textContent, String(count));
    assert.equal(get('stat-remaining').textContent, String(free));
    assert.equal(input.disabled, !free);
    assert.equal(get('add-button').disabled, !free);
    assert.equal(get('full-note').hidden, free > 0);
    for (const id of ['feedback', 'live']) {
      assert.ok(get(id).textContent.includes('剩余名额 ' + free + ' 个'), get(id).textContent);
    }
    if (!free) {
      const next = '还需删除 ' + (count - max + 1) + ' 个标签';
      assert.ok(get('full-note').textContent.includes(next));
      assert.ok(get('live').textContent.includes(next));
    }
  };
  return {get, input, button, key, focused, paste, limit, check};
}

test('满额时双向跳过禁用输入，按 Delete 删除实际聚焦项，放开名额后可回输入框', t => {
  const {get, input, button, key, focused, paste, check} = openTags(t);
  paste('甲,乙,丙,丁,戊,己,庚');
  check(10);
  assert.equal(focused(), '删除标签 庚');
  key('ArrowRight');
  assert.equal(focused(), '删除标签 晨雾');
  key('ArrowLeft');
  assert.equal(focused(), '删除标签 庚');
  key('ArrowRight');
  key('Delete');
  check(9);
  assert.doesNotMatch(get('chips').textContent, /晨雾/);
  assert.equal(focused(), '删除标签 霜冻');
  key('ArrowLeft');
  assert.equal(focused(), '新标签输入框');
  input.setSelectionRange(0, 0);
  key('ArrowLeft');
  assert.equal(focused(), '删除标签 庚');
  key('Backspace');
  check(8);
  assert.equal(focused(), '删除标签 己');
  key('ArrowRight');
  assert.equal(focused(), '新标签输入框');
  const style = input.ownerDocument.defaultView.getComputedStyle(button(0));
  assert.deepEqual([style.width, style.height], ['44px', '44px']);
});

test('从十个调到四个，点击、退格和 Delete 的回执与可用名额逐次一致', t => {
  const {get, paste, limit, check, focused, button, key} = openTags(t);
  paste('晨雾,甲,乙,丙,丁,戊,己,庚,甲,ABCDEFGHIJKLM,辛');
  assert.match(get('feedback').textContent, /成功 7 个.*重复 2 段.*超长 1 段.*超上限 1 段/);
  limit(4);
  check(10, 4);
  button(0).click();
  check(9, 4);
  assert.equal(focused(), '删除标签 霜冻');
  key('ArrowLeft');
  assert.equal(focused(), '删除标签 庚');
  key('Backspace');
  check(8, 4);
  assert.equal(focused(), '删除标签 己');
  for (let n = 7; n >= 3; n--) {
    key('Delete');
    check(n, 4);
  }
  assert.equal(get('stat-removes').textContent, '7');
  assert.equal(focused(), '删除标签 甲');
  key('ArrowRight');
  assert.equal(focused(), '新标签输入框');
});

test('未满时输入退格只删末签，删到空列表后聚焦输入框', t => {
  const {input, key, check, focused} = openTags(t);
  input.focus();
  key('Backspace');
  check(2);
  assert.equal(focused(), '删除标签 霜冻');
  key('Delete');
  check(1);
  assert.equal(focused(), '删除标签 晨雾');
  key('Backspace');
  check(0);
  assert.equal(focused(), '新标签输入框');
});
