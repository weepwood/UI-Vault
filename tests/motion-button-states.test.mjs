import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

// 固定第 24 批名单，改写某个按钮的基础样式后仍要验证它。
const family = `
  adaptive-stepper animated-counter animated-list-feed animated-pagination background-beams
  blur-fade-reveal border-beam-card bottom-sheet circular-text decrypted-text dynamic-island
  expandable-search floating-action-menu hold-to-confirm-button like-particle-button
  notification-badge-pop orbiting-circles pull-to-refresh rating-stars-motion scroll-text-reveal
  scroll-velocity-marquee shine-text skeleton-shimmer sortable-drag-list split-flap-display
  split-text-reveal swipe-actions-list text-generate-effect toast-stack typing-text
`.trim().split(/\s+/);
const hex = value => value.replace(/^#([a-f\d])([a-f\d])([a-f\d])$/i, '#$1$1$2$2$3$3');
const dynamic = new Set(['adaptive-stepper', 'animated-pagination', 'bottom-sheet', 'floating-action-menu', 'sortable-drag-list',
  'expandable-search', 'split-flap-display', 'swipe-actions-list', 'toast-stack', 'typing-text']);

function openDemo(t, name, {theme = 'light', touch = false, reduced = false, run = dynamic.has(name)} = {}) {
  const window = new Window({width: touch ? 320 : 1280, settings: {
    navigator: {maxTouchPoints: touch ? 1 : 0},
    device: {prefersColorScheme: theme, prefersReducedMotion: reduced ? 'reduce' : 'no-preference'}
  }});
  t.after(() => window.happyDOM.close());
  const html = readFileSync(new URL('../demos/components/' + name + '/index.html', import.meta.url), 'utf8');
  const {document} = window;
  // Happy DOM 没有指针状态，也不能计算 light-dark()。只替换这两项，保留层叠、媒体查询和禁用判断。
  const markup = html.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, css => css
    .replaceAll(':hover', '[data-hover]').replaceAll(':active', '[data-active]')
    .replace(/light-dark\((#[\da-f]+),(#[\da-f]+)\)/gi, theme === 'dark' ? '$2' : '$1'));
  document.write(markup);
  document.close();
  if (run) window.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  const get = selector => document.querySelector(selector);
  if (name === 'bottom-sheet') get('#openBtn').click();
  if (name === 'expandable-search') {
    get('#searchToggle').click();
    get('#searchInput').value = '按钮';
    get('#searchInput').dispatchEvent(new window.Event('input'));
  }
  if (name === 'floating-action-menu') get('#fabMain').click();
  if (name === 'toast-stack') get('[data-kind="ok"]').click();
  const buttons = [...document.querySelectorAll('button')];
  assert.ok(buttons.length, name);
  return {window, get, buttons, style: node => window.getComputedStyle(node)};
}

for (const theme of ['light', 'dark']) {
  test('动效组件按钮的悬停、按压、聚焦和禁用状态 · ' + theme, t => {
    for (const name of family) {
      const {buttons, style} = openDemo(t, name, {theme});
      for (const button of buttons) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        button.disabled = false;
        button.hidden = false;
        button.focus();
        const css = style(button);
        assert.equal(css.outlineWidth, '2px', label);
        assert.equal(css.outlineStyle, 'solid', label);
        assert.match(css.transition, /transform 160ms/, label);
        const rest = css.backgroundColor;
        const fixed = button.matches('.actions button');
        button.dataset.hover = '';
        const hover = css.backgroundColor;
        assert.notEqual(hover, rest, label);
        if (!fixed) assert.equal(css.transform, 'translateY(-1px)', label);
        button.dataset.active = '';
        const press = css.backgroundColor;
        assert.notEqual(press, hover, label);
        assert.equal(css.transitionDuration, '120ms', label);
        if (fixed || button.matches('.grip,.grab')) {
          assert.equal(css.transform, 'none', label);
          assert.match(css.boxShadow, /inset/, label);
        } else {
          assert.equal(css.transform, 'translateY(1px) scale(.97)', label);
        }
        // 步骤圆点和文字有自己的前景色和底色，由选中态对比度专项逐层合成。
        if (button.textContent.trim() && !button.matches('.step')) {
          for (const fill of [hover, press]) {
            assert.ok(contrastRatio(hex(css.color), hex(fill)) >= 4.5, [label, css.color, fill].join(' '));
          }
        }
        button.disabled = true;
        assert.equal(css.cursor, 'not-allowed', label);
        assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
        assert.equal(css.backgroundColor, rest, label);
        assert.ok(!css.transform || css.transform === 'none', label);
        assert.equal(css.transition, 'opacity 220ms', label);
      }
    }
  });
}

for (const reduced of [false, true]) {
  test('粗指针下动态按钮与静态按钮的热区至少 44px · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of family) {
      const {buttons, style} = openDemo(t, name, {touch: true, reduced});
      for (const button of buttons) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        const css = style(button);
        assert.ok(parseFloat(css.minHeight) >= 44, label);
        if (button.id === 'holdBtn') assert.equal(css.minWidth, 'min(230px,100%)');
        else assert.ok(parseFloat(css.minWidth) >= 44, label);
        if (reduced) assert.equal(css.transition, 'none', label);
        button.disabled = false;
        const rest = css.backgroundColor;
        button.dataset.hover = '';
        assert.equal(css.backgroundColor, rest, label);
        button.dataset.active = '';
        assert.notEqual(css.backgroundColor, rest, label);
        const fixed = button.matches('.actions button,.grip,.grab');
        assert.equal(css.transform, reduced || fixed ? 'none' : 'translateY(1px) scale(1)', label);
      }
    }
  });
}

