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
const seventhGroup = footerLabs(`
  segmented-control select shimmer-button signature-pad skeleton-load slider sliding-puzzle
  smart-home snake sokoban sortable-table sparkles splash-cursor split-pane
  split-text spotlight spreadsheet-formula spring-bounce spring-cursor star-border stepper
  sticky-card-stack sticky-footer sticky-scrollytelling sticky-sidebar sudoku sudoku-race switch-group
  tabs tag-input telehealth
`);
const eighthGroup = footerLabs(`
  text-pressure threads tilt time-input timer toast tooltip tracing-beam translation treegrid
  true-focus tutoring tweet-card two-way-stroke typewriter typing undo-history video-dialog
  video-timeline virtual-scroll vocabulary vortex wedding-planning week-schedule whack-mole
  whiteboard-freehand wobble-card word-reveal word-rotate xiangqi yoga-course
`);
const navigation = {
  'spring-cursor-lab': ['.source a', '.stage-foot a'],
  'sticky-scrollytelling-lab': ['.source a'],
  'anchor-nav-lab': ['.navitem.current', '.navitem:not(.current)'],
  'breadcrumb-lab': ['.crumb-link', '.ellipsis-btn', '.menu-item'],
  'gooey-nav-lab': ['.nav-item[aria-current="true"]', '.nav-item[aria-current="false"]'],
  'hover-card-lab': ['.hc-link'],
  'link-preview-lab': ['.pv-link'],
  'navigation-menu-lab': ['.nav-trigger[data-open="true"][aria-expanded="true"]', '.nav-trigger[data-open="false"][aria-expanded="false"]', '.nav-plain', '.panel-link'],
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
  document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,
    css => css.replace(/light-dark\(\s*(#[\da-f]+)\s*,\s*(#[\da-f]+)\s*\)/gi, (_, light, dark) => theme === 'light' ? light : dark)
      .replaceAll('@media(', '@media (').replaceAll(':hover', '[data-hover]').replaceAll(':active', '[data-active]')));
  document.close();
  prepare(name, document, new Map(), html);
  if (name === 'rare-interactions') document.documentElement.dataset.theme = theme;
  if (name === 'glass-panel') document.body.dataset.theme = theme;
  return document;
}

// 这里锁定尺寸声明与来源语义，实际触控区域由 Firefox 的九点命中检查覆盖。
const firstTouchFooters = footerLabs(`
  accordion alert-dialog anchor-nav angle-slider animated-beam appliance-repair audio-waveform avatar-group
  ballpit breakout calligraphy car-maintenance card-swap carousel character-mix chess circular-text click-spark
  clipboard coding collab-cursor color-picker combobox confetti connect-four counseling count-badge count-up
  curved-loop dance-course
`);
const secondTouchFooters = footerLabs(`
  date-input day-night decay-card diff-viewer dock-magnify electric-border equal-height evervault-card
  eyewear faceted-filter falling-blocks feed fitness-live flickering-grid flight-checkin floating-panel
  florist flow-graph flowing-menu fuzzy-text gantt glitch-text go-game gomoku gooey-nav guitar-practice
  hex-minesweeper housekeeping hover-card hover-preview-list
`);
const thirdTouchFooters = footerLabs(`
  hyperspeed icon-cloud image-crop image-trail import-mapping infinite-menu interactive-grid
  isometric-icon lamp-glow lanyard legal-consult lens link-match logo-loop
  logo-wall magic-bento magnet-button magnet-lines magnetic-hover map-cluster marquee
  masonry memory-match mental-math mention-completion menu-button merge-conflict meta-balls
  meter minesweeper
`);
const fourthTouchFooters = footerLabs(`
  month-calendar moving-service multi-cursor music-practice neon-gradient-card nonogram nonogram-race
  notification-center number-input number-merge one-stroke online-course online-meeting order-timeline
  otp-input packet-journey paddle-ball painting palette-context parallax particle-burst password-input
  permission-matrix personal-training pet-adoption pet-boarding pet-grooming pet-medical photography piano-practice
`);
const fifthTouchFooters = {
  ...footerLabs(`
    pinned-horizontal-scroll pivot-table pixel-trail podcast-queue popover pose-reference prescription-refill
    presence press-charge price-range prize-wheel progress-bar radio-group rainbow-button renovation rental-viewing
    retro-grid rhythm-tap ribbons ripple scramble-text scroll-area scroll-reveal scroll-snap scroll-velocity
    search-suggest seat-map secondhand-inspection segmented-control
  `),
  'screenshot-beautify-lab': ['.foot a']
};
const sixthTouchFooters = footerLabs(`
  select shimmer-button signature-pad skeleton-load sliding-puzzle smart-home snake sokoban
  sparkles splash-cursor split-pane split-text spotlight spreadsheet-formula spring-bounce star-border
  stepper sticky-card-stack sticky-footer sticky-sidebar sudoku sudoku-race switch-group tabs
  tag-input telehealth text-pressure threads tilt time-input
`);
const seventhTouchFooters = footerLabs(`
  chart-brush flip-grid inertia-throw spring-cursor sticky-scrollytelling timer toast
  tooltip tracing-beam translation true-focus tutoring tweet-card two-way-stroke
  typewriter typing undo-history video-dialog vocabulary vortex wedding-planning
  week-schedule whack-mole whiteboard-freehand wobble-card word-reveal word-rotate yoga-course
`);

const eighthTouchFooters = {
  ...footerLabs(`
    activity-rings breadcrumb cascade-tree checkbox-group coupon-promo drop-upload email-thread frozen-panes
    inline-edit kanban-drag link-preview listbox multi-step-form navigation-menu rating slider treegrid
    video-timeline xiangqi
  `),
  'rare-interactions': ['.footer a']
};

// 列表和时间尺横向占满所在容器，实际宽度及滚动后的九点命中由 Firefox 复核。
const eighthTouchTargets = {
  components: {
    'animated-breadcrumb': ['a.clink', '.cmenu a'],
    'animated-hero-section': ['.hnav nav a'],
    'changelog-page': ['nav.rail a'],
    'dashboard-overview-page': ['nav a'],
    'elastic-range-slider': ['.thumb[role="slider"]'],
    'pricing-page-section': ['.topnav nav a'],
    'range-slider-wave': ['.thumb[role="slider"]'],
    'wheel-picker': ['.opt[role="option"]']
  },
  curated: {
    'activity-rings-lab': ['summary'],
    'breadcrumb-lab': ['a.crumb-link'],
    'cascade-tree-lab': ['.row[role="treeitem"]'],
    'checkbox-group-lab': ['.chk.parent', '.chk.leaf'],
    'compare-slider-lab': ['#compareHandle[role="slider"]'],
    'coupon-promo-lab': ['.item .check-target', '.promo .check-target'],
    'drop-upload-lab': ['.source a', 'summary'],
    'email-thread-lab': ['.thread-check'],
    'frozen-panes-lab': ['summary'],
    'inline-edit-lab': ['.source a', 'summary'],
    'kanban-drag-lab': ['summary'],
    'link-preview-lab': ['a.pv-link'],
    'listbox-lab': ['.opt[role="option"]'],
    'multi-step-form-lab': ['summary'],
    'navigation-menu-lab': ['a.nav-plain'],
    'rare-interactions': ['.sample-foot a'],
    'rating-lab': ['.half.left[role="radio"]', '.half.right[role="radio"]'],
    'slider-lab': ['.thumb[role="slider"]', 'summary'],
    'treegrid-lab': ['summary'],
    'video-timeline-lab': ['#ruler[role="slider"]'],
    'xiangqi-lab': ['.moves li[data-move]']
  }
};

test('第 64 批收尾 29 个入口，八组触控修复覆盖 239 个不同入口', () => {
  const last = Object.values(eighthTouchTargets).flatMap(entries => Object.keys(entries));
  const previous = [firstTouchFooters, secondTouchFooters, thirdTouchFooters, fourthTouchFooters,
    fifthTouchFooters, sixthTouchFooters, seventhTouchFooters].flatMap(entries => Object.keys(entries));
  previous.push('glass-panel', 'mega-footer-section');
  assert.equal(last.length, 29);
  assert.equal(new Set([...previous, ...last]).size, 239);
  assert.deepEqual(Object.keys(eighthTouchFooters).sort(),
    Object.keys(eighthTouchTargets.curated).filter(name => name !== 'compare-slider-lab').sort());
});

function testTouchFooters(batch, touchFooters, expected, theme) {
  test('第 ' + batch + ' 批页脚链接为独立的 44px 触控目标 · ' + theme, async () => {
    let count = 0;
    for (const [name, [selector]] of Object.entries(touchFooters)) {
      const window = createWindow(theme);
      try {
        const document = mount(window, 'curated', name, theme);
        const links = document.querySelectorAll(selector);
        assert.ok(links.length, name + ' 未命中页脚链接');
        for (const link of links) {
          const css = window.getComputedStyle(link);
          assert.equal(css.display, 'inline-flex', name);
          assert.equal(css.minWidth, '44px', name);
          assert.equal(css.minHeight, '44px', name);
          assert.equal(css.maxWidth, '100%', name);
          assert.ok(link.matches('a[href]:not([aria-current])') && link.textContent.trim(), name);
          count++;
        }
      } finally {
        await window.happyDOM.close();
      }
    }
    assert.equal(count, expected);
  });
}

function feedback(css) {
  return [css.color, css.backgroundColor, css.boxShadow, css.textDecoration, css.textDecorationThickness, css.textUnderlineOffset].join('|');
}

// 同一按钮可能也是列表行、开关或分段键。检查可见表面，包括行内的勾选框和开关。
const controlCases = {
  components: {
    'arc-picker': ['.opt'],
    'form-controls': ['label.switch-row'],
    'hierarchy-resource-tree': ['.treeitem'],
    'liquid-orb': ['button.row[aria-pressed]', 'label.dialog-field', '.showcase-tab', '.seg button', '.modes button'],
    'wheel-picker': ['.opt']
  },
  curated: {
    'cascade-tree-lab': ['.row.is-focused'],
    'checkbox-group-lab': ['.chk.parent', '.chk.leaf'],
    'gr8r-task-workbench': ['label.task-row'],
    'listbox-lab': ['.opt.focused', '.opt:not(.focused)'],
    'magic-bento-lab': ['.segmented button'],
    'notification-center-lab': ['.item.is-read', '.item.is-unread'],
    'particle-burst-lab': ['#pb-row'],
    'podcast-queue-lab': ['.row.current', '.row:not(.current)'],
    'press-charge-lab': ['#pc-record'],
    'rare-interactions': ['.picker-option'],
    'rating-lab': ['.star .half.left', '.star .half.right'],
    'ripple-lab': ['#rip-row'],
    'segmented-control-lab': ['.seg'],
    'xiangqi-lab': ['.moves li.now', '.moves li:not(.now)']
  }
};

function checkControl(window, item, label) {
  const sample = () => [item, ...item.children].map(node => {
    const css = window.getComputedStyle(node);
    return [feedback(css), css.backgroundImage, css.outline, css.opacity].join('|');
  }).join('/');
  const base = sample();
  item.dataset.hover = '';
  const hover = sample();
  if (item.matches(':disabled,[aria-disabled="true"]')) {
    assert.equal(hover, base, label + ' 禁用项不应响应悬停');
    delete item.dataset.hover;
    return;
  }
  assert.notEqual(hover, base, label + ' 缺少悬停反馈');
  if (item.matches('.showcase-tab,.seg button,.modes button,.segmented button,button.seg')) {
    item.dataset.active = '';
    const down = sample();
    assert.notEqual(down, hover, label + ' 按下与悬停相同');
    assert.notEqual(down, base, label + ' 按下与静止相同');
    delete item.dataset.hover;
    assert.notEqual(sample(), base, label + ' 按下依赖悬停');
    delete item.dataset.active;
  }
  delete item.dataset.hover;
  if (item.matches('[role="checkbox"],[role="radio"],button.row[aria-pressed]')) {
    const key = item.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed';
    const value = item.getAttribute(key);
    item.setAttribute(key, String(value === 'false'));
    assert.notEqual(sample(), base, label + ' 缺少勾选反馈');
    item.setAttribute(key, value);
    item.setAttribute('aria-disabled', 'true');
    assert.notEqual(sample(), base, label + ' 缺少禁用反馈');
    item.removeAttribute('aria-disabled');
  }
}

for (const theme of ['light', 'dark']) {
  test('第 56 批列表行、开关和分段键保留独立状态反馈 · ' + theme, async () => {
    for (const [section, entries] of Object.entries(controlCases)) {
      for (const [name, selectors] of Object.entries(entries)) {
        const window = createWindow(theme);
        try {
          const document = mount(window, section, name, theme);
          for (const selector of selectors) {
            const items = [...document.querySelectorAll(selector)];
            const label = name + ' ' + selector;
            assert.ok(items.some(item => !item.matches(':disabled,[aria-disabled="true"]')), label + ' 缺少可操作样本');
            for (const item of items) checkControl(window, item, label);
          }
        } finally {
          await window.happyDOM.close();
        }
      }
    }
  });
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
              const reference = item.localName === 'a' && batch >= 50;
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
  testLinks(55, {curated: seventhGroup}, theme);
  testLinks(56, {curated: eighthGroup}, theme);
  testTouchFooters(57, firstTouchFooters, 38, theme);
  testTouchFooters(58, secondTouchFooters, 33, theme);
  testTouchFooters(59, thirdTouchFooters, 35, theme);
  testTouchFooters(60, fourthTouchFooters, 36, theme);
  testTouchFooters(61, fifthTouchFooters, 37, theme);
  testTouchFooters(62, sixthTouchFooters, 37, theme);
  testTouchFooters(63, seventhTouchFooters, 34, theme);
  testTouchFooters(64, eighthTouchFooters, 25, theme);
  test('第 64 批导航、折叠行、勾选标签、评分与滑杆保留 44px 触控区域 · ' + theme, async () => {
    for (const [section, entries] of Object.entries(eighthTouchTargets)) {
      for (const [name, selectors] of Object.entries(entries)) {
        const window = createWindow(theme);
        try {
          const document = mount(window, section, name, theme);
          for (const selector of selectors) {
            const label = name + ' ' + selector;
            const targets = document.querySelectorAll(selector);
            assert.ok(targets.length, label);
            for (const target of targets) {
              const css = window.getComputedStyle(target);
              if (target.matches('label')) assert.ok(target.querySelector('input[type="checkbox"]'), label);
              if (target.matches('a, label, [role="radio"], .thumb, .handle')) {
                assert.ok(parseFloat(css.width) >= 44 || parseFloat(css.minWidth) >= 44, label + ' 宽度');
              }
              if (target.matches('.handle')) {
                assert.equal(css.top, '0px', label);
                assert.equal(css.bottom, '0px', label);
              } else {
                assert.ok(parseFloat(css.height) >= 44 || parseFloat(css.minHeight) >= 44, label + ' 高度');
              }
            }
          }
        } finally {
          await window.happyDOM.close();
        }
      }
    }
  });
  test('第 63 批组件页脚和精选页的额外来源链接至少 44px · ' + theme, async () => {
    const cases = [
      ['components', 'glass-panel', 8], ['components', 'mega-footer-section', 18],
      ['curated', 'chart-brush-lab', 1], ['curated', 'flip-grid-lab', 1], ['curated', 'inertia-throw-lab', 1],
      ['curated', 'spring-cursor-lab', 2], ['curated', 'sticky-scrollytelling-lab', 1]
    ];
    for (const [section, name, expected] of cases) {
      const window = createWindow(theme);
      try {
        const document = mount(window, section, name, theme);
        const selectors = section === 'components' ? components[name] : navigation[name];
        const links = document.querySelectorAll(selectors.join(','));
        assert.equal(links.length, expected, name);
        for (const link of links) {
          const css = window.getComputedStyle(link);
          assert.ok(link.matches('a[href]:not([aria-current])'), name);
          if (link.matches('.social a')) {
            assert.ok(link.getAttribute('aria-label')?.trim(), name);
            assert.ok(parseFloat(css.width) >= 44 && parseFloat(css.height) >= 44, name);
          } else {
            assert.ok(link.textContent.trim(), name);
            assert.equal(css.minWidth, '44px', name);
            assert.equal(css.minHeight, '44px', name);
            assert.equal(css.maxWidth, '100%', name);
          }
        }
      } finally {
        await window.happyDOM.close();
      }
    }
  });
}
