import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

// 动态部分取和选中态专项相同的代表性结构。Firefox 全库扫描另在实际渲染后核对数量。
const components = {
  'animated-breadcrumb': ['.clink', '.cmenu a.active', '.cmenu a:not(.active)'],
  'animated-hero-section': ['nav a'],
  'changelog-page': ['[data-rail][aria-current]', '[data-rail]:not([aria-current])'],
  'dashboard-overview-page': ['nav a[aria-current]', 'nav a:not([aria-current])'],
  'form-error-summary': ['#errors a[href="#name"]', '#errors a[href="#contact"]'],
  'glass-panel': ['.sources__links a'],
  'mega-footer-section': ['.social a', '.f-col a', '.f-bar a'],
  'pricing-page-section': ['nav a[aria-current]', 'nav a:not([aria-current])']
};
function footerLabs(names) {
  return Object.fromEntries(names.trim().split(/\s+/).map(name => [name + '-lab', [':is(footer,.footer) a']]));
}
const curated = {
  ...footerLabs(`
    accordion activity-rings alert-dialog anchor-nav angle-slider animated-beam appliance-repair audio-waveform
    avatar-group ballpit breadcrumb breakout calligraphy car-maintenance card-swap carousel cascade-tree
    gooey-nav hover-card link-preview navigation-menu
  `),
  'rare-interactions': ['.sample-foot a', '.footer a', '.pill-nav button', '.filters button']
};
const secondGroup = footerLabs(`
  character-mix chart-brush checkbox-group chess circular-text click-spark clipboard coding collab-cursor
  color-picker combobox confetti connect-four counseling count-badge count-up coupon-promo curved-loop
  dance-course date-input day-night decay-card diff-viewer dock-magnify drop-upload electric-border
  email-thread equal-height modal-dialog pagination
`);
const thirdGroup = footerLabs(`
  evervault-card eyewear faceted-filter falling-blocks feed field fitness-live flickering-grid flight-checkin
  flip-grid floating-panel florist flow-graph flowing-menu frozen-panes fuzzy-text gantt glitch-text go-game
  gomoku guitar-practice hex-minesweeper housekeeping hover-preview-list hyperspeed icon-cloud image-crop
  image-trail import-mapping inertia-throw
`);
const fourthGroup = footerLabs(`
  infinite-menu inline-edit interactive-grid isometric-icon kanban-drag lamp-glow lanyard legal-consult
  lens link-match listbox logo-loop logo-wall magic-bento magnet-button magnet-lines magnetic-hover
  map-cluster marquee masonry memory-match mental-math mention-completion menu-button merge-conflict
  meta-balls meter minesweeper month-calendar moving-service
`);
const fifthGroup = footerLabs(`
  multi-cursor multi-step-form music-practice neon-gradient-card nonogram nonogram-race notification-center
  number-input number-merge one-stroke online-course online-meeting order-timeline otp-input packet-journey
  paddle-ball painting palette-context parallax particle-burst password-input permission-matrix personal-training
  pet-adoption pet-boarding pet-grooming pet-medical photography piano-practice pinned-horizontal-scroll
`);
const sixthGroup = {
  ...footerLabs(`
    pivot-table pixel-trail podcast-queue popover pose-reference prescription-refill presence press-charge
    price-range prize-wheel progress-bar radio-group rainbow-button rating renovation rental-viewing retro-grid
    rhythm-tap ribbons rich-text-toolbar ripple scramble-text scroll-area scroll-reveal scroll-snap scroll-velocity
    search-suggest seat-map secondhand-inspection
  `),
  'screenshot-beautify-lab': ['.foot a']
};
const navigation = {
  'anchor-nav-lab': ['.navitem.current', '.navitem:not(.current)'],
  'breadcrumb-lab': ['.crumb-link', '.ellipsis-btn', '.menu-item'],
  'gooey-nav-lab': ['.nav-item[aria-current="true"]', '.nav-item[aria-current="false"]'],
  'hover-card-lab': ['.hc-link'],
  'link-preview-lab': ['.pv-link'],
  'navigation-menu-lab': ['.nav-trigger[data-open]', '.nav-trigger:not([data-open])', '.nav-plain', '.panel-link'],
  'chart-brush-lab': ['.source a'],
  'drop-upload-lab': ['.source a'],
  'flip-grid-lab': ['.source a'],
  'inertia-throw-lab': ['.source a'],
  'inline-edit-lab': ['.source a'],
  'rich-text-toolbar-lab': ['.editor a[data-placeholder]'],
  'modal-dialog-lab': ['.filler a[href="#pageWrap"]'],
  'pagination-lab': ['#page-window .pg[aria-current="page"]', '#page-window .pg:not([aria-current])', '.pager .step:not([disabled])']
};

