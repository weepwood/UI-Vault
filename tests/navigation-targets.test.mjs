import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

function open(t, id, setup) {
  const dir = id.endsWith('-lab') ? 'curated' : 'components';
  const html = readFileSync(new URL(`../demos/${dir}/${id}/index.html`, import.meta.url), 'utf8');
  const [script, code] = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 1280, height: 900});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script, ''));
  document.close();
  const get = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  setup?.(window, get);
  window.eval(code);
  const key = (key, options = {}) => document.activeElement.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options}));
  function targets(selector) {
    assert.ok(get(selector), selector);
    for (const el of all(selector)) {
      const css = window.getComputedStyle(el);
      for (const axis of ['Width', 'Height']) {
        const size = Math.max(parseFloat(css['min' + axis]) || 0, parseFloat(css[axis.toLowerCase()]) || 0);
        assert.ok(size >= 44, [selector, axis, size].join(' '));
      }
    }
  }
  return {window, document, get, all, key, targets};
}

test('动效面包屑的分段与省略按钮可触达，菜单循环、退出和截断后焦点正确', t => {
  const {document, get, all, key, targets} = open(t, 'animated-breadcrumb', (_, get) => {
    // 只代替无布局引擎的尺寸读数，实际折叠与焦点走页面代码。
    Object.defineProperties(get('#crumbs'), {
      clientWidth: {value: 250},
      scrollWidth: {get() { return this.querySelectorAll('.crumb').length * 80; }}
    });
  });
  targets('.seg button');
  targets('button.cfold');
  targets('#reset');
  const fold = get('.cfold');
  fold.focus();
  key('ArrowUp');
  const links = all('.cmenu a');
  assert.equal(links.length, 5);
  assert.equal(document.activeElement, links.at(-1));
  key('ArrowDown');
  assert.equal(document.activeElement, links[0]);
  key('End');
  assert.equal(document.activeElement, links.at(-1));
  key('Escape');
  assert.equal(document.activeElement, fold);
  assert.equal(fold.getAttribute('aria-expanded'), 'false');
  key('Enter');
  key('ArrowDown');
  key(' ');
  assert.equal(get('.cmenu'), null);
  assert.equal(document.activeElement, get('[aria-current=page]'));
  assert.equal(get('#fullpath').textContent, '首页 / 项目 / 栖迟笔记');
  get('#reset').click();
  assert.ok(get('.cfold'));
  get('[data-scene=short]').click();
  assert.equal(get('.cfold'), null);
});

test('侧栏开合中断保留可操作图标、名称和当前页，开关不伸出收起栏', t => {
  const {window, get, all, targets} = open(t, 'bounce-sidebar');
  const toggle = get('#toggle');
  targets('.item');
  for (let i = 0; i < 3; i++) toggle.click();
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(toggle.getAttribute('aria-label'), '展开侧栏');
  assert.ok(!get('#bar').classList.contains('opening'));
  assert.equal(window.getComputedStyle(toggle).alignSelf, 'stretch');
  targets('.item');
  for (const item of all('.item[aria-pressed]')) {
    item.click();
    assert.equal(item.getAttribute('aria-label'), get('#stageTitle').textContent);
    assert.equal(all('.item[aria-pressed=true]').length, 1);
    assert.equal(get('.item[aria-pressed=true]'), item);
  }
  toggle.click();
  assert.match(get('#readout').textContent, /已展开.*设置/);
});

test('动效分页普通指针也有 44px，连续键盘翻页在首尾停住且只保留一个当前页', t => {
  const {document, get, all, key, targets} = open(t, 'animated-pagination');
  targets('.nav-btn');
  targets('.page-btn');
  const pages = all('.page-btn');
  pages[0].focus();
  for (const [arrow, index] of [['ArrowRight', 7], ['ArrowLeft', 0]]) {
    for (let i = 0; i < 10; i++) key(arrow);
    assert.equal(document.activeElement, pages[index]);
    assert.equal(all('[aria-current=page]').length, 1);
    assert.equal(get('[aria-current=page]'), pages[index]);
    assert.equal(get('#nextBtn').disabled, index === 7);
    assert.equal(get('#prevBtn').disabled, index === 0);
    assert.ok(get('#live').textContent.includes('第 ' + (index + 1) + ' 页'));
  }
});

