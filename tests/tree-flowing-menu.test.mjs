import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function openDemo(t, path, expose = '') {
  const window = new Window({width: 320, height: 740});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const [tag, script] = html.match(/<script>([\s\S]+?)<\/script>/);
  document.write(html.replace(tag, ''));
  document.close();
  // happy-dom 暂无原生 Option(text, value) 简写。
  window.Option ??= function Option(text, value) {
    const option = document.createElement('option');
    option.textContent = text;
    option.value = value;
    return option;
  };
  const model = window.eval(script + '\n' + expose);
  const get = selector => document.querySelector(selector);
  const key = key => document.activeElement.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  return {window, document, get, key, model};
}

test('文件树只暴露展开的分支，焦点、定位路径和已打开文件各自同步', t => {
  const {document, get, key} = openDemo(t, 'components/file-tree');
  const rows = () => [...document.querySelectorAll('[role=treeitem]')]
    .filter(row => !row.closest('[inert], [aria-hidden=true]'));
  function current(name, total) {
    const row = get('[role=treeitem][tabindex="0"]');
    assert.equal(rows().length, total);
    assert.equal(rows().filter(el => el.tabIndex === 0).length, 1);
    assert.equal(document.querySelectorAll('[aria-selected=true]').length, 1);
    assert.equal(row.getAttribute('aria-selected'), 'true');
    assert.equal(row.getAttribute('aria-label'), name);
    assert.equal(get('#crumbs b').textContent, name);
    assert.ok(document.activeElement === row);
    return row;
  }
  get('.row').focus();
  current('index.html', 6);
  assert.equal(get('.path').textContent, 'ui-vault/index.html');
  key('ArrowDown');
  current('README.md', 6);
  assert.equal(get('.path').textContent, 'ui-vault/index.html');
  key('ArrowDown');
  const assets = current('assets', 6);
  const group = assets.nextElementSibling;
  assert.ok(group.inert);
  assert.equal(group.getAttribute('role'), 'group');
  key('ArrowRight');
  current('assets', 9);
  assert.equal(assets.getAttribute('aria-owns'), group.id);
  assert.equal(group.inert, false);
  key('ArrowRight');
  key('ArrowDown');
  current('style.css', 9);
  key('Enter');
  assert.equal(get('.path').textContent, 'ui-vault/assets/style.css');
  key('ArrowLeft');
  current('assets', 9);
  assert.equal(get('.path').textContent, 'ui-vault/assets/style.css');
  key('ArrowLeft');
  current('assets', 6);
  assert.equal(assets.hasAttribute('aria-owns'), false);
  assert.equal(group.getAttribute('aria-hidden'), 'true');
  assert.ok(group.inert);
  key('ArrowDown');
  current('demos', 6);
});

test('文件树收起祖先立即隔离深层项，重新展开保留子组状态', t => {
  const {document, get} = openDemo(t, 'components/file-tree');
  const folder = name => get('[aria-label="' + name + '"]');
  const demos = folder('demos');
  for (const name of ['demos', 'components', 'calendar-heatmap']) folder(name).click();
  const leaf = get('[aria-level="4"]');
  leaf.click();
  assert.match(get('.sum').textContent, /52 周/);
  demos.click();
  assert.ok(document.activeElement === demos);
  assert.equal(leaf.tabIndex, -1);
  assert.ok(leaf.closest('[inert]'));
  demos.click();
  assert.equal(leaf.closest('[inert]'), null);
  assert.equal(folder('components').getAttribute('aria-expanded'), 'true');
});

test('资源树折叠提示仅统计已选后代，面板按最外层移动并可撤销', t => {
  const {document, get, window} = openDemo(t, 'components/hierarchy-resource-tree');
  const target = get('#target');
  const choose = id => {
    target.value = id;
    target.dispatchEvent(new window.Event('change'));
  };
  get('[data-node=symbol] .name').click();
  get('[data-node=brand] .disclosure').click();
  get('[data-node=brand] .name').click();
  assert.match(get('#inventory').textContent, /3 项选中/);
  assert.equal(get('[data-node=brand] .hidden-count').textContent, '2 项已选');
  assert.match(get('[data-id=brand]').getAttribute('aria-label'), /含 2 项已选资源/);
  assert.match(get('#summary').textContent, /品牌设计（实际移动 1 项）/);
  get('#go-move').click();
  assert.ok(document.activeElement === target);
  choose('logo');
  assert.ok(get('#move').disabled);
  assert.match(get('#validation').textContent, /后代/);
  choose('media');
  get('#move').click();
  assert.ok(get('[data-id=media] [data-id=brand]'));
  get('#undo').click();
  assert.ok(get('#tree > [data-id=brand] .hidden-count'));
  get('[data-node=brand] .disclosure').click();
  assert.equal(document.querySelectorAll('[aria-selected=true]').length, 3);
  assert.equal(get('.hidden-count'), null);
});

