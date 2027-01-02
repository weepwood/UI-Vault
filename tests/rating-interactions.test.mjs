import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const lab = 'curated/rating-lab';
const motion = 'components/rating-stars-motion';

function openDemo(t, path, theme = 'light', reduced = true) {
  const window = new Window({width: 320, height: 740, settings: {
    device: {prefersColorScheme: theme, prefersReducedMotion: reduced ? 'reduce' : 'no-preference'}
  }});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const [tag, script] = html.match(/<script>([\s\S]+?)<\/script>/);
  document.write(html.replace(tag, '').replaceAll('@media(', '@media (')
    .replace(/light-dark\((#[\da-f]+),(#[\da-f]+)\)/gi, theme === 'dark' ? '$2' : '$1'));
  document.close();
  window.eval(script);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const radio = value => get('[data-value="' + value + '"]');
  const fills = () => all('#stars .fillwrap').map(el => el.style.width);
  const key = key => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles: true}));
  const point = (node, type = 'pointermove', clientX = 0) =>
    node.dispatchEvent(new window.PointerEvent(type, {pointerType: 'mouse', clientX, bubbles: true}));
  return {document, get, all, radio, fills, key, point, style: selector => window.getComputedStyle(get(selector))};
}

test('课程评分提交、重复清零和禁止清零都结束预览，统计只计入一条', t => {
  const {get, all, radio, fills, point, style} = openDemo(t, lab);
  const stats = () => all('#stats b').map(el => el.textContent);
  const target = radio(3.5);
  const base = get('#dist').firstElementChild;
  point(target);
  assert.match(get('#preview-line').textContent, /预览：3.5 星/);
  assert.equal(get('#dist').firstElementChild, base);
  assert.equal(get('[aria-checked=true]'), null);
  assert.deepEqual(stats(), ['未评分', '0', '0']);
  target.click();
  assert.equal(get('#preview-line').textContent, '我的评分：3.5 星');
  assert.equal(get('[aria-checked=true]'), target);
  assert.deepEqual(stats(), ['3.5 星', '1', '0']);
  assert.match(get('#avg-note').textContent, /501 条.*4 星档/);
  assert.match(all('.dist-num')[1].textContent, /^169 条/);
  assert.equal(style('.dist-fill').display, 'block');
  get('#mine-toggle').click();
  assert.match(get('#avg-note').textContent, /500 条/);
  assert.match(all('.dist-num')[1].textContent, /^168 条/);
  target.click();
  assert.deepEqual(fills(), Array(5).fill('0%'));
  assert.equal(get('#preview-line').textContent, '尚未评分。');
  assert.deepEqual(stats(), ['未评分', '1', '1']);
  assert.deepEqual(all('[role=radio][tabindex="0"]'), [target]);
  get('#clear-toggle').click();
  target.click();
  point(radio(5));
  target.click();
  assert.deepEqual(stats(), ['3.5 星', '2', '1']);
  assert.equal(get('#preview-line').textContent, '我的评分：3.5 星');
});

test('悬停其他星后用键盘，填充、反馈、单选值与焦点在边界也同步', t => {
  const {get, all, radio, document, key, point, fills} = openDemo(t, lab);
  radio(0.5).click();
  for (const [press, score] of [['ArrowRight', 1], [' ', 1], ['End', 5], ['ArrowRight', 5],
    ['Home', 0.5], ['Delete', 0], [' ', 0.5], ['Backspace', 0]]) {
    point(radio(3.5));
    key(press);
    assert.deepEqual(fills(), Array.from({length: 5}, (_, i) => Math.min(1, Math.max(0, score - i)) * 100 + '%'));
    assert.equal(get('#preview-line').textContent, score ? '我的评分：' + score.toFixed(1) + ' 星' : '尚未评分。');
    assert.equal(get('#feedback').textContent, score ? '已提交评分：' + score.toFixed(1) + ' 星。' : '评分已清零。');
    assert.deepEqual(all('[aria-checked=true]'), score ? [radio(score)] : []);
    assert.equal(document.activeElement, radio(score || 0.5));
  }
});

test('动效星尺十个有效分值与清除的可见结果、播报和滑块读数一致', t => {
  const {document, get, key, fills} = openDemo(t, motion);
  const stars = get('#stars');
  stars.focus();
  for (const [i, word] of ['很差', '很差', '很差', '不太行', '不太行', '一般', '还不错', '很好', '非常好', '完美'].entries()) {
    key('ArrowRight');
    const value = (i + 1) / 2;
    assert.equal(stars.getAttribute('aria-valuenow'), String(value));
    assert.equal(stars.getAttribute('aria-valuetext'), value + ' 分，' + word);
    assert.ok(get('#verdict').textContent.includes(value + ' 分'));
    assert.equal(get('[role=status]').textContent, '已评分 ' + value + ' 分 ' + word);
  }
  assert.ok(get('#plus').disabled);
  key('Home');
  assert.equal(get('#status').textContent, '评分已清除。');
  assert.equal(stars.getAttribute('aria-valuetext'), '未评分');
  get('#plus').click();
  assert.deepEqual(fills(), ['22px', '0px', '0px', '0px', '0px']);
  assert.equal(get('.pop'), null);
  get('#minus').click();
  assert.ok(get('#minus').disabled);
  assert.equal(get('#status').textContent, '评分已清除。');
  key('End');
  get('#clear').click();
  assert.equal(document.activeElement, stars);
  assert.equal(stars.getAttribute('aria-valuenow'), '0');
  assert.match(get('#keys').textContent, /Home.*End/);
});

test('动效星尺按实际星框取半分，留白不改分，降分与同值不重复弹跳', t => {
  const {get, all, point, fills} = openDemo(t, motion, 'light', false);
  const stars = get('#stars');
  const first = get('.star');
  first.getBoundingClientRect = () => ({left: 80, width: 48});
  point(first, 'pointermove', 104);
  assert.deepEqual(fills(), ['22px', '0px', '0px', '0px', '0px']);
  assert.equal(stars.getAttribute('aria-valuenow'), '0');
  point(first, 'click', 104);
  assert.equal(stars.getAttribute('aria-valuenow'), '0.5');
  assert.equal(all('.pop').length, 1);
  point(first, 'click', 105);
  assert.equal(stars.getAttribute('aria-valuenow'), '1');
  point(stars, 'click', 4);
  point(stars, 'click', 129);
  assert.equal(stars.getAttribute('aria-valuenow'), '1');
  point(first, 'click', 105);
  assert.equal(all('.pop').length, 0);
  point(first, 'click', 104);
  assert.equal(all('.pop').length, 0);
});

test('空星描边和金色填充各自对页面底色至少 3∶1', t => {
  const hex = value => value.replace(/^#([a-f\d])([a-f\d])([a-f\d])$/i, '#$1$1$2$2$3$3');
  for (const [path, theme] of [[lab, 'light'], [motion, 'light'], [motion, 'dark']]) {
    const {style} = openDemo(t, path, theme);
    const bg = style(path === lab ? '.card' : 'body').backgroundColor;
    for (const color of [style('#stars .base').stroke, style('#stars .fillwrap svg').fill]) {
      assert.ok(contrastRatio(hex(color), hex(bg)) >= 3, [path, theme, color, bg].join(' '));
    }
  }
});