test('菜单勾选按目标保存，Space 和 Enter 每次只切换一次，关闭回到触发行', t => {
  const {document, get, all, key, targets} = open(t, 'context-menu');
  const [first, second] = all('.file');
  const pin = get('[role=menuitemcheckbox]');
  first.focus();
  key('F10', {shiftKey: true});
  targets('.mi');
  assert.equal(document.activeElement, get('.mi'));
  key('ArrowUp');
  assert.equal(document.activeElement, get('.danger'));
  key('Home');
  assert.equal(document.activeElement, get('.mi'));
  key('End');
  key('ArrowUp');
  assert.equal(document.activeElement, pin);
  assert.equal(key(' '), false);
  key(' ', {repeat: true});
  assert.equal(pin.getAttribute('aria-checked'), 'true');
  assert.equal(document.activeElement, pin);
  assert.equal(get('#ctx').hidden, false);
  key('Escape');
  assert.equal(document.activeElement, first);
  assert.equal(first.getAttribute('aria-expanded'), 'false');
  second.focus();
  key('ContextMenu');
  assert.equal(pin.getAttribute('aria-checked'), 'false');
  key('Enter');
  assert.equal(document.activeElement, second);
  assert.match(get('#result').textContent, /演示.*发布计划.*打开/);
  first.focus();
  key('ContextMenu');
  assert.equal(pin.getAttribute('aria-checked'), 'true');
  key('置');
  assert.equal(document.activeElement, pin);
  key('Enter');
  assert.equal(pin.getAttribute('aria-checked'), 'false');
  assert.equal(key('Tab'), true);
  assert.ok(get('#ctx').hidden);
  assert.equal(get('#result').textContent, '菜单已关闭。');
});

test('长按只触发一次，移动越界、抬起、取消和失焦清除 600ms 计时', t => {
  const {window, document, get} = open(t, 'context-menu', window => {
    window.happyDOM.settings.device.prefersReducedMotion = 'reduce';
  });
  const row = get('.file'), menu = get('#ctx');
  const touch = (type, x = 20) => row.dispatchEvent(new window.PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 3, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 40
  }));
  const lift = () => row.dispatchEvent(new window.Event('touchend', {bubbles: true, cancelable: true}));
  const pending = new Set();
  window.setTimeout = (fn, ms) => {
    assert.equal(ms, 600);
    pending.add(fn);
    return fn;
  };
  window.clearTimeout = fn => pending.delete(fn);
  for (const type of ['pointermove', 'pointerup', 'pointercancel', 'blur']) {
    touch('pointerdown');
    assert.equal(pending.size, 1);
    if (type === 'blur') window.dispatchEvent(new window.Event('blur'));
    else touch(type, 31);
    assert.equal(lift(), true);
    touch('contextmenu');
    assert.equal(pending.size, 0);
    assert.ok(menu.hidden);
  }
  touch('pointerdown');
  row.dispatchEvent(new window.PointerEvent('pointerdown', {
    bubbles: true, pointerId: 4, pointerType: 'touch', isPrimary: false
  }));
  assert.equal(pending.size, 0);
  touch('pointerdown');
  touch('pointermove', 30);
  const [fire] = pending;
  fire();
  touch('pointerup');
  assert.equal(lift(), false);
  assert.equal(lift(), true);
  assert.equal(document.activeElement, get('.mi'));
  get('.danger').focus();
  touch('contextmenu');
  assert.equal(document.activeElement, get('.danger'));
  assert.equal(pending.size, 0);
});

function tree(t) {
  const demo = open(t, 'cascade-tree-lab');
  const {document, window, get, all, key} = demo;
  const row = id => get('#node-' + id);
  const visible = () => all('.row:not(.is-hidden)').map(el => el.dataset.id);
  function at(id, ...keys) {
    keys.forEach(k => key(k));
    assert.equal(document.activeElement.id, 'node-' + id, keys.join(' '));
    assert.deepEqual(all('.row[tabindex="0"]').map(el => el.dataset.id), [id]);
    assert.ok(visible().includes(id));
  }
  const search = value => {
    const input = get('#searchInput');
    input.focus();
    input.value = value;
    input.dispatchEvent(new window.Event('input'));
    assert.equal(document.activeElement, input);
  };
  row('content').focus();
  return {...demo, row, visible, at, search};
}

