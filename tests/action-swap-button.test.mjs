import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/components/action-swap-button/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openButton(t, {width = 1280, prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const style = selector => window.getComputedStyle(get(selector));
  const rules = [...document.styleSheets[0].cssRules].flatMap(rule => rule.cssRules?.length ? [...rule.cssRules] : rule);
  function css(selector) {
    const rule = rules.find(entry => entry.selectorText === selector);
    assert.ok(rule, `缺少样式规则 ${selector}`);
    return rule.style;
  }
  return {document, get, style, css, button: get('#swapBtn')};
}

test('状态切换按钮连续反向点击时，计数和播报立即同步，焦点不丢失', t => {
  const {button, document, get, style} = openButton(t);
  const track = get('.swap-inner');
  assert.equal(button.type, 'button');
  assert.equal(get('#live').getAttribute('role'), 'status');
  assert.equal(get('#live').getAttribute('aria-atomic'), 'true');
  assert.equal(document.querySelectorAll('[role="status"],[aria-live]').length, 1);
  assert.equal(get('.next-step').textContent, '再按一次移出清单');
  assert.ok(!get('#live').contains(get('.next-step')));
  const changes = new document.defaultView.MutationObserver(() => {});
  changes.observe(get('#live'), {subtree: true, childList: true});
  assert.equal(style('#listCount').fontVariantNumeric, 'tabular-nums');
  assert.equal(get('.swap-surface').getAttribute('aria-hidden'), 'true');
  button.focus();
  assert.equal(style('#swapBtn').outlineStyle, 'solid');

  // 两轮各 11 次，逐次检查反向目标，不等待动画完成。
  for (let i = 0; i <= 22; i++) {
    if (i) button.click();
    const added = i % 2 === 1;
    assert.equal(button.getAttribute('aria-pressed'), String(added));
    assert.equal(button.getAttribute('aria-label'), '添加到清单');
    assert.equal(get('#listCount').textContent, added ? '4' : '3');
    assert.equal(get('#live').textContent, `清单中有 ${added ? 4 : 3} 篇文章`);
    // happy-dom 会将 textContent 替换拆成移除和插入，逐次核对写入的结果。
    const updates = changes.takeRecords().flatMap(record => Array.from(record.addedNodes, node => node.textContent));
    assert.deepEqual(updates, i ? [added ? '4' : '3'] : []);
    assert.ok(document.activeElement === button && get('.swap-inner') === track);
  }
  changes.disconnect();
});

test('两行各自居中，共用窗口行高，按压不改变外层命中区域', t => {
  const {get, css, style} = openButton(t, {width: 320});
  const track = get('.swap-inner');
  assert.equal(track.children.length, 2);
  assert.match(track.firstElementChild.textContent, /添加到清单/);
  assert.match(track.lastElementChild.textContent, /已添加/);
  assert.equal(css('.swap-window').overflow, 'hidden');
  assert.equal(css('.swap-window').height, 'var(--row)');
  assert.equal(css('.swap-inner').gridAutoRows, css('.swap-window').height);
  assert.equal(style('.swap-face').justifyContent, 'center');
  assert.ok(parseFloat(style('.swap-surface').minHeight) >= 48);
  assert.equal(style('.swap-surface').pointerEvents, 'none');
});

// happy-dom 会缓存后代样式。每轮连点使用独立文档，完成后再读取轨道与图标的目标值。
for (const clicks of [11, 22]) {
  test(`连续点击 ${clicks} 次后图文停在同一行，减少动效时目标一致`, t => {
    const added = clicks % 2 === 1;
    for (const prefersReducedMotion of ['no-preference', 'reduce']) {
      const {button, get, style} = openButton(t, {width: 320, prefersReducedMotion});
      const article = get('#article');
      assert.match(article.textContent, /^示例文章《.+》$/);
      article.textContent = `示例文章《${'下雨天LongTitle'.repeat(12)}》`;
      for (let i = 0; i < clicks; i++) button.click();
      assert.equal(button.getAttribute('aria-describedby'), article.id);
      assert.equal(style('main').overflowWrap, 'anywhere');
      assert.equal(style('.next-step').visibility, added ? 'visible' : 'hidden');
      assert.equal(style('.swap-inner').transform, added ? 'translateY(-50%)' : 'translateY(0)');
      assert.equal(style('.plus').opacity, added ? '0' : '1');
      assert.equal(style('.check').opacity, added ? '1' : '0');
      if (prefersReducedMotion === 'reduce') {
        for (const selector of ['.swap-surface', '.swap-inner', '.plus', '.check']) {
          assert.equal(style(selector).transition, 'none');
        }
        assert.equal(style('.swap-surface').transform, 'none');
      }
    }
  });
}

test('原生禁用态保留已选状态，恢复后可以继续移除', t => {
  const {button, get, style} = openButton(t);
  button.click();
  button.disabled = true;
  button.click();
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(get('#listCount').textContent, '4');
  assert.equal(style('#swapBtn').cursor, 'not-allowed');
  assert.equal(style('.swap-surface').boxShadow, 'none');
  button.disabled = false;
  button.click();
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.equal(get('#listCount').textContent, '3');
});

test('两层阴影悬停时扩大、按下时收紧，反馈遵循三档时长', t => {
  const {css, style} = openButton(t);
  // happy-dom 不模拟指针伪类，从 CSSOM 读取实际发布的状态规则。
  const rest = css('.swap-surface');
  const hover = css('.swap-btn:enabled:hover .swap-surface');
  const active = css('.swap-btn:enabled:active .swap-surface');
  const blur = state => state.boxShadow.split(',').map(layer => parseFloat(layer.trim().split(/\s+/)[2]));
  const [down, normal, raised] = [active, rest, hover].map(blur);
  assert.equal(normal.length, 2);
  for (const [i, radius] of normal.entries()) {
    assert.ok(down[i] < radius && radius < raised[i]);
  }
  assert.equal(css('.swap-btn:enabled:hover .swap-surface::before').opacity, '1');
  assert.match(hover.transform, /translateY\(-/);
  const scale = Number(active.transform.match(/scale\(([\d.]+)\)/)[1]);
  assert.ok(scale >= .94 && scale <= .97);
  assert.equal(active.transitionDuration, 'var(--motion-fast)');
  assert.match(style('.swap-surface').transition, /transform 160ms.*box-shadow 120ms/);
  assert.match(style('.swap-inner').transition, /transform 220ms/);
  assert.match(style('.swap-ico').transition, /opacity 160ms.*transform 220ms/);
});

test('浅深主题中两态的常规与悬停底色、禁用态、说明文字均达 AA', t => {
  const {button, style} = openButton(t);
  // happy-dom 保留 light-dark()，分别校验浅色和深色分支。
  function readable(foreground, background, target = ':root') {
    const ink = style(':root').getPropertyValue(foreground).match(/#[\da-f]{6}/gi);
    const fill = style(target).getPropertyValue(background).match(/#[\da-f]{6}/gi);
    assert.equal(ink.length, 2);
    assert.equal(fill.length, 2);
    for (const [i, color] of ink.entries()) {
      const ratio = contrastRatio(color, fill[i]);
      assert.ok(ratio >= 4.5, `${color} / ${fill[i]} 对比度仅 ${ratio.toFixed(2)}:1`);
    }
  }
  for (const fill of ['--fill', '--hover-fill']) readable('--on', fill, '#swapBtn');
  button.click();
  for (const fill of ['--fill', '--hover-fill']) readable('--accent', fill, '#swapBtn');
  readable('--muted', '--disabled');
  readable('--muted', '--bg');
});
