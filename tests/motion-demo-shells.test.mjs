import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

// 固定第 35 批名单，避免按模板反查时漏掉已经改过的入口。
const firstGroup = `
  adaptive-stepper animated-color-selector animated-counter animated-pagination animated-tooltip-people
  arc-picker avatar-group-motion bounce-sidebar bouncy-accordion calendar-heatmap calendar-picker
  color-picker-pro combobox-search data-table-sortable date-range-picker elastic-range-slider
  expandable-search file-tree hold-to-confirm-button like-particle-button magnetic-button
  multi-select-tags notification-badge-pop otp-input preview-rail pricing-toggle range-slider-wave
  rating-stars-motion shared-layout-background theme-toggle-motion
`.trim().split(/\s+/);
// 第 36 批包含 33 个双命中入口和 6 个仅有固定眉题的独立主题。
const secondGroup = `
  animated-alert-banner animated-list-feed background-beams bento-grid-layout blur-fade-reveal
  bookshelf border-beam-card bottom-sheet circular-text decrypted-text dock-magnifier dynamic-island
  flight-seat-map floating-action-menu glare-hover image-viewer-lightbox loaders-collection marquee-loop
  morphing-modal orbiting-circles pull-to-refresh scroll-progress-indicator scroll-text-reveal
  scroll-velocity-marquee shader-background shine-text skeleton-shimmer sortable-drag-list
  split-flap-display split-text-reveal spotlight-card swipe-actions-list text-generate-effect
  text-highlighter tilt-card toast-stack typing-text wave-reveal wheel-picker
`.trim().split(/\s+/);
const family = new Set([...firstGroup, ...secondGroup]);
// 最后 8 个暖绿入口有各自的结构。保留整页导航、表单底板和实际演示内容。
const finalShells = {
  'action-swap-button': ['main', '.swap-surface'],
  'advanced-setting-disclosure': ['form.panel', 'details#advanced'],
  'animated-hero-section': ['.panel', '.hero'],
  'cylinder-carousel': ['.panel', '.scene'],
  'dashboard-overview-page': ['.layout', 'aside nav'],
  'file-selection-queue': ['.panel', 'input[type=file]'],
  'mega-footer-section': ['.demo-note', 'footer form'],
  'pricing-page-section': ['.head', '.card.hot']
};
// 这些入口直接展示画面或卡片组，不应给它们套上统一的面板。
const standalone = {
  'background-beams': '.stage', 'bento-grid-layout': '.bento', 'blur-fade-reveal': '.block',
  'loaders-collection': '.grid', 'scroll-text-reveal': '.track', 'spotlight-card': '.grid'
};
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const assets = decodeAssetManifest(JSON.parse(read('content/assets.json')));
const entries = new Map(assets.filter(a => a.type === 'component' && a.copyable === true)
  .map(a => [a.preview, a.id]));
// 这些示例原先靠外框提供阅读底色，去框后要在内容本身保留这一层。
const surfaces = {
  'adaptive-stepper': '.step-panel', 'bouncy-accordion': '.acc', 'data-table-sortable': '.scroll',
  'file-tree': '.tree', 'shared-layout-background': '.menu', 'scroll-progress-indicator': '.reader'
};

// 沿用原审计的连续色值对和完整眉题。字号只计独立 font-size 的四个整数值。
function scan(html) {
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map(m => m[1]).join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '');
  const warm = css.includes('--bg:light-dark(#f3f1ea,#1d211f);--surface:light-dark(#fdfcf6,#262c29)');
  const tag = html.includes('MOTION COMPONENTS / 动效组件');
  const small = /(?:^|[;{])font-size:(?:[89]|10|11)px(?:!important)?(?=;|})/i.test(css);
  return {warm, tag, both: warm && tag, small};
}

