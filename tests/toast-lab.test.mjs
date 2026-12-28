import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/toast-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openToast(t, {prefersColorScheme = 'light', prefersReducedMotion = 'no-preference', width = 1024} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // 只替换 happy-dom 无法实际触发的指针伪类，保留原选择器权重。
  document.write(html.replace(script[0], '').replace(/:(hover|active)\b/g, '[data-$1]'));
  document.close();
  const frames = new Map();
  const timers = [];
  let id = 0;
  t.mock.method(window, 'requestAnimationFrame', fn => { frames.set(++id, fn); return id; });
  t.mock.method(window, 'cancelAnimationFrame', key => frames.delete(key));
  t.mock.method(window, 'setTimeout', (fn, delay) => timers.push({fn, delay}));
  window.eval(script[1] + '\nwindow.demo = {advanceTime, toastReadout, summary};');
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const style = selector => window.getComputedStyle(get(selector));
  const click = selector => get(selector).click();
  const push = kind => click('[data-push="' + kind + '"]');
  const toast = n => get('[data-id="t' + n + '"]');
  const close = n => get('[data-close="t' + n + '"]');
  const read = n => window.demo.toastReadout('t' + n);
  const hover = (n, on) => toast(n).dispatchEvent(new window.MouseEvent(on ? 'mouseenter' : 'mouseleave'));
  function flush(delay) {
    const ready = timers.filter(job => job.delay === delay);
    for (const job of ready) {
      timers.splice(timers.indexOf(job), 1);
      job.fn();
    }
    return ready.length;
  }
  function frame(ms) {
    assert.equal(frames.size, 1);
    const [key, fn] = frames.entries().next().value;
    frames.delete(key);
    fn(ms);
  }
  return {window, document, get, all, style, click, push, toast, close, read, hover, flush, frame, frames,
    advance: window.demo.advanceTime, summary: window.demo.summary};
}

test('toast-lab 等待不计时，关闭立即补位，快速改变上限不留下同 ID 节点', t => {
  const {push, click, toast, close, read, all, summary, advance, flush} = openToast(t);
  for (const kind of ['info', 'success', 'warning', 'success']) push(kind);
  const survivor = toast(2);
  advance(1000);
  assert.equal(read(4).remaining, 4000);
  assert.equal(read(4).queuePos, 1);
  close(1).click();
  assert.ok(toast(1).inert && toast(1).classList.contains('exiting'));
  assert.ok(toast(2) === survivor);
  assert.equal(read(4).state, 'visible');
  assert.equal(summary().promotions, 1);
  flush(220);
  assert.equal(toast(1), null);
  advance(1000);
  click('[data-max="2"]');
  advance(1000);
  assert.equal(read(4).remaining, 3000);
  click('[data-max="4"]');
  assert.equal(all('[data-id="t4"]').length, 1);
  assert.equal(all('[data-close="t4"]').length, 1);
  assert.equal(summary().promotions, 2);
});

test('toast-lab 悬停与焦点独立暂停，Esc 关闭后回到标题，全队列模式不漏计', t => {
  const {window, document, get, push, close, read, hover, advance, click, summary} = openToast(t);
  push('info');
  push('warning');
  close(1).focus();
  hover(1, true);
  hover(1, false);
  advance(1000);
  assert.equal(read(1).remaining, 5000);
  assert.equal(read(2).remaining, 7000);
  hover(2, true);
  close(1).blur();
  advance(1000);
  assert.equal(read(1).remaining, 4000);
  assert.equal(read(2).remaining, 7000);
  click('[data-pausemode="all"]');
  advance(1000);
  assert.equal(read(1).remaining, 4000);
  hover(2, false);
  close(1).focus();
  const esc = new window.KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true});
  close(1).dispatchEvent(esc);
  assert.ok(esc.defaultPrevented && document.activeElement === get('#stage-title'));
  assert.equal(summary().manualClosed, 1);
  assert.equal(read(2).paused, false);
});

test('toast-lab 收起只扣首条，展开复用节点与进度，最后一条自动恢复展开', t => {
  const {get, push, click, toast, close, read, advance} = openToast(t);
  push('info');
  push('success');
  const second = toast(2);
  const toggle = get('#stack-toggle');
  advance(1000);
  click('#stack-toggle');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.ok(second.hidden && read(2).paused);
  advance(1000);
  assert.equal(read(1).remaining, 3000);
  assert.equal(read(2).remaining, 3000);
  click('#stack-toggle');
  assert.ok(toast(2) === second && !second.hidden);
  advance(1000);
  assert.equal(read(2).remaining, 2000);
  assert.equal(second.querySelector('[data-bar]').style.transform, 'scaleX(0.5)');
  toggle.click();
  close(1).click();
  assert.ok(toggle.hidden && !second.hidden && !read(2).paused);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
});

