import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const html = await readFile(new URL('../demos/curated/typing-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(script, 'typing-lab must have one inline script');

function openTyping(t, {width = 1024, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  const intervals = new Map();
  let nextInterval = 0;
  window.addEventListener('error', event => errors.push(event.message));
  window.setInterval = (callback, delay) => {
    const id = ++nextInterval;
    intervals.set(id, {callback, delay});
    return id;
  };
  window.clearInterval = id => intervals.delete(id);
  t.after(async () => {
    intervals.clear();
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 不做命中测试。用属性模拟伪类，仍保留真实 focus/blur 事件。
  document.write(html.replace(script[0], '').replace(/:(hover|active|focus-visible)\b/g, '[data-$1]'));
  document.close();
  document.addEventListener('focus', event => event.target.setAttribute('data-focus-visible', ''), true);
  document.addEventListener('blur', event => event.target.removeAttribute('data-focus-visible'), true);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const style = element => window.getComputedStyle(typeof element === 'string' ? get(element) : element);
  const key = (selector, name, options = {}) => {
    const target = typeof selector === 'string' ? get(selector) : selector;
    const event = new window.KeyboardEvent('keydown', {key:name, bubbles:true, cancelable:true, ...options});
    target.dispatchEvent(event);
    return event;
  };
  const input = value => {
    const field = get('#capture');
    field.value = value;
    field.dispatchEvent(new window.Event('input', {bubbles:true}));
  };
  window.eval(script[1]);
  return {window, document, get, all, style, key, input};
}

test('typing-lab 初始层级和选中文本卡稳定，所有操作控件至少 44px', t => {
  const {get, all, style} = openTyping(t);
  assert.equal(all('.text-card').length, 8);
  assert.equal(all('.text-card[aria-pressed="true"]').length, 1);
  assert.equal(get('.text-card[aria-pressed="true"] b').textContent, '晨间市集');
  assert.match(html, /h1\{font-size:clamp\(24px,3vw,30px\)/);
  assert.equal(style('.text-card b').fontSize, '15px');
  assert.equal(style('.passage').fontFamily, 'ui-monospace, SFMono-Regular, Menlo, Consolas, "PingFang SC", monospace');
  for (const element of all('button,input')) {
    assert.ok(parseFloat(style(element).minWidth) >= 44, element.id || element.textContent);
    assert.ok(parseFloat(style(element).minHeight) >= 44, element.id || element.textContent);
  }
  assert.equal(style('.text-card[aria-pressed="true"] span').color, style('.text-card[aria-pressed="true"]').color);
  assert.equal(style('.passage .current').boxShadow, 'none');
});

test('typing-lab 逐字输入、错误反馈和退格修正保持光标节奏克制', t => {
  const {get, key, input} = openTyping(t);
  const passage = get('#passage');
  passage.focus();
  assert.ok(key('#passage', 'x').defaultPrevented);
  assert.equal(get('#passage .wrong').textContent, '清');
  assert.equal(get('#passage .current').textContent, '晨');
  assert.match(get('#progress-info').textContent, /击键 1 次/);
  assert.ok(key('#passage', 'Backspace').defaultPrevented);
  assert.equal(get('#passage .wrong'), null);
  assert.equal(get('#passage .current').textContent, '清');
  input('清晨');
  assert.equal(get('#passage .done').textContent, '清');
  assert.equal(get('#passage .current').textContent, '的');
  assert.equal(get('#stats').textContent.includes('已输入'), true);
  assert.match(get('#live').textContent, /首字落下即计时/);
});

test('typing-lab 筛选、模式、时长和操作按钮保留完整状态', t => {
  const {get, all, style, input} = openTyping(t);
  get('[data-act="lang:英文"]').click();
  assert.equal(all('.text-card').length, 3);
  assert.equal(all('.text-card[aria-pressed="true"]').length, 1);
  assert.equal(get('.text-card[aria-pressed="true"] b').textContent, 'Morning Desk');
  assert.equal(get('[data-act="lang:英文"]').getAttribute('aria-pressed'), 'true');
  get('#mode-controls [data-act="mode:timed"]').click();
  get('#mode-controls [data-act="duration:30"]').click();
  assert.equal(get('[data-act="mode:timed"]').getAttribute('aria-pressed'), 'true');
  assert.equal(get('[data-act="duration:30"]').getAttribute('aria-pressed'), 'true');
  input('t');
  get('#advance-timer').click();
  assert.match(get('#stats').textContent, /剩余/);
  assert.match(get('#live').textContent, /推进 10 秒/);
  const next = get('#next-text');
  next.setAttribute('disabled', '');
  assert.equal(style(next).cursor, 'not-allowed');
  assert.equal(style(next).borderStyle, 'dashed');
});

test('typing-lab reduced-motion 静态呈现全文，仍允许手动推进和输入统计', t => {
  const {get, all, style, input} = openTyping(t, {prefersReducedMotion:'reduce'});
  const passage = get('#passage');
  const fullText = passage.textContent;
  assert.ok(fullText.includes('清晨的市场刚刚醒来'));
  assert.equal(all('#passage .pending').length, fullText.length);
  assert.equal(all('#passage .current,#passage .done,#passage .wrong').length, 0);
  assert.equal(style('.text-card').transition, 'none');
  assert.equal(style('#advance-timer').transition, 'none');
  assert.equal(style('#advance-timer').transform, 'none');
  input('清');
  assert.equal(passage.textContent, fullText);
  assert.equal(all('#passage .pending').length, fullText.length);
  get('#advance-timer').click();
  assert.match(get('#live').textContent, /已推进 10 秒/);
});

test('typing-lab 浅深主题选中态、反馈色和焦点文字对比度均至少 4.5:1', t => {
  for (const prefersColorScheme of ['light', 'dark']) {
    const {document, get, all, style} = openTyping(t, {prefersColorScheme});
    const page = style('body').backgroundColor;
    const panel = style('.card').backgroundColor;
    const selected = get('.text-card[aria-pressed="true"]');
    const wrong = document.createElement('span');
    wrong.className = 'ch wrong';
    wrong.textContent = '错';
    get('#passage').append(wrong);
    const check = (fg, bg, label) => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, prefersColorScheme + ' ' + label + ' ' + fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
    };
    check(style('h1').color, page, '标题');
    check(style('.sub').color, page, '说明');
    check(style('.muted').color, panel, '次级文字');
    check(style(selected).color, style(selected).backgroundColor, '选中卡');
    check(style(selected.querySelector('b')).color, style(selected).backgroundColor, '选中标题');
    check(style(selected.querySelector('span')).color, style(selected).backgroundColor, '选中元信息');
    check(style('.passage').color, style('.passage').backgroundColor, '练习正文');
    check(style('.passage .wrong').color, style('.passage .wrong').backgroundColor, '错误字');
    for (const button of all('button')) check(style(button).color, style(button).backgroundColor, '按钮');
    const auditWindow = createWindow(prefersColorScheme);
    t.after(() => auditWindow.happyDOM.close());
    const rows = auditDemo(auditWindow, html, prefersColorScheme, (...args) => prepare('typing-lab', ...args));
    for (const selector of ['.text-card[aria-pressed="true"] b', '.text-card[aria-pressed="true"] span']) {
      assert.ok(rows.some(row => row.selector === selector && row.ratio >= 4.5), prefersColorScheme + ' ' + selector);
    }
  }
});

test('typing-lab hover/focus、三档动效和 reduced-motion 规则已写入 TUNING', () => {
  assert.match(html, /--motion-fast:120ms/);
  assert.match(html, /--motion-base:160ms/);
  assert.match(html, /--motion-slow:220ms/);
  assert.match(html, /\.chip:hover,button\.act:hover/);
  assert.match(html, /button\.act\.primary:hover\{background:var\(--accent-hover\)/);
  assert.match(html, /\.text-card:active/);
  assert.match(html, /button:focus-visible/);
  assert.match(html, /\.text-card::after/);
  assert.match(html, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(html, /transition:none!important/);
  assert.match(html, /const cls=reducedMotion\?'pending'/);
  assert.doesNotMatch(html, /animation:[^;]*(?:blink|glow)/i);
});
