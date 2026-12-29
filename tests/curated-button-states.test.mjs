import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {prepare, segmentedButtonLabs} from './helpers/selected-fixtures.mjs';

// 第 25 批。单独登记三个焦点缺口，其余均为蓝色选中样式的控制按钮。
const controls = `
  animated-beam circular-text compare-slider count-up evervault-card flickering-grid flip-counter
  fuzzy-text glitch-text icon-cloud interactive-grid lamp-glow link-preview marquee
  neon-gradient-card noise-overlay parallax-gallery presence retro-grid sparkles spring-bounce
  star-border text-pressure tracing-beam true-focus typewriter vortex wobble-card word-rotate
`.trim().split(/\s+/).map(id => id + '-lab');
const demos = ['command-palette', 'number-input-lab', 'signature-pad-lab', ...controls];
// 第 26 批。红蓝主操作、深底选中与各自的辅助控件。棋盘和画布单独检查定位。
const primaryDemos = `
  anchor-nav breakout carousel connect-four equal-height falling-blocks frozen-panes
  hex-minesweeper link-match magnetic-hover masonry memory-match mental-math minesweeper
  nonogram nonogram-race number-merge one-stroke paddle-ball parallax rhythm-tap
  sliding-puzzle snake sokoban split-pane sticky-footer sticky-sidebar sudoku-race two-way-stroke whack-mole
`.trim().split(/\s+/).map(id => id + '-lab');
// 第 27 批。操作和筛选键沿用相同手感，选项、时段和步进键只在原位反馈。
const serviceDemos = `
  appliance-repair calligraphy car-maintenance coding counseling dance-course eyewear fitness-live florist
  guitar-practice housekeeping legal-consult moving-service music-practice painting personal-training
  pet-adoption pet-boarding pet-grooming pet-medical photography piano-practice prescription-refill
  renovation rental-viewing translation tutoring wedding-planning yoga-course
`.trim().split(/\s+/).map(id => id + '-lab');
// 第 28 批。8px 圆角、8px 14px 内边距的通用操作键，非 act 控件保留原有交互与布局。
const buttonFamilyDemos = `
  alert-dialog avatar-group breadcrumb checkbox-group color-picker count-badge cursor-glow curved-loop
  date-input day-night electric-border feed guided-tour lens listbox logo-loop magnet-button menu-button
  particle-burst press-charge progress-bar pulse-rings rating ripple scroll-snap scroll-velocity
  segmented-control skeleton-load spotlight spring-drawer
`.trim().split(/\s+/).map(id => id + '-lab');
const btnDemos = [...segmentedButtonLabs, ...`
  audio-waveform diff-viewer drop-upload email-thread image-crop inline-edit merge-conflict multi-step-form notification-center
`.trim().split(/\s+/).map(id => id + '-lab')];
const btnSelector = '.btn,.segmented button,.chapter,.ratio,.seg button,.edit-btn,.tab';
const actions = '.act,.pad button,.dpad button,.hitbtn,.dropbtn,.navitem,.nav,.dot,.del,.chip:not(.mag)';
const hex = value => value === 'white' ? '#ffffff' : value.replace(/^#([a-f\d])([a-f\d])([a-f\d])$/i, '#$1$1$2$2$3$3');
const read = name => readFileSync(new URL('../demos/curated/' + name + '/index.html', import.meta.url), 'utf8');

function mount(t, name, {touch = false, reduced = false, theme = 'light'} = {}) {
  const window = new Window({width: touch ? 320 : 1280, settings: {
    navigator: {maxTouchPoints: touch ? 1 : 0},
    device: {prefersColorScheme: theme, prefersReducedMotion: reduced ? 'reduce' : 'no-preference'}
  }});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  // 用同优先级的属性模拟指针伪类，保留原选择器的禁用条件与真实媒体查询。
  const html = read(name);
  document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style>[\s\S]*?<\/style>/g,
    css => css.replaceAll('@media(', '@media (').replaceAll(':hover', '[data-hover]').replaceAll(':active', '[data-active]')));
  document.close();
  prepare(name, document, new Map(), html);
  if (name === 'command-palette') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('#field').classList.add('has-value');
  }
  const buttons = [...document.querySelectorAll('button')];
  assert.ok(buttons.length, name);
  // Happy DOM 的 :has() 只匹配到 #reduceGroup，忽略其后的后代条件。
  // 使用相同的原始选择器查询完整条件，在切换开关后重新求值。
  const sheet = document.querySelector('style');
  const rules = sheet.textContent;
  function syncMotion() {
    if (!rules.includes('body:has(#reduce')) return;
    sheet.textContent = rules.replace(/body:has\((#reduce[^)]+)\)/g, (_, selector) =>
      document.body.querySelector(selector) ? 'body' : 'body[data-no-match]');
  }
  syncMotion();
  return {window, document, buttons, syncMotion, style: node => window.getComputedStyle(node)};
}

for (const theme of ['light', 'dark']) {
  test('精选按钮的焦点环、悬停、按压、选中对比度和禁用 · ' + theme, t => {
    for (const name of demos) {
      const {buttons, style} = mount(t, name, {theme});
      for (const button of buttons) {
        const label = name + ' ' + (button.id || button.textContent);
        button.disabled = false;
        button.focus();
        const css = style(button);
        assert.equal(css.outlineWidth, '2px', label);
        assert.equal(css.outlineStyle, 'solid', label);
        assert.match(css.transition, /transform 160ms/, label);
        if (button.matches('.act,.chip')) button.setAttribute('aria-pressed', 'true');
        const selected = button.getAttribute('aria-pressed') === 'true';
        const rest = css.backgroundColor;
        button.dataset.hover = '';
        assert.equal(css.transform, 'translateY(-1px)', label);
        const hover = css.backgroundColor;
        if (selected) {
          assert.notEqual(hover, rest, label);
          assert.ok(contrastRatio(css.color, hover) >= 4.5, label);
        }
        button.dataset.active = '';
        if (button.matches('.step-btn')) assert.match(css.boxShadow, /inset/, label);
        else assert.equal(css.transform, 'translateY(1px) scale(.97)', label);
        assert.equal(css.transitionDuration, '120ms', label);
        if (selected) {
          assert.notEqual(css.backgroundColor, hover, label);
          assert.ok(contrastRatio(css.color, css.backgroundColor) >= 4.5, label);
        }
        button.disabled = true;
        assert.equal(css.cursor, 'not-allowed', label);
        assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
        assert.ok(!css.transform || css.transform === 'none', label);
        assert.equal(css.backgroundColor, rest, label);
        assert.equal(css.transition, 'opacity 220ms', label);
      }
    }
  });
}

for (const reduced of [false, true]) {
  test('粗指针按钮至少 44px，触摸按下不缩小 · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of demos) {
      const {buttons, style} = mount(t, name, {touch: true, reduced});
      for (const button of buttons) {
        const label = name + ' ' + (button.id || button.className);
        const css = style(button);
        assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44, label);
        button.disabled = false;
        button.dataset.hover = '';
        assert.ok(!css.transform || css.transform === 'none', label);
        button.dataset.active = '';
        assert.equal(css.transform, reduced || button.matches('.step-btn') ? 'none' : 'translateY(1px) scale(1)', label);
        if (reduced) assert.equal(css.transition, 'none', label);
      }
    }
  });
}