test('toast-lab 常驻错误无进度条，手动推进、时钟暂停和重新开启不重复调度', t => {
  const {get, push, frames, frame, advance, click, read, summary} = openToast(t);
  assert.equal(frames.size, 0);
  push('error');
  assert.equal(read(1).remaining, null);
  assert.ok(get('.t-bar').hidden);
  assert.equal(frames.size, 0);
  click('#error-auto');
  assert.equal(read(1).remaining, 10000);
  assert.ok(!get('.t-bar').hidden);
  frame(100);
  frame(900);
  assert.equal(read(1).remaining, 9900);
  click('#clock-toggle');
  assert.equal(frames.size, 0);
  assert.equal(get('[data-state]').textContent, '已暂停');
  click('#advance');
  assert.equal(read(1).remaining, 8900);
  click('#error-auto');
  advance(10000);
  assert.equal(read(1).remaining, null);
  click('#error-auto');
  click('#clock-toggle');
  advance(10000);
  assert.equal(summary().timeoutClosed, 1);
  assert.equal(frames.size, 0);
});

test('toast-lab 只礼貌播报一次并保留错误操作，暂停、倒计时和超时静默，复位清除待播错误', t => {
  const {all, push, get, hover, advance, flush, click, close} = openToast(t);
  assert.equal(all('[role="alert"],[aria-live="assertive"]').length, 0);
  assert.equal(all('[aria-live]').length, 1);
  const live = get('[role="status"][aria-live="polite"][aria-atomic="true"]');
  push('error');
  push('success');
  push('warning');
  assert.equal(flush(160), 1);
  assert.match(live.textContent, /3 条更新.*错误.*检查中继盒电源/);
  const said = live.textContent;
  hover(2, true);
  hover(2, false);
  advance(4000);
  assert.equal(flush(160), 0);
  assert.equal(live.textContent, said);
  close(1).click();
  assert.equal(flush(160), 1);
  assert.match(live.textContent, /手动关闭/);
  push('error');
  click('#reset-all');
  assert.equal(flush(160), 1);
  assert.match(live.textContent, /已清空/);
  assert.doesNotMatch(live.textContent, /错误/);
});

for (const prefersColorScheme of ['light', 'dark']) {
  test('toast-lab ' + prefersColorScheme + ' 四种图标和类别文案清晰可辨，关闭按钮各状态保持 44px 与 4.5∶1', t => {
    const {get, all, push, click, style} = openToast(t, {prefersColorScheme, width: 320});
    const aa = (fg, bg) => assert.ok(contrastRatio(fg, bg) >= 4.5, fg + ' / ' + bg);
    assert.equal(style(':root').colorScheme, prefersColorScheme);
    click('[data-max="4"]');
    const icons = new Set();
    for (const [kind, label] of Object.entries({info:'信息', success:'成功', warning:'警告', error:'错误'})) {
      push(kind);
      const selector = '.toast.' + kind;
      assert.equal(get(selector + ' .t-kind').textContent, label);
      const icon = get(selector + ' .kind-icon');
      assert.equal(icon.getAttribute('aria-hidden'), 'true');
      icons.add(icon.innerHTML);
      const bg = style(selector).backgroundColor;
      for (const target of ['.t-kind', '.t-title', '.t-body', '.t-meta', '.t-close']) {
        aa(style(selector + ' ' + target).color, bg);
      }
      const close = get(selector + ' .t-close');
      assert.match(close.getAttribute('aria-label'), /关闭通知/);
      assert.ok(get('#' + close.getAttribute('aria-describedby')).textContent);
    }
    assert.equal(icons.size, 4);
    assert.equal(all('.toast').length, 4);
    const backgrounds = new Set();
    for (const phase of ['default','hover','active']) {
      if (phase !== 'default') get('.t-close').dataset[phase] = '';
      const button = style('.t-close');
      backgrounds.add(button.backgroundColor);
      assert.ok(parseFloat(button.minWidth) >= 44 && parseFloat(button.minHeight) >= 44);
      assert.ok(!button.transform || button.transform === 'none');
      if (phase !== 'default') aa(button.color, button.backgroundColor);
    }
    assert.equal(backgrounds.size, 3);
    assert.equal(style('.t-meta').fontVariantNumeric, 'tabular-nums');
    aa(style(':root').getPropertyValue('--accent'), style('.toast').backgroundColor);
  });
}

test('toast-lab 120/160/220ms 三档反馈，减少动效保留真实倒计时和补位', t => {
  const normal = openToast(t);
  normal.push('info');
  assert.match(normal.style('.t-close').transition, /120ms/);
  assert.match(normal.style('#stack-toggle svg').transition, /160ms/);
  assert.match(normal.style('.toast').animation, /220ms/);
  const {push, toast, read, style, frame, advance, summary} = openToast(t, {prefersReducedMotion:'reduce'});
  for (const kind of ['success','warning','error','info']) push(kind);
  assert.equal(style('.toast').animation, 'none');
  assert.equal(style('.t-close').transition, 'none');
  assert.ok(toast(1).querySelector('.t-bar').hidden);
  frame(100);
  frame(200);
  assert.equal(read(1).remaining, 3900);
  advance(3900);
  assert.equal(toast(1), null);
  assert.equal(summary().promotions, 1);
  assert.equal(read(4).remaining, 5000);
});
