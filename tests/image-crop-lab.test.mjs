import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/image-crop-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t, width = 262) {
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  window.eval(script[1]);
  const get = id => document.getElementById(id);
  const stage = get('stage'), box = get('cropBox');
  // happy-dom 不做布局。实际命中与指针路由另由 verify_image_crop 在 Chromium 检查。
  stage.getBoundingClientRect = () => ({left: 0, top: 0, width, height: width * 2 / 3});
  let capture;
  box.setPointerCapture = id => {capture = id;};
  box.hasPointerCapture = id => capture === id;
  box.releasePointerCapture = id => {assert.equal(capture, id); capture = undefined;};
  const pointer = (el, type, x = 0, y = 0, options) => el.dispatchEvent(new window.PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: 'touch',
    button: 0, clientX: x, clientY: y, ...options
  }));
  const key = (key, options) => box.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true, ...options
  }));
  const handle = dir => box.querySelector('[data-dir="' + dir + '"]');
  const drag = (target, dx, dy) => {
    pointer(target, 'pointerdown');
    assert.ok(box.hasPointerCapture(7));
    pointer(box, 'pointermove', dx, dy);
    pointer(box, 'pointerup', dx, dy);
    capture = undefined;
  };
  const ratio = label => [...get('ratios').children].find(b => b.textContent === label).click();
  const read = () => {
    const [size, position] = get('readout').querySelectorAll('strong');
    const [x, y] = position.textContent.split(', ').map(Number);
    const [w, h] = size.textContent.match(/\d+/g).map(Number);
    assert.equal(box.getAttribute('aria-valuetext'), `裁剪框宽 ${w} 像素，高 ${h} 像素，左上角 ${x}，${y}`);
    assert.ok(x >= 0 && y >= 0 && w >= 96 && h >= 64 && x + w <= 1200 && y + h <= 800);
    return [x, y, w, h];
  };
  const minimum = () => {
    ratio('3:4');
    get('resetBtn').click();
    ratio('自由');
    drag(handle('se'), -width, -width);
    assert.deepEqual(read(), [216, 0, 96, 64]);
  };
  const preview = () => get('previewFrame').querySelector('svg')?.getAttribute('viewBox');
  return {window, document, get, box, stage, handle, drag, pointer, key, ratio, minimum, read, preview};
}

test('最小框在两种手机宽度从框身或框外移动，贴四角保持 96 × 64', t => {
  for (const width of [262, 332]) {
    const {box, stage, drag, minimum, read, get, preview} = openLab(t, width);
    minimum();
    drag(box, -90, -90);
    assert.deepEqual(read(), [0, 0, 96, 64]);
    for (const [dx, dy, x, y] of [[1, 0, 1104, 0], [0, 1, 1104, 736], [-1, 0, 0, 736], [0, -1, 0, 0]]) {
      drag(stage, dx * width, dy * width);
      assert.deepEqual(read(), [x, y, 96, 64]);
      assert.equal(get('live').textContent, `裁剪框 96 乘 64 像素，左上角 ${x}，${y}`);
    }
    assert.equal(preview(), undefined);
    get('confirmBtn').click();
    assert.equal(preview(), '0 0 96 64');
  }
});

test('手动确认后仅移位置也要区分待确认框和上次结果，复原与再次确认同步更新', t => {
  const {document, get, key, read, preview, ratio} = openLab(t);
  assert.doesNotMatch(document.querySelector('.sub').textContent, /右侧/);
  const pending = get('pendingNote'), last = get('previewNote');
  assert.match(get('readout').textContent, /待确认尺寸/);
  assert.ok(pending.hidden && !last.textContent);
  get('confirmBtn').click();
  assert.equal(preview(), '216 128 672 464');
  assert.match(get('readout').textContent, /已确认尺寸/);
  key('ArrowRight');
  assert.equal(preview(), '216 128 672 464');
  assert.match(last.textContent, /上次确认 672 × 464 px.*216, 128/);
  assert.ok(!pending.hidden);
  assert.match(pending.textContent, /待确认 672 × 464 px.*224, 128/);
  key('Home');
  assert.ok(pending.hidden);
  ratio('1:1');
  get('resetBtn').click();
  assert.deepEqual(read(), [216, 128, 672, 672]);
  assert.match(pending.textContent, /待确认 672 × 672 px/);
  assert.equal(preview(), '216 128 672 464');
  get('confirmBtn').click();
  assert.equal(preview(), '216 128 672 672');
  assert.match(last.textContent, /上次确认 672 × 672 px/);
  assert.ok(pending.hidden && !pending.textContent);
});

