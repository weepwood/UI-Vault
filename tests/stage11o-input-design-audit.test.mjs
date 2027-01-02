import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Window } from 'happy-dom';

async function openDemo(t, path, settings = {}, prepare) {
  const html = await readFile(new URL(`../${path}`, import.meta.url), 'utf8');
  const window = new Window({ width: 320, height: 740, settings });
  t.after(() => window.happyDOM.close());
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  window.document.write(html.replace(/<script>[\s\S]*?<\/script>/, ''));
  window.document.close();
  if (prepare) prepare(window);
  window.eval(script);
  return window;
}

function key(window, element, value) {
  const event = new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true, `${value} should be handled`);
}

test('11O range-slider-wave 拖动读数与 aria 同步，运行中切入 reduced-motion 会立即落平', async t => {
  let motion;
  const window = await openDemo(t, 'demos/components/range-slider-wave/index.html', {
    device: { prefersReducedMotion: 'no-preference' }
  }, currentWindow => {
    const originalMatchMedia = currentWindow.matchMedia.bind(currentWindow);
    currentWindow.matchMedia = query => {
      motion = originalMatchMedia(query);
      return motion;
    };
  });
  const { document } = window;
  const hit = document.getElementById('hit');
  const thumb = document.getElementById('thumb');
  hit.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 56, right: 200, bottom: 56 });
  hit.setPointerCapture = () => {};
  let frames = [];
  let frameId = 0;
  window.requestAnimationFrame = callback => {
    const id = ++frameId;
    frames.push([id, callback]);
    return id;
  };
  window.cancelAnimationFrame = id => { frames = frames.filter(([frameId]) => frameId !== id); };
  const flushFrame = () => {
    const batch = frames;
    frames = [];
    for (const [, callback] of batch) callback(16);
  };

  hit.dispatchEvent(new window.PointerEvent('pointerdown', {
    bubbles: true, pointerId: 1, isPrimary: true, button: 0, clientX: 100
  }));
  hit.dispatchEvent(new window.PointerEvent('pointermove', {
    bubbles: true, pointerId: 1, isPrimary: true, clientX: 160
  }));
  assert.equal(thumb.getAttribute('aria-valuenow'), '80');
  assert.match(document.getElementById('readout').textContent, /当前值 80/);
  flushFrame();
  const waveY = () => [...document.getElementById('base').getAttribute('d').matchAll(/ ([\d.]+)/g)]
    .map(match => Number(match[1]));
  assert.ok(waveY().some(y => y < 28), 'dragging should raise the wave');

  window.happyDOM.settings.device.prefersReducedMotion = 'reduce';
  motion.dispatchEvent(new window.Event('change'));
  assert.equal(document.getElementById('bubble').style.bottom, 'calc(100% + 16.0px)');
  assert.ok(waveY().every(y => y === 28));
  assert.equal(frames.length, 0, 'reduced-motion should cancel the pending frame');
  hit.dispatchEvent(new window.PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: 160 }));
  flushFrame();
  assert.equal(document.getElementById('readout').textContent, '当前值 80');
  key(window, thumb, 'Home');
  flushFrame();
  assert.ok(waveY().every(y => y === 28));
  assert.equal(document.getElementById('readout').textContent, '当前值 0');
});

test('11O segmented-control-lab 边界按键保留焦点，指示器节点稳定，移除自定义后回退段可见', async t => {
  const window = await openDemo(t, 'demos/curated/segmented-control-lab/index.html');
  const { document } = window;
  const track = document.getElementById('seg-track');
  const day = () => track.querySelector('[data-index="0"]');
  const year = () => track.querySelector('[data-index="4"]');
  day().focus();
  key(window, day(), 'End');
  assert.equal(document.activeElement, year());
  key(window, year(), 'ArrowRight');
  assert.equal(document.activeElement, year(), 'right boundary must not blur the radio');
  key(window, year(), 'Home');
  assert.equal(document.activeElement, day());
  key(window, day(), 'ArrowLeft');
  assert.equal(document.activeElement, day(), 'left boundary must not blur the radio');

  const indicator = track.querySelector('.seg-indicator');
  const before = indicator.style.left;
  track.querySelector('[data-index="1"]').click();
  assert.equal(track.querySelector('.seg-indicator'), indicator, 'indicator should be reused for transitions');
  assert.notEqual(indicator.style.left, before);

  const customToggle = document.getElementById('custom-toggle');
  customToggle.click();
  track.querySelector('[data-index="5"]').click();
  // happy-dom 没有布局，模拟 320px 下已滚到右端的轨道。
  const wrap = track.parentElement;
  wrap.scrollLeft = 210;
  wrap.getBoundingClientRect = () => ({ left: 33, right: 287 });
  day().getBoundingClientRect = () => ({ left: 37 - wrap.scrollLeft, right: 125 - wrap.scrollLeft });
  customToggle.focus();
  customToggle.click();
  assert.equal(document.activeElement, customToggle, 'removing a segment keeps the operation focus');
  assert.equal(document.querySelector('[data-index="5"]'), null);
  assert.equal(document.querySelector('[data-index="0"]').getAttribute('aria-checked'), 'true');
  assert.ok(day().getBoundingClientRect().left >= wrap.getBoundingClientRect().left);
  assert.equal(document.getElementById('feedback').textContent.match(/日视图/g)?.length, 1);
});

