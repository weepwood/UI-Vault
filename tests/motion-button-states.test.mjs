import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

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

function openDemo(t, name, {theme = 'light', touch = false, reduced = false, run = dynamic.has(name), width = touch ? 320 : 1280} = {}) {
  const window = new Window({width, settings: {
    navigator: {maxTouchPoints: touch ? 1 : 0},
    device: {prefersColorScheme: theme, prefersReducedMotion: reduced ? 'reduce' : 'no-preference'}
  }});
  t.after(() => window.happyDOM.close());
  const section = panelControls[name] ? 'curated' : 'components';
  const html = readFileSync(new URL('../demos/' + section + '/' + name + '/index.html', import.meta.url), 'utf8');
  const {document} = window;
  // Happy DOM 没有指针状态，也不能计算 light-dark()。只替换这两项，保留层叠、媒体查询和禁用判断。
  const markup = html.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, css => css
    .replaceAll('@media(', '@media (').replaceAll(':hover', '[data-hover]').replaceAll(':active', '[data-active]')
    .replace(/light-dark\((#[\da-f]+),(#[\da-f]+)\)/gi, theme === 'dark' ? '$2' : '$1'));
  document.write(markup);
  document.close();
  if (run) window.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  else if (allControls[name]) prepare(name, document, new Map(), html);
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
        } else if (name === 'expandable-search') {
          assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44, label);
          assert.equal(css.transform, 'translateY(1px) scale(1)', label);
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

// 第 31 批。逐个锁定操作键和原位反馈控件，避免只测到静态按钮而漏掉动态列表。
const motionControls = {
  'animated-alert-banner': ['.btn', '.banner .x'],
  'animated-color-selector': ['.trigger,.fmt', '.swatch'],
  'animated-hero-section': ['.cta,.ghost,.replay'],
  'animated-tooltip-people': ['', '.person'],
  'avatar-group-motion': ['.avatar,.more'],
  'bento-grid-layout': ['#focusBtn,#cleanBtn'],
  'bounce-sidebar': ['', '.item[aria-pressed],.toggle'],
  'bouncy-accordion': ['', '.head'],
  'calendar-heatmap': ['#enlarge', 'button.cell'],
  'calendar-picker': ['.navbtn', '.day'],
  'combobox-search': ['.empty button', '.chev,.opt'],
  'cylinder-carousel': ['.switch button,.arrow', '.dot'],
  'data-table-sortable': ['.pgbtn', '.sortbtn,.row-pick'],
  'date-range-picker': ['.navbtn,.preset', '.day'],
  'file-tree': ['', '.row'],
  'glare-hover': ['', '.glare-card'],
  'image-viewer-lightbox': ['.lbbtn', '.navbtn,.thumb'],
  'loaders-collection': ['.btn,.copy'],
  'magnetic-button': ['', '.magnet'],
  'mega-footer-section': ['.sub button,.top-btn'],
  'morphing-modal': ['.actions button', '.trigger'],
  'multi-select-tags': ['', '.opt,.chip button'],
  'preview-rail': ['.nav', '.thumb'],
  'pricing-page-section': ['.cta,.buy,.buy.solid', '.switch,.qa button'],
  'pricing-toggle': ['', '.seg button'],
  'shader-background': ['#playBtn,#palGroup button'],
  'shared-layout-background': ['', '.seg button,.menu button'],
  'text-highlighter': ['.btn'],
  'theme-toggle-motion': ['#system', '.switch'],
  'wave-reveal': ['.btn', '.seg button']
};

// 第 32 批。第一组选择器是操作键，第二组保持脚本定位或浮层锚点。
const toolbarControls = {
  'adjustable-property-inspector': ['.tabs button,.reset,.top-actions button'],
  'advanced-setting-disclosure': ['#confirm'],
  'anchored-overlays': ['.popover footer button', '#open,#tip'],
  'canvas-alignment-workbench': ['button'],
  'contextual-floating-toolbar': ['.board-head button,.toolbar button', '.tile'],
  'directional-material-swatch': ['button'],
  'dither-background': ['button'],
  'draft-save-conflict': ['button'],
  'draggable-event-timeline': ['.controls button', 'button.card'],
  'editor-selection-motion': ['button:not(.object)', 'button.object'],
  'editorial-composition-study': ['button'],
  'file-selection-queue': ['#demo,#queue button[data-id]'],
  'flow-allocation': ['button:not(.node)', 'button.node'],
  'form-controls': ['button'],
  'heatwave-background': ['button'],
  'hierarchy-resource-tree': ['button'],
  'job-recovery-panel': ['button'],
  'linked-activity-timeline': ['button'],
  'luminous-flow-field': ['button'],
  'magnetic-view-switcher': ['', '.magnet'],
  'marquee-loop': ['button'],
  'meteors-background': ['button'],
  'refractive-glass-panel': ['button'],
  'shared-element-motion': ['#reset', '.card-toggle'],
  'spring-detent-slider': ['button'],
  'tilt-card': ['button'],
  'timeline-range-selector': ['button'],
  'transfer-picker': ['.tools button,#available .action,#chosen .action'],
  'visual-comparison-slider': ['button'],
  'zone-planner': ['.cities button,.date button,#best,#copy']
};
// 第 33 批。第二组包括表格、地图、浮层锚点和工具栏内不应随按压移动的控件。
const panelControls = {
  'angle-slider-lab': ['.btn,#snapChips .chip,#directionChips .chip'],
  'cascade-tree-lab': ['.btn', 'button.chev,.chip button'],
  'clipboard-lab': ['.toggle,.chip,.copy-btn'],
  'collab-cursor-lab': ['.toolbar button,[data-follow],[data-toggle]'],
  'combobox-lab': ['', '#comboClear,#comboToggle'],
  'coupon-promo-lab': ['#best-btn,#undo-best,.notice button', '.qty button'],
  'faceted-filter-lab': ['.btn,.tagbtn', '.clear-one,.seg button,.chip button'],
  'flow-graph-lab': ['.btn', '.port.in,.port.out'],
  'hover-card-lab': ['.toggle,#openDelayChips .chip,#closeDelayChips .chip', '.mention'],
  'import-mapping-lab': ['.btn,#toggle-failed'],
  'kanban-drag-lab': ['.btn,.move-trigger,#move-confirm,#move-cancel'],
  'map-cluster-lab': ['.btn', '.marker,.cluster,.store-item'],
  'mention-completion-lab': ['.btn', 'button.opt'],
  'message-motion-lab': ['.small-btn,.composer button,.test-actions button', '.chat-nav button,.message-actions button,.reply-block button'],
  'multi-cursor-lab': ['button'],
  'online-meeting-lab': ['.tgl,.primary,.ghost,.chat button,.ctl,#pageNext,#ctlMic,#ctlCam,#ctlShare,#ctlHand,#ctlChat,#ctlLeave'],
  'permission-matrix-lab': ['.btn', '.group-toggle'],
  'pivot-table-lab': ['#resetBtn', '.chip [data-field],.chip .x'],
  'popover-lab': ['.panel-action,.seg button,.preset-row button', '#popoverTrigger'],
  'price-range-lab': ['#clearBtn,#presets button', '.thumb'],
  'prize-wheel-lab': ['#addBtn,#resetBtn', '.hub'],
  'radio-group-lab': ['.btn,.chip', 'button.option'],
  'scroll-area-lab': ['.tool-btn,.toggle,#modeChips .chip,#lengthChips .chip'],
  'select-lab': ['', '#selectTrigger,#selectClear'],
  'spreadsheet-formula-lab': ['.controls button,.errlist button', 'button.cell,.chip button'],
  'spring-cursor-lab': ['.actions button', '.target'],
  'sticky-scrollytelling-lab': ['.nav-buttons button', '.dots button'],
  'video-timeline-lab': ['.transport button,.rail button'],
  'week-schedule-lab': ['.btn', 'button.event,button.event.conflict'],
  'whiteboard-freehand-lab': ['button:not(.swatch)', '.swatch']
};
const wideFocus = ['dither-background', 'heatwave-background', 'meteors-background', 'flow-allocation', 'transfer-picker', 'zone-planner',
  'clipboard-lab', 'combobox-lab', 'flow-graph-lab', 'hover-card-lab', 'popover-lab', 'prize-wheel-lab', 'scroll-area-lab', 'select-lab'];
const controlFamilies = [[31, motionControls], [32, toolbarControls], [33, panelControls]];
const allControls = {...motionControls, ...toolbarControls, ...panelControls};

function focusWidth(name, button) {
  if (name === 'map-cluster-lab') return button.matches('.store-item') ? '2px' : '3px';
  if (name === 'radio-group-lab' && button.matches('.option')) return '3px';
  return wideFocus.includes(name) ? '3px' : '2px';
}

function motionDemo(t, name, options) {
  const demo = openDemo(t, name, options);
  const {get, buttons} = demo;
  const [actions, fixed] = allControls[name];
  const selectors = [actions, fixed].filter(Boolean).join(',');
  for (const selector of selectors.split(',')) {
    assert.ok(get(selector), name + ' ' + selector);
  }
  if (name === 'anchored-overlays') get('#popover').hidden = false;
  if (name === 'contextual-floating-toolbar') get('#toolbar').hidden = false;
  if (name === 'draggable-event-timeline') get('button.card').style.transform = 'scale(.87)';
  if (name === 'flow-allocation') get('button.node').style.setProperty('--shift', '-50%');
  if (name === 'magnetic-view-switcher') {
    for (const button of buttons) button.style.setProperty('--x', '3px');
  }
  if (name === 'animated-color-selector') {
    get('#palwrap').classList.add('open');
    get('#palwrap').inert = false;
    get('#palwrap').removeAttribute('aria-hidden');
  }
  if (name === 'image-viewer-lightbox') get('#lb').classList.add('open');
  if (name === 'combobox-search') get('#field').classList.add('open');
  if (name === 'magnetic-button') get('#magnet').style.transform = 'translate(12px, 6px)';
  if (name === 'preview-rail') assert.equal(get('#rail').children.length, 6);
  if (name === 'kanban-drag-lab') get('#move-dialog').open = true;
  if (name === 'coupon-promo-lab') get('#notice').classList.add('show');
  if (name === 'map-cluster-lab') get('#markerLayer').style.setProperty('--inv', '.6');
  if (name === 'select-lab') get('#selectTrigger').setAttribute('aria-expanded', 'true');
  if (name === 'whiteboard-freehand-lab') assert.equal(get('#swatches').children.length, 6);
  if (name === 'radio-group-lab') get('#submitBtn').setAttribute('aria-disabled', 'false');
  for (const button of buttons) {
    if (panelControls[name]) {
      button.closest('[hidden]')?.removeAttribute('hidden');
      button.closest('.hidden')?.classList.remove('hidden');
    }
    button.disabled = false;
    assert.ok(button.matches(selectors), name + ' ' + button.className);
  }
  function expose(button) {
    if (name !== 'morphing-modal') return;
    const open = button.matches('.actions button');
    get('#morph').classList.toggle('open', open);
    get('#form').inert = !open;
    get('#form').setAttribute('aria-hidden', String(!open));
    get('#trigger').inert = open;
  }
  return {...demo, expose, moves: button => Boolean(actions && button.matches(actions))};
}

function feedback(css) {
  const {backgroundColor, borderColor, boxShadow, filter, color, opacity} = css;
  return {backgroundColor, borderColor, boxShadow, filter, color, opacity};
}

for (const [batch, controls] of controlFamilies) for (const theme of ['light', 'dark']) {
  test('第 ' + batch + ' 批动效按钮悬停、按压、松开和禁用均保留选中及定位 · ' + theme, t => {
    assert.equal(Object.keys(controls).length, 30);
    for (const name of Object.keys(controls)) {
      const {buttons, expose, style, moves} = motionDemo(t, name, {theme});
      for (const button of buttons) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        expose(button);
        const css = style(button);
        const surface = name === 'magnetic-view-switcher' ? style(button.querySelector('.face')) : css;
        const geometry = () => [css.transform, surface.transform, css.width, css.height, css.flexBasis, css.position];
        for (const pressed of button.hasAttribute('aria-pressed') ? ['false', 'true'] : [null]) {
          if (pressed !== null) button.setAttribute('aria-pressed', pressed);
          if (name === 'week-schedule-lab' || name === 'map-cluster-lab') {
            if (pressed !== null) button.classList.toggle('selected', pressed === 'true');
          }
          button.focus();
          assert.equal(css.outlineWidth, focusWidth(name, button), label);
          assert.equal(css.outlineStyle, 'solid', label);
          const rest = feedback(surface), position = geometry();
          const locked = button.getAttribute('aria-disabled') === 'true';
          const check = () => {
            if (!moves(button)) assert.deepEqual(geometry(), position, label);
            if (button.matches('.swatch') && name === 'whiteboard-freehand-lab') {
              assert.equal(surface.backgroundColor, rest.backgroundColor, label);
              if (pressed === 'true') assert.ok(surface.boxShadow.endsWith(rest.boxShadow), label);
            }
            if (locked) assert.deepEqual(feedback(surface), rest, label);
            else if (button.textContent.trim() && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(surface.backgroundColor)) {
              assert.ok(contrastRatio(hex(surface.color), hex(surface.backgroundColor)) >= 4.5, label + ' ' + surface.color + ' / ' + surface.backgroundColor);
            }
          };
          button.dataset.hover = '';
          check();
          const hover = feedback(surface);
          if (!locked) assert.notDeepEqual(hover, rest, label);
          if (moves(button)) {
            if (!button.matches('.avatar')) assert.notEqual(hover.backgroundColor, rest.backgroundColor, label);
            assert.match(css.transition, /transform 160ms/, label);
            assert.equal(css.transform, button.matches('.avatar') ? 'translateY(-6px) scale(1.08)' : 'translateY(-1px)', label);
          }
          button.dataset.active = '';
          check();
          if (!locked) assert.notDeepEqual(feedback(surface), hover, label);
          if (moves(button)) {
            if (!button.matches('.avatar')) assert.notEqual(css.backgroundColor, hover.backgroundColor, label);
            assert.equal(css.transform, 'translateY(1px) scale(.97)', label);
            assert.equal(css.transitionDuration, '120ms', label);
            assert.match(css.boxShadow, /inset/, label);
          }
          delete button.dataset.active;
          assert.deepEqual(feedback(surface), hover, label);
          delete button.dataset.hover;
          assert.deepEqual(feedback(surface), rest, label);
          assert.deepEqual(geometry(), position, label);
          button.blur();
          button.disabled = true;
          const disabled = feedback(surface), disabledPosition = geometry();
          button.dataset.hover = '';
          button.dataset.active = '';
          assert.deepEqual(feedback(surface), disabled, label);
          assert.deepEqual(geometry(), disabledPosition, label);
          assert.equal(css.cursor, 'not-allowed', label);
          assert.equal(css.transition, 'opacity 220ms', label);
          // 日历禁用日期已有专门的文字色和删除线，不再叠加透明度。
          if (!button.matches('.day')) assert.ok(Number(css.opacity) > 0 && Number(css.opacity) < 1, label);
          delete button.dataset.hover;
          delete button.dataset.active;
          button.disabled = false;
        }
      }
    }
  });
}

for (const [batch, controls] of controlFamilies) for (const reduced of [false, true]) {
  test('第 ' + batch + ' 批触控无悬停残留，操作键至少 44px 且按下不缩小 · ' + (reduced ? '减少动效' : '正常动效'), t => {
    for (const name of Object.keys(controls)) {
      const {buttons, expose, style, moves} = motionDemo(t, name, {touch: true, reduced});
      for (const button of buttons) {
        const label = name + ' ' + (button.id || button.className || button.textContent);
        expose(button);
        const css = style(button);
        const surface = name === 'magnetic-view-switcher' ? style(button.querySelector('.face')) : css;
        const rest = feedback(surface), transform = css.transform;
        button.dataset.hover = '';
        assert.deepEqual(feedback(surface), rest, label);
        assert.equal(css.transform, transform, label);
        button.dataset.active = '';
        if (button.getAttribute('aria-disabled') === 'true') assert.deepEqual(feedback(surface), rest, label);
        else assert.notDeepEqual(feedback(surface), rest, label);
        if (moves(button)) {
          assert.ok(parseFloat(css.minHeight) >= 44 && parseFloat(css.minWidth) >= 44, label);
          assert.equal(css.transform, reduced ? 'none' : 'translateY(1px) scale(1)', label);
        } else assert.equal(css.transform, transform, label);
        if (reduced) assert.equal(css.transition, 'none', label);
      }
    }
  });
}

test('第 31 批日历脚本选中后，今天、区间、端点和预设在两种主题下仍可读', t => {
  for (const theme of ['light', 'dark']) {
    for (const name of ['calendar-picker', 'date-range-picker']) {
      const {get, style} = openDemo(t, name, {theme, run: true, reduced: true, width: 768});
      const range = name === 'date-range-picker';
      get(range ? '[data-preset="next7"]' : '.day.today').click();
      const selectors = range ? ['.preset.on', '.day.today.endpoint', '.day.inrange', '.day.endpoint:not(.today)'] : ['.day.today.selected'];
      for (const selector of selectors) {
        const button = get(selector);
        assert.ok(button, selector);
        const css = style(button);
        const rest = css.backgroundColor;
        button.dataset.hover = '';
        const hover = css.backgroundColor;
        button.dataset.active = '';
        const down = css.backgroundColor;
        assert.equal(new Set([rest, hover, down]).size, 3, selector);
        for (const fill of [rest, hover, down]) {
          assert.ok(contrastRatio(hex(css.color), hex(fill)) >= 4.5, selector + ' ' + fill);
        }
        assert.equal(css.transition, 'none', selector);
        assert.equal(css.transform || 'none', 'none', selector);
        if (button.matches('.today')) assert.match(css.boxShadow, /1.5px/, selector);
      }
    }
  }
});

test('第 31 批箭头键切换分段、菜单和缩略图，按压不影响指示层定位与键盘焦点', t => {
  for (const [name, selector, key] of [
    ['shared-layout-background', '.seg', 'ArrowRight'],
    ['shared-layout-background', '.menu', 'ArrowDown'],
    ['preview-rail', '.rail', 'ArrowRight']
  ]) {
    const {window, get, style} = openDemo(t, name, {run: true, width: 768});
    const current = get(selector + ' button[aria-pressed="true"]');
    const next = current.nextElementSibling;
    current.focus();
    next.dataset.active = '';
    current.dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles: true}));
    assert.equal(current.getAttribute('aria-pressed'), 'false', selector);
    assert.equal(next.getAttribute('aria-pressed'), 'true', selector);
    assert.ok(window.document.activeElement === next, selector);
    assert.match(style(next).boxShadow, /inset/, selector);
    assert.equal(style(next).transform || 'none', 'none', selector);
    const width = style(next).flexBasis;
    delete next.dataset.active;
    assert.equal(style(next).flexBasis, width, selector);
    assert.equal(style(next).outlineStyle, 'solid', selector);
  }
});