for (const theme of ['light', 'dark']) {
  test('主操作与选中按钮悬停、按压时仍可读，禁用后不响应 · ' + theme, t => {
    for (const name of [...primaryDemos, ...serviceDemos]) {
      const {buttons, style} = mount(t, name, {theme});
      const targets = buttons.filter(button => button.matches(actions));
      assert.ok(targets.some(button => button.matches('.act')), name);
      if (name !== 'magnetic-hover-lab') assert.ok(targets.some(button => button.hasAttribute('aria-pressed')), name);
      if (serviceDemos.includes(name)) assert.ok(targets.some(button => button.matches('.chip[aria-pressed]')), name);
      for (const button of targets) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        button.disabled = false;
        button.hidden = false;
        button.focus();
        const css = style(button);
        if (serviceDemos.includes(name)) assert.match(css.outlineWidth, /^[23]px$/, label);
        else assert.equal(css.outlineWidth, '2px', label);
        assert.equal(css.outlineStyle, 'solid', label);
        assert.match(css.transition, /transform 160ms/, label);
        if (button.getAttribute('aria-disabled') === 'true') {
          const rest = css.backgroundColor;
          button.dataset.hover = '';
          button.dataset.active = '';
          assert.equal(css.backgroundColor, rest, label);
          assert.ok(!css.transform || css.transform === 'none', label);
          continue;
        }
        for (const pressed of button.hasAttribute('aria-pressed') ? ['false', 'true'] : [null]) {
          if (pressed !== null) button.setAttribute('aria-pressed', pressed);
          button.disabled = false;
          delete button.dataset.hover;
          delete button.dataset.active;
          const rest = css.backgroundColor;
          if (name === 'frozen-panes-lab' && pressed === 'true' && theme === 'dark') assert.equal(rest, '#314566');
          // 书法的笔画按钮和私教的下一空档有独立的禁用底色。
          let disabled = rest;
          if (button.matches('.ink-actions button,#stroke-controls button,#next-open')) {
            button.disabled = true;
            disabled = css.backgroundColor;
            button.disabled = false;
          }
          button.dataset.hover = '';
          const hover = css.backgroundColor;
          assert.notEqual(hover, rest, label);
          assert.equal(css.transform, 'translateY(-1px)', label);
          assert.ok(contrastRatio(hex(css.color), hex(hover)) >= 4.5, label);
          button.dataset.active = '';
          assert.notEqual(css.backgroundColor, hover, label);
          assert.ok(contrastRatio(hex(css.color), hex(css.backgroundColor)) >= 4.5, label);
          assert.equal(css.transform, 'translateY(1px) scale(.97)', label);
          assert.equal(css.transitionDuration, '120ms', label);
          button.disabled = true;
          assert.equal(css.cursor, button.matches('#next-open') ? 'default' : 'not-allowed', label);
          if (button.matches('.ink-actions button,#stroke-controls button')) assert.equal(css.borderStyle, 'dashed', label);
          else assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
          assert.equal(css.backgroundColor, disabled, label);
          assert.ok(!css.transform || css.transform === 'none', label);
          assert.equal(css.transition, 'opacity 220ms', label);
        }
      }
    }
  });
}

