import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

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
const actions = '.act,.pad button,.dpad button,.hitbtn,.dropbtn,.navitem,.nav,.dot,.del,.chip:not(.mag)';
const hex = value => value.replace(/^#([a-f\d])([a-f\d])([a-f\d])$/i, '#$1$1$2$2$3$3');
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
  return {window, document, buttons, style: node => window.getComputedStyle(node)};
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
    for (const name of primaryDemos) {
      const {buttons, style} = mount(t, name, {theme});
      const targets = buttons.filter(button => button.matches(actions));
      assert.ok(targets.some(button => button.matches('.act')), name);
      if (name !== 'magnetic-hover-lab') assert.ok(targets.some(button => button.hasAttribute('aria-pressed')), name);
      for (const button of targets) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        button.disabled = false;
        button.hidden = false;
        button.focus();
        const css = style(button);
        assert.equal(css.outlineWidth, '2px', label);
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
          assert.equal(css.cursor, 'not-allowed', label);
          assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
          assert.equal(css.backgroundColor, rest, label);
          assert.ok(!css.transform || css.transform === 'none', label);
          assert.equal(css.transition, 'opacity 220ms', label);
        }
      }
    }
  });
}

for (const reduced of [false, true]) {
  test('主操作与辅助键触控时不缩小，减少动效时保留按下底色 · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of primaryDemos) {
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