test('资源树触摸把手不切换选择，点击箭头只折叠，按空格仍可切换', t => {
  const {get, window, key} = openDemo(t, 'components/hierarchy-resource-tree');
  const grip = get('[data-node=palette] .grip');
  for (const type of ['pointerdown', 'pointerup', 'click']) {
    grip.dispatchEvent(new window.PointerEvent(type, {pointerType: 'touch', isPrimary: true, bubbles: true}));
  }
  get('[data-node=brand] .disclosure svg').dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
  assert.equal(get('[data-node=brand] .hidden-count').textContent, '1 项已选');
  assert.equal(get('[data-id=brand]').getAttribute('aria-selected'), 'false');
  key(' ');
  assert.match(get('#inventory').textContent, /2 项选中/);
});

function openMenu(t) {
  // 精确推进同一页的固定步长模型，独立于运行测试的机器帧率。
  return openDemo(t, 'curated/flowing-menu-lab', '({state, advance, simulateSweep, setReducedMotion})');
}

test('流动菜单按命中行点选，触摸滑动不扫行，方向键从点按行继续', t => {
  const {get, window, key, model} = openMenu(t);
  const {state, setReducedMotion} = model;
  setReducedMotion(state, true);
  const touch = (el, type) => el.dispatchEvent(new window.PointerEvent(type, {pointerType: 'touch', bubbles: true}));
  touch(get('[data-row="1"]'), 'pointermove');
  touch(get('[data-row="1"]'), 'pointerleave');
  assert.equal(state.triggerTotal, 0);
  touch(get('[data-row="3"] .row-name'), 'click');
  assert.equal(state.triggerTotal, 1);
  assert.equal(get('#readCoverage').textContent, '0% / 0% / 0% / 100% / 0%');
  assert.match(get('#liveRegion').textContent, /海边车站/);
  key('ArrowUp');
  assert.match(get('#readActive').textContent, /鱼市夜摊/);
  assert.equal(state.keyboardTotal, 1);
  touch(get('[data-row="4"]'), 'click');
  assert.equal(state.triggerTotal, 3);
  assert.equal(state.focusRow, 4);
});

test('流动菜单静态扫过同步结清，连按和恢复动效不积压动作', t => {
  const {get, model} = openMenu(t);
  const {state, advance, setReducedMotion} = model;
  setReducedMotion(state, true);
  for (const count of [5, 10]) {
    get('#sweepBtn').click();
    assert.equal(state.clock, 0);
    assert.equal(state.simQueue.length, 0);
    assert.equal(state.triggerTotal, count);
    assert.equal(state.completeTotal, count);
    assert.equal(state.exitTotal, count);
    assert.ok(state.rows.every(row => row.pos === 1 && row.target === 1));
    assert.match(get('#liveRegion').textContent, /模拟完成/);
  }
  setReducedMotion(state, false);
  for (let i = 0; i < 20; i++) advance(state, .1);
  assert.equal(state.triggerTotal, 10);
  assert.equal(state.exitTotal, 10);
});

test('流动菜单运行中减动效立即完成余下行，重试替换队列，重置后没有补播', t => {
  const {get, model} = openMenu(t);
  const {state, advance, setReducedMotion, simulateSweep} = model;
  simulateSweep(state);
  advance(state, .15);
  assert.equal(state.triggerTotal, 2);
  const clock = state.clock;
  setReducedMotion(state, true);
  assert.equal(state.triggerTotal, 5);
  assert.equal(state.exitTotal, 5);
  assert.equal(state.simQueue.length, 0);
  assert.equal(advance(state, .2).clock, clock);
  setReducedMotion(state, false);
  simulateSweep(state);
  advance(state, .1);
  simulateSweep(state);
  assert.equal(state.simQueue.length, 6);
  get('#resetBtn').click();
  for (let i = 0; i < 20; i++) advance(state, .1);
  assert.equal(state.triggerTotal, 0);
  assert.equal(state.exitTotal, 0);
  assert.equal(state.simQueue.length, 0);
});

test('流动菜单行号合成色和跑马灯对渐变两端均达到 4.5∶1', t => {
  const {get, window} = openMenu(t);
  const style = selector => window.getComputedStyle(get(selector));
  const rgb = value => value.startsWith('#')
    ? value.slice(1).match(/../g).map(pair => parseInt(pair, 16))
    : value.match(/\d+/g).map(Number);
  const hex = channels => '#' + channels.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
  const bg = rgb(style('#menuList').backgroundColor);
  const opacity = Number(style('.row-index').opacity);
  const ink = rgb(style('.row-index').color).map((v, i) => opacity * v + (1 - opacity) * bg[i]);
  assert.ok(contrastRatio(hex(ink), hex(bg)) >= 4.5);
  const ends = style('.row-fill').backgroundImage.match(/#[\da-f]{6}|rgb\([^)]+\)/gi);
  assert.equal(ends.length, 2);
  for (const color of ends) {
    assert.ok(contrastRatio(hex(rgb(style('.row-marquee').color)), hex(rgb(color))) >= 4.5);
  }
});