for (const reduced of [false, true]) {
  test('主操作与辅助键触控时不缩小，减少动效时保留按下底色 · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of [...primaryDemos, ...serviceDemos]) {
      const {buttons, style} = mount(t, name, {touch: true, reduced});
      for (const button of buttons.filter(button => button.matches(actions))) {
        const label = name + ' ' + (button.id || button.className);
        const css = style(button);
        assert.ok(parseFloat(css.minHeight) >= 44, label);
        // 落子键和数独数字键保持与七列、九列棋盘对齐。
        if (!(button.matches('.dropbtn') || (name === 'sudoku-race-lab' && button.matches('.pad button')))) {
          assert.ok(parseFloat(css.minWidth) >= 44, label);
        }
        if (button.getAttribute('aria-disabled') === 'true') continue;
        button.disabled = false;
        const rest = css.backgroundColor;
        button.dataset.hover = '';
        assert.equal(css.backgroundColor, rest, label);
        button.dataset.active = '';
        assert.notEqual(css.backgroundColor, rest, label);
        assert.equal(css.transform, reduced ? 'none' : 'translateY(1px) scale(1)', label);
        if (reduced) assert.equal(css.transition, 'none', label);
      }
    }
  });
}

for (const theme of ['light', 'dark']) {
  test('第 28 批通用操作键悬停、按压、选中和禁用 · ' + theme, t => {
    for (const name of buttonFamilyDemos) {
      const {buttons, style} = mount(t, name, {theme});
      const targets = buttons.filter(button => button.matches('.act'));
      assert.ok(targets.length, name);
      for (const button of targets) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        button.hidden = false;
        button.disabled = false;
        button.focus();
        const css = style(button);
        assert.equal(css.outlineWidth, '2px', label);
        assert.equal(css.outlineStyle, 'solid', label);
        assert.match(css.transition, /transform 160ms/, label);
        for (const pressed of button.hasAttribute('aria-pressed') ? ['false', 'true'] : [null]) {
          if (pressed !== null) button.setAttribute('aria-pressed', pressed);
          button.disabled = false;
          delete button.dataset.hover;
          delete button.dataset.active;
          const rest = css.backgroundColor;
          button.dataset.hover = '';
          const hover = css.backgroundColor;
          assert.notEqual(hover, rest, label);
          assert.equal(css.transform, 'translateY(-1px)', label);
          assert.ok(contrastRatio(hex(css.color), hex(hover)) >= 4.5, label);
          button.dataset.active = '';
          const active = css.backgroundColor;
          assert.notEqual(active, hover, label);
          assert.equal(css.transform, 'translateY(1px) scale(.97)', label);
          assert.equal(css.transitionDuration, '120ms', label);
          assert.ok(contrastRatio(hex(css.color), hex(active)) >= 4.5, label);
          delete button.dataset.hover;
          delete button.dataset.active;
          button.disabled = true;
          assert.equal(css.cursor, 'not-allowed', label);
          assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
          assert.ok(!css.transform || css.transform === 'none', label);
          assert.equal(css.backgroundColor, rest, label);
          assert.equal(css.transition, 'opacity 220ms', label);
        }
      }
    }
  });
}