test('11O segmented-control-lab 手动模式只聚焦自定义后移除，已提交的年视图仍在可视区', async t => {
  const window = await openDemo(t, 'demos/curated/segmented-control-lab/index.html');
  const { document } = window;
  const track = document.getElementById('seg-track');
  const wrap = track.parentElement;
  const toggle = document.getElementById('custom-toggle');
  const year = track.querySelector('[data-index="4"]');
  document.getElementById('activation-toggle').click();
  toggle.click();
  year.click();
  key(window, year, 'End');
  assert.equal(document.activeElement.dataset.index, '5');
  wrap.scrollLeft = 210;
  wrap.getBoundingClientRect = () => ({ left: 33, right: 287 });
  for (const [index, left] of [[0, 37], [4, 405]]) {
    track.querySelector(`[data-index="${index}"]`).getBoundingClientRect = () => ({
      left: left - wrap.scrollLeft, right: left + 88 - wrap.scrollLeft
    });
  }
  toggle.focus();
  toggle.click();
  assert.equal(document.activeElement, toggle);
  assert.equal(year.getAttribute('aria-checked'), 'true');
  assert.equal(year.tabIndex, 0);
  assert.ok(year.getBoundingClientRect().right <= wrap.getBoundingClientRect().right);
  assert.match(document.getElementById('feedback').textContent, /年视图/);
});

test('11O slider-lab 保留全部刻度，窄屏仅主刻度可操作，回到桌面恢复次刻度', async t => {
  let media;
  const window = await openDemo(t, 'demos/curated/slider-lab/index.html', {}, w => {
    // happy-dom 将逗号分隔的媒体条件当作 AND。这里单独模拟宽度条件，组合查询由 Chromium 验证。
    const matchMedia = w.matchMedia.bind(w);
    w.matchMedia = query => {
      media = matchMedia(query.split(',')[0]);
      return media;
    };
  });
  const { document } = window;
  assert.equal(media.matches, true);
  for (const [id, labels] of [
    ['temp', [-10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40]],
    ['humidity', [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]],
    ['exposure', [-3, -2, -1, 0, 1, 2, 3]]
  ]) {
    const ticks = [...document.querySelectorAll(`[data-tick="${id}"]`)];
    assert.deepEqual(ticks.map(tick => tick.textContent), labels.map(String));
    ticks.forEach((tick, i) => {
      const major = i % 2 === 0;
      assert.ok(tick.classList.contains(major ? 'major' : 'minor'));
      assert.equal(tick.tabIndex, major ? 0 : -1);
      assert.equal(tick.getAttribute('aria-disabled'), major ? null : 'true');
    });
  }
  const minor = document.querySelector('[data-tick="temp"][data-value="5"]');
  const thumb = document.getElementById('thumb-temp');
  minor.click();
  assert.equal(thumb.getAttribute('aria-valuenow'), '18');
  document.querySelector('[data-tick="temp"][data-value="0"]').click();
  assert.equal(thumb.getAttribute('aria-valuenow'), '0');
  window.happyDOM.setWindowSize({ width: 1440, height: 900 });
  assert.equal(media.matches, false);
  media.dispatchEvent(new window.Event('change'));
  for (const tick of document.querySelectorAll('[data-tick]')) {
    assert.equal(tick.tabIndex, 0);
    assert.equal(tick.hasAttribute('aria-disabled'), false);
  }
  minor.click();
  assert.equal(thumb.getAttribute('aria-valuenow'), '5');
});

test('11O slider-lab 快速调节后实时区补发末值，与可见读数和 ARIA 一致', async t => {
  const window = await openDemo(t, 'demos/curated/slider-lab/index.html');
  const { document } = window;
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  window.Date = Date;
  window.setTimeout = setTimeout;
  window.clearTimeout = clearTimeout;
  const live = document.getElementById('live');
  const thumb = document.getElementById('thumb-temp');
  thumb.focus();
  key(window, thumb, 'ArrowRight');
  t.mock.timers.tick(30);
  assert.match(live.textContent, /18\.5°C/);
  key(window, thumb, 'ArrowRight');
  assert.equal(thumb.getAttribute('aria-valuenow'), '19');
  assert.equal(thumb.getAttribute('aria-valuetext'), '19 摄氏度');
  assert.equal(document.getElementById('value-temp').textContent, '19°C');
  t.mock.timers.tick(370);
  t.mock.timers.tick(30);
  assert.match(live.textContent, /19°C/);
  assert.equal(live.textContent, document.getElementById('feedback').textContent);
});