test('自由及四种锁定比例下八向手柄均能缩小，固定对边且确认矩形同源', t => {
  const {get, ratio, key, drag, handle, read, preview} = openLab(t, 600);
  for (const label of ['自由', '1:1', '4:3', '16:9', '3:4']) {
    ratio(label);
    for (const dir of ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']) {
      key('Home');
      const [left, top, width, height] = read();
      const dx = dir.includes('e') ? -12 : dir.includes('w') ? 12 : 0;
      const dy = dir.includes('s') ? -12 : dir.includes('n') ? 12 : 0;
      drag(handle(dir), dx, dy);
      const [x, y, w, h] = read();
      assert.ok(w < width || h < height, label + ' ' + dir);
      if (dx < 0) assert.equal(x, left);
      if (dx > 0) assert.equal(x + w, left + width);
      if (dy < 0) assert.equal(y, top);
      if (dy > 0) assert.equal(y + h, top + height);
      if (label === '自由') {
        assert.equal(w, width - 2 * Math.abs(dx));
        assert.equal(h, height - 2 * Math.abs(dy));
      } else {
        const [a, b] = label.split(':').map(Number);
        assert.ok(Math.abs(w - h * a / b) <= 1.5);
      }
      get('confirmBtn').click();
      assert.equal(preview(), [x, y, w, h].join(' '));
    }
  }
});

test('Esc 与指针取消恢复起拖快照，次指针和后续释放不能改写结果', t => {
  const {get, box, stage, handle, pointer, key, read, preview} = openLab(t);
  get('confirmBtn').click();
  for (const start of [box, stage, handle('se')]) {
    for (const cancel of ['Escape', 'pointercancel']) {
      const initial = read();
      pointer(start, 'pointerdown');
      pointer(box, 'pointermove', 30, 30, {pointerId: 9});
      assert.deepEqual(read(), initial);
      pointer(box, 'pointermove', 30, 30);
      assert.notDeepEqual(read(), initial);
      assert.ok(!get('pendingNote').hidden);
      if (cancel === 'Escape') {
        assert.equal(key(cancel), false);
        assert.ok(!box.hasPointerCapture(7));
      } else pointer(box, cancel);
      pointer(box, 'pointermove', 60, 60);
      pointer(box, 'pointerup');
      assert.deepEqual(read(), initial);
      assert.ok(get('pendingNote').hidden);
      assert.equal(preview(), initial.join(' '));
    }
  }
});

test('方向键、Alt 一像素、Shift 缩放与 Home 保留比例，网格和暗化独立', t => {
  const {window, get, key, ratio, read} = openLab(t);
  key('ArrowRight');
  key('ArrowDown', {altKey: true});
  assert.deepEqual(read(), [224, 129, 672, 464]);
  ratio('1:1');
  key('ArrowLeft', {shiftKey: true});
  assert.deepEqual(read().slice(2), [664, 664]);
  key('ArrowUp', {shiftKey: true, altKey: true});
  assert.deepEqual(read().slice(2), [663, 663]);
  get('gridToggle').click();
  get('dimRange').value = '85';
  get('dimRange').dispatchEvent(new window.Event('input'));
  key('Home');
  assert.deepEqual(read(), [216, 128, 672, 672]);
  assert.equal(get('gridLines').style.display, 'none');
  assert.equal(get('dimVal').textContent, '85%');
});