test('鼠标悬停期间键盘长按可覆盖悬停反馈，松开回退，减少动效时只换底色', t => {
  for (const reduced of [false, true]) {
    const {get, window, style} = openDemo(t, 'hold-to-confirm-button', {run: true, reduced});
    const button = get('#holdBtn');
    button.dataset.hover = '';
    const hover = style(button).backgroundColor;
    button.dispatchEvent(new window.KeyboardEvent('keydown', {key: ' '}));
    assert.ok(button.classList.contains('holding'));
    assert.notEqual(style(button).backgroundColor, hover);
    assert.equal(style(button).transform, reduced ? 'none' : 'translateY(1px) scale(.97)');
    button.dispatchEvent(new window.KeyboardEvent('keyup', {key: ' '}));
    assert.ok(!button.classList.contains('holding'));
    assert.equal(style(button).backgroundColor, hover);
    assert.equal(style(button).transform, reduced ? 'none' : 'translateY(-1px)');
  }
});

test('分页换行后按目标按钮的双轴偏移和尺寸定位，键盘与首尾禁用同步', t => {
  const {get, window} = openDemo(t, 'animated-pagination', {touch: true});
  const pages = [...window.document.querySelectorAll('.page-btn')];
  const pill = get('#pill');
  assert.ok(get('#prevBtn').disabled);
  const end = pages.at(-1);
  Object.defineProperties(end, {
    offsetLeft: {value: 96}, offsetTop: {value: 50},
    offsetWidth: {value: 44}, offsetHeight: {value: 44}
  });
  pages.at(-2).click();
  pages.at(-2).dispatchEvent(new window.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
  assert.ok(window.document.activeElement === end);
  assert.equal(end.getAttribute('aria-current'), 'page');
  assert.equal(pill.style.transform, 'translate(96px,50px)');
  assert.equal(pill.style.width, '44px');
  assert.equal(pill.style.height, '44px');
  assert.ok(get('#nextBtn').disabled && !get('#prevBtn').disabled);
});

test('点状模式在通知清零后仍可辨识，关闭后恢复默认描边', t => {
  const {get, style} = openDemo(t, 'notification-badge-pop', {run: true});
  const toggle = get('#dotBtn');
  get('#clearBtn').click();
  const rest = style(toggle).boxShadow;
  toggle.click();
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.match(style(toggle).boxShadow, /inset/);
  toggle.click();
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
  assert.equal(style(toggle).boxShadow, rest);
});