test('可复制组件按入口复扫暖绿模板、眉题与固定小字号', t => {
  const sample = '<style>:root{--bg: light-dark(#f3f1ea, #1d211f); /* 说明 */ --surface: light-dark(#fdfcf6, #262c29)}' +
    'p{font:600 10px/1 serif;font-size:10.5px;--font-size:9px}/* font-size:8px; */</style>';
  assert.deepEqual(scan(sample), {warm: true, tag: false, both: false, small: false});
  assert.ok(scan('<style>@media(max-width:420px){p{font-size: 9px !important;}}</style>').small);
  assert.deepEqual(scan(sample + '<style>b{font-size: 11px}</style>MOTION COMPONENTS / 动效组件'),
    {warm: true, tag: true, both: true, small: true});
  assert.equal(firstGroup.length, 30);
  assert.equal(secondGroup.length, 39);
  assert.equal(family.size, 69);
  const totals = {warm: 0, tag: 0, both: 0, small: 0};
  for (const [path, id] of entries) {
    const result = scan(read(path));
    for (const key of Object.keys(totals)) if (result[key]) totals[key]++;
    if (family.has(id) || finalShells[id]) assert.ok(!result.warm && !result.tag, path);
  }
  const {warm, tag, both, small} = totals;
  assert.equal(small, 0, '可复制组件不应重新引入固定 8–11px 字号');
  t.diagnostic(`可复制组件 ${entries.size}，暖绿组合 ${warm}，眉题 ${tag}，交集 ${both}，并集 ${warm + tag - both}，固定 8–11px ${small}`);
});