for (const reduced of [false, true]) {
  test('第 28 批通用操作键触控尺寸和减少动效 · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of buttonFamilyDemos) {
      const {buttons, style} = mount(t, name, {touch: true, reduced});
      for (const button of buttons.filter(button => button.matches('.act'))) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        const css = style(button);
        assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44, label);
        button.disabled = false;
        delete button.dataset.hover;
        delete button.dataset.active;
        const rest = css.backgroundColor;
        button.dataset.hover = '';
        assert.equal(css.backgroundColor, rest, label);
        assert.ok(!css.transform || css.transform === 'none', label);
        button.dataset.active = '';
        assert.notEqual(css.backgroundColor, rest, label);
        assert.equal(css.transform, reduced ? 'none' : 'translateY(1px) scale(1)', label);
        if (reduced) assert.equal(css.transition, 'none', label);
      }
    }
  });
}

for (const theme of ['light', 'dark']) {
  test('第 29 批操作键与分段键的按压、回弹、可读性和禁用 · ' + theme, t => {
    assert.equal(new Set(btnDemos).size, 30);
    for (const name of btnDemos) {
      const {document, style} = mount(t, name, {theme});
      assert.ok(document.querySelector('button.btn'), name);
      const segmented = segmentedButtonLabs.includes(name);
      if (segmented) assert.ok(document.querySelector('.segmented button[aria-pressed]'), name);
      for (const button of document.querySelectorAll(btnSelector)) {
        const label = name + ' ' + (button.id || button.textContent);
        const fixed = button.matches('.seg button:not(.btn)');
        const attribute = ['aria-pressed', 'aria-selected'].find(key => button.hasAttribute(key));
        button.disabled = false;
        button.focus();
        const css = style(button);
        assert.equal(css.outlineWidth, segmented ? '3px' : '2px', label);
        assert.equal(css.outlineStyle, 'solid', label);
        for (const selected of attribute ? ['false', 'true'] : [null]) {
          if (attribute) button.setAttribute(attribute, selected);
          button.disabled = true;
          const disabled = [css.backgroundColor, css.color, css.borderColor, css.boxShadow];
          button.disabled = false;
          const rest = css.backgroundColor;
          if (!fixed) assert.match(css.transition, /transform 160ms/, label);
          button.dataset.hover = '';
          const hover = css.backgroundColor;
          assert.notEqual(hover, rest, label);
          assert.equal(css.transform || 'none', fixed ? 'none' : 'translateY(-1px)', label);
          for (const state of ['hover', 'active']) {
            if (state === 'active') button.dataset.active = '';
            for (const text of [button, ...button.querySelectorAll('.cnt')]) {
              assert.ok(contrastRatio(hex(style(text).color), hex(css.backgroundColor)) >= 4.5, label + ' ' + state);
            }
          }
          assert.notEqual(css.backgroundColor, hover, label);
          assert.equal(css.transform || 'none', fixed ? 'none' : 'translateY(1px) scale(.97)', label);
          assert.equal(css.transitionDuration, '120ms', label);
          delete button.dataset.active;
          assert.equal(css.backgroundColor, hover, label);
          button.dataset.active = '';
          button.disabled = true;
          assert.deepEqual([css.backgroundColor, css.color, css.borderColor, css.boxShadow], disabled, label);
          if (!button.matches('.btn') || name !== 'timer-lab') assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
          else assert.notEqual(css.backgroundColor, rest, label);
          assert.equal(css.transform || 'none', 'none', label);
          assert.equal(css.cursor, name === 'inline-edit-lab' && button.matches('.btn:not(#undo-btn)') ? 'wait' : 'not-allowed', label);
          assert.equal(css.transition, 'opacity 220ms', label);
          delete button.dataset.hover;
          delete button.dataset.active;
        }
      }
    }
  });
}

