import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function openDemo(t, path, scheme = 'light') {
  const window = new Window({width: 320, height: 700, settings: {device: {prefersColorScheme: scheme}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  // 仅模拟 Happy DOM 缺少的输入状态和 light-dark()，保留页面自己的选择器与变量层叠。
  document.write(html.replace(script[0], '').replace(/<style>[\s\S]*?<\/style>/, css => css
    .replaceAll(':focus-visible', '[data-focus-visible]').replaceAll(':hover', '[data-hover]')
    .replace(/light-dark\((#[\da-f]+),(#[\da-f]+)\)/gi, scheme === 'dark' ? '$2' : '$1')));
  document.close();
  if (path === 'curated/switch-group-lab') {
    t.mock.timers.enable({apis: ['Date', 'setTimeout']});
    window.performance.now = Date.now;
    window.setTimeout = setTimeout;
    window.clearTimeout = clearTimeout;
    window.requestAnimationFrame = () => 0; // 延迟生效走页面自己的手动时钟。
  }
  window.eval(script[1]);
  const get = sel => document.querySelector(sel);
  return {get, window, style: sel => window.getComputedStyle(get(sel))};
}

const group = 'curated/switch-group-lab';
test('总电源连按空格只补报窗口内最后一条，持续切换不会推迟窗口', t => {
  const {get, window} = openDemo(t, group);
  const power = get('[data-id=mainPower]');
  const space = () => power.dispatchEvent(new window.KeyboardEvent('keydown', {key: ' ', bubbles: true, cancelable: true}));
  const live = get('#live');
  power.focus();
  space();
  assert.match(live.textContent, /已关闭.*第 1 条/);
  t.mock.timers.tick(150);
  space();
  assert.equal(get('#log').children.length, 2);
  assert.match(get('#feedback').textContent, /已开启.*第 2 条/);
  t.mock.timers.tick(449);
  assert.match(live.textContent, /第 1 条/);
  t.mock.timers.tick(1);
  assert.equal(live.textContent, get('#feedback').textContent);
  space();
  t.mock.timers.tick(300);
  space();
  t.mock.timers.tick(300);
  assert.match(live.textContent, /已开启.*第 4 条/);
  assert.equal(power, window.document.activeElement);
  assert.equal(power.getAttribute('aria-checked'), 'true');
});

test('待生效可取消，手动步进只落一次日志，恢复默认清除待发播报', t => {
  const {get} = openDemo(t, group);
  const report = get('[data-id=autoReport]');
  get('#manual-clock').click();
  get('#delay-2000').click();
  report.click();
  report.click();
  t.mock.timers.tick(600);
  assert.match(get('#live').textContent, /已取消/);
  assert.equal(get('#stat-log').textContent, '0');
  report.click();
  for (let i = 0; i < 4; i++) {
    get('#advance-button').click();
    assert.equal(report.getAttribute('aria-checked'), String(i === 3));
  }
  t.mock.timers.tick(600);
  assert.match(get('#live').textContent, /延迟生效完成.*第 1 条/);
  assert.equal(get('#stat-log').textContent, '1');
  report.click();
  t.mock.timers.tick(100);
  get('#reset-button').click();
  const reset = get('#live').textContent;
  assert.match(reset, /已恢复默认/);
  assert.equal(get('#stat-log').textContent, '0');
  assert.equal(get('#manual-clock').getAttribute('aria-pressed'), 'false');
  t.mock.timers.tick(1200);
  assert.equal(get('#live').textContent, reset);
  assert.equal(get('#feedback').textContent, reset);
});

test('窄屏展开后参数卡随日志滚动，触屏待生效提示在悬停底色上可读', t => {
  const {get, style} = openDemo(t, group);
  get('.diagnostics').open = true;
  assert.ok(['', 'static', 'relative'].includes(style('.stack > .card').position));
  assert.ok(parseFloat(style('#delay-2000').minHeight) >= 44);
  const report = get('[data-id=autoReport]');
  report.setAttribute('data-hover', '');
  report.click();
  assert.ok(contrastRatio(style('#pend-status').color, style('.pending').backgroundColor) >= 4.5);
});

for (const scheme of ['light', 'dark']) {
  test('开关焦点跟随阅读区，文字与表面同步切换，系统主题为 ' + scheme, t => {
    const {get, style, window} = openDemo(t, 'components/theme-toggle-motion', scheme);
    const sw = get('#switch');
    sw.setAttribute('data-focus-visible', '');
    const outer = style('body').backgroundColor;
    for (const dark of [scheme === 'dark', scheme !== 'dark']) {
      assert.equal(get('#preview').dataset.theme, dark ? 'dark' : 'light');
      assert.equal(sw.getAttribute('aria-checked'), String(dark));
      assert.equal(style('body').backgroundColor, outer);
      assert.ok(contrastRatio(style('#switch').outlineColor, style('#preview').backgroundColor) >= 3);
      assert.ok(contrastRatio(style('.card p').color, style('.card').backgroundColor) >= 4.5);
      for (const sel of ['#preview', '.bar strong', '.card', '.card b', '.card p']) {
        assert.doesNotMatch(style(sel).transition, /all|color|background/, sel);
      }
      assert.match(style('.knob').transition, /transform/);
      sw.click();
    }
    assert.equal(get('#system').disabled, false);
    get('#system').click();
    assert.equal(get('#system').disabled, true);
    assert.equal(window.document.activeElement, sw);
    assert.equal(get('#preview').dataset.theme, scheme);
  });
}
