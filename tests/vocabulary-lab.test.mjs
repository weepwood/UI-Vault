import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/vocabulary-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openPractice(t, {width = 1280, prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const style = selector => window.getComputedStyle(get(selector));
  const click = (...ids) => ids.forEach(id => document.getElementById(id).click());
  function key(selector, value) {
    const event = new window.KeyboardEvent('keydown', {key: value, bubbles: true, cancelable: true});
    get(selector).dispatchEvent(event);
    return event;
  }
  function type(value) {
    const field = get('#spell-input');
    field.value = value;
    field.dispatchEvent(new window.Event('input', {bubbles: true}));
  }
  return {document, get, style, click, key, type};
}

test('vocabulary-lab 两个模式互斥，选中底色、字重和指示条跟随 aria-pressed', t => {
  const {document, get, style, click, key} = openPractice(t);
  function checkMode(active, inactive) {
    assert.equal(document.querySelectorAll('.modes [aria-pressed="true"]').length, 1);
    assert.equal(get(active).getAttribute('aria-pressed'), 'true');
    assert.equal(get(inactive).getAttribute('aria-pressed'), 'false');
    const selected = style(active);
    assert.notEqual(selected.backgroundColor, style(inactive).backgroundColor);
    assert.ok(Number(selected.fontWeight) > Number(style(inactive).fontWeight));
    assert.ok(contrastRatio(selected.color, selected.backgroundColor) >= 4.5);
  }
  get('#mode-spell').focus();
  assert.equal(style('#mode-spell').outlineStyle, 'solid');
  checkMode('#mode-flash', '#mode-spell');
  assert.equal(key('#mode-spell', ' ').defaultPrevented, false, '为原生按钮保留空格激活');
  click('mode-spell');
  checkMode('#mode-spell', '#mode-flash');
  assert.equal(document.activeElement.id, 'mode-spell');
  assert.ok(get('#flip-row').hidden && !get('#spell-area').hidden);
  click('mode-flash');
  checkMode('#mode-flash', '#mode-spell');
  assert.ok(!get('#flip-row').hidden && get('#spell-area').hidden);
  // happy-dom 不渲染伪元素，直接检查与当前模式绑定的下划线。
  const marker = [...document.styleSheets[0].cssRules]
    .find(rule => rule.selectorText === '.modes .act[aria-pressed="true"]::after')?.style;
  assert.equal(marker?.content, '""');
  assert.ok(parseFloat(marker.borderBottomWidth) >= 2);
});

test('vocabulary-lab 模式悬停保留选中提示，按压、回弹和进度使用三档时长', t => {
  const {document, style} = openPractice(t);
  const rules = [...document.styleSheets[0].cssRules].flatMap(rule => rule.cssRules?.length ? [...rule.cssRules] : rule);
  const css = selector => rules.find(rule => rule.selectorText === selector).style;
  const hover = css('.modes .act[aria-pressed="true"]:hover');
  assert.notEqual(hover.backgroundColor, css('.modes .act:hover').backgroundColor);
  assert.ok(contrastRatio(style('#mode-flash').color, hover.backgroundColor) >= 4.5);
  assert.match(css('button:enabled:active').transform, /scale/);
  assert.match(style('#mode-flash').transition, /transform 160ms.*background-color 120ms/);
  assert.match(style('#progress-bar').transition, /transform 220ms/);
});

test('vocabulary-lab 不同宽度下单词大于音标，空格翻面和数字标记保留', t => {
  for (const [width, size] of [[320, 32], [390, 40], [768, 48], [1440, 60]]) {
    const {get, style, click, key} = openPractice(t, {width});
    click('start');
    assert.equal(parseFloat(style('.word').fontSize), size);
    assert.ok(size >= 2 * parseFloat(style('.phonetic').fontSize));
    assert.equal(style('#stats b').fontVariantNumeric, 'tabular-nums');
    assert.ok(get('#grade-know').disabled);
    assert.equal(style('#grade-know').borderStyle, 'dashed');
    assert.equal(key('#mode-spell', ' ').defaultPrevented, false);
    assert.equal(get('.meaning'), null);
    assert.ok(key('#flash', ' ').defaultPrevented);
    assert.ok(get('.meaning') && !get('#grade-know').disabled);
    const first = get('.word').textContent;
    key('#flash', '3');
    assert.notEqual(get('.word').textContent, first);
    assert.match(get('#queue-info').textContent, /23/);
  }
});

test('vocabulary-lab 词表练完禁用练习操作，推进天数后可重新开始', t => {
  const {get, click, style} = openPractice(t);
  get('#topics button:nth-child(2)').click();
  get('#levels button:nth-child(2)').click();
  assert.match(get('#flash').textContent, /可练习 2 个单词/);
  click('start', 'flip', 'grade-know', 'flip', 'grade-fuzzy');
  assert.match(get('#flash').textContent, /没有待复习.*推进模拟天数/);
  assert.match(get('#due-count').textContent, /共 0 个/);
  assert.ok(get('#start').disabled && get('#flip').disabled);
  assert.equal(style('#start').borderStyle, 'dashed');
  click('mode-spell');
  for (const id of ['spell-input', 'spell-check', 'spell-hint', 'grade-unknown', 'grade-fuzzy', 'grade-know']) {
    assert.ok(get('#' + id).disabled, id);
  }
  click('advance-1');
  assert.ok(!get('#start').disabled && get('#spell-input').disabled);
  click('start');
  assert.match(get('#queue-info').textContent, /剩余 2 张/);
  assert.ok(!get('#spell-input').disabled);
});

test('vocabulary-lab 拼写正误有文字和朗读反馈，编辑、换词、切换模式和重置均清理旧答案', t => {
  const {get, click, key, type} = openPractice(t);
  click('start');
  const answer = get('.word').textContent;
  click('mode-spell');
  assert.equal(get('.word'), null);
  assert.match(get('.example').textContent, /____/);
  click('spell-hint');
  assert.ok(get('#spell-hint-text').textContent.includes(answer[0]));
  for (let i = 1; i < answer.length; i++) click('spell-hint');
  assert.ok(get('#spell-hint').disabled);
  assert.ok(get('#spell-hint-text').textContent.includes(answer));
  type('wrong');
  key('#spell-input', 'Enter');
  assert.match(get('#feedback').textContent, /拼写有误/);
  assert.equal(get('#live').textContent, get('#feedback').textContent);
  assert.equal(get('#spell-input').getAttribute('aria-invalid'), 'true');
  assert.ok(!get('#spell-input').hasAttribute('data-valid'));
  type(' ' + answer.toUpperCase() + ' ');
  assert.equal(get('#feedback').textContent, '');
  assert.ok(!get('#spell-input').hasAttribute('aria-invalid'));
  click('spell-check');
  assert.match(get('#feedback').textContent, /拼写正确/);
  assert.ok(get('#spell-input').hasAttribute('data-valid'));
  assert.equal(get('#live').textContent, get('#feedback').textContent);
  assert.match(get('#flash').textContent, /拼对次数 1/);
  assert.match(get('#queue-info').textContent, /剩余 24 张/);
  click('grade-know');
  assert.ok(!get('#spell-hint').disabled);
  assert.ok(!get('#spell-input').hasAttribute('data-valid'));
  assert.equal(get('#feedback').textContent, '');
  assert.equal(get('#spell-input').value, '');
  type('wrong');
  click('spell-check', 'mode-flash');
  assert.equal(get('#feedback').textContent, '');
  click('mode-spell');
  assert.equal(get('#spell-input').value, '');
  type('wrong');
  click('spell-check', 'reset');
  assert.equal(get('#feedback').textContent, '');
  assert.equal(get('#mode-flash').getAttribute('aria-pressed'), 'true');
  assert.equal(get('#spell-hint-text').textContent, '');
});

test('vocabulary-lab 不认识回到队尾，五次标记开放打卡，减少动效保留操作结果', t => {
  const {get, style, click} = openPractice(t, {prefersReducedMotion: 'reduce'});
  for (const selector of ['#mode-flash', '#mode-spell', '#flash', '#progress-bar']) {
    assert.equal(style(selector).transition, 'none');
  }
  const checkin = get('#checkin-row button');
  assert.ok(checkin.disabled);
  click('start');
  const first = get('.word').textContent;
  click('flip', 'grade-unknown');
  assert.notEqual(get('.word').textContent, first);
  assert.match(get('#queue-info').textContent, /剩余 24 张/);
  for (let i = 0; i < 3; i++) click('flip', 'grade-know');
  assert.ok(checkin.disabled);
  click('flip', 'grade-know');
  assert.ok(!checkin.disabled);
  checkin.click();
  assert.match(get('#checkin-info').textContent, /累计打卡 15 分钟/);
});
