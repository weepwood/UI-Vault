import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const root = new URL('../', import.meta.url);
const page = name => readFileSync(new URL(`demos/components/${name}/index.html`, root), 'utf8');

function open(name, settings = {}) {
  const html = page(name);
  const window = new Window({width: 390, settings});
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  window.document.write(html.replace(/<script>[\s\S]*?<\/script>/, ''));
  window.document.close();
  if (script) window.eval(script);
  return {window, document: window.document, html};
}

test('编辑器慢放入口位于顶栏且保持单一时长选择器', t => {
  const {window, document} = open('editor-selection-motion');
  t.after(() => window.happyDOM.close());
  const duration = document.querySelector('#duration');
  assert.equal(document.querySelectorAll('#duration').length, 1);
  assert.equal(duration.closest('.actions')?.classList.contains('actions'), true);
  assert.deepEqual([...duration.options].map(option => option.value), ['280', '700', '0']);
  duration.value = '700';
  duration.dispatchEvent(new window.Event('change'));
  assert.match(document.querySelector('#motion-note').textContent, /从当前显示位置继续/);
});

test('弹性滑杆的气泡、读数和 slider 语义值共用格式化值', t => {
  const {window, document, html} = open('elastic-range-slider');
  t.after(() => window.happyDOM.close());
  assert.match(html, /--track:light-dark\(/);
  const thumb = document.querySelector('#thumb');
  const bubble = document.querySelector('#bubble');
  const valueText = document.querySelector('#value-text');
  thumb.dispatchEvent(new window.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
  assert.equal(bubble.textContent, thumb.getAttribute('aria-valuenow'));
  assert.equal(valueText.textContent, thumb.getAttribute('aria-valuetext'));
  thumb.dispatchEvent(new window.KeyboardEvent('keydown', {key: 'End', bubbles: true}));
  assert.equal(bubble.textContent, '100');
  assert.equal(document.querySelector('#snap').textContent, '');
});

test('磁吸页只在真实状态变化时播报，重复点选不写入状态区', t => {
  const {window, document} = open('magnetic-view-switcher', {
    navigator: {maxTouchPoints: 0},
    device: {prefersReducedMotion: 'no-preference'}
  });
  t.after(() => window.happyDOM.close());
  const status = document.querySelector('#status');
  const descriptor = Object.getOwnPropertyDescriptor(window.Node.prototype, 'textContent');
  let writes = 0;
  Object.defineProperty(status, 'textContent', {
    configurable: true,
    get: () => descriptor.get.call(status),
    set: value => { writes += 1; descriptor.set.call(status, value); }
  });
  const buttons = [...document.querySelectorAll('.magnet')];
  buttons[0].click();
  assert.equal(writes, 0);
  buttons[1].click();
  assert.equal(writes, 1);
  buttons[1].click();
  assert.equal(writes, 1);
  assert.match(document.querySelector('#magnetic-state').textContent, /磁吸/);
});
