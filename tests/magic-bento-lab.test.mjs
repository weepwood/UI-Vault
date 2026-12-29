import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const html = await readFile(new URL('../demos/curated/magic-bento-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(script, 'magic-bento-lab must have one inline script');

function openBento(t, {width = 1024, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 不做命中测试。用属性模拟伪类，仍保留真实 focus/blur 事件。
  document.write(html.replace(script[0], '').replace(/:(hover|active|focus-visible)\b/g, '[data-$1]'));
  document.close();
  document.addEventListener('focus', event => event.target.setAttribute('data-focus-visible', ''), true);
  document.addEventListener('blur', event => event.target.removeAttribute('data-focus-visible'), true);
  const stage = document.querySelector('#stageArea');
  const rect = {left:0, top:0, width:720, height:440};
  stage.getBoundingClientRect = () => rect;
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const style = element => window.getComputedStyle(typeof element === 'string' ? get(element) : element);
  const key = (name, target = stage, options = {}) => {
    const event = new window.KeyboardEvent('keydown', {key:name, bubbles:true, cancelable:true, ...options});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };
  window.eval(script[1] + '\nwindow.__bentoModel = {CARDS, createState, deriveBentoState, rectDistance, falloffAt, angleAt, closestPoint, setRealPointer, clearRealPointer, moveVirtual, clearVirtual, setParam, resetState};');
  return {window, document, stage, get, all, style, key};
}

test('magic-bento-lab 保留八卡层级、选中映射与 4px 间距刻度', t => {
  const {get, all, style} = openBento(t);
  assert.equal(all('.bento-card').length, 8);
  assert.equal(get('#magicBentoStage').style.background, '');
  assert.equal(style('.bento-card').pointerEvents, 'auto');
  assert.equal(style('.bento-card .kicker').fontSize, '12px');
  assert.equal(style('.bento-card .note').fontSize, '12px');
  assert.equal(style('.bento-card .value').fontFamily, 'Georgia, "Songti SC", serif');
  assert.equal(style('.bento-card .note').maxWidth, '34ch');
  for (const button of all('button')) {
    assert.ok(parseFloat(style(button).minWidth) >= 44, button.id || button.textContent);
    assert.ok(parseFloat(style(button).minHeight) >= 44, button.id || button.textContent);
  }
  const card = get('.bento-card');
  card.setAttribute('data-hover', '');
  assert.equal(style(card).transform, 'translateY(-1px)');
  assert.equal(style(card).borderColor, style(':root').getPropertyValue('--card-selected-line'));
  card.setAttribute('data-focus-visible', '');
  assert.equal(style(card).outlineWidth, '3px');
  assert.equal(style(':root').getPropertyValue('--space-1'), '4px');
  assert.equal(style(':root').getPropertyValue('--space-6'), '24px');
  assert.match(html, /\.bento-card\[data-selected="true"\]/);
  assert.match(html, /el\.dataset\.selected = derived\.strongestCard/);
});

test('magic-bento-lab 纯模型保持矩形距离、四向角度和选中唯一来源', t => {
  const {window} = openBento(t);
  const model = window.__bentoModel;
  const card = model.CARDS[0];
  assert.equal(model.rectDistance(card, card.x + 20, card.y + 30), 0);
  assert.equal(model.rectDistance(card, card.x - 30, card.y + 30), 30);
  assert.equal(model.falloffAt(0, 180), 1);
  assert.equal(model.falloffAt(180, 180), 0);
  assert.equal(model.falloffAt(220, 180), 0);
  const closest = model.closestPoint(card, card.x - 30, card.y + card.h + 40);
  assert.equal(closest.x, card.x);
  assert.equal(closest.y, card.y + card.h);
  assert.equal(model.angleAt(card, card.x + card.w / 2, card.y - 20).deg, -90);
  assert.equal(model.angleAt(card, card.x + card.w + 20, card.y + card.h / 2).deg, 0);
  const state = model.createState();
  const derived = model.setRealPointer(state, card.x + 20, card.y + 30);
  assert.equal(derived.strongestCard.id, card.id);
  assert.equal(derived.cards.filter(item => item.intensity > 0).length >= 1, true);
  const largest = derived.cards.filter(item => item.id === derived.strongestCard.id);
  assert.equal(largest.length, 1);
  model.clearRealPointer(state);
  assert.equal(model.deriveBentoState(state).strongestCard, null);
});

test('magic-bento-lab 舞台焦点和方向键驱动虚拟指针，失焦清空选中态', t => {
  const {document, stage, get, all, key} = openBento(t);
  stage.focus();
  assert.ok(document.activeElement === stage);
  assert.equal(get('#readSource').textContent, '键盘虚拟指针');
  assert.equal(get('#pointerMarker').style.display, 'block');
  assert.equal(all('.bento-card[data-selected="true"]').length, 1);
  const before = get('#readPointer').textContent;
  assert.ok(key('ArrowRight'));
  assert.notEqual(get('#readPointer').textContent, before);
  assert.equal(get('#countKeys').textContent, '1');
  assert.ok(key('ArrowDown', stage, {shiftKey:true}));
  assert.equal(get('#countKeys').textContent, '2');
  assert.equal(key('Tab'), false);
  stage.blur();
  assert.equal(get('#pointerMarker').style.display, 'none');
  assert.equal(get('#readSource').textContent, '无');
  assert.equal(all('.bento-card[data-selected="true"]').length, 0);
});

test('magic-bento-lab 参数切换、模拟巡游和重置保持状态播报与选中同步', t => {
  const {get, all} = openBento(t);
  const click = selector => get(selector).click();
  click('[data-radius="260"]');
  assert.equal(get('#readParams').textContent, '半径 260px · 半宽角 ±55°');
  assert.equal(get('[data-radius="260"]').getAttribute('aria-pressed'), 'true');
  click('[data-spread="35"]');
  assert.equal(get('#readParams').textContent, '半径 260px · 半宽角 ±35°');
  assert.equal(get('#countParams').textContent, '2');
  click('#tourBtn');
  assert.equal(get('#countTour').textContent, '1');
  assert.equal(get('#pointerMarker').style.display, 'block');
  assert.equal(all('.bento-card[data-selected="true"]').length, 1);
  assert.match(get('#liveRegion').textContent, /模拟巡游/);
  click('#resetBtn');
  assert.equal(get('#countTour').textContent, '0');
  assert.equal(get('#readPointer').textContent, '—');
  assert.equal(all('.bento-card[data-selected="true"]').length, 0);
  assert.equal(get('[data-radius="180"]').getAttribute('aria-pressed'), 'true');
  assert.match(get('#liveRegion').textContent, /已重置/);
});

test('magic-bento-lab 减少动效清空辉光但保留指针读数和焦点', t => {
  const {stage, get, all, style} = openBento(t, {prefersReducedMotion:'reduce'});
  stage.focus();
  assert.equal(get('#readPhase').textContent, '静态 · 减少动效，辉光恒为零');
  assert.equal(get('#readSource').textContent, '键盘虚拟指针');
  assert.equal(all('.bento-card[data-selected="true"]').length, 0);
  assert.ok(all('.bento-card').every(card => card.style.getPropertyValue('--intensity') === '0.0000'));
  assert.equal(style('.btn').transition, 'none');
  assert.equal(style('.bento-card').transition, 'none');
  assert.equal(style('.btn').transform, 'none');
});

test('magic-bento-lab 浅深主题的卡片、控件与焦点文字对比度均至少 4.5:1', t => {
  for (const prefersColorScheme of ['light', 'dark']) {
    const {document, get, all, style} = openBento(t, {prefersColorScheme});
    const page = style('body').backgroundColor;
    const panel = style('.card').backgroundColor;
    const stage = style('#magicBentoStage').backgroundColor;
    const selected = document.createElement('article');
    selected.className = 'bento-card';
    selected.dataset.selected = 'true';
    selected.innerHTML = '<p class="kicker">选中</p><p class="value">卡片</p><p class="note">说明</p>';
    get('#magicBentoStage').append(selected);
    const check = (fg, bg, label) => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, prefersColorScheme + ' ' + label + ' ' + fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
    };
    for (const element of all('.eyebrow,.intro,.card-title,.card-sub,.stage-hint,.readout dt,.counters span,.footer,.footer a')) {
      check(style(element).color, element.closest('#magicBentoStage') ? stage : page, element.className || element.tagName);
    }
    check(style(selected).color, style(selected).backgroundColor, prefersColorScheme + ' selected card');
    check(style(selected.querySelector('.kicker')).color, style(selected).backgroundColor, prefersColorScheme + ' selected kicker');
    check(style(selected.querySelector('.value')).color, style(selected).backgroundColor, prefersColorScheme + ' selected value');
    check(style(selected.querySelector('.note')).color, style(selected).backgroundColor, prefersColorScheme + ' selected note');
    for (const button of all('button')) {
      const css = style(button);
      check(css.color, css.backgroundColor, prefersColorScheme + ' button');
      button.setAttribute('data-focus-visible', '');
      check(style(button).outlineColor, panel, prefersColorScheme + ' focus');
    }
    const auditWindow = createWindow(prefersColorScheme);
    t.after(() => auditWindow.happyDOM.close());
    const rows = auditDemo(auditWindow, html, prefersColorScheme, (...args) => prepare('magic-bento-lab', ...args));
    for (const selector of ['.bento-card[data-selected="true"] p.kicker', '.bento-card[data-selected="true"] p.value',
      '.bento-card[data-selected="true"] p.note']) {
      assert.ok(rows.some(row => row.selector === selector && row.ratio >= 4.5), prefersColorScheme + ' ' + selector);
    }
  }
});

test('magic-bento-lab CSS 保留 120/160/220ms 状态反馈、悬停/焦点层级与减少动效规则', () => {
  assert.match(html, /--motion-fast:120ms/);
  assert.match(html, /--motion-base:160ms/);
  assert.match(html, /--motion-slow:220ms/);
  assert.match(html, /\.bento-card:hover\{/);
  assert.match(html, /\.bento-card:focus-visible\{/);
  assert.match(html, /\.segmented button:active/);
  assert.match(html, /@media \(prefers-reduced-motion:reduce\)\{/);
  assert.match(html, /transition:none!important/);
  assert.match(html, /transform:none/);
  assert.doesNotMatch(html, /box-shadow:\s*0\s+0\s+\d+px\s+rgba/);
});