for (const reduced of [false, true]) {
  test('第 29 批粗指针不粘连悬停，按下保留底色 · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of btnDemos) {
      const {document, style} = mount(t, name, {touch: true, reduced});
      for (const button of document.querySelectorAll(btnSelector)) {
        const label = name + ' ' + (button.id || button.textContent);
        button.disabled = false;
        const css = style(button);
        assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44, label);
        const rest = css.backgroundColor;
        button.dataset.hover = '';
        assert.equal(css.backgroundColor, rest, label);
        assert.equal(css.transform || 'none', 'none', label);
        button.dataset.active = '';
        assert.notEqual(css.backgroundColor, rest, label);
        for (const text of [button, ...button.querySelectorAll('.cnt')]) {
          assert.ok(contrastRatio(hex(style(text).color), hex(css.backgroundColor)) >= 4.5, label);
        }
        assert.equal(css.transform || 'none', reduced || button.matches('.seg button:not(.btn)') ? 'none' : 'translateY(1px) scale(1)', label);
        if (reduced) assert.equal(css.transition, 'none', label);
      }
    }
  });
}

test('第 29 批表单步骤原位按压，禁用时不覆盖进度信号', t => {
  const {document, style} = mount(t, 'multi-step-form-lab');
  const current = document.querySelector('.step-btn[aria-current="step"]');
  assert.ok(current.disabled);
  assert.equal(Number(style(current).opacity || 1), 1);
  assert.equal(Number(style(document.querySelector('.step-btn:disabled:not([aria-current])')).opacity), 0.55);
  const step = document.querySelector('.step-btn:not([disabled])');
  const dot = style(step.querySelector('.step-dot'));
  const rest = [dot.backgroundColor, dot.borderColor, dot.boxShadow];
  step.dataset.hover = '';
  assert.notEqual(dot.borderColor, rest[1]);
  assert.match(dot.boxShadow, /inset 0 0 0 1px/);
  step.dataset.active = '';
  assert.match(dot.boxShadow, /inset 0 0 0 2px/);
  assert.equal(dot.backgroundColor, rest[0]);
  assert.equal(style(step).transform || 'none', 'none');
  step.disabled = true;
  assert.deepEqual([dot.backgroundColor, dot.borderColor, dot.boxShadow], rest);
});

test('第 29 批页面内手动减少动效也关闭按钮位移和过渡', t => {
  let switches = 0;
  for (const name of segmentedButtonLabs) {
    const {document, style, syncMotion} = mount(t, name);
    const toggle = document.querySelector('#reduceGroup button[data-value="true"]');
    if (!toggle) continue;
    switches++;
    toggle.previousElementSibling.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-pressed', 'true');
    syncMotion();
    if (name === 'navigation-menu-lab') document.documentElement.classList.add('reduce-motion');
    else if (!['magnet-lines-lab', 'meta-balls-lab', 'pixel-trail-lab'].includes(name)) document.body.classList.add('reduce-motion');
    for (const button of [toggle, document.querySelector('.btn')]) {
      button.dataset.active = '';
      assert.equal(style(button).transform, 'none', name);
      assert.equal(style(button).transition, 'none', name);
    }
  }
  assert.equal(switches, 8);
});

