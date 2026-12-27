import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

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
const family = new Set([...audited, ...variants.map(name => name + '-lab')]);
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
  assert.equal(family.size, 59);
  for (const name of [...family, ...Object.keys(required)]) assert.ok(entries.has('demos/curated/' + name + '/index.html'), name);
});

// 这些位置与旧模板不同。即使以后删除规则或改动 DOM，也不能退化成无文字的通过项。
const required = {
  'audio-waveform-lab': ['.btn[aria-pressed="true"]'],
  'collab-cursor-lab': ['.toolbar button[aria-pressed="true"]'],
  'desktop-shell-lab': ['.command-item[aria-selected="true"] small'],
  'inertia-throw-lab': ['.puck.is-selected small'],
  'multi-cursor-lab': ['.line.current span.no'],
  'password-input-lab': ['button.act[aria-pressed="true"]'],
  'prescription-refill-lab': ['.card[aria-pressed="true"] span', '.med.on span'],
  'rich-text-toolbar-lab': ['.tbtn[aria-pressed="true"] span.kbd'],
  'tooltip-lab': ['button.act[aria-pressed="true"]'],
  'translation-lab': ['.option[aria-pressed="true"] span'],
  'video-timeline-lab': ['.transport button[aria-pressed="true"]', '.clip.selected small'],
  'whiteboard-freehand-lab': ['.toolbar button[aria-pressed="true"]', '.controls button[aria-pressed="true"]'],
  'xiangqi-lab': ['.puzzle[aria-pressed="true"] span', '.puzzle[aria-pressed="true"] span.tag']
};

// 只允许已人工核对过的复杂底层/动态效果和两条无法命中的规则进入未解析报告。
// 新出现的未知对象单独报错，不能因无法计算而静默缩小覆盖范围。
const unresolved = {
  'activity-rings-lab': ['.col[aria-pressed="true"]'],
  'collab-cursor-lab': ['.peer.acts button[aria-pressed="true"]'],
  'gooey-nav-lab': ['.nav-item[aria-current="true"]'],
  'lens-lab': ['.lens-view.on'],
  'packet-journey-lab': ['.node.is-current'],
  'podcast-queue-lab': ['.chapters button[aria-current="true"]'],
  'sticky-card-stack-lab': ['article.stack-card[aria-current="true"]'],
  'sticky-scrollytelling-lab': ['.scene.is-active'],
  'translation-lab': ['.stages li.now.dot'],
  'word-reveal-lab': ['.article p.cur', '.w.cur'],
  'xiangqi-lab': ['.cell.selected'],
  bookshelf: ['.book[aria-pressed="true"]', '.book.lean[aria-pressed="true"]'],
  'endfield-nav-tab': ['.tab-wrap.is-active'],
  'glass-panel': ['.sample.is-selected', 'button.pick[aria-pressed="true"]'],
  'theme-studio-page': ['.chip input:checked + i', '.preset input:checked + i', '.seg button[aria-checked="true"]', 'button.tab[aria-selected="true"]'],
  'liquid-orb': ['.chips button', '.switch-row', '.switch-row.invert', '.palettes button', '.sw', '.size-menu', '#mic-toggle',
    'body[data-slider="glass"] .switch-row', 'body[data-slider="glass"] .sw']
};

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
      const selectors = family.has(name) ? ['button.act[aria-pressed="true"]'] : required[name] ?? [];
      for (const selector of selectors) {
        const expected = selector === '.puck.is-selected small' ? 3 : selector === '.clip.selected small' ? 4 : 1;
        if (rows.filter(row => row.selector === selector && row.ratio).length < expected) {
          unexpected.push(file + ' ' + selector + ' 未测得全部配色');
        }
      }
      for (const row of rows) {
        if (row.graphic) {
          graphic++;
        } else if (row.reason) {
          unknown.push(file + ' ' + format(row));
          if (!unresolved[name]?.some(prefix => row.selector.startsWith(prefix))) unexpected.push(file + ' ' + format(row));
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
