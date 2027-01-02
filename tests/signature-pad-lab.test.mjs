import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/signature-pad-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openPad(t) {
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  const get = id => document.getElementById(id);
  const pad = get('signaturePadStage');
  // 这里只检查 DOM 和笔画状态，实际画布与触摸命中在 Chromium 中验证。
  const context = {
    clearRect() {}, setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() {},
    stroke() {}, fillText() {}, arc() {}, fill() {}
  };
  for (const canvas of document.querySelectorAll('canvas')) {
    canvas.getContext = () => context;
    canvas.getBoundingClientRect = () => ({left: 0, top: 0, width: 260, height: 100});
  }
  pad.setPointerCapture = () => {};
  window.eval(script[1]);
  const pointer = (type, x = 100) => pad.dispatchEvent(new window.PointerEvent(type, {
    pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: 50
  }));
  const dot = () => { pointer('pointerdown'); pointer('pointerup'); };
  const activate = id => {
    const button = get(id);
    assert.ok(!button.disabled);
    button.focus();
    button.click();
  };
  return {get, pad, pointer, dot, activate, focused: () => document.activeElement?.id};
}

test('签名板拒绝空签，单点计一笔可提交，确认清空后回到画布', t => {
  const {get, pad, dot, activate, focused} = openPad(t);
  assert.match(get(pad.getAttribute('aria-describedby')).textContent, /点一下也算一笔/);
  activate('submitBtn');
  assert.equal(focused(), pad.id);
  assert.match(get('hint').textContent, /为空/);
  dot();
  assert.deepEqual([...get('readout').querySelectorAll('dd')].slice(1, 4).map(el => el.textContent), ['1', '1', '0.00']);
  assert.equal(get('exportPreview').style.display, 'block');
  activate('submitBtn');
  assert.equal(focused(), pad.id);
  assert.ok(get('submitBtn').disabled);
  assert.match(pad.getAttribute('aria-label'), /已提交.*共 1 笔/);
  activate('clearBtn');
  assert.equal(focused(), 'clearBtn');
  assert.match(get('clearBtn').textContent, /确认清空/);
  assert.ok(get('submitBtn').disabled);
  activate('clearBtn');
  assert.equal(focused(), pad.id);
  assert.equal(get('exportPreview').style.display, 'none');
  assert.match(pad.getAttribute('aria-label'), /共 0 笔/);
  assert.ok(get('clearBtn').disabled && get('undoBtn').disabled && get('redoBtn').disabled);
  assert.ok(!get('submitBtn').disabled);
});

test('签名板取消新笔恢复提交与清空确认，写完新笔才解除确认', t => {
  const {get, pad, pointer, dot, activate} = openPad(t);
  dot();
  activate('submitBtn');
  activate('clearBtn');
  pointer('pointerdown');
  pointer('pointermove', 160);
  pointer('pointercancel');
  assert.match(pad.getAttribute('aria-label'), /已提交.*共 1 笔/);
  assert.ok(get('submitBtn').disabled);
  assert.match(get('clearBtn').textContent, /确认清空/);
  dot();
  assert.equal(get('clearBtn').textContent, '清空');
  assert.ok(!get('submitBtn').disabled);
  assert.match(pad.getAttribute('aria-label'), /已签未提交.*共 2 笔/);
});

test('只有书写中的画布接管触摸移动，抬笔、取消或触摸按钮时不拦截', t => {
  const {pad, pointer, get} = openPad(t);
  const move = target => target.dispatchEvent(new pad.ownerDocument.defaultView.Event('touchmove', {
    bubbles: true, cancelable: true
  }));
  for (const end of ['pointerup', 'pointercancel']) {
    pointer('pointerdown');
    assert.equal(move(pad), false);
    assert.equal(move(get('clearBtn')), true);
    pointer(end);
    assert.equal(move(pad), true);
  }
});