// 第 30 批。27 个操作键模板和 3 个同类的绿色圆角按钮模板。
const roundedActions = `
  accordion character-mix chart-brush chess flip-grid go-game meter month-calendar online-course
  order-timeline palette-context password-input scroll-reveal search-suggest secondhand-inspection
  slider split-text stepper sticky-card-stack tabs tag-input telehealth tilt time-input tooltip
  treegrid video-dialog wizard word-reveal xiangqi
`.trim().split(/\s+/).map(id => id + '-lab');

function actionButtons(document, name) {
  const selector = {
    'month-calendar-lab': 'button:not(.event-bar):not(.more-btn)',
    'order-timeline-lab': 'button:not(.node-btn)',
    'search-suggest-lab': 'button'
  }[name] ?? 'button.act,button.chip,.step-btn,.player-bar button,.chips button,button.trigger';
  const controls = [...document.querySelectorAll(selector)];
  assert.ok(controls.length > 0, name);
  return controls;
}

for (const theme of ['light', 'dark']) {
  test('第 30 批操作键与筛选键的焦点、选中、悬停、按压和禁用 · ' + theme, t => {
    assert.equal(new Set(roundedActions).size, 30);
    for (const name of roundedActions) {
      const {document, style} = mount(t, name, {theme});
      for (const button of actionButtons(document, name)) {
        const label = name + ' ' + (button.id || button.textContent);
        const fixed = button.matches('.step-btn,#visibility-toggle');
        const css = style(button);
        for (const pressed of button.hasAttribute('aria-pressed') ? ['false', 'true'] : [null]) {
          if (pressed !== null) button.setAttribute('aria-pressed', pressed);
          button.disabled = true;
          const colors = () => [css.color, css.backgroundColor, css.borderColor, css.boxShadow];
          const disabled = colors();
          button.disabled = false;
          button.focus();
          assert.match(css.outlineWidth, /^[23]px$/, label);
          assert.equal(css.outlineStyle, 'solid', label);
          assert.match(css.transition, /transform 160ms/, label);
          const rest = css.backgroundColor;
          button.dataset.hover = '';
          const hover = css.backgroundColor;
          assert.notEqual(hover, rest, label);
          assert.equal(css.transform, fixed ? 'none' : 'translateY(-1px)', label);
          assert.ok(contrastRatio(hex(css.color), hex(hover)) >= 4.5, label + ' hover ' + css.color + ' / ' + hover);
          button.dataset.active = '';
          assert.notEqual(css.backgroundColor, hover, label);
          assert.ok(contrastRatio(hex(css.color), hex(css.backgroundColor)) >= 4.5, label + ' active ' + css.color + ' / ' + css.backgroundColor);
          assert.equal(css.transform, fixed ? 'none' : 'translateY(1px) scale(.97)', label);
          assert.equal(css.transitionDuration, '120ms', label);
          assert.match(css.boxShadow, /inset/, label);
          delete button.dataset.active;
          assert.equal(css.backgroundColor, hover, label);
          button.dataset.active = '';
          button.disabled = true;
          assert.deepEqual(colors(), disabled, label);
          assert.equal(css.transform || 'none', 'none', label);
          assert.equal(css.cursor, 'not-allowed', label);
          assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
          assert.equal(css.transition, 'opacity 220ms', label);
          delete button.dataset.hover;
          delete button.dataset.active;
        }
      }
    }
  });
}