function loadDemo(document, html, theme) {
  document.open();
  document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/@media\(/gi, '@media (')
    .replace(/light-dark\((#[\da-f]+),\s*(#[\da-f]+)\)/gi, theme === 'dark' ? '$2' : '$1'));
  document.close();
}

// 第 37 批。固定实际文字位置，避免通过删除规则、改用 font 简写或缩小移动端字号漏测。
const typography = {
  'adjustable-property-inspector': ['.preview .chip', '.tag'],
  'anchored-overlays': ['.sample-head', '.sample-list li small'],
  'arc-picker': ['.opt span'],
  bookshelf: ['.spine .a', '.kbd'],
  'bouncy-accordion': ['.head .badge'],
  'canvas-alignment-workbench': ['.object span', '.stage-note'],
  'context-menu': ['.ctxlabel', '.mi .sc', '.file .mt'],
  'contextual-floating-toolbar': ['.art span', '.mark', '.meta-sub'],
  'cylinder-carousel': ['.record .meta', '.readout small'],
  'directional-material-swatch': ['.scene-caption'],
  'dropdown-menu': ['.mi .sc', '.mlabel'],
  'editor-selection-motion': ['.object .state', '.numbers dt'],
  'editorial-composition-study': ['.caption'],
  'flight-seat-map': ['.exit-tag', '.aisle', '.seat'],
  'linked-activity-timeline': ['.metric dt', '.metric .metric-note', '.legend', '.scale', '.axis'],
  'liquid-orb': ['#engine', '.row-sub', '.well', '.palettes button', '#quality-status', '.side-foot',
    '.size-menu .size-note', '.orb-progress-caption', '.fallback #status', '.dialog-mode .orb-loading-label'],
  'luminous-flow-field': ['.caption-plate small', '.caption-plate p', '.meta'],
  'magnetic-view-switcher': ['.face', '.item small'],
  'preview-rail': ['.thumb span'],
  'pricing-toggle': ['.save'],
  'refractive-glass-panel': ['.glass-content .eyebrow', '.glass-content p', '.chip', '.stage-label'],
  'shared-element-motion': ['.detail dt'],
  'split-flap-display': ['.board-head'],
  'theme-studio-page': ['.sw span', '.preset small'],
  'wave-reveal': ['.swatch span']
};

// 第 38 批。命令别名、时段和进度等由渲染函数创建，夹具沿用各自的实际容器。
const curatedTypography = {
  'car-maintenance-lab': ['.slot small'],
  'command-palette': ['.count', '.glabel', '.label', '.alias', '.keys kbd', '.empty', '.empty span', '.fkey kbd', '.fkey>span', '.toast'],
  'mention-completion-lab': ['.popup .hint', '.opt .name', '.opt .role', '.opt .ini'],
  'permission-matrix-lab': ['.role-meta', '.perm-dep', '.group-count', '.head-check .lock-tag', '.is-locked .lock-tag', '.change-list .tag', '.readout span'],
  'rare-interactions': ['.tag', '.count-note', '.sample-index', '.sample-foot span', '.sample-foot a', '.micro-label',
    '.picker-sub', '.picker-option small', '.status-chip', '.badge-count', '.notification-panel .row-heading',
    '.notification-panel .row-heading button', '.notification-list li', '.effort-group button', '.prompt-result',
    '.file-text small', '.confirm-box p', '.danger-button', '.toast-preview p', '.toast-item p', '.footer p', '.footer a'],
  'whiteboard-freehand-lab': ['textarea#svgOut'],
  'counseling-lab': ['.counselor .tag', '.slot small'],
  'housekeeping-lab': ['.slot small'],
  'legal-consult-lab': ['.lawyer .tag', '.slot small'],
  'moving-service-lab': ['.vehicle .tag', '.slot small'],
  'personal-training-lab': ['.slot small', '.booking .tag'],
  'renovation-lab': ['.slot small', '.stages .dot'],
  'rental-viewing-lab': ['.badge', '.slot small'],
  'pet-boarding-lab': ['.steps li', '.night span'],
  'prescription-refill-lab': ['#reviewBody .steps li', '#orderBody .steps li'],
  'accordion-lab': ['.eyebrow', '.acc-btn[aria-disabled="true"] .acc-tag', '.stats span'],
  'tabs-lab': ['.eyebrow', '.stats span'],
  'image-crop-lab': ['kbd'],
  'rich-text-toolbar-lab': ['.tbtn .kbd'],
  'color-picker-lab': ['.swatch .hx', '.banner .tag', '.items .tag', '.suggest .hx'],
  'faceted-filter-lab': ['.readout span', '.card .badge', '.minichip', '.card .foot'],
  'flow-graph-lab': ['.node .kind'],
  'kanban-drag-lab': ['.wip', '.card .meta .tag', '.card .meta .pts'],
  'map-cluster-lab': ['.scale-note'],
  'online-meeting-lab': ['.tile .meta', '.tile .role', '.tile .flagtxt', '.tile .nm', '.ctl .st', '.msg .who', '.unread'],
  'pivot-table-lab': ['.chip .kind', '.filter-values legend', 'kbd']
};

// 第 39 批。覆盖 15×15 数织、并排日程、琴键指法和脚本生成的状态徽标。
const labelAndBadgeTypography = {
  'audio-waveform-lab': ['.ruler span', '.keys kbd'],
  'card-swap-lab': ['.swap-card .kicker', '.swap-card .stamp'],
  'collab-cursor-lab': ['.para .pnum', '.caret.local .flag', '.caret:not(.local) .flag'],
  'gantt-lab': ['.day-head .dow', '.row-label span', '.row-label b', '.row-label b.conflict', '.bar-percent'],
  'guitar-practice-lab': ['.fret .tfinger', '.marker .tfinger'],
  'month-calendar-lab': ['.event-bar'],
  'nonogram-lab': ['.board.small .clue.row', '.board.small .clue.col'],
  'nonogram-race-lab': ['.board.small .clue.row', '.board.small .clue.col'],
  'piano-practice-lab': ['.key.target .note', '.key.black .note'],
  'secondhand-inspection-lab': ['.marker text', '#reportBody .badge'],
  'sudoku-lab': ['.pad button small'],
  'sudoku-race-lab': ['.pad button small'],
  'virtual-scroll-lab': ['.time', '.level', '.log-id'],
  'week-schedule-lab': ['.corner', '.today-badge', '.time-label', '.lunch-band span', '.now-label', '.event.split .event-meta', '.conflict-badge'],
  'alert-dialog-lab': ['.action-row.done .tag'],
  'appliance-repair-lab': ['.stages .dot'],
  'chess-lab': ['.puzzle .tag'],
  'count-badge-lab': ['.src .tag'],
  'date-input-lab': ['.hist .tag'],
  'email-thread-lab': ['.thread-meta .badge'],
  'eyewear-lab': ['.stages .dot'],
  'feed-lab': ['#item-table .tag'],
  'florist-lab': ['.chip .tag', '.stages .dot'],
  'gomoku-lab': ['.coords span', '.row-nums span', '.point.win .stone'],
  'import-mapping-lab': ['.type-tag'],
  'merge-conflict-lab': ['.conflict-head .badge'],
  'meter-lab': ['#item-table .tag']
};
const componentLabelAndBadgeTypography = {
  'hierarchy-resource-tree': ['.tree-row .badge'],
  'notification-badge-pop': ['#bellBadge.show'],
  'spring-detent-slider': ['.labels span', '.metrics span', '.curve-axis span']
};

// 第 40 批。覆盖状态徽标、真实轴线读数和携带方向信息的箭头。
const finalCuratedTypography = {
  'notification-center-lab': ['.bell .dot'],
  'online-course-lab': ['.controls .badge'],
  'pet-adoption-lab': ['.card h3 .badge'],
  'pet-medical-lab': ['.stages li.now .dot', '.stages li.done .dot'],
  'progress-bar-lab': ['.task .thead .tag'],
  'slider-lab': ['#item-table .tag.live', '#item-table .tag.warn', '.s-ticks .tick-label'],
  'telehealth-lab': ['.doctor .row .badge'],
  'time-input-lab': ['.hist .tag', '.axis .ticks span'],
  'translation-lab': ['.stages li.now .dot', '.stages li.done .dot'],
  'treegrid-lab': ['#item-table .tag'],
  'undo-history-lab': ['#timeline > .node .tag', '#timeline > .node .merged'],
  'wedding-planning-lab': ['.supplier b .tag'],
  'xiangqi-lab': ['.puzzle .tag'],
  'activity-rings-lab': ['.goalline span'],
  'video-timeline-lab': ['.ruler span'],
  'menu-button-lab': ['button.menu-button .caret'],
  'navigation-menu-lab': ['.nav-trigger .caret']
};
const finalComponentTypography = {
  'calendar-heatmap': ['.months span', '.wdays span:nth-child(2)', '.legend'],
  'elastic-range-slider': ['.ticks span', '.kbd'],
  'range-slider-wave': ['.ticks span', '.kbd'],
  'timeline-range-selector': ['.ruler span'],
  'data-table-sortable': ['.sortbtn .arr'],
  'file-tree': ['.row .caret', '.row .badge', '.kbd']
};

function checkTypography(group, section, demos, width) {
  test(group + '小字号审计目标的字号和行高 · ' + width + 'px', t => {
    const window = createWindow('light');
    t.after(() => window.happyDOM.close());
    window.happyDOM.setViewport({width});
    const {document} = window;
    for (const [id, selectors] of Object.entries(demos)) {
      const path = 'demos/' + section + '/' + id + '/index.html';
      assert.equal(entries.get(path), id);
      const html = read(path);
      assert.equal(scan(html).small, false, id);
      loadDemo(document, html, 'light');
      // 通知徽标用初始数字态。选中态夹具切到圆点后不再含数字。
      if (id !== 'notification-badge-pop') prepare(id, document, new Map(), html);
      if (id === 'flow-graph-lab') document.querySelector('.canvas-shell').classList.toggle('stacked', width < 680);
      for (const selector of selectors) {
        if (id === 'liquid-orb') {
          document.body.classList.toggle('fallback', selector.startsWith('.fallback '));
          document.body.classList.toggle('dialog-mode', selector.startsWith('.dialog-mode '));
        }
        const node = document.querySelector(selector);
        const key = id + ' ' + selector;
        assert.ok((node?.localName === 'textarea' ? node.value : node?.textContent)?.trim(), key);
        const {fontSize, lineHeight} = window.getComputedStyle(node);
        const size = parseFloat(fontSize);
        const leading = parseFloat(lineHeight) / (lineHeight.endsWith('px') ? size : 1);
        assert.ok(fontSize.endsWith('px') && size >= 12, key + ' ' + fontSize);
        assert.ok(leading >= 1.3, key + ' ' + lineHeight);
      }
    }
  });
}

for (const width of [320, 1280]) {
  checkTypography('第一组', 'components', typography, width);
  checkTypography('第二组', 'curated', curatedTypography, width);
  checkTypography('第三组精选', 'curated', labelAndBadgeTypography, width);
  checkTypography('第三组组件', 'components', componentLabelAndBadgeTypography, width);
  checkTypography('第四组精选', 'curated', finalCuratedTypography, width);
  checkTypography('第四组组件', 'components', finalComponentTypography, width);
}

for (const theme of ['light', 'dark']) {
  test('第四组读数和供应商徽标在自身底色上对比度至少 4.5:1 · ' + theme, t => {
    const window = createWindow(theme);
    t.after(() => window.happyDOM.close());
    const {document} = window;
    // 这些徽标是读数，不带选中属性，选中态扫描无法覆盖。
    for (const [id, selectors] of Object.entries({
      'slider-lab': ['#item-table .tag.live', '#item-table .tag.warn'],
      'treegrid-lab': ['#item-table .tag.live'],
      'wedding-planning-lab': ['.supplier b .tag']
    })) {
      const html = read('demos/curated/' + id + '/index.html');
      loadDemo(document, html, theme);
      prepare(id, document, new Map(), html);
      for (const selector of selectors) {
        const node = document.querySelector(selector);
        assert.ok(node?.textContent.trim(), id + ' ' + selector);
        const style = window.getComputedStyle(node);
        const ratio = contrastRatio(style.color, style.backgroundColor);
        assert.ok(ratio >= 4.5, id + ' ' + selector + ' ' + ratio.toFixed(3));
      }
    }
  });

  test('最后一组暖绿入口去掉外框，保留页面结构与标题对比度 · ' + theme, t => {
    const window = createWindow(theme);
    t.after(() => window.happyDOM.close());
    const {document} = window;
    for (const [id, [shell, content]] of Object.entries(finalShells)) {
      const path = 'demos/components/' + id + '/index.html';
      assert.equal(entries.get(path), id);
      loadDemo(document, read(path), theme);
      assert.ok(document.querySelector(content), id);
      assert.equal(document.querySelectorAll('header h1').length, 1, id);
      assert.equal(document.querySelector('header .tag'), null, id);
      const container = window.getComputedStyle(document.querySelector(shell));
      assert.match(container.borderTopStyle, /^(none)?$/, id);
      const background = window.getComputedStyle(document.querySelector(id === 'dashboard-overview-page' ? 'header.top' : 'body'));
      for (const node of document.querySelectorAll('header h1, header .muted, header .hint, header .sub')) {
        const ratio = contrastRatio(window.getComputedStyle(node).color, background.backgroundColor);
        assert.ok(ratio >= 4.5, id + ' ' + node.textContent);
      }
    }
  });

  test('动效演示保留组件标题，外层无重复边框，标题与说明对比度至少 4.5:1 · ' + theme, t => {
    const window = createWindow(theme);
    t.after(() => window.happyDOM.close());
    const {document} = window;
    for (const id of family) {
      const path = 'demos/components/' + id + '/index.html';
      assert.equal(entries.get(path), id);
      loadDemo(document, read(path), theme);
      const header = document.querySelector('main > header');
      assert.equal(header.querySelectorAll('h1').length, 1, id);
      assert.equal(header.querySelector('h1').textContent + ' · UI Vault', document.title, id);
      assert.doesNotMatch(header.textContent, /motion\s+components/i, id);
      const bg = window.getComputedStyle(document.body).backgroundColor;
      for (const node of header.children) {
        const fg = window.getComputedStyle(node).color;
        assert.ok(contrastRatio(fg, bg) >= 4.5, id + ' ' + node.textContent);
      }
      const container = document.querySelector('main > .panel');
      if (standalone[id]) {
        assert.equal(container, null, id);
        assert.ok(document.querySelector('main > ' + standalone[id]), id);
        continue;
      }
      assert.ok(container, id);
      const panel = window.getComputedStyle(container);
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
        assert.match(panel['border' + side + 'Style'], /^(none)?$/, id + ' ' + side);
      }
      if (surfaces[id]) {
        const inner = window.getComputedStyle(document.querySelector(surfaces[id]));
        assert.match(panel.backgroundColor, /^(transparent)?$/, id);
        const surface = window.getComputedStyle(document.documentElement).getPropertyValue('--surface');
        assert.equal(inner.backgroundColor, surface, id);
        assert.notEqual(inner.backgroundColor, bg, id);
      }
    }
  });
}
