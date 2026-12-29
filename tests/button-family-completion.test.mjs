import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {prepare} from './helpers/selected-fixtures.mjs';
import {buttonStateGaps} from './helpers/button-state-audit.mjs';

// 第 34 批。依次登记普通操作键和保留几何位置的控件，包括脚本生成的列表与棋盘。
const family = {
  'activity-rings-lab': ['#advance-btn,#auto-btn,#reset-btn', '.day,.col,#metric-tabs button'],
  'desktop-shell-lab': ['', '.top-btn,.navigator button,.command-item'],
  'gomoku-lab': ['.btn,.chip', '.point,.point.occupied,.moves button'],
  'gr8r-task-workbench': ['.primary,.secondary', '.rail-nav button,.segmented button,.filter,.swatches button,.board-item button'],
  'hover-preview-list-lab': ['.reset', '.project-row'],
  'isometric-icon-lab': ['.chip,.copy-btn', '.icon-tile,.swatch'],
  'logo-wall-lab': ['.chip', '.logo-tile'],
  'packet-journey-lab': ['.step-btn,.play-btn,.reset,.station-btn'],
  'pinned-horizontal-scroll-lab': ['.nav-btn,.reset', '.dot'],
  'podcast-queue-lab': ['button:not([data-at]),[data-op]', '.chapters button'],
  'pose-reference-lab': ['.chip,.session-btn,.start-btn', 'button.card'],
  'screenshot-beautify-lab': ['.btn,.chip', '.swatch,.del'],
  'seat-map-lab': ['#applyRecommend,#clearSelection,#lockBtn,#payBtn,#cancelLockBtn,#simulateOnce,#resetBtn', '.seat,.seat.recommended,.seat.sold,.chip button'],
  'smart-home-lab': ['#undo-btn,#reset-btn,[data-sensor]', '.scene,#rooms .switch,#rules .switch'],
  'studio-project-workbench': ['', 'button,.task-select,.command-option,.file-row'],
  'animated-breadcrumb': ['.btn', '.seg button,button.cfold'],
  bookshelf: ['', '.book,.book.lean'],
  'changelog-page': ['.chip'],
  'context-menu': ['', '.file,.mi'],
  'dock-magnifier': ['', '.dock button'],
  'dropdown-menu': ['', '.trigger,.mi'],
  'endfield-nav-tab': ['', '.tab-btn'],
  'flight-seat-map': ['.chip,.clear', '.seat,.seat.legroom'],
  'glass-panel': ['.theme-toggle,.reset,.copy,.copy-full', '.pick,.switcher button'],
  'gradient-mesh-background': ['.btn', '.seg button'],
  'swipe-deck': ['.cbtn'],
  'theme-studio-page': ['.btn', 'button:not(.btn),button.tab,button.switch']
};
const entries = new Map();
for (const name of Object.keys(family)) {
  const curated = name.endsWith('-lab') || name.endsWith('-workbench');
  const path = 'demos/' + (curated ? 'curated' : 'components') + '/' + name + '/index.html';
  entries.set(path, {name, html: readFileSync(new URL('../' + path, import.meta.url), 'utf8')});
}

test('第 34 批全部入口具有按钮悬停与按压规则', () => {
  assert.equal(entries.size, 27);
  assert.deepEqual(buttonStateGaps(entries), {total: 27, hover: new Set(), active: new Set(), either: new Set()});
});

for (const mode of ['light', 'dark', 'touch', 'reduce']) {
  test('第 34 批操作键与定位控件的按压、释放、禁用和焦点 · ' + mode, async () => {
    const touch = mode === 'touch';
    const reduced = mode === 'reduce';
    const failures = [];
    for (const {name, html} of entries.values()) {
      const window = new Window({width: touch ? 320 : reduced ? 768 : 1280, settings: {
        navigator: {maxTouchPoints: touch ? 1 : 0},
        device: {prefersColorScheme: mode === 'dark' ? 'dark' : 'light', prefersReducedMotion: reduced ? 'reduce' : 'no-preference'}
      }});
      try {
        const {document} = window;
        // 只替换 Happy DOM 不模拟的指针伪类和 light-dark，保留禁用条件和媒体查询。
        document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style>[\s\S]*?<\/style>/g, css =>
          css.replaceAll('@media(', '@media (').replaceAll(':hover', '[data-hover]').replaceAll(':active', '[data-active]')
            .replace(/light-dark\((#[\da-f]+),(#[\da-f]+)\)/gi, mode === 'dark' ? '$2' : '$1')));
        document.close();
        prepare(name, document, new Map(), html);
        const [actions, fixed] = family[name];
        const targets = [actions, fixed].filter(Boolean).join(',');
        for (const selector of targets.split(',')) assert.ok(document.querySelector(selector), name + ' ' + selector);
        for (const button of document.querySelectorAll('button')) {
          const label = name + ' ' + (button.id || button.className || button.textContent.trim());
          assert.ok(button.matches(targets), label);
          const moves = Boolean(actions && button.matches(actions));
          const locked = button.getAttribute('aria-disabled') === 'true';
          if (name === 'dock-magnifier') button.style.transform = 'translateY(-6px) scale(1.2)';
          button.disabled = false;
          button.hidden = false;
          button.focus();
          const css = window.getComputedStyle(button);
          const signal = () => [css.backgroundColor, css.boxShadow, css.filter, css.borderColor, css.color];
          const geometry = () => [css.width, css.height, css.position, css.transform];
          const rest = signal(), position = geometry();
          assert.equal(css.outlineStyle, 'solid', label);
          assert.ok(parseFloat(css.outlineWidth) >= 2, label);
          button.dataset.hover = '';
          const hover = signal();
          if (touch || locked) assert.deepEqual(hover, rest, label);
          else assert.notDeepEqual(hover, rest, label);
          if (moves) {
            if (touch) assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44, label);
            if (!reduced) assert.match(css.transition, /transform 160ms/, label);
            if (!touch && !reduced) assert.equal(css.transform, 'translateY(-1px)', label);
          }
          const hoverGeometry = geometry();
          button.dataset.active = '';
          if (locked) assert.deepEqual(signal(), rest, label);
          else assert.notDeepEqual(signal(), hover, label);
          if (moves) {
            assert.equal(css.transform, reduced ? 'none' : touch ? 'translateY(1px) scale(1)' : 'translateY(1px) scale(.97)', label);
            if (!reduced) assert.equal(css.transitionDuration, '120ms', label);
          } else assert.deepEqual(geometry(), hoverGeometry, label);
          if (reduced) assert.equal(css.transition, 'none', label);
          delete button.dataset.active;
          assert.deepEqual(signal(), hover, label);
          delete button.dataset.hover;
          assert.deepEqual(signal(), rest, label);
          assert.deepEqual(geometry(), position, label);
          button.blur();
          button.disabled = true;
          const disabled = signal();
          button.dataset.hover = '';
          button.dataset.active = '';
          assert.deepEqual(signal(), disabled, label);
          assert.equal(css.cursor, 'not-allowed', label);
          assert.equal(css.transition, reduced ? 'none' : 'opacity 220ms', label);
        }
      } catch (error) {
        failures.push(error.message);
      } finally {
        await window.happyDOM.close();
      }
    }
    assert.equal(failures.length, 0, failures.join('\n'));
  });
}
