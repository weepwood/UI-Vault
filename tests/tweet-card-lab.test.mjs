import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/tweet-card-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openCard(t, {theme = 'light', width = 1280, prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const style = selector => window.getComputedStyle(get(selector));
  const click = (...ids) => ids.forEach(id => document.getElementById(id).click());
  function input(id, value) {
    const field = document.getElementById(id);
    field.value = value;
    field.dispatchEvent(new window.Event('input', {bubbles: true}));
  }
  if (theme === 'dark') click('themeBtn');
  return {document, get, style, click, input};
}

for (const theme of ['light', 'dark']) {
  test(`tweet-card-lab ${theme} 主题点赞与取消后的数字在三种底色上均达到 AA`, t => {
    // happy-dom 会缓存后代样式，每种终态独立操作后再取样。
    const weights = [];
    for (const liked of [false, true]) {
      const {get, style, click} = openCard(t, {theme});
      click('likeBtn');
      if (!liked) click('likeBtn');
      const card = style('#tweetCard');
      const number = style('#mLikes');
      const heart = style('.heart');
      assert.equal(get('#tweetCard').dataset.theme, theme);
      assert.equal(card.backgroundColor, theme === 'light' ? '#ffffff' : '#15202b');
      assert.equal(get('#likeBtn').getAttribute('aria-pressed'), String(liked));
      assert.equal(number.fontVariantNumeric, 'tabular-nums');
      assert.equal(heart.fill.toLowerCase(), liked ? 'currentcolor' : 'none');
      if (liked) {
        assert.equal(heart.color, '#f91880');
        assert.notEqual(number.color, heart.color);
      }
      weights.push(Number(number.fontWeight));
      for (const bg of [card.backgroundColor, card.getPropertyValue('--like-hover'), card.getPropertyValue('--like-active')]) {
        const ratio = contrastRatio(number.color, bg);
        assert.ok(ratio >= 4.5, `${theme} ${number.color} / ${bg} 对比度仅 ${ratio.toFixed(2)}:1`);
      }
    }
    assert.ok(weights[1] > weights[0], '已赞数字应加粗');
  });
}

test('tweet-card-lab 原始数跨分界、反向点击和归零均同步状态与派生数', t => {
  const {get, click, input} = openCard(t);
  for (const [raw, formatted] of [[999, '999'], [1000, '1k'], [10500, '1.1万'], [999950, '100万']]) {
    input('fLikes', raw);
    assert.equal(get('#mLikes').textContent, formatted);
    assert.equal(get('#likesDerived').textContent, formatted);
  }
  input('fLikes', 999);
  click('likeBtn');
  assert.equal(get('#fLikes').value, '1000');
  assert.equal(get('#statLikes').textContent, '1000 → 1k');
  assert.equal(get('#mLikes').textContent, '1k');
  assert.match(get('#live').textContent, /已点赞/);
  click('likeBtn');
  assert.equal(get('#mLikes').textContent, '999');
  assert.match(get('#live').textContent, /已取消/);
  click('likeBtn');
  input('fLikes', 0);
  assert.equal(get('#likeBtn').getAttribute('aria-pressed'), 'false');
  assert.equal(get('#mLikes').textContent, '0');
});

test('tweet-card-lab 骨架按相同顺序占位，跟随内容、徽章和操作行，退出后保留点赞', t => {
  const {get, click, input} = openCard(t, {width: 320});
  const real = get('#tweetReal');
  const skeleton = get('#tweetSkeleton');
  input('fName', '观测站'.repeat(10));
  input('fHandle', '@yunling_obs');
  click('likeBtn', 'loadingBtn');
  assert.ok(real.hidden && !skeleton.hidden);
  assert.equal(get('#tweetCard').getAttribute('aria-busy'), 'true');
  assert.equal(skeleton.getAttribute('aria-hidden'), 'true');
  assert.equal(skeleton.querySelector('button'), null);
  assert.deepEqual([...skeleton.children].map(node => node.className), [...real.children].map(node => node.className));
  assert.equal(get('#skName').textContent.length, 24);
  assert.equal(get('#skName').textContent, get('#twName').textContent);
  assert.equal(get('#skHandle').textContent, real.querySelector('.t-handle').textContent);
  assert.equal(get('#skBody').textContent, get('#twBody').textContent);
  assert.equal(get('#skTime').textContent, get('#twTime').textContent);
  assert.equal(get('#skActions').children.length, get('#twActions').children.length);
  click('actionsBtn', 'badgeBtn', 'themeBtn');
  assert.ok(get('#skActions').hidden && get('#twActions').hidden);
  assert.ok(get('#skBadge').hidden);
  input('fName', '新作者');
  assert.equal(get('#skName').textContent, '新作者');
  click('actionsBtn', 'loadingBtn');
  assert.ok(!real.hidden && skeleton.hidden && !get('#twActions').hidden);
  assert.equal(get('#tweetCard').getAttribute('aria-busy'), 'false');
  assert.equal(get('#tweetCard').dataset.theme, 'dark');
  assert.equal(get('#likeBtn').getAttribute('aria-pressed'), 'true');
  assert.equal(get('#fLikes').value, '12801');
  assert.equal(get('#twName').textContent, '新作者');
});

test('tweet-card-lab 操作区保留触控尺寸、键盘焦点、三档动效与减少动效', t => {
  const {document, get, style, click} = openCard(t);
  const button = get('#likeBtn');
  button.focus();
  assert.equal(style('#likeBtn').outlineStyle, 'solid');
  assert.equal(button.getAttribute('aria-describedby'), 'mLikes');
  for (const action of document.querySelectorAll('#twActions button')) {
    const css = document.defaultView.getComputedStyle(action);
    assert.ok(parseFloat(css.minWidth) >= 44 && parseFloat(css.minHeight) >= 44);
    assert.ok(action.getAttribute('aria-label'));
    assert.match(css.transition, /background-color 120ms.*transform 160ms/);
  }
  assert.match(style('.heart').transition, /transform 220ms/);
  click('likeBtn');
  assert.ok(document.activeElement === button);
  const reduced = openCard(t, {prefersReducedMotion: 'reduce'});
  reduced.click('likeBtn');
  for (const selector of ['#likeBtn', '.heart', '#themeBtn']) {
    assert.equal(reduced.style(selector).transition, 'none');
    assert.equal(reduced.style(selector).transform, 'none');
  }
  assert.equal(reduced.get('#likeBtn').getAttribute('aria-pressed'), 'true');
});