for (const reduced of [false, true]) {
  test('第 30 批触控目标至少 44px，按下不缩小 · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of roundedActions) {
      const {document, style} = mount(t, name, {touch: true, reduced});
      for (const button of actionButtons(document, name)) {
        const label = name + ' ' + (button.id || button.textContent);
        button.disabled = false;
        const css = style(button);
        assert.ok(parseFloat(css.minHeight) >= 44 && parseFloat(css.minWidth) >= 44, label);
        const rest = css.backgroundColor;
        button.dataset.hover = '';
        assert.equal(css.backgroundColor, rest, label);
        assert.equal(css.transform || 'none', 'none', label);
        button.dataset.active = '';
        assert.notEqual(css.backgroundColor, rest, label);
        assert.equal(css.transform, reduced || button.matches('.step-btn,#visibility-toggle') ? 'none' : 'translateY(1px) scale(1)', label);
        if (reduced) assert.equal(css.transition, 'none', label);
      }
    }
  });
}

test('第 30 批手动减少动效立即关闭按压位移，保留颜色和焦点', t => {
  for (const name of ['split-text-lab', 'stepper-lab', 'sticky-card-stack-lab']) {
    const {document, style, syncMotion} = mount(t, name);
    const toggle = document.querySelector('#reducedBtn,#reduced-toggle');
    toggle.setAttribute('aria-pressed', 'true');
    syncMotion();
    toggle.focus();
    const css = style(toggle);
    const rest = css.backgroundColor;
    toggle.dataset.active = '';
    assert.notEqual(css.backgroundColor, rest, name);
    assert.equal(css.transition, 'none', name);
    assert.equal(css.transform, 'none', name);
    assert.equal(css.outlineStyle, 'solid', name);
  }
});

test('第 30 批棋盘、日历、刻度和列表原位反馈不覆盖定位，锁定时不响应', t => {
  const controls = {
    accordion: '.acc-btn', tabs: '.tab', 'character-mix': '.swatch', 'palette-context': '.role-row',
    xiangqi: '.cell', 'go-game': '.point', 'month-calendar': '.more-btn,.event-bar',
    'online-course': '.lesson', telehealth: '.doctor', 'order-timeline': '.node-btn',
    'tag-input': '.rm', slider: '.tick-label', wizard: '.step-dot'
  };
  for (const [id, selector] of Object.entries(controls)) {
    const {document, style} = mount(t, id + '-lab');
    const buttons = document.querySelectorAll(selector);
    assert.ok(buttons.length, id);
    for (const node of buttons) {
      // 含「暂不可用」标签的标题初始即锁定。每个标题都依次验证可用和锁定两种状态。
      if (node.matches('.acc-btn')) node.removeAttribute('aria-disabled');
      const surface = style(node.querySelector('.n') ?? node);
      const position = () => [style(node).transform, style(node).position, style(node).width, style(node).height];
      const signal = () => [surface.boxShadow, surface.filter];
      const rest = signal(), geometry = position();
      node.dataset.hover = '';
      assert.deepEqual(position(), geometry, id);
      const hover = signal();
      node.dataset.active = '';
      assert.notDeepEqual(signal(), hover, id);
      assert.deepEqual(position(), geometry, id);
      if (node.matches('.tab,.acc-btn,.step-dot')) node.setAttribute('aria-disabled', 'true');
      else node.disabled = true;
      assert.deepEqual(signal(), rest, id);
    }
  }
});

test('预约时段、服务选项和步进键保持原位，按压加深内描边，禁用时不覆盖原样式', t => {
  for (const name of serviceDemos) {
    const {buttons, style} = mount(t, name);
    const fixed = buttons.filter(button => !button.matches('.act,.chip,.key,.fret,.marker'));
    for (const button of fixed) {
      const label = name + ' ' + (button.id || button.className || button.parentElement.className);
      const css = style(button);
      const rest = [css.backgroundColor, css.transform, css.boxShadow];
      button.dataset.hover = '';
      if (!button.disabled) assert.match(css.boxShadow, /inset 0 0 0 2px/, label);
      button.dataset.active = '';
      if (!button.disabled) assert.match(css.boxShadow, /inset 0 0 0 3px/, label);
      else assert.equal(css.boxShadow, rest[2], label);
      assert.equal(css.backgroundColor, rest[0], label);
      assert.equal(css.transform, rest[1], label);
      delete button.dataset.hover;
      delete button.dataset.active;
      assert.equal(css.boxShadow, rest[2], label);
    }
  }
});

