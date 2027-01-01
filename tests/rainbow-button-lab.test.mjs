import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const html = readFileSync(new URL('../demos/curated/rainbow-button-lab/index.html', import.meta.url), 'utf8');
const [script, source] = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t, reduced = false) {
  const window = new Window({width: 320});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  document.write(html.replace(script, ''));
  document.close();
  const get = id => document.getElementById(id);
  const media = new window.EventTarget();
  media.matches = reduced;
  window.matchMedia = () => media;
  const frames = new Map();
  let id = 0;
  window.requestAnimationFrame = fn => {
    frames.set(++id, fn);
    return id;
  };
  window.cancelAnimationFrame = key => frames.delete(key);
  window.eval(source);
  function tick(ts) {
    assert.equal(frames.size, 1);
    const [callback] = frames.values();
    frames.clear();
    callback(ts);
  }
  function reduce(matches) {
    media.dispatchEvent(Object.assign(new window.Event('change'), {matches}));
  }
  function input(name, value) {
    get(name).value = String(value);
    get(name).dispatchEvent(new window.Event('input'));
  }
  const angle = () => parseFloat(get('preview').style.getPropertyValue('--angle'));
  return {window, get, tick, frames, reduce, input, angle};
}

test('彩虹预览和禁用对照先于调参，主按钮有独立焦点线和点按说明', t => {
  const {window, get} = openLab(t);
  const {document} = window;
  assert.deepEqual([...document.querySelectorAll('button,input')].map(n => n.id),
    ['rainbowBtn', 'disabledBtn', 'glowBtn', 'dirBtn', 'rotate', 'bw']);
  assert.doesNotMatch(document.querySelector('main').textContent, /angleDeg|状态口径|clickCount|blockedCount/);
  assert.match(get('previewTitle').textContent, /点按预览/);
  assert.match(get('rainbowBtn').getAttribute('aria-describedby'), /previewTitle.*previewResult/);
  for (const id of ['glowBtn', 'dirBtn']) {
    assert.ok(parseFloat(window.getComputedStyle(get(id)).minHeight) >= 44);
  }
  get('rainbowBtn').focus();
  const css = window.getComputedStyle(get('rainbowBtn'));
  assert.equal(css.outlineColor, '#fff');
  assert.ok(parseFloat(css.outlineOffset) >= 3);
  assert.match(css.boxShadow, /#101319/);
});

test('边框伪元素与光晕继承同一角度，旋转和点按均服从当前方向', t => {
  const {get, angle, tick} = openLab(t);
  // Happy DOM 不计算伪元素样式，实际渐变和合成像素另用 Chromium 核对。
  assert.match(html, /@property --angle\s*\{[^}]*inherits:\s*true/);
  assert.match(html, /\.rb-glow,button\.rainbow::before\{[^}]*conic-gradient\(from var\(--angle/);
  for (const id of ['glowLayer', 'rainbowBtn']) assert.equal(get(id).parentElement, get('preview'));
  const direction = (label, reversed) => {
    assert.equal(get('dirBtn').textContent, label);
    assert.equal(get('dirBtn').getAttribute('aria-pressed'), String(reversed));
    assert.equal(get('sampleState').textContent, label + ' · 光晕开');
  };
  direction('顺时针', false);
  tick(0);
  tick(100);
  assert.equal(angle(), 10);
  get('dirBtn').click();
  direction('逆时针', true);
  tick(150);
  assert.equal(angle(), 5);
  get('rainbowBtn').click();
  assert.equal(angle(), 335);
  get('dirBtn').click();
  direction('顺时针', false);
  get('rainbowBtn').click();
  assert.equal(angle(), 5);
  assert.equal(get('statClick').textContent, '2');
});

test('光晕开关与样本同步，厚薄、时长和悬停只改变相应的效果', t => {
  const {window, get, input, angle, tick} = openLab(t);
  for (const on of [false, true]) {
    get('glowBtn').click();
    const label = on ? '光晕开' : '光晕关';
    assert.equal(get('glowBtn').getAttribute('aria-pressed'), String(on));
    assert.equal(get('glowBtn').textContent, label);
    assert.equal(get('sampleState').textContent, '顺时针 · ' + label);
    assert.equal(get('glowLayer').classList.contains('on'), on);
  }
  const btn = get('rainbowBtn');
  for (const width of [2, 6]) {
    input('bw', width);
    assert.equal(btn.style.getPropertyValue('--bw'), width + 'px');
    assert.equal(get('bw').getAttribute('aria-valuetext'), width + ' 像素');
  }
  input('rotate', 1200);
  tick(0);
  btn.dispatchEvent(new window.PointerEvent('pointerenter', {pointerType: 'mouse'}));
  tick(100);
  assert.equal(angle(), 48);
  assert.equal(get('statSpeed').textContent, '1.6×');
  btn.dispatchEvent(new window.PointerEvent('pointerleave'));
  input('rotate', 9000);
  tick(200);
  assert.equal(angle(), 52);
  assert.equal(get('statSpeed').textContent, '1.0×');
});

test('禁用样本不启动预览，外层只累加并播报拦截结果', t => {
  const {window, get, angle} = openLab(t);
  const disabled = get('disabledBtn');
  assert.equal(disabled.disabled, true);
  assert.equal(window.getComputedStyle(disabled).pointerEvents, 'none');
  disabled.click();
  assert.equal(get('statBlocked').textContent, '0');
  get('disabledSample').click();
  get('disabledSample').click();
  assert.equal(get('blockedResult').getAttribute('aria-live'), 'polite');
  assert.match(get('blockedResult').textContent, /已拦截 2 次/);
  assert.equal(get('statClick').textContent, '0');
  assert.equal(angle(), 0);
});

test('减少动效时没有待执行帧，连续点按只计次，动态切换可停可恢复', t => {
  const {get, reduce, frames, angle, tick} = openLab(t, true);
  for (let i = 1; i <= 5; i++) {
    get('rainbowBtn').click();
    assert.equal(get('statClick').textContent, String(i));
    assert.match(get('previewResult').textContent, /角度不变/);
    assert.equal(angle(), 120);
    assert.equal(get('statAngle').textContent, '120°');
    assert.equal(get('statSpeed').textContent, '0.0×');
    assert.equal(frames.size, 0);
  }
  get('dirBtn').click();
  get('glowBtn').click();
  assert.equal(get('sampleState').textContent, '固定 120° · 光晕关');
  reduce(false);
  assert.equal(get('sampleState').textContent, '逆时针 · 光晕关');
  tick(1000);
  tick(1100);
  assert.equal(angle(), 110);
  reduce(true);
  assert.equal(frames.size, 0);
  assert.equal(angle(), 120);
  reduce(false);
  tick(9000);
  assert.equal(angle(), 120);
  assert.equal(frames.size, 1);
});
