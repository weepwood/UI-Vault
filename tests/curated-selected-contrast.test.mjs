import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare, segmentedButtonLabs} from './helpers/selected-fixtures.mjs';
import {buttonStateGaps} from './helpers/button-state-audit.mjs';

// 第 08 批前同一条蓝色选中规则的 51 个成员。即使有人改写规则或变量名，也不能漏测。
const audited = new Set(`
  animated-beam character-mix circular-text compare-slider confetti count-up cursor-glow
  curved-loop day-night electric-border evervault-card feed flickering-grid flip-counter
  fuzzy-text glitch-text guided-tour icon-cloud interactive-grid lamp-glow lens link-preview
  logo-loop magnet-button marquee neon-gradient-card noise-overlay palette-context
  parallax-gallery presence progress-bar pulse-rings rainbow-button retro-grid ripple
  scroll-snap scroll-velocity shimmer-button sparkles spring-bounce spring-drawer star-border
  text-pressure tracing-beam true-focus typewriter video-dialog vortex wizard wobble-card word-rotate
`.trim().split(/\s+/).map(name => name + '-lab'));

// 同一配色的其他声明顺序/主题变体也保留逐个命中检查。
const variants = ['alert-dialog', 'meter', 'scroll-reveal', 'slider', 'sortable-table', 'toast', 'tweet-card', 'word-reveal'];
// 第 28 批。同一模板里只有这些入口有静态 aria-pressed 选项，逐个锁住选中态文字。
const buttonFamily = ['avatar-group', 'breadcrumb', 'checkbox-group', 'listbox', 'menu-button', 'rating', 'spotlight'];
const family = new Set([...audited, ...variants.map(name => name + '-lab'), ...buttonFamily.map(name => name + '-lab')]);
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const assets = decodeAssetManifest(JSON.parse(read('content/assets.json')));
const entries = new Map();
const excluded = new Map();
for (const section of ['curated', 'components']) {
  const dir = 'demos/' + section + '/';
  for (const name of readdirSync(new URL(dir, root)).sort()) {
    const file = dir + name + '/index.html';
    if (!existsSync(new URL(file, root))) continue;
    const html = read(file);
    if (/<meta\b[^>]*http-equiv=["']refresh["']/i.test(html)) excluded.set(file, '跳转入口');
    else if (/<script\b[^>]*\bsrc\s*=|<link\b[^>]*rel=["']stylesheet["']/i.test(html)) excluded.set(file, '多文件');
    else entries.set(file, {name, html});
  }
}

test('单文件按钮按入口统计悬停、按压和缺项并集', t => {
  const sample = new Map([
    ['a', {html: '<button class="key"></button><style>.key:not(:disabled):hover{} @media(forced-colors:active){.key{}}</style>'}],
    ['b', {html: '<button></button><style>/*button:hover{}*/.card:hover{}button:active{}</style>'}],
    ['c', {html: '<button></button><style>.grip:active{}[aria-pressed="true"]{}</style>'}],
    ['d', {html: '<style>button:hover{}button:active{}</style>'}],
    ['e', {html: '<script>document.createElement("button")</script><style>button:hover{}button:active{}</style>'}]
  ]);
  assert.deepEqual(buttonStateGaps(sample), {
    total: 4, hover: new Set(['b', 'c']), active: new Set(['a', 'c']), either: new Set(['a', 'b', 'c'])
  });
  const {total, hover, active, either} = buttonStateGaps(entries);
  t.diagnostic(`单文件 ${entries.size}，含按钮 ${total}，缺 hover ${hover.size}，缺 active ${active.size}，至少缺一项 ${either.size}`);
});

test('按运行依赖划分单文件，登记的可复制演示全部纳入', () => {
  assert.deepEqual([...excluded], [
    ['demos/components/interaction-examples/index.html', '多文件'],
    ['demos/components/liquid-orb-thinking-dialog/index.html', '跳转入口'],
    ['demos/components/workbench-system/index.html', '多文件']
  ]);
  for (const asset of assets) {
    if (asset.copyable && /^demos\/(?:curated|components)\//.test(asset.preview)) {
      assert.ok(entries.has(asset.preview), asset.preview);
    }
  }
  for (const name of ['endfield-nav-tab', 'glass-panel']) assert.ok(entries.has('demos/components/' + name + '/index.html'));
  assert.equal(audited.size, 51);
  assert.equal(family.size, 66);
  const curatedWithoutLab = new Set(['command-palette', 'rare-interactions', 'gr8r-task-workbench', 'studio-project-workbench']);
  for (const name of [...family, ...Object.keys(required)]) {
    const section = name.endsWith('-lab') || curatedWithoutLab.has(name) ? 'curated' : 'components';
    assert.ok(entries.has('demos/' + section + '/' + name + '/index.html'), name);
  }
});

// 这些位置与旧模板不同。即使以后删除规则或改动 DOM，也不能退化成无文字的通过项。
const required = {
  // 第 71 批。动态文件行和命令项的次级文字要在各自的选中底色上取色。
  'gr8r-task-workbench': ['.segmented button[aria-pressed="true"] span', '.filter[aria-pressed="true"] span'],
  'studio-project-workbench': ['.project-item[aria-current="true"] small', '.nav-item[aria-current="page"] small',
    '.task-select[aria-pressed="true"] span.task-title', '.file-row[aria-current="true"] strong',
    '.file-row[aria-current="true"] small', '.file-row[aria-current="true"] span.file-meta',
    '.command-option[aria-selected="true"] span', '.command-option[aria-selected="true"] small'],
  // 第 64 批。已选优惠券的门槛、叠加限制和金额均在选中底色上取色。
  'coupon-promo-lab': [['.promo.selected label.pname', 2], '.promo.selected div.pdesc',
    ['.promo.selected span.chip', 2], ['.promo.selected div.gap', 2], '.promo.selected span.pamount'],
  // 第 63 批。暂停提示按四种类型取色，打字练习的标题、难度与当前字分别检查。
  'toast-lab': [['.toast.paused [data-state]', 4]],
  'tweet-card-lab': ['#likeBtn[aria-pressed="true"] span'],
  'typing-lab': ['.chip[aria-pressed="true"]', ['button.act[aria-pressed="true"]', 2],
    '.text-card[aria-pressed="true"] b', '.text-card[aria-pressed="true"] span', '.passage .current'],
  'vocabulary-lab': ['.chip[aria-pressed="true"]', '.modes .act[aria-pressed="true"]'],
  'wedding-planning-lab': ['.chip[aria-pressed="true"]'],
  'whack-mole-lab': ['button.act[aria-pressed="true"]'],
  'word-rotate-lab': ['.word-item.current'],
  // 第 62 批。下拉列表的选中项可能同时高亮，开关停用或等待生效时保留原值。
  'select-lab': ['li.select-option', 'li.select-option.is-highlighted'].flatMap(option =>
    ['name', 'key', 'group'].map(part => option + '[aria-selected="true"] span.opt-' + part)),
  'smart-home-lab': ['.scene[aria-pressed="true"] span.key', '.scene[aria-pressed="true"] b',
    '.scene[aria-pressed="true"] small', '.chip.on'],
  'sudoku-lab': ['.chip[aria-pressed="true"]', 'button.act[aria-pressed="true"]', '.puzzle[aria-pressed="true"] b',
    '.puzzle[aria-pressed="true"] span', ['.cell.selected', 5], '.cell.selected i',
    ['.cell[aria-selected="true"]', 5], '.cell[aria-selected="true"] i'],
  'sudoku-race-lab': ['button.act[aria-pressed="true"]', ['.cell.selected', 3],
    ...['', '.given', '.hinted'].map(state => 'button.cell' + state + '.selected[aria-selected="true"]')],
  'switch-group-lab': ['button.act[aria-pressed="true"]', ['.sw[aria-checked="true"] span.lab', 2],
    '.sw[aria-checked="true"] span.desc', ['.sw[aria-checked="true"] span.st', 3]],
  'tabs-lab': ['button.act[aria-pressed="true"]', 'button.tab[aria-selected="true"]'],
  ...Object.fromEntries(['sliding-puzzle', 'snake', 'sokoban', 'split-pane', 'sticky-sidebar'].map(id =>
    [id + '-lab', ['button.act[aria-pressed="true"]']])),
  // 第 61 批。截图预设与侧栏各有文字，渐变色块只有可访问名称。
  'screenshot-beautify-lab': ['.side-item.on', '.chip[aria-pressed="true"]'],
  'rhythm-tap-lab': ['button.act[aria-pressed="true"]'],
  // 第 60 批。分别检查选区内的今天和普通日期、四类日程，以及私教的已约和候补时段。
  'month-calendar-lab': [['.cell.selected span.dnum', 2], ['.event-bar.picked', 4],
    'div.cell.selected[aria-selected="true"] span.dnum', 'div.cell.today.selected[aria-selected="true"] span.dnum',
    ...['work', 'meet', 'deadline', 'leave'].map(type => 'button.event-bar.cat-' + type + '[aria-pressed="true"]')],
  'personal-training-lab': ['.chip[aria-pressed="true"] small', 'button.slot.mine[aria-pressed="true"] small',
    'button.slot.wait[aria-pressed="true"] small'],
  'one-stroke-lab': ['button.act[aria-pressed="true"]', '.node.current'],
  ...Object.fromEntries(['nonogram', 'nonogram-race', 'number-merge', 'paddle-ball', 'parallax'].map(id =>
    [id + '-lab', ['button.act[aria-pressed="true"]']])),
  // 第 59 批。分类计数、图块文字和选中按钮分别取色。
  'isometric-icon-lab': ['.icon-tile[aria-pressed="true"] span.tile-name', '.chip[aria-pressed="true"] span.chip-count'],
  'logo-wall-lab': ['.logo-tile[aria-pressed="true"] span.tile-cat', '.chip[aria-pressed="true"] span.chip-count',
    '.logo-tile[aria-pressed="true"] span.wm-name', '.logo-tile[aria-pressed="true"] span.wm-latin'],
  'link-match-lab': ['button.act[aria-pressed="true"]'],
  'masonry-lab': ['button.act[aria-pressed="true"]'],
  'memory-match-lab': ['button.act[aria-pressed="true"]'],
  // 第 58 批。日历的当前日期、配镜进度和预览列表的次级文字都需实际命中。
  'date-input-lab': ['table.cal td.sel'],
  'eyewear-lab': ['.stages li.now span.dot', '.stages li.now b', '.stages li.now span'],
  'hover-preview-list-lab': ['.project.is-active span.index', '.project.is-active span.project-name',
    '.project.is-active span.project-desc', '.project.is-active span.meta'],
  // 第 57 批。页脚来源链接独立于订单、判题和下拉选择的当前项。
  'appliance-repair-lab': ['.stages li.now span.dot', '.stages li.now b', '#warrantyBtn[aria-pressed="true"]'],
  'calligraphy-lab': ['.option[aria-pressed="true"] span', '.slot[aria-pressed="true"] b',
    'span.stage.now[aria-current="step"]'],
  'coding-lab': ['.option[aria-pressed="true"] span', 'span.stage.now[aria-current="step"]'],
  'dance-course-lab': ['.option[aria-pressed="true"] span', '.slot[aria-pressed="true"] b',
    'span.stage.now[aria-current="step"]'],
  // 第 56 批。动态行的名称与次级文字、分段键及订单阶段都需实际取色。
  'cascade-tree-lab': ['.row[aria-checked="true"] span.label', '.row[aria-checked="true"] span.meta'],
  'chart-brush-lab': ['.detail-row.is-selected span'],
  'checkbox-group-lab': ['.chk[aria-checked="true"] span', '.chk[aria-checked="true"] span.cnt'],
  'listbox-lab': ['.opt[aria-selected="true"] span', '.opt[aria-selected="true"] span.shift'],
  'magic-bento-lab': ['.segmented button[aria-pressed="true"]'],
  ...Object.fromEntries(['tutoring', 'yoga-course'].map(id => [id + '-lab', [
    '.stage.now', 'span.stage.now[aria-current="step"]', '.chip[aria-pressed="true"]',
    ...['option', 'slot', 'task'].flatMap(kind => ['b', 'span'].map(part => '.' + kind + '[aria-pressed="true"] ' + part)),
    ...(id === 'yoga-course' ? ['#breathing[aria-pressed="true"]', '.task.now b', '.task.now span'] : [])
  ]])),
  'segmented-control-lab': ['.seg[aria-checked="true"]', 'button.act[aria-pressed="true"]'],
  // 第 54 批。卡片、搜索建议和担保进度的次级文字各有独立配色。
  'pose-reference-lab': ['.card[aria-current="true"] span.card-name', '.card[aria-current="true"] span.card-meta',
    '.chip[aria-pressed="true"]'],
  'search-suggest-lab': ['.option.active span.kind', '.option.active span.main', '.option.active span.meta',
    ['.option.active mark', 2], ['div.option.active[aria-selected="true"] mark', 2]],
  'seat-map-lab': ['.seat.selected', ...['front', 'center', 'back'].map(zone =>
    'button.seat.zone-' + zone + '.selected[aria-pressed="true"]'), 'button.seat.zone-center.locked[aria-pressed="true"]'],
  'secondhand-inspection-lab': ['.steps li.current span.dot', 'li.current[aria-current="step"] span.dot',
    '.steps li.current div.t', '.steps li.current div.d', 'li.current[aria-current="step"] div.t', 'li.current[aria-current="step"] div.d'],
  // 第 53 批。当前步骤虽禁止重复点击，仍需读清序号和标题。订单与课程的次级文字分别取色。
  'multi-step-form-lab': ['.step-btn[aria-current="step"] span.step-dot', '.step-btn[aria-current="step"] span.step-label',
    'li.is-current span.step-dot', 'li.is-current span.step-label', '.choice:has(input:checked)'],
  'online-course-lab': ['button.lesson[aria-current="true"] span.tt', 'button.lesson[aria-current="true"] span.kind',
    '#mark-lesson[aria-pressed="true"]'],
  'order-timeline-lab': ['name', 'chip', 'when'].map(part => 'button.node-btn[aria-current="step"] span.' + part),
  'otp-input-lab': ['.cell[aria-current]'],
  'pet-adoption-lab': ['.steps li[aria-current="step"]', '.review li.current', '.review li.current span.dot'],
  'pinned-horizontal-scroll-lab': ['.dot[aria-current="true"]', '.exhibit.is-current p.exhibit-index',
    '.exhibit.is-current h2.exhibit-name', '.exhibit.is-current p.exhibit-desc', '.exhibit.is-current p.exhibit-meta'],
  'music-practice-lab': ['span.stage.now[aria-current="step"]', '.section[aria-pressed="true"] b', '.section[aria-pressed="true"] span'],
  'painting-lab': ['.option[aria-pressed="true"] span', '.slot[aria-pressed="true"] b',
    'span.stage.now[aria-current="step"]', '.task.now b', '.task.now span', '.task[aria-pressed="true"] span'],
  'pet-grooming-lab': ['.option[aria-pressed="true"] span', '.slot[aria-pressed="true"] b',
    'span.stage.now[aria-current="step"]', '.task[aria-pressed="true"] b', '.task[aria-pressed="true"] span'],
  'photography-lab': ['span.stage.now[aria-current="step"]', '.proof[aria-pressed="true"] b',
    '.proof[aria-pressed="true"] span.light', '.proof[aria-pressed="true"] span.tag'],
  // 第 51 批。当前值机步骤的序号有独立衬底，棋谱按当前手取色。
  'flight-checkin-lab': ['.steps button[aria-current="step"]', '.steps button[aria-current="step"] span.no'],
  'gomoku-lab': ['.moves button[aria-current="true"]'],
  // 第 50 批。只测真实页码的当前态，不把选中样式套到上/下一页按钮上。
  'pagination-lab': ['button.pg[aria-current="page"]'],
  // 第 49 批。折叠菜单的序号、当前路径和版本日期都有独立的文字或衬底。
  'animated-breadcrumb': ['.seg button[aria-pressed="true"]', '.cmenu a.active', '.cmenu a.active span.ord', 'span.ccur[aria-current="page"]'],
  'breadcrumb-lab': ['span.current', 'span.current[aria-current="page"]'],
  'changelog-page': ['.chip[aria-pressed="true"]', 'nav.rail a[aria-current="true"]', 'nav.rail a[aria-current="true"] small'],
  'logo-loop-lab': [['.logo[aria-pressed="true"] span.mark', 8], '.logo[aria-pressed="true"] b'],
  // 第 40 批。可接诊和忙碌的医生均可选中，步骤序号、分支和合并次数有独立配色。
  'telehealth-lab': ['.steps li[aria-current="step"]', '.chip[aria-pressed="true"]', 'button.chip[aria-pressed="true"]',
    '.doctor[aria-pressed="true"] span.name', '.doctor[aria-pressed="true"] div.meta', ['.doctor[aria-pressed="true"] span.badge', 2],
    '.doctor[aria-pressed="true"] span.meta', '.doctor[aria-pressed="true"] span.fee'],
  'pet-medical-lab': ['.stages li.now span.dot', '.stages li.now b', '.stages li.now span'],
  'translation-lab': ['.chip[aria-pressed="true"]', '.option[aria-pressed="true"] b', '.option[aria-pressed="true"] span',
    '.stages li.now span.dot', '.stages li.now b', '.stages li.now span'],
  'undo-history-lab': [['.shape.selected', 6], ...['.node.current', 'button.node.current[aria-selected="true"]'].flatMap(node =>
    ['span', 'span.tag', 'span.merged', 'span.meta'].map(part => node + ' ' + part))],
  // 第 38 批。键帽、别名和预约说明均在选中底色上单独取色。
  'command-palette': ['.item.on span.label', '.item.on span.alias', '.item.on kbd'],
  'rare-interactions': ['.filter[aria-pressed="true"]', '.pill-nav button[aria-pressed="true"]',
    '.picker-option[aria-selected="true"] b', '.picker-option[aria-selected="true"] small',
    '.effort-group button[aria-pressed="true"]', '#themeToggle[aria-pressed="true"] span'],
  'car-maintenance-lab': ['.shop[aria-pressed="true"] span.price', ['.item.on b', 2],
    '.slot.picked small', '.steps li.now', 'li.now[aria-current="step"]'],
  'counseling-lab': ['.chip[aria-pressed="true"]', '.counselor[aria-pressed="true"] span.price',
    '.slot.picked small', '.counselor[aria-pressed="true"] span.tag',
    '.steps li.now', 'li.now[aria-current="step"]'],
  'legal-consult-lab': ['.chip[aria-pressed="true"]', '.slot.picked small', '.lawyer[aria-pressed="true"] span.tag', '.lawyer[aria-pressed="true"] span.price',
    '.steps li.now', 'li.now[aria-current="step"]'],
  'renovation-lab': ['.slot.picked small', 'button.slot.free.picked[aria-pressed="true"] small',
    '.stages li.now span.dot', '.stages li.now b', '.stages li.now span',
    '.space[aria-pressed="true"] span.amt', '#floor-plan button[aria-pressed="true"] span'],
  'rental-viewing-lab': ['.slot[aria-pressed="true"] small', 'button.act[aria-pressed="true"]', '.chip[aria-pressed="true"]'],
  'pet-boarding-lab': [['.extra.on b', 2], '.extra.on span.price',
    '.steps li.now', '.night[aria-pressed="true"] span', '.night[aria-pressed="true"] b',
    ['.card[aria-pressed="true"] span.tag', 3], '.card[aria-pressed="true"] span.price-line'],
  'flow-graph-lab': ['.node.selected div.kind', '.node.selected div.label', '.node.selected div.desc'],
  // 第 37 批。选中的文件、画布对象和展开后的详情都要实际读取次级文字。
  'action-swap-button': ['.swap-btn[aria-pressed="true"] span.swap-face'],
  'dashboard-overview-page': ['nav a[aria-current="page"]'],
  'pricing-page-section': ['.topnav nav a[aria-current]', '.bill .opt.on'],
  'context-menu': ['.file.sel span.nm', '.file.sel span.mt', '.mi[aria-checked="true"] span.lbl'],
  'dropdown-menu': ['.mi[aria-checked="true"] span.lbl'],
  'shared-element-motion': ['.card[data-active="true"] dt', '.card[data-active="true"] dd'],
  // 第 36 批。保留滚轮、翻牌、打字和播放控件的选中态取色。
  'flight-seat-map': ['.seat[aria-pressed="true"]'],
  'wheel-picker': ['.opt[aria-selected="true"]'],
  'split-flap-display': ['#toggle[aria-pressed="true"]'],
  'typing-text': ['#pause[aria-pressed="true"]'],
  'background-beams': ['#toggle[aria-pressed="true"]'],
  'bottom-sheet': ['.detents button[aria-pressed="true"]'],
  'skeleton-shimmer': ['#toggle[aria-pressed="true"]'],
  'border-beam-card': ['button[aria-pressed="true"]', 'button[data-dur][aria-pressed="true"]'],
  ...Object.fromEntries(['orbiting-circles', 'shine-text'].map(id =>
    [id, ['button[aria-pressed="true"]']])),
  // 第 35 批。步骤名称直接落在页面底色上，圆点和风力卡片各有自己的表面。
  'adaptive-stepper': ['.step.current span.dot', '.step.current span.sname'],
  'arc-picker': ['.opt[aria-selected="true"] b', '.opt[aria-selected="true"] span'],
  // 第 33 批。地图的五种标记和三档聚类、动态选项及次级文字都应实际取色。
  'scroll-area-lab': ['.chip[aria-pressed="true"]', '.toggle[aria-pressed="true"]', '.edge-badge[data-on="true"]'],
  ...Object.fromEntries(['angle-slider', 'clipboard', 'hover-card'].map(id =>
    [id + '-lab', ['.chip[aria-pressed="true"]', ...(id === 'angle-slider' ? [] : ['.toggle[aria-pressed="true"]'])]])),
  'faceted-filter-lab': ['.tagbtn[aria-pressed="true"]', '.tagbtn[aria-pressed="true"] span.cnt', '.seg button[aria-pressed="true"]', '.badge.cur'],
  'map-cluster-lab': [['.marker.selected', 5], ['.cluster.selected', 3],
    ...['.store-item.selected', 'button.store-item.selected[aria-selected="true"]'].flatMap(selector =>
      ['store-name', 'store-meta', 'store-rating'].map(part => selector + ' span.' + part))],
  'mention-completion-lab': ['name', 'role', 'ini'].map(part => '.opt[aria-selected="true"] span.' + part),
  'message-motion-lab': ['.chat-nav button[aria-current="page"] strong', '.chat-nav button[aria-current="page"] small'],
  'online-meeting-lab': ['.tgl[aria-pressed="true"]', '.tgl[aria-pressed="true"] span.st',
    '.ctl[aria-pressed="true"]', '.ctl[aria-pressed="true"] span.st', '.ctl[aria-pressed="true"] span.unread'],
  'pivot-table-lab': [['.chip.selected button', 2], ['.chip.selected span.kind', 2],
    ['button[aria-pressed="true"]', 2], ['button[aria-pressed="true"] span.kind', 2]],
  'popover-lab': ['.seg button[aria-pressed="true"]'],
  'price-range-lab': ['button[aria-pressed="true"]'],
  'radio-group-lab': ['.chip[aria-pressed="true"]', ...['.option[data-checked="true"]', 'button.option[aria-checked="true"]']
    .flatMap(selector => ['span.option-name', 'span.option-desc', 'span.option-meta', 'strong'].map(part => selector + ' ' + part))],
  'spreadsheet-formula-lab': [['table.grid td.selected button.cell', 5], 'table.grid td.refhl.selected button.cell',
    '.controls button[aria-pressed="true"]', ...['selected', 'selected.editing', 'formula.selected', 'formula.selected.editing',
      'formula.selected.error.refhl'].map(state => 'td.' + state + '[aria-selected="true"] button.cell')],
  'spring-cursor-lab': ['.actions button[aria-pressed="true"]'],
  'week-schedule-lab': ['.event.conflict.selected span.conflict-badge', ...['.event.selected', '.event.conflict.selected'].flatMap(selector =>
    ['event-title', 'event-meta'].map(part => [selector + ' span.' + part, 4]))],
  'gantt-lab': ['.row-label[aria-pressed="true"] span', '.row-label[aria-pressed="true"] b', '.row-label[aria-pressed="true"] b.conflict',
    'div.day-head.today[aria-current="date"] span.dow', 'div.day-head.today[aria-current="date"] span.date',
    ['.bar.selected span.bar-percent', 4], ['.bar.conflict.selected span.bar-percent', 4]],
  'virtual-scroll-lab': ['.row[aria-selected="true"] span.time', ['.row[aria-selected="true"] span.level', 4], '.row[aria-selected="true"] span.log-id'],
  'hierarchy-resource-tree': ['.treeitem[aria-selected="true"] span.name', '.treeitem[aria-selected="true"] span.badge'],
  // 第 32 批。动态素材、时间线、流量节点和城市切换须命中真实文字。
  'directional-material-swatch': ['button[aria-pressed="true"]', '#edge[aria-pressed="true"]'],
  'marquee-loop': ['button[aria-pressed="true"]', 'button[data-speed][aria-pressed="true"]'],
  ...Object.fromEntries([
    'adjustable-property-inspector', 'dither-background', 'editorial-composition-study', 'heatwave-background',
    'linked-activity-timeline', 'luminous-flow-field', 'meteors-background', 'refractive-glass-panel', 'spring-detent-slider', 'zone-planner'
  ].map(name => [name, ['button[aria-pressed="true"]']])),
  'canvas-alignment-workbench': ['button[aria-pressed="true"]', '.object[data-selected="true"] b', '.object[data-selected="true"] span'],
  'contextual-floating-toolbar': ['span', 'strong', 'span.mark', 'span.meta-sub'].map(label => '.tile[aria-pressed="true"] ' + label),
  'draggable-event-timeline': ['.year.active', '.card[aria-current="true"] time', '.card[aria-current="true"] span.event-title', '.card[aria-current="true"] span.meta'],
  'editor-selection-motion': ['button[aria-pressed="true"]', '.object[aria-pressed="true"] span.state'],
  'flow-allocation': ['button[aria-pressed="true"]', '.period button[aria-pressed="true"]', '.node[aria-pressed="true"] strong'],
  'magnetic-view-switcher': ['.magnet[aria-pressed="true"] span.face'],
  // 第 31 批。核对动态按钮、选中日期、透明滑块上的文字和缩略图标题。
  'animated-alert-banner': ['.btn[aria-pressed="true"]'],
  'avatar-group-motion': [['.avatar[aria-pressed="true"]', 9]],
  'bento-grid-layout': ['button[aria-pressed="true"]'],
  'bounce-sidebar': ['.bar .item[aria-pressed="true"] span.lb'],
  'calendar-heatmap': ['#enlarge[aria-pressed="true"]'],
  'calendar-picker': ['.day.selected'],
  'combobox-search': ['.opt[aria-selected="true"] span.name', '.opt[aria-selected="true"] span.code',
    '.opt.active span.name', '.opt.active span.code'],
  'cylinder-carousel': ['.switch button[aria-pressed="true"]'],
  'data-table-sortable': ['tbody tr.selected button.row-pick', 'tbody tr.selected td.num', '.row-pick[aria-pressed="true"]'],
  'date-range-picker': ['.preset.on', '.day.inrange', '.day.endpoint'],
  'loaders-collection': ['.btn[aria-pressed="true"]'],
  'multi-select-tags': ['.opt[aria-selected="true"]', '.opt.active'],
  'preview-rail': ['.thumb[aria-pressed="true"] span'],
  'pricing-toggle': ['.seg button[aria-pressed="true"]', '.seg button[aria-pressed="true"] span.save'],
  'shader-background': ['.controls button[aria-pressed="true"]'],
  'shared-layout-background': ['.seg button[aria-pressed="true"]', '.menu button[aria-pressed="true"] span'],
  'wave-reveal': ['.seg button[aria-pressed="true"]'],
  // 第 30 批。保留脚本生成的棋局、科室筛选与操作键的真实选中配色。
  'go-game-lab': ['.chip[aria-pressed="true"]', '.moves li.now'],
  'flip-grid-lab': ['.chip[aria-pressed="true"]'],
  'chess-lab': ['.chip[aria-pressed="true"]', '.puzzle[aria-pressed="true"] span.tag'],
  ...Object.fromEntries(['accordion', 'split-text', 'stepper', 'wizard'].map(id => [id + '-lab', ['button.act[aria-pressed="true"]']])),
  'fitness-live-lab': ['button[data-reserve][aria-pressed="true"]', '.moves li.now b', '.moves li.now span'],
  'florist-lab': ['#expressBtn[aria-pressed="true"]', '.chip[aria-pressed="true"] span.tag',
    '.stages li.now span.dot', '.stages li.now b', '.stages li.now span'],
  'guitar-practice-lab': ['.option[aria-pressed="true"] span', '.slot[aria-pressed="true"] b',
    '#sound[aria-pressed="true"]', '#target-hint[aria-pressed="true"]', '.stage.now',
    'span.stage.now[aria-current="step"]', '.seq .step.now'],
  'housekeeping-lab': ['.svc[aria-pressed="true"] span.price',
    'button[data-addon][aria-pressed="true"]', '.slot.picked small', '.steps li.now', 'li.now[aria-current="step"]'],
  'moving-service-lab': ['button[data-addon][aria-pressed="true"]', '#followRecommendation[aria-pressed="true"]',
    '.slot.picked small', 'button.slot.picked[aria-pressed="true"] small', ['.vehicle[aria-pressed="true"] span.tag', 2],
    '.vehicle[aria-pressed="true"] span.price', '.steps li.now', 'li.now[aria-current="step"]'],
  'piano-practice-lab': ['.option[aria-pressed="true"] span', '.slot[aria-pressed="true"] b',
    '#sound[aria-pressed="true"]', '#metro[aria-pressed="true"]', 'span.stage.now[aria-current="step"]',
    '.task.now b', '.task.now span', '.task[aria-pressed="true"] span', '.beat.on'],
  'anchor-nav-lab': ['.navitem.current span.done'],
  'frozen-panes-lab': ['button.act[aria-pressed="true"]'],
  'hex-minesweeper-lab': ['.chip[aria-pressed="true"]'],
  'mental-math-lab': ['button.act[aria-pressed="true"]', '.chip[aria-pressed="true"]'],
  'minesweeper-lab': ['.chip[aria-pressed="true"]', '.cell.selected span.n1',
    'button.cell.open.selected[aria-selected="true"] span.n1',
    ...[2, 3, 4, 5, 6, 7, 8].map(n => 'button.cell.open[aria-selected="true"] span.n' + n)],
  'sticky-footer-lab': ['button.act[aria-pressed="true"]'],
  'two-way-stroke-lab': ['.head-chip.active', 'button.act[aria-pressed="true"]'],
  'number-input-lab': ['.chip[aria-pressed="true"]'],
  'signature-pad-lab': ['.chip[aria-pressed="true"]'],
  'circular-text': ['#dir[aria-pressed="true"]'],
  'notification-badge-pop': ['#dotBtn[aria-pressed="true"]'],
  'animated-pagination': ['.page-btn[aria-current="page"]'],
  'audio-waveform-lab': ['.btn[aria-pressed="true"]', '.chapter[aria-pressed="true"]'],
  'diff-viewer-lab': ['.btn[aria-pressed="true"]', 'tr.current td.no', ['tr.current td.code', 2],
    'tr.current span.word-del', 'tr.current span.word-add'],
  'email-thread-lab': ['.seg button[aria-pressed="true"]'],
  'image-crop-lab': ['.ratio[aria-pressed="true"]'],
  'merge-conflict-lab': ['.actions .btn[aria-pressed="true"]', ['.conflict.active span.badge', 2],
    '.conflict.active h3', '.conflict.active span.hint'],
  'notification-center-lab': ['.tab[aria-selected="true"]', '.tab[aria-selected="true"] span.cnt',
    '.item.is-selected div.item-title', '.item.is-selected div.item-body', '.item.is-selected span.chip', '.item.is-selected span'],
  'collab-cursor-lab': ['.toolbar button[aria-pressed="true"]', '.peer .acts button[aria-pressed="true"]'],
  'desktop-shell-lab': ['.command-item[aria-selected="true"] small'],
  'inertia-throw-lab': [['.puck.is-selected small', 3]],
  'multi-cursor-lab': ['.line.current span.no', '.line.current span.text'],
  'password-input-lab': ['button.act[aria-pressed="true"]'],
  'prescription-refill-lab': ['.card[aria-pressed="true"] span', ['.card[aria-pressed="true"] span.tag', 3],
    ['.med.on b', 2], '.med.on span', '.med.on output', '.steps li.now'],
  'rich-text-toolbar-lab': ['.tbtn[aria-pressed="true"] span.kbd'],
  'tooltip-lab': ['button.act[aria-pressed="true"]', 'li.per .st.on'],
  'video-timeline-lab': ['.transport button[aria-pressed="true"]', ['.clip.selected span', 4], ['.clip.selected small', 4]],
  'whiteboard-freehand-lab': ['.toolbar button[aria-pressed="true"]', '.controls button[aria-pressed="true"]'],
  'xiangqi-lab': ['.chip[aria-pressed="true"]', '.puzzle[aria-pressed="true"] b', '.puzzle[aria-pressed="true"] span', '.puzzle[aria-pressed="true"] span.tag',
    ['.cell.selected span.piece', 2], '.moves li.now', 'li.now[aria-current="true"]'],

  // 第 23 批。数字为最少不同色对数，保证首个激活项之外的配色也被测量。
  'activity-rings-lab': ['.day[aria-pressed="true"]', '.day[aria-pressed="true"] b', '.tabs button[aria-pressed="true"]',
    '#auto-btn[aria-pressed="true"]', '.col[aria-pressed="true"] span.num', '.col[aria-pressed="true"] span.lab'],
  'gooey-nav-lab': ['.nav-item[aria-current="true"]'],
  'packet-journey-lab': ['.node.is-current text.node-name', '.node.is-current text.node-role', '.station-btn[aria-current="true"]'],
  'podcast-queue-lab': ['.chapters button[aria-current="true"] span', '.chapters button[aria-current="true"] span.at',
    '.row.current span.show', '.row.current span.title', ['.row.current span.chip', 4], '.row.current span.meta',
    '.row.current button', 'button[aria-pressed="true"]'],
  'sticky-card-stack-lab': ['button.act[aria-pressed="true"]', ...['p.eyebrow', 'span.card-no', 'h3', 'p', 'span'].map(label =>
    ['.stack-card[aria-current="true"] ' + label, label === 'span' ? 15 : 5])], // 5 组标签与 5 组左右页脚
  'sticky-scrollytelling-lab': [['.scene.is-active p.kicker', 5], '.scene.is-active h2', ['.scene.is-active p.metric', 2],
    '.scene.is-active small', '.scene.is-active p.note', ['.scene.is-active b', 2], '.scene.is-active strong', '.dots button[aria-current="step"]',
    'li.step.is-active[aria-current="step"] p.num', 'li.step.is-active[aria-current="step"] h2'],
  'word-reveal-lab': [['.article p.cur span.w', 4], ['.w.cur', 2]],
  bookshelf: ['t', 'a'].flatMap(label => [
    ['.book[aria-pressed="true"] span.' + label, 8], '.book.lean[aria-pressed="true"] span.' + label
  ]),
  'glass-panel': ['.sample.is-selected', '.pick[aria-pressed="true"]'].flatMap(selector =>
    ['label', 'name', 'meta'].map(label => selector + ' span.material__' + label)),
  'liquid-orb': ['.chips button[aria-pressed="true"]', '.palettes button[aria-pressed="true"]',
    '.size-menu [aria-selected="true"] span', '.size-menu [aria-selected="true"] span.size-note', '#mic-toggle[aria-pressed="true"] span',
    ...['', 'body[data-slider="glass"] '].flatMap(prefix =>
      ['.switch-row', '.switch-row.invert', '.sw'].map(button => prefix + button + '[aria-pressed="true"] span'))]
};

// 分段键与当前导航项可出现在同一页（如 gooey-nav-lab），保留两组断言。
for (const name of segmentedButtonLabs) {
  (required[name] ??= []).push('.segmented button[aria-pressed="true"]');
}

// 只保留静态层无法取色的确切节点。原插画的字区由 endfield-nav-tab.test.mjs 锁定，
// 定制台的动态深色变量由 theme-studio-colors.test.mjs 对五种灰阶逐一复核。
function expectedUnknown(name, theme, row) {
  if (name === 'endfield-nav-tab') {
    return row.selector === '.tab-wrap.is-active span.tab-title' && row.reason === '图片或渐变底色';
  }
  return name === 'theme-studio-page' && theme === 'dark' && row.reason === '深色主题由脚本动态生成' && [
    '.chip input:checked + i', '.preset input:checked + i b', '.preset input:checked + i small',
    '.seg button[aria-checked="true"]', 'button.tab[aria-selected="true"]'
  ].includes(row.selector);
}

function format(row) {
  return row.selector + ' ' + (row.reason ?? row.fg + ' / ' + row.bg + ' = ' + row.ratio.toFixed(3));
}

for (const theme of ['light', 'dark']) {
  test('单文件演示选中态文字对比度至少 4.5:1 · ' + theme, t => {
    const window = createWindow(theme);
    t.after(() => window.happyDOM.close());
    const failures = [], unknown = [], unexpected = [];
    let measured = 0, graphic = 0, hits = 0;
    for (const [file, {name, html}] of entries) {
      const rows = auditDemo(window, html, theme, (doc, targets, source) => prepare(name, doc, targets, source));
      if (rows.length) hits++;
      const selectors = [...(required[name] ?? [])];
      if (family.has(name)) selectors.push('button.act[aria-pressed="true"]');
      for (const item of selectors) {
        const [selector, expected] = Array.isArray(item) ? item : [item, 1];
        if (rows.filter(row => row.selector === selector && row.ratio).length < expected) {
          unexpected.push(file + ' ' + selector + ' 未测得全部配色');
        }
      }
      for (const row of rows) {
        if (row.graphic) {
          graphic++;
        } else if (row.reason) {
          unknown.push(file + ' ' + format(row));
          if (!expectedUnknown(name, theme, row)) unexpected.push(file + ' ' + format(row));
        } else {
          measured++;
          if (row.ratio < 4.5) failures.push(file + ' ' + format(row));
        }
      }
    }
    t.diagnostic(theme + ' 扫描 ' + entries.size + ' 个演示，含选中态 ' + hits + ' 个，文字配色 ' + measured +
      ' 项，低于 4.5 ' + failures.length + ' 项，无可测文字 ' + graphic + ' 项，未解析 ' + unknown.length + ' 项');
    for (const detail of unknown) t.diagnostic(theme + ' 未解析 ' + detail);
    assert.equal(failures.length + unexpected.length, 0, [...failures, ...unexpected].join('\n'));
  });
}

test('液态球的两种菜单打开时聚焦选中项，十二套主题下说明文字也应可读', t => {
  const html = read('demos/components/liquid-orb/index.html');
  const themes = [...html.matchAll(/body\[data-theme=(\w+)\]\{color-scheme:(light|dark);[^}]*--tint:(#[\da-f]+);/g)];
  assert.equal(themes.length, 12);
  for (const mode of ['light', 'dark']) {
    const window = createWindow(mode);
    t.after(() => window.happyDOM.close());
    for (const [, preset, scheme, tint] of themes) {
      if (scheme !== mode) continue;
      for (const id of ['quality-menu', 'dialog-size-menu']) {
        const rows = auditDemo(window, html, mode, (doc, targets, source) => {
          prepare('liquid-orb', doc, targets, source);
          doc.body.dataset.theme = preset;
          const option = doc.querySelector('#' + id + ' [aria-selected="true"]');
          option.focus();
          assert.ok(option.matches(':focus-visible'));
        });
        const note = rows.find(row => row.selector === '.size-menu [aria-selected="true"] span.size-note' && row.bg === tint);
        assert.ok(note?.ratio >= 4.5, [preset, id, note && format(note)].join(' '));
        for (const row of rows) {
          if (!row.graphic) assert.ok(row.ratio >= 4.5, preset + ' ' + format(row));
        }
      }
    }
  }
});

test('取最低对比度的渐变色标与玻璃边界，无法识别的叠图继续报未解析', t => {
  const window = createWindow('light');
  t.after(() => window.happyDOM.close());
  const rows = auditDemo(window, `
    <style>
      body{color:#fff;background:#222}
      .book.selected{background:linear-gradient(90deg,#222,#999 38%,#111)}
      .crossing.selected{color:#757575;background:linear-gradient(90deg,#000,#fff)}
      .glass.selected{background:rgba(0,0,0,.4)}
      .unknown.selected{background:linear-gradient(180deg,#222,#111),url(photo.png)}
    </style>
    <div class="book">书名</div><div class="material"><div class="glass">副标题</div></div>
    <div class="unknown">图片</div><div class="crossing">灰字</div>
  `, 'light', doc => {
    for (const node of doc.querySelectorAll('.book,.unknown,.crossing')) node.dataset.auditSample = 'gradient';
    doc.querySelector('.material').dataset.auditSample = 'bounds';
  });
  for (const selector of ['.book.selected', '.glass.selected']) {
    assert.ok(rows.some(r => r.selector === selector && r.bg === '#999999' && r.ratio < 4.5), selector);
  }
  assert.ok(rows.some(r => r.selector === '.unknown.selected' && r.reason));
  assert.ok(rows.some(r => r.selector === '.crossing.selected' && r.reason));
});

test('绘图底层覆盖真实字区，节点说明避开圆环，窄屏长标签有同色衬底', () => {
  const packet = read('demos/curated/packet-journey-lab/index.html');
  const radius = Number(packet.match(/class="node-ring" r="(\d+)"/)[1]);
  const stroke = Number(packet.match(/\.node\.is-current \.node-ring\{[^}]*stroke-width:([\d.]+)/)[1]);
  const labels = [...packet.matchAll(/<text class="node-(name|role)" y="\$\{station.y<230\?(-\d+):(\d+)\}"/g)];
  assert.equal(labels.length, 2);
  for (const [, label, above, below] of labels) {
    const font = Number(packet.match(new RegExp('\\.node-' + label + '\\{[^}]*font-size:([\\d.]+)px'))[1]);
    // 基线以上预留一整字高，以下预留半字高。两排文字均应落在 .stage 上。
    assert.ok(-Number(above) - font / 2 > radius + stroke / 2, label);
    assert.ok(Number(below) - font > radius + stroke / 2, label);
  }
  const gooey = read('demos/curated/gooey-nav-lab/index.html');
  const pill = gooey.match(/ctx\.fillStyle = '(#[\da-f]+)'/)[1];
  assert.match(gooey, /\.stage-area\{[^}]*container-type:inline-size/);
  assert.match(gooey, /@container [^{]+\{\s*\.nav-item\{[^}]*white-space:normal/);
  assert.equal(gooey.match(/\.nav-item\[aria-current="true"\]::before\{[^}]*background:(#[\da-f]+)/)[1], pill);
});

test('真实上下文、变量覆盖、继承、同组不同选项与选中态子文字均参与检查', t => {
  const html = `
    <style>
      :root { --ink: #123; --panel: #fff }
      .group { background: var(--panel); color: var(--ink) }
      .group > button[aria-pressed = true], .tab[aria-selected='true'] {
        border: 0; color: inherit; background-color: transparent
      }
      .group > button[aria-pressed=true] small { color: #aaa }
      .group > .other[aria-pressed=true] { background: #000; color: white }
      @media(prefers-color-scheme:dark){ .group { --ink: #fff; --panel: #222 } }
      button:not([aria-pressed=true]) {color: #ddd}
    </style>
    <section class="group">
      <button aria-pressed="false">选项<small>说明</small></button>
      <button aria-pressed="true" class="other">深底</button>
      <span class="tab" aria-selected="false">标签</span>
    </section>
  `;
  for (const theme of ['light', 'dark']) {
    const window = createWindow(theme);
    t.after(() => window.happyDOM.close());
    const rows = auditDemo(window, html, theme);
    const dark = theme === 'dark';
    for (const selector of ['.group > button[aria-pressed="true"]', '.tab[aria-selected="true"]']) {
      assert.ok(rows.some(r => r.selector === selector && r.fg === (dark ? '#ffffff' : '#112233') && r.bg === (dark ? '#222222' : '#ffffff')), selector);
    }
    assert.ok(rows.some(r => r.fg === '#ffffff' && r.bg === '#000000'));
    assert.equal(rows.find(r => r.selector.endsWith(' small')).ratio < 4.5, !dark);
    assert.ok(!rows.some(r => r.fg === '#dddddd'));
  }
});

test('类名、数据属性、透明合成及选中属性不依赖模板，脚本不执行', t => {
  const window = createWindow('dark');
  t.after(() => window.happyDOM.close());
  const rows = auditDemo(window, `
    <style>
      body { background: #fff; color: black }
      .row.selected { color: rgb(255 255 255 / 50%); background: #000 }
      .choice[data-selected=true] { background: rgba(0,0,0,.5) }
      .current[aria-current=page] { color: light-dark(#abc, #def); background: #222 }
      .key[aria-checked=true] span { opacity: .5 }
      .decorative.on { background: linear-gradient(red,blue) }
      .choice input:checked + i {background:#000;color:#888}
      .choice:has(input:checked) b {color:#eee}
    </style>
    <div class="row">行</div><div class="choice">数据</div>
    <a class="current" aria-current="page">页面</a><div class="key"><span>开</span></div>
    <button id="toggle" aria-pressed="false">状态</button>
    <div class="decorative"><svg></svg></div>
    <label class="choice"><input type="radio"><i>名称</i><b>附注</b></label>
    <script>document.body.innerHTML = '<style>.missing.selected { color:red }</style>'</script>
  `, 'dark');
  assert.ok(rows.some(r => r.selector === '.row.selected' && r.fg === '#808080' && r.bg === '#000000'));
  assert.ok(rows.some(r => r.selector === '.choice[data-selected="true"]' && r.bg === '#808080'));
  assert.ok(rows.some(r => r.fg === '#ddeeff' && r.bg === '#222222'));
  assert.ok(rows.some(r => r.selector.endsWith(' span') && r.fg === '#808080'));
  assert.ok(rows.some(r => r.selector === '#toggle[aria-pressed="true"]' && r.ratio === 21));
  assert.ok(rows.some(r => r.selector === '.decorative.on' && r.graphic));
  assert.ok(rows.some(r => r.selector === '.choice input:checked + i' && r.fg === '#888888' && r.bg === '#000000'));
  assert.ok(rows.some(r => r.selector === '.choice:has(input:checked) b' && r.fg === '#eeeeee'));
  assert.ok(!rows.some(r => r.selector.includes('missing')));
});

test('无法可靠解析时给出原因，不使用虚构的前景或白底', t => {
  const window = createWindow('light');
  t.after(() => window.happyDOM.close());
  const rows = auditDemo(window, `
    <style>
      body {color:#222}
      .image.active {background:linear-gradient(white,black)}
      .plain.selected {background:transparent}
      .bad[aria-pressed=true] {background:#fff;color:var(--absent)}
      [data-pressed=true] {color:#444}
      .gone[data-checked=true] {background:#fff}
    </style>
    <div class="image">背景</div><div class="plain">透明</div><button class="bad">未知</button>
  `, 'light');
  assert.equal(rows.length, 5);
  assert.ok(rows.every(row => row.reason && row.ratio === undefined));
  for (const reason of ['渐变', '透明背景', '文字颜色', '未命中']) assert.ok(rows.some(row => row.reason.includes(reason)), reason);
});

test('手动深色覆盖只统计一次，活动项的次级文字不能回退到浅色', t => {
  const window = createWindow('dark');
  t.after(() => window.happyDOM.close());
  const rows = auditDemo(window, `
    <style>
      .item[aria-selected=true]{background:white;color:black}
      body[data-theme="dark"] .item[aria-selected=true]{background:#222;color:white}
      body[data-theme="dark"] .item[aria-selected=true] small{color:#666}
    </style>
    <body data-theme="light"><button class="item" aria-selected="false">命令<small>说明</small></button></body>
  `, 'dark');
  assert.equal(rows.length, 2);
  assert.equal(rows.find(r => r.selector.endsWith(' small')).fg, '#666666');
  assert.ok(rows.some(r => r.bg === '#222222' && r.ratio < 4.5));
});
