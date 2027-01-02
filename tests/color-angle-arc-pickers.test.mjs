import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Window} from 'happy-dom';

function openDemo(t, path) {
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const [tag, script] = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 320, height: 700, settings: {device: {prefersReducedMotion: 'reduce'}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(tag, ''));
  document.close();
  window.eval(script);
  const get = selector => {
    const el = document.querySelector(selector);
    assert.ok(el, selector);
    return el;
  };
  const key = (element, key) => element.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true})
  );
  return {window, document, get, key};
}

test('色板上下移动五列，移焦保留单选，Esc 收起后回到触发器', t => {
  const {get, key, document} = openDemo(t, 'components/animated-color-selector');
  const trigger = get('#trigger');
  trigger.click();
  const colors = [...document.querySelectorAll('.swatch')];
  assert.equal(colors.length, 10);
  colors[0].focus();
  for (const [action, index] of [['ArrowDown', 5], ['End', 9], ['ArrowUp', 4], ['Home', 0]]) {
    key(document.activeElement, action);
    assert.equal(document.activeElement, colors[index]);
    assert.deepEqual(colors.filter(el => el.tabIndex === 0), [colors[index]]);
    assert.deepEqual(colors.filter(el => el.getAttribute('aria-checked') === 'true'), [colors[index]]);
    get('.fmt').focus();
    assert.equal(colors[index].getAttribute('aria-checked'), 'true');
    colors[index].focus();
  }
  key(document.activeElement, 'Escape');
  assert.equal(document.activeElement, trigger);
  assert.ok(get('#palwrap').inert);
});

function picker(t) {
  const demo = openDemo(t, 'components/color-picker-pro');
  const {window, get} = demo;
  const writes = [];
  Object.defineProperty(window.navigator, 'clipboard', {value: {
    writeText(text) {
      return new window.Promise((resolve, reject) => writes.push({text, resolve, reject}));
    }
  }});
  function adjust(selector, value) {
    const input = get(selector);
    input.value = String(value);
    input.dispatchEvent(new window.Event('input', {bubbles: true}));
  }
  return {...demo, writes, adjust, status: () => get('#status').textContent};
}

test('复制被拒时可手动取当前 RGBA，调透明度、色相或圆点后清除新旧反馈', async t => {
  const {get, key, writes, adjust, status} = picker(t);
  const rgba = get('.fmt:last-child');
  adjust('#alpha', 48);
  assert.equal(get('#alphaValue').textContent, '48%');
  rgba.click();
  assert.equal(writes[0].text, 'rgba(46, 81, 163, 0.48)');
  writes[0].reject();
  await Promise.resolve();
  assert.equal(get('#manual').textContent, writes[0].text);
  assert.match(status(), /手动复制/);
  adjust('#alpha', 20);
  assert.equal(status(), '');
  rgba.click();
  assert.equal(writes[1].text, 'rgba(46, 81, 163, 0.20)');
  writes[1].resolve();
  await Promise.resolve();
  assert.equal(status(), '已复制 ' + writes[1].text);
  adjust('#hue', 120);
  assert.equal(status(), '');
  rgba.click();
  writes[2].reject();
  await Promise.resolve();
  assert.match(status(), /手动复制/);
  key(get('#svthumb'), 'ArrowUp');
  assert.equal(status(), '');
});

test('换色再换回、连续复制不同格式都丢弃过期的异步成功和失败', async t => {
  const {writes, get, adjust, status} = picker(t);
  get('.fmt').click();
  get('.fmt:last-child').click();
  adjust('#alpha', 30);
  adjust('#alpha', 100);
  writes[1].resolve();
  writes[0].reject();
  await Promise.resolve();
  assert.equal(status(), '');
  get('.fmt').click();
  get('.fmt:nth-child(2)').click();
  writes[3].resolve();
  await Promise.resolve();
  assert.equal(status(), '已复制 rgb(46, 81, 163)');
  writes[2].reject();
  await Promise.resolve();
  assert.equal(status(), '已复制 rgb(46, 81, 163)');
});

test('主指针越界松手后圆点可立即微调，其他指针与已取消的拖动不改值', t => {
  const {get, key, window, document} = picker(t);
  const panel = get('#sv'), thumb = get('#svthumb');
  panel.getBoundingClientRect = () => ({left: 0, top: 0, width: 256, height: 210});
  panel.setPointerCapture = id => assert.equal(id, 1);
  function pointer(type, clientX, pointerId = 1) {
    return panel.dispatchEvent(new window.PointerEvent(type, {
      isPrimary: pointerId === 1, button: 0, pointerId, clientX, clientY: 84, cancelable: true
    }));
  }
  assert.equal(pointer('pointerdown', 192), false);
  assert.equal(thumb.getAttribute('aria-valuenow'), '75');
  pointer('pointermove', 0, 2);
  assert.equal(thumb.getAttribute('aria-valuenow'), '75');
  pointer('pointermove', 280);
  pointer('pointerup', 280);
  assert.equal(document.activeElement, thumb);
  key(document.activeElement, 'ArrowLeft');
  assert.equal(thumb.getAttribute('aria-valuenow'), '98');
  for (const end of ['pointercancel', 'lostpointercapture']) {
    pointer('pointerdown', 128);
    pointer(end, 128);
    pointer('pointermove', 0);
    assert.equal(thumb.getAttribute('aria-valuenow'), '50');
  }
});

test('整圈八个扇区各含 45 个整数，端点唯一，方位与读数同步跨北', t => {
  const {get, key} = openDemo(t, 'curated/angle-slider-lab');
  const dial = get('#angleSliderStage');
  get('[data-snap-step="45"]').click();
  key(dial, 'Home');
  for (let degree = 0; degree < 360; degree++) {
    const index = Math.floor((degree + 22) / 45) % 8;
    const label = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][index];
    const lo = (index * 45 + 338) % 360, hi = index * 45 + 22;
    assert.equal(dial.getAttribute('aria-valuetext'), label + '，' + degree + ' 度');
    assert.equal(get('#readout div:nth-child(2) dd').textContent, label + '（' + lo + '°–' + hi + '° 扇区）');
    key(dial, 'ArrowRight');
  }
  assert.equal(dial.getAttribute('aria-valuenow'), '0');
  assert.match(get('#log').textContent, /顺时针跨过正北/);
  key(dial, 'ArrowLeft');
  assert.match(get('#log').textContent, /逆时针跨过正北/);
});

test('风力八档完整保留数字与单位，首尾邻项、中央选项和读出一致', t => {
  const {document, get, key} = openDemo(t, 'components/arc-picker');
  const list = get('#arc');
  const speeds = ['0.3–1.5', '1.6–3.3', '3.4–5.4', '5.5–7.9', '8.0–10.7', '10.8–13.8', '13.9–17.1', '17.2–20.7'];
  assert.equal(document.querySelectorAll('[role="option"]').length, speeds.length);
  for (const [i, speed] of speeds.entries()) {
    const active = get('.opt[aria-selected="true"]');
    assert.equal(list.getAttribute('aria-activedescendant'), 'opt-' + i);
    assert.equal(active.id, 'opt-' + i);
    assert.ok(get('#readout').textContent.includes(speed + ' m/s'));
    for (const j of [i - 1, i, i + 1].filter(n => speeds[n])) {
      assert.equal(get('#opt-' + j + ' span').textContent, speeds[j] + ' m/s');
      assert.ok(get('#opt-' + j).getAttribute('aria-label').includes(speeds[j] + ' 米每秒'));
    }
    key(list, 'ArrowRight');
  }
  assert.equal(list.getAttribute('aria-activedescendant'), 'opt-7');
});