function mount(window, section, name, theme) {
  const html = readFileSync(new URL('../demos/' + section + '/' + name + '/index.html', import.meta.url), 'utf8');
  const {document} = window;
  // Happy DOM 丢弃 light-dark() 会连带丢失含颜色的 outline 简写。只解析这组页面的双色字面量。
  document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style>[\s\S]*?<\/style>/gi,
    css => css.replace(/light-dark\(\s*(#[\da-f]+)\s*,\s*(#[\da-f]+)\s*\)/gi, (_, light, dark) => theme === 'light' ? light : dark)
      .replaceAll('@media(', '@media (').replaceAll(':hover', '[data-hover]').replaceAll(':active', '[data-active]')));
  document.close();
  prepare(name, document, new Map(), html);
  if (name === 'rare-interactions') document.documentElement.dataset.theme = theme;
  if (name === 'glass-panel') document.body.dataset.theme = theme;
  return document;
}

function feedback(css) {
  return [css.color, css.backgroundColor, css.boxShadow, css.textDecoration, css.textDecorationThickness, css.textUnderlineOffset].join('|');
}

test('第 54 批当前章节和姿势卡片在悬停、按下时仍能与普通项区分', async () => {
  for (const [name, selector] of [['podcast-queue-lab', '.chapters button'], ['pose-reference-lab', 'button.card']]) {
    const window = createWindow('light');
    try {
      const document = mount(window, 'curated', name, 'light');
      const current = document.querySelector(selector + '[aria-current="true"]');
      const other = document.querySelector(selector + '[aria-current="false"]');
      assert.ok(current && other, name);
      for (const state of ['rest', 'hover', 'active']) {
        if (state !== 'rest') {
          current.dataset[state] = '';
          other.dataset[state] = '';
        }
        assert.notEqual(feedback(window.getComputedStyle(current)), feedback(window.getComputedStyle(other)), name + ' ' + state);
      }
    } finally {
      await window.happyDOM.close();
    }
  }
});

// 第二组起的参考链接都在纯色底上。顶栏来源和「回到顶部」各有自己的表面，不能统一用 body 取色。
function linkBackground(window, link) {
  for (let node = link; node; node = node.parentElement) {
    const {backgroundColor, backgroundImage} = window.getComputedStyle(node);
    if (backgroundImage && !['none', 'initial'].includes(backgroundImage)) break;
    if (backgroundColor && backgroundColor !== 'transparent' && backgroundColor !== 'rgba(0, 0, 0, 0)') return backgroundColor;
  }
  assert.fail('无法确定链接底色 ' + link.textContent);
}

function testLinks(batch, sections, theme) {
  test('第 ' + batch + ' 批链接和导航项保留键盘焦点，悬停与按下均有反馈 · ' + theme, async () => {
    const failures = [];
    for (const [section, entries] of Object.entries(sections)) {
      for (const [name, selectors] of Object.entries(entries)) {
        const window = createWindow(theme);
        try {
          const document = mount(window, section, name, theme);
          for (const selector of [...selectors, ...(navigation[name] ?? [])]) {
            const items = document.querySelectorAll(selector);
            const label = name + ' ' + selector;
            if (!items.length) failures.push(label + ' 缺少样本');
            for (const item of items) {
              if (item.localName === 'a' && !item.getAttribute('href')) failures.push(label + ' 缺少链接目标');
              const reference = item.localName === 'a' && [secondGroup, thirdGroup, fourthGroup, fifthGroup, sixthGroup].some(group => name in group);
              if (reference && item.hasAttribute('aria-current')) failures.push(label + ' 来源或页内链接误标当前页');
              const css = window.getComputedStyle(item);
              const sample = state => {
                if (reference) {
                  const ratio = contrastRatio(css.color, linkBackground(window, item));
                  if (ratio < 4.5) failures.push(label + ' ' + state + ' 文字对比度 ' + ratio.toFixed(3));
                }
                return feedback(css);
              };
              const base = sample('静止');
              item.dataset.hover = '';
              const hover = sample('悬停');
              item.dataset.active = '';
              const active = sample('悬停按下');
              delete item.dataset.hover;
              const press = sample('单独按下');
              delete item.dataset.active;
              if (base === hover) failures.push(label + ' 缺少悬停反馈');
              if (base === active || hover === active) failures.push(label + ' 按下未区分');
              if (press === base) failures.push(label + ' 按下依赖悬停');
              item.focus();
              sample('键盘聚焦');
              if (document.activeElement !== item || css.outlineStyle !== 'solid' || !(parseFloat(css.outlineWidth) >= 2)) {
                failures.push(label + ' 焦点环不可见');
              } else if (reference) {
                const ratio = contrastRatio(css.outlineColor, linkBackground(window, item));
                if (ratio < 3) failures.push(label + ' 焦点环对比度 ' + ratio.toFixed(3));
              }
              item.blur();
            }
          }
        } finally {
          await window.happyDOM.close();
        }
      }
    }
    assert.deepEqual(failures, []);
  });
}

for (const theme of ['light', 'dark']) {
  testLinks(49, {components, curated}, theme);
  testLinks(50, {curated: secondGroup}, theme);
  testLinks(51, {curated: thirdGroup}, theme);
  testLinks(52, {curated: fourthGroup}, theme);
  testLinks(53, {curated: fifthGroup}, theme);
  testLinks(54, {curated: sixthGroup}, theme);
}
