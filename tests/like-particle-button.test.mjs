import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const html = readFileSync(new URL('../demos/components/like-particle-button/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openDemo(t, prefersReducedMotion = 'no-preference') {
  const window = new Window({width: 320, settings: {device: {prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script[0], ''));
  document.close();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  window.matchMedia = () => motion;
  window.eval(script[1]);
  const button = document.getElementById('likeBtn');
  const count = document.getElementById('likeCount');
  const live = document.getElementById('live');
  const particles = () => [...button.querySelectorAll('.particle')];
  function setMotion(value) {
    window.happyDOM.settings.device.prefersReducedMotion = value;
    motion.dispatchEvent(new window.Event('change'));
  }
  function checkState(liked) {
    const number = liked ? '129' : '128';
    assert.equal(button.disabled, false);
    assert.equal(button.getAttribute('aria-pressed'), String(liked));
    assert.equal(button.classList.contains('liked'), liked);
    assert.equal(count.textContent, number);
    assert.equal(document.querySelector('.count').textContent, number + ' 个赞');
    assert.equal(live.textContent, liked ? '已点赞，当前 129 个赞' : '已取消点赞，当前 128 个赞');
  }
  function checkMotion(playing) {
    assert.equal(particles().length, playing ? 10 : 0);
    assert.equal(button.classList.contains('pop'), playing);
    assert.equal(count.classList.contains('bump'), playing);
  }
  return {document, button, particles, checkState, checkMotion, setMotion};
}

// 在撤销前订阅 finished，区分主动取消与只摘掉 DOM、任由动画继续。
function expectCancellation(nodes) {
  return Promise.all(nodes.map(node => assert.rejects(node.getAnimations()[0].finished, {name: 'AbortError'})));
}

test('快速撤销同步停止两处弹跳和全部粒子，旧回调迟到也不会误删再赞的粒子', async t => {
  const {document, button, particles, checkState, checkMotion} = openDemo(t);
  assert.match(document.querySelector('.like-wrap .muted').textContent, /示例/);
  assert.equal(document.querySelector('.count').textContent, '128 个赞');
  assert.equal(document.getElementById('live').getAttribute('role'), 'status');
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  button.focus();
  button.click();
  checkState(true);
  checkMotion(true);
  const old = particles();
  const callbacks = old.map(node => node.getAnimations()[0].onfinish);
  const cancelled = expectCancellation(old);
  button.click();
  checkState(false);
  checkMotion(false);
  button.click();
  const current = particles();
  for (const finish of callbacks) finish();
  await cancelled;
  checkState(true);
  checkMotion(true);
  assert.ok(old.every(node => !node.isConnected));
  assert.ok(current.every(node => node.isConnected));
  assert.equal(document.activeElement, button);
  for (const node of current) node.getAnimations()[0].finish();
  assert.equal(particles().length, 0);
  checkState(true);
  button.click();
  checkState(false);
  checkMotion(false);
});

test('部分粒子已结束时仍能立即撤销，连续十次切换始终只有一组或零组', async t => {
  const {button, particles, checkState, checkMotion} = openDemo(t);
  for (let i = 0; i < 5; i++) {
    button.click();
    checkState(true);
    checkMotion(true);
    for (const node of particles().slice(0, 5)) node.getAnimations()[0].finish();
    assert.equal(particles().length, 5);
    const cancelled = expectCancellation(particles());
    button.click();
    checkState(false);
    checkMotion(false);
    await cancelled;
  }
});

test('初始和中途开启减动效均不弹跳，恢复动效不会补播', async t => {
  const {button, particles, setMotion, checkState, checkMotion} = openDemo(t, 'reduce');
  button.click();
  checkState(true);
  checkMotion(false);
  button.click();
  checkState(false);
  checkMotion(false);
  setMotion('no-preference');
  button.click();
  checkMotion(true);
  const cancelled = expectCancellation(particles());
  setMotion('reduce');
  checkState(true);
  checkMotion(false);
  await cancelled;
  setMotion('no-preference');
  checkMotion(false);
  button.click();
  checkState(false);
  checkMotion(false);
});
