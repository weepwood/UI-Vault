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

// 第二、三组的链接都在纯色底上。顶栏来源和「回到顶部」各有自己的表面，不能统一用 body 取色。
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
              const reference = (name in secondGroup || name in thirdGroup) && item.localName === 'a';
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
}
