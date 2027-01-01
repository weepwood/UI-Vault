import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const html = readFileSync(new URL('../demos/components/magnetic-button/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openDemo(t, prefersReducedMotion = 'no-preference') {
  const window = new Window({settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  const get = selector => document.querySelector(selector);
  const button = get('#magnet');
  const zone = get('#zone');
  // 静止中心 (320, 120)，保留上帧位移，验证脚本以静止中心判断感应距离。
  const offset = () => parseFloat(button.style.transform.slice('translate('.length) || '0');
  button.getBoundingClientRect = () => ({left: 254 + offset(), top: 92, width: 132, height: 56});
  let frame;
  window.requestAnimationFrame = callback => { frame = callback; return 1; };
  window.eval(script[1]);
  function settle() {
    for (let i = 0; i < 160 && frame; i++) {
      const next = frame;
      frame = null;
      next();
    }
    assert.ok(!frame);
    return offset();
  }
  function move(dx) {
    zone.dispatchEvent(new window.PointerEvent('pointermove', {clientX: 320 + dx, clientY: 120}));
    return settle();
  }
  return {get, button, zone, move, settle, document, window};
}

test('磁吸提示区分靠近和轻点，只有实际触发才更新次数', t => {
  const {get, button, zone, move, settle, document, window} = openDemo(t);
  assert.equal(get('.pointer-hint').textContent, '把指针移近按钮试试');
  assert.equal(get('.tap-hint').textContent, '轻点按钮查看次数');
  assert.equal(button.textContent, '试点一次');
  assert.equal(move(232), 0);
  assert.ok(Math.abs(move(130) - 23.712) < .01);
  assert.ok(Math.abs(move(77) - 20.25) < .01);
  const count = get('output#count');
  assert.equal(count.textContent, '已触发 0 次');
  button.focus();
  button.click();
  zone.dispatchEvent(new window.Event('pointerleave'));
  assert.equal(settle(), 0);
  assert.equal(count.textContent, '已触发 1 次');
  assert.equal(document.activeElement, button);
  assert.doesNotMatch(get('.row').textContent, /虚线|点击语义/);
});

test('减少动效时靠近无位移，连续试点仍可计数', t => {
  const {button, get, move} = openDemo(t, 'reduce');
  assert.equal(move(77), 0);
  assert.equal(button.style.transform, '');
  assert.equal(button.firstElementChild.style.transform, '');
  button.click();
  button.click();
  assert.equal(get('#count').textContent, '已触发 2 次');
});