test('第 32 批保留键盘焦点的 aria-disabled 按钮不响应指针，解除锁定后恢复', t => {
  for (const [name, selector] of [
    ['canvas-alignment-workbench', '#out'], ['draft-save-conflict', '#save'],
    ['job-recovery-panel', '#run'], ['luminous-flow-field', '#play']
  ]) {
    const {get, style, window} = motionDemo(t, name);
    const button = get(selector);
    button.focus();
    button.setAttribute('aria-disabled', 'true');
    const css = style(button), locked = feedback(css);
    button.dataset.hover = '';
    button.dataset.active = '';
    assert.deepEqual(feedback(css), locked, name);
    assert.equal(css.transform || 'none', 'none', name);
    assert.equal(css.cursor, 'not-allowed', name);
    assert.equal(css.outlineStyle, 'solid', name);
    assert.ok(window.document.activeElement === button, name);
    button.setAttribute('aria-disabled', 'false');
    assert.equal(css.transform, 'translateY(1px) scale(.97)', name);
  }
});

test('第 33 批复制中、缩放边界、抽取中及不可用选项保持焦点，解除锁定后恢复反馈', t => {
  for (const [name, selector, cursor] of [
    ['clipboard-lab', '.copy-btn', 'wait'], ['map-cluster-lab', '#zoomOut', 'default'],
    ['prize-wheel-lab', '#spinBtn', 'default'], ['radio-group-lab', '#submitBtn', 'not-allowed'],
    ['radio-group-lab', '.option', 'not-allowed']
  ]) {
    const {get, style, window} = openDemo(t, name);
    const button = get(selector);
    if (name === 'clipboard-lab') button.closest('.copy-row').dataset.state = 'pending';
    button.setAttribute('aria-disabled', 'true');
    button.focus();
    const css = style(button), locked = feedback(css), position = css.transform;
    button.dataset.hover = '';
    assert.deepEqual(feedback(css), locked, name);
    button.dataset.active = '';
    assert.deepEqual(feedback(css), locked, name);
    assert.equal(css.transform, position, name);
    assert.equal(css.cursor, cursor, name);
    assert.equal(css.outlineStyle, 'solid', name);
    assert.ok(window.document.activeElement === button, name);
    button.setAttribute('aria-disabled', 'false');
    if (name === 'clipboard-lab') button.closest('.copy-row').dataset.state = 'idle';
    const down = feedback(css);
    delete button.dataset.active;
    assert.notDeepEqual(feedback(css), down, name);
  }
});

