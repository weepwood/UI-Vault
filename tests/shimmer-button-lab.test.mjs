import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/shimmer-button-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openDemo(t, {prefersColorScheme = 'light', prefersReducedMotion = 'no-preference', width = 1024} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  const frames = new Map();
  let id = 0, now = 0;
  window.requestAnimationFrame = callback => { frames.set(++id, callback); return id; };
  window.cancelAnimationFrame = handle => frames.delete(handle);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const matchMedia = window.matchMedia.bind(window);
  window.matchMedia = query => query === motion.media ? motion : matchMedia(query);
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  function tick(ms = 100) {
    now += ms;
    assert.equal(frames.size, 1, '推进时只能有一个待执行帧');
    const [handle, callback] = frames.entries().next().value;
    frames.delete(handle);
    callback(now);
  }
  function reduce(matches) {
    const change = new window.Event('change');
    Object.defineProperty(change, 'matches', {value: matches});
    motion.dispatchEvent(change);
  }
  const get = selector => document.querySelector(selector);
  const style = selector => window.getComputedStyle(get(selector));
  const text = selector => get(selector).textContent;
  const beam = (selector = '#sheenMain') => get(selector).style.getPropertyValue('--beam');
  const mode = name => get('[data-mode="' + name + '"]').click();
  const input = (selector, value) => {
    const range = get(selector);
    range.value = String(value);
    range.dispatchEvent(new window.Event('input', {bubbles: true}));
  };
  // 指针伪类没有真实布局引擎，读取同一份内联 CSS 的目标规则。
  const styles = [...document.styleSheets[0].cssRules].flatMap(rule => rule.cssRules?.length ? [...rule.cssRules] : rule);
  function css(selector) {
    const rule = styles.find(entry => entry.selectorText === selector);
    assert.ok(rule, '缺少样式规则 ' + selector);
    return rule.style;
  }
  return {window, document, get, style, css, text, beam, mode, input, tick, frames, reduce, main: get('#mainBtn')};
}