test('树的方向键、首尾、同级展开、父子回退与两种勾选键覆盖全路径', t => {
  const {at, get, row, visible, targets} = tree(t);
  assert.equal(visible().length, 10);
  targets('.btn');
  targets('.chev:not(.is-leaf)');
  at('content', 'ArrowUp', 'ArrowLeft', 'ArrowLeft');
  assert.equal(row('content').getAttribute('aria-expanded'), 'false');
  at('content', 'ArrowRight');
  at('content-article', 'ArrowRight');
  at('content-media', 'ArrowDown');
  at('content-article', 'ArrowUp', '*');
  assert.equal(visible().length, 17);
  assert.equal(row('content-comment').getAttribute('aria-expanded'), 'true');
  assert.equal(row('product-ui').getAttribute('aria-expanded'), 'false');
  at('article-draft', 'ArrowRight', 'ArrowRight', 'Enter');
  assert.equal(row('content-article').getAttribute('aria-checked'), 'mixed');
  at('content-article', 'ArrowLeft', ' ');
  assert.equal(get('#summaryLine strong').textContent, '3');
  targets('.chip button');
  at('content-article', 'Enter');
  assert.equal(row('content-article').getAttribute('aria-expanded'), 'false');
  at('content', 'ArrowLeft');
  at('eng-release', 'End', 'ArrowDown');
  at('content', 'Home');
  get('#expandAllBtn').click();
  assert.equal(visible().length, 27);
  at('release-rollback', 'End', 'ArrowDown');
  at('eng-release', 'ArrowLeft', 'ArrowLeft');
  at('engineering', 'ArrowLeft');
  get('#collapseAllBtn').click();
  assert.deepEqual(visible(), ['content', 'product', 'engineering']);
  assert.equal(get('.row[tabindex="0"]'), row('engineering'));
  get('#selectAllBtn').click();
  assert.equal(get('#summaryLine strong').textContent, '17');
  get('#clearAllBtn').click();
  assert.equal(get('#summaryLine strong').textContent, '0');
});

test('首字母 700ms 内可细化、重复循环或改键，超时及离树后重新定位', t => {
  const {window, get, at, key, row} = tree(t);
  get('#expandAllBtn').click();
  let expire;
  window.setTimeout = (fn, ms) => {
    assert.equal(ms, 700);
    expire = fn;
    return 1;
  };
  window.clearTimeout = () => { expire = undefined; };
  at('article-draft', 'C');
  at('product', 'p');
  at('motion-scroll', 'g');
  at('engineering', 'g');
  at('release-build', 'g');
  at('article-archive', 'g');
  at('engineering', 'c');
  at('article-archive', 'Home', 'g', 'd');
  at('motion-scroll', 'x');
  at('article-draft', 'Home', 'c');
  expire();
  at('content-comment', 'p');
  at('article-draft', 'Home', 'c');
  get('#searchInput').focus();
  row('article-draft').focus();
  at('content-comment', 'p');
  for (const modifier of ['isComposing', 'ctrlKey', 'metaKey', 'altKey']) {
    assert.equal(key('n', {[modifier]: true}), true);
    at('content-comment');
  }
});

test('搜索祖先链可收放，焦点退至最近可见祖先，零结果和过滤中的展开不污染原树', t => {
  const {get, row, visible, search, at} = tree(t);
  at('article-draft', 'ArrowRight', 'ArrowRight', 'ArrowRight', ' ');
  search('文章');
  assert.deepEqual(visible(), ['content', 'content-article', 'article-archive']);
  assert.equal(get('.row[tabindex="0"]'), row('content-article'));
  row('content-article').focus();
  at('content-article', 'ArrowLeft');
  assert.equal(visible().length, 2);
  at('article-archive', 'Enter', 'ArrowRight');
  at('content-article', 'ArrowLeft');
  get('#collapseAllBtn').click();
  assert.deepEqual(visible(), ['content']);
  get('#expandAllBtn').click();
  assert.equal(visible().length, 3);
  search('<空>'.repeat(200));
  assert.ok(get('#treeRoot').hidden);
  assert.equal(get('.row[tabindex="0"]'), null);
  assert.ok(!get('#treeEmpty').hidden);
  get('.chip button').click();
  assert.equal(get('#clearAllBtn'), get(':focus'));
  search('');
  assert.equal(visible().length, 13);
  assert.equal(row('content-article').getAttribute('aria-expanded'), 'true');
  assert.equal(row('eng-release').getAttribute('aria-expanded'), 'false');
});

test('搜索结果没有可见子项时不展示空分支，Enter 勾选与清除搜索后的半选同步', t => {
  const {get, row, visible, search, at} = tree(t);
  const media = row('content-media');
  search('媒体素材');
  assert.deepEqual(visible(), ['content', 'content-media']);
  assert.ok(!media.hasAttribute('aria-expanded'));
  assert.ok(media.querySelector('.chev').classList.contains('is-leaf'));
  row('content').focus();
  at('content-media', 'ArrowRight', 'ArrowRight', 'Enter');
  assert.equal(get('#summaryLine strong').textContent, '2');
  search('');
  assert.equal(media.getAttribute('aria-expanded'), 'false');
  assert.equal(media.getAttribute('aria-checked'), 'true');
  assert.equal(row('content').getAttribute('aria-checked'), 'mixed');
  media.focus();
  at('content-media', 'Enter');
  assert.equal(media.getAttribute('aria-expanded'), 'true');
  assert.equal(get('#summaryLine strong').textContent, '2');
});