test('第 33 批手动减少动效时保留按钮反馈，关闭位移和过渡', t => {
  for (const name of ['combobox-lab', 'message-motion-lab', 'popover-lab', 'scroll-area-lab', 'select-lab',
    'spring-cursor-lab', 'sticky-scrollytelling-lab']) {
    const {window, get, buttons, style, moves} = motionDemo(t, name, {width: 768});
    const {body, documentElement} = window.document;
    if (name === 'message-motion-lab') documentElement.dataset.reduceMotion = 'true';
    else if (name === 'scroll-area-lab') body.dataset.reducedMotion = 'true';
    else if (name === 'spring-cursor-lab') get('#reduce').checked = true;
    else if (name === 'sticky-scrollytelling-lab') documentElement.classList.add('reduce-motion');
    else body.classList.add('reduce-motion');
    for (const button of buttons) {
      const label = name + ' ' + (button.id || button.className);
      const css = style(button), rest = feedback(css), position = css.transform;
      button.dataset.hover = '';
      const hover = feedback(css);
      assert.notDeepEqual(hover, rest, label);
      assert.equal(css.transform, moves(button) ? 'none' : position, label);
      button.dataset.active = '';
      assert.notDeepEqual(feedback(css), hover, label);
      assert.equal(css.transition, 'none', label);
      assert.equal(css.transform, moves(button) ? 'none' : position, label);
    }
  }
});