test('钢琴黑键和吉他目标品位的按压不覆盖定位与提示', t => {
  for (const name of ['piano-practice-lab', 'guitar-practice-lab']) {
    const {buttons, document, style} = mount(t, name);
    // Happy DOM 不计算伪元素。将按键的内描边挂在同一个按钮的测试子节点上。
    const sheet = document.querySelector('style');
    sheet.textContent = sheet.textContent.replaceAll('::before', ' > [data-edge]');
    const keys = buttons.filter(button => button.matches('.key,.fret,.marker'));
    assert.equal(keys.length, 2, name);
    for (const key of keys) {
      const edge = document.createElement('i');
      edge.dataset.edge = '';
      key.append(edge);
      const css = style(key);
      const position = () => [css.transform, css.boxShadow, css.backgroundColor];
      const rest = position();
      key.dataset.hover = '';
      assert.match(style(edge).boxShadow, /inset 0 0 0 1px/, name);
      key.dataset.active = '';
      assert.match(style(edge).boxShadow, /inset 0 0 0 3px/, name);
      assert.deepEqual(position(), rest, name);
      key.disabled = true;
      assert.ok(!style(edge).boxShadow || style(edge).boxShadow === 'none', name);
    }
  }
});

test('棋盘与画布的反馈不改变格子、连线节点或磁吸位移，松开后恢复', t => {
  const fixed = {
    'connect-four': '.cell', 'hex-minesweeper': '.hex', 'link-match': '.tile', 'magnetic-hover': '.mag',
    'memory-match': '.tile', minesweeper: '.cell', nonogram: '.cell', 'nonogram-race': '.cell',
    'one-stroke': '.node', 'sliding-puzzle': '.tile', 'sudoku-race': '.cell', 'two-way-stroke': '.node', 'whack-mole': '.hole'
  };
  for (const [id, selector] of Object.entries(fixed)) {
    const {buttons, style} = mount(t, id + '-lab');
    const cells = buttons.filter(button => button.matches(selector));
    assert.ok(cells.length, id);
    for (const button of cells) {
      if (button.matches('.mag')) button.style.transform = 'translate(12px, 6px)';
      const position = style(button).transform;
      const surface = style(button.querySelector('.face') ?? button);
      const feedback = () => [surface.backgroundColor, surface.borderColor, surface.boxShadow];
      const rest = feedback();
      button.dataset.hover = '';
      assert.equal(style(button).transform, position, id);
      const hover = feedback();
      button.dataset.active = '';
      assert.equal(style(button).transform, position, id);
      // 格子和节点的 ::before 内描边不在 Happy DOM 的元素样式中。
      if (button.matches('.open')) assert.deepEqual(feedback(), rest, id);
      else if (!button.matches('.node,.cell') || id === 'minesweeper') {
        assert.notDeepEqual(hover, rest, id);
        assert.notDeepEqual(feedback(), hover, id);
      }
      delete button.dataset.hover;
      delete button.dataset.active;
      assert.deepEqual(feedback(), rest, id);
    }
  }
});

test('命令面板通过输入框的活动后代显示键盘焦点，方向键移动后仍可确认', t => {
  const window = new Window();
  t.after(() => window.happyDOM.close());
  const html = read('command-palette');
  const {document} = window;
  document.write(html.replace(/<script>[\s\S]*?<\/script>/g, ''));
  document.close();
  window.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  const input = document.getElementById('q');
  const key = value => input.dispatchEvent(new window.KeyboardEvent('keydown', {key: value, bubbles: true}));
  input.focus();
  const first = input.getAttribute('aria-activedescendant');
  key('ArrowDown');
  const current = document.getElementById(input.getAttribute('aria-activedescendant'));
  assert.ok(current && current.id !== first && document.activeElement === input);
  assert.equal(current.getAttribute('aria-selected'), 'true');
  assert.equal(window.getComputedStyle(current).outlineWidth, '2px');
  key('Enter');
  assert.ok(current.classList.contains('press'));
});