function aa(fg, bg, minimum = 4.5) {
  const ratio = contrastRatio(fg, bg);
  assert.ok(ratio >= minimum, fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
}

for (const prefersColorScheme of ['light', 'dark']) {
  test('流光按钮 ' + prefersColorScheme + ' 主题的模式、暂停、禁用均有 AA 选中文字和独立描边', t => {
    const {get, document, style, mode} = openDemo(t, {prefersColorScheme});
    const root = style(':root');
    const color = key => root.getPropertyValue(key);
    assert.equal(root.colorScheme, prefersColorScheme);
    for (const selected of ['always','hover','click']) {
      mode(selected);
      assert.equal(document.querySelectorAll('[data-mode][aria-pressed="true"]').length, 1);
      assert.equal(get('[data-mode="' + selected + '"]').getAttribute('aria-pressed'), 'true');
    }
    get('#pauseBtn').click();
    const selected = style('#pauseBtn');
    aa(selected.color, selected.backgroundColor);
    assert.ok(Number(selected.fontWeight) > Number(style('[data-mode="always"]').fontWeight));
    assert.match(selected.boxShadow, /inset/);
    get('#pauseBtn').click();
    get('#disableBtn').click();
    for (const selector of ['[data-mode="click"]', '#disableBtn']) {
      const target = style(selector);
      assert.equal(target.color, color('--selected-ink'));
      assert.equal(target.backgroundColor, color('--hl'));
      aa(target.color, target.backgroundColor);
      assert.match(target.boxShadow, /inset/);
      assert.ok(Number(target.fontWeight) >= 700);
    }
    for (const [fg, bg] of [['--ink','--soft'],['--muted','--card'],['--muted','--bg'],
      ['--selected-ink','--bg'],['--stage-muted','--stage']]) aa(color(fg), color(bg));
    aa(color('--accent'), color('--card'), 3);
    aa(color('--stage-focus'), color('--stage'), 3);
  });
}

test('文字下的扫光按白色峰值上界合成仍达 AA，主按钮与对照同款、相位独立', t => {
  const {style, css, get, beam, tick, input, text} = openDemo(t);
  const base = style('#mainBtn .shimmer-surface').backgroundColor;
  const alpha = Number(style(':root').getPropertyValue('--sheen-peak'));
  assert.ok(alpha > 0 && alpha < 1);
  assert.equal(css('.sheen::before').opacity, 'var(--sheen-peak)');
  const peak = '#' + base.slice(1).match(/../g).map(pair =>
    Math.ceil(parseInt(pair, 16) * (1 - alpha) + 255 * alpha).toString(16).padStart(2, '0')).join('');
  aa(style('#mainBtn').color, peak);
  assert.equal(get('#mainBtn').textContent, get('#stillBtn').textContent);
  assert.ok(get('#stillBtn').hasAttribute('inert'));
  assert.equal(get('#stillBtn').tabIndex, -1);
  assert.equal(beam(), beam('#sheenStill'));
  assert.equal(text('#sweepVal'), '3.6s');
  input('#sweep', 600);
  input('#band', 40);
  input('#hue', 360);
  assert.equal(text('#bandVal'), '40%');
  assert.equal(text('#hueVal'), '360°');
  const still = beam('#sheenStill');
  tick();
  tick(3000);
  assert.equal(text('#statPhase'), '17%', '长时间间隔只推进 100ms');
  tick(); tick();
  assert.equal(text('#statPhase'), '50%');
  assert.equal(text('#statCenter'), '50%');
  assert.match(beam(), /transparent 30%, hsl\(360,95%,72%\) 50%, transparent 70%/);
  assert.equal(beam('#sheenStill'), still);
  tick(); tick(); tick();
  assert.equal(text('#statSweeps'), '1');
  assert.equal(text('#statPhase'), '0%');
});

test('样本先说明身份，暂停与禁用后提示下一步，就近计数和读数同步', t => {
  const {main, get, text, mode, frames, tick} = openDemo(t, {width: 320});
  const still = get('#stillBtn');
  const pause = get('#pauseBtn');
  const disable = get('#disableBtn');
  const caption = main.previousElementSibling;
  assert.ok(caption.contains(get('#mainCaption')));
  assert.equal(main.getAttribute('aria-describedby'), 'mainCaption');
  assert.equal(caption.textContent, '可操作 · 常扫 · 已试按 0 次');
  assert.match(still.previousElementSibling.textContent, /仅供对照/);
  assert.equal(still.getAttribute('aria-hidden'), 'true');
  main.click();
  assert.equal(caption.textContent, '可操作 · 常扫 · 已试按 1 次');
  mode('hover');
  assert.equal(text('#modeLabel'), '悬停扫');
  mode('click');
  main.click();
  tick(); tick();
  const phase = text('#statPhase');
  pause.click();
  assert.equal(pause.textContent, '继续流光');
  assert.equal(pause.getAttribute('aria-pressed'), 'true');
  assert.match(text('#feedback'), /已暂停.*继续流光/);
  main.click();
  assert.equal(caption.textContent, '可操作 · 流光暂停 · 已试按 3 次');
  assert.equal(text('#statPhase'), phase);
  disable.click();
  assert.equal(disable.textContent, '恢复按钮');
  assert.equal(disable.getAttribute('aria-pressed'), 'true');
  assert.match(text('#feedback'), /已禁用.*恢复按钮/);
  assert.equal(text('#mainCaption'), '已禁用');
  assert.ok(pause.disabled);
  main.click();
  assert.equal(text('#trialCount'), '3');
  assert.equal(text('#statClicks'), '3');
  disable.click();
  assert.equal(disable.textContent, '禁用按钮');
  assert.equal(disable.getAttribute('aria-pressed'), 'false');
  assert.equal(text('#mainCaption'), '可操作');
  assert.equal(text('#modeLabel'), '流光暂停');
  assert.equal(frames.size, 0);
  pause.click();
  assert.equal(pause.textContent, '暂停流光');
  assert.equal(pause.getAttribute('aria-pressed'), 'false');
  assert.equal(text('#modeLabel'), '扫光中');
  tick();
  assert.equal(text('#statPhase'), phase);
});

test('悬停、键盘聚焦、暂停与离开共用同一时钟，空闲不排帧', t => {
  const {main, window, mode, tick, frames, text, get, beam} = openDemo(t);
  mode('hover');
  assert.equal(frames.size, 0);
  main.dispatchEvent(new window.Event('pointerenter'));
  tick(); tick();
  assert.notEqual(beam(), beam('#sheenStill'));
  const frozen = beam();
  get('#pauseBtn').click();
  assert.equal(frames.size, 0);
  assert.equal(beam(), frozen);
  get('#pauseBtn').click();
  tick(9000);
  assert.equal(beam(), frozen);
  main.dispatchEvent(new window.Event('pointerleave'));
  assert.equal(frames.size, 0);
  assert.equal(text('#statPhase'), '0%');
  main.focus();
  tick(); tick();
  assert.notEqual(text('#statPhase'), '0%');
  main.blur();
  assert.equal(frames.size, 0);
  assert.equal(beam(), beam('#sheenStill'));
});

test('点击扫连续触发从头开始，完整一遍才计数，禁用后不再点击或推进', t => {
  const {main, mode, input, tick, frames, text, get, style} = openDemo(t);
  input('#sweep', 600);
  mode('click');
  assert.equal(text('#modeLabel'), '点击扫');
  main.click();
  assert.equal(text('#modeLabel'), '扫光中');
  tick(); tick();
  main.click();
  assert.equal(text('#statPhase'), '0%');
  assert.equal(text('#statClicks'), '2');
  assert.equal(text('#trialCount'), '2');
  assert.equal(text('#statSweeps'), '0');
  assert.match(text('#live'), /第 2 次/);
  tick();
  for (let i = 0; i < 6; i++) tick();
  assert.equal(text('#statSweeps'), '1');
  assert.equal(text('#modeLabel'), '点击扫');
  assert.equal(frames.size, 0);
  mode('always');
  get('#disableBtn').click();
  assert.ok(main.disabled && get('#stillBtn').disabled);
  main.click();
  assert.equal(text('#statClicks'), '2');
  assert.equal(frames.size, 0);
  assert.equal(style('#mainBtn .shimmer-surface').boxShadow, 'none');
  assert.equal(style('#sheenMain').display, 'none');
  get('#disableBtn').click();
  assert.ok(!main.disabled);
  assert.equal(frames.size, 1);
});

test('窄屏舞台在前，三条滑杆在各宽度下均高 44px，900px 起使用双栏', t => {
  for (const width of [320, 480, 768, 899, 900, 1440]) {
    const {get, style} = openDemo(t, {width});
    assert.ok(get('.grid').firstElementChild === get('#shimmerStage'));
    assert.equal(style('.grid').gridTemplateColumns, width < 900 ? 'minmax(0,1fr)' : '320px minmax(0,1fr)');
    for (const slider of ['#sweep', '#band', '#hue']) assert.equal(style(slider).height, '44px', slider);
    assert.equal(style('.act').minHeight, '44px');
  }
});

test('48px 固定点击区、双层阴影、微升与下沉只移动内层，焦点环独立', t => {
  const {css, style} = openDemo(t, {width: 320});
  const surface = style('.shimmer-surface');
  assert.equal(surface.minHeight, '48px');
  assert.equal(surface.pointerEvents, 'none');
  assert.match(surface.transition, /transform 160ms.*box-shadow 120ms/);
  assert.equal(style('.rval').fontVariantNumeric, 'tabular-nums');
  assert.equal(style('.stats').fontVariantNumeric, 'tabular-nums');
  const hover = css('.shimmer-btn:enabled:hover .shimmer-surface');
  const down = css('.shimmer-btn:enabled:active .shimmer-surface');
  assert.equal(hover.transform, 'translateY(-1px)');
  assert.match(down.transform, /translateY\(1px\) scale\(0?\.97\)/);
  const blur = rule => rule.boxShadow.split(',').map(layer => parseFloat(layer.trim().split(/\s+/)[2]));
  const [normal, raised, pressed] = [css('.shimmer-surface'), hover, down].map(blur);
  assert.equal(normal.length, 2);
  for (const [i, value] of normal.entries()) assert.ok(pressed[i] < value && value < raised[i]);
  const focus = css('button:focus-visible,input:focus-visible,footer a:focus-visible');
  assert.equal(focus.outlineWidth, '2px');
  assert.equal(focus.outlineStyle, 'solid');
  assert.equal(css('.shimmer-btn:focus-visible').outlineColor, 'var(--stage-focus)');
  assert.equal(focus.outlineOffset, '4px');
});

test('减少动效始终把流光留在中央，切模式、点击和系统偏好变化都不启动多余动画', t => {
  const {main, mode, input, tick, frames, text, style, reduce, beam} = openDemo(t, {prefersReducedMotion: 'reduce'});
  for (const name of ['hover','always','click']) {
    mode(name);
    input('#band', 8);
    main.focus();
    main.click();
    assert.equal(text('#modeLabel'), '流光定格');
    assert.equal(text('#trialCount'), text('#statClicks'));
    assert.equal(text('#statPhase'), '50%');
    assert.equal(text('#statCenter'), '50%');
    assert.notEqual(beam(), beam('#sheenStill'));
    assert.equal(frames.size, 0);
  }
  assert.equal(text('#statSweeps'), '0');
  assert.equal(text('#statClicks'), '3');
  assert.equal(style('.shimmer-surface').transition, 'none');
  assert.equal(style('.shimmer-surface').transform, 'none');
  reduce(false);
  main.click();
  tick(); tick();
  reduce(true);
  assert.equal(frames.size, 0);
  assert.equal(text('#statPhase'), '50%');
  reduce(false);
  assert.equal(frames.size, 0, '恢复正常动效时不续播已经取消的一遍');
});
