import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setImmediate} from 'node:timers/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/whiteboard-freehand-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t) {
  const window = new Window();
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  const get = id => document.getElementById(id);
  const board = get('board'), output = get('svgOut');
  // happy-dom 不渲染画布。用半尺寸画板核对导出使用的逻辑坐标。
  board.getBoundingClientRect = () => ({left: 0, top: 0, width: 480, height: 300});
  board.setPointerCapture = () => {};
  board.getContext = () => ({
    setTransform() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {}, moveTo() {},
    lineTo() {}, stroke() {}, rect() {}, ellipse() {}
  });
  window.eval(script[1]);
  function draw(tool, points) {
    document.querySelector('[data-tool="' + tool + '"]').click();
    const send = (type, [clientX, clientY]) => board.dispatchEvent(new window.PointerEvent(type, {
      pointerId: 1, pointerType: 'mouse', clientX, clientY
    }));
    send('pointerdown', points[0]);
    for (const point of points.slice(1)) send('pointermove', point);
    send('pointerup', points.at(-1));
  }
  async function copy() {
    let written;
    window.navigator.clipboard.writeText = async text => {written = text;};
    get('copySvgBtn').click();
    await setImmediate();
    assert.equal(get('live').textContent, 'SVG 已复制到剪贴板');
    assert.ok(written && written === output.value, '本次写入与文本框一致');
    return written;
  }
  const read = () => [Number(get('strokeCount').textContent), get('lastStroke').textContent];
  return {window, get, output, draw, copy, read};
}

test('生成后新增矩形、整笔擦除和撤销重做，直接复制始终取当前图形', async t => {
  const {get, output, draw, copy} = openLab(t);
  draw('pen', [[10, 270], [30, 270], [50, 270], [70, 270], [90, 270], [110, 270]]);
  get('exportBtn').click();
  const five = output.value;
  assert.ok(five.includes('<line x1="20" y1="540" x2="220" y2="540"'));
  draw('rect', [[300, 240], [380, 280]]);
  const six = await copy();
  assert.equal(six.match(/<rect /g).length, 2);
  assert.ok(six.includes('<rect x="600" y="480" width="160" height="80"'));
  draw('eraser', [[380, 270]]);
  assert.ok(await copy() === five);
  get('undoBtn').click();
  assert.ok(await copy() === six);
  get('redoBtn').click();
  assert.ok(await copy() === five);
});

test('示例清空后只复制背景，撤销和载入示例恢复原 SVG，平滑变化即时生效', async t => {
  const {window, get, copy} = openLab(t);
  const sample = await copy();
  assert.equal(sample.match(/<line /g).length, 643);
  get('clearBtn').click();
  const empty = await copy();
  assert.equal(empty.match(/<\w+/g).length, 2);
  assert.match(empty, /viewBox="0 0 960 600"/);
  assert.match(empty, /<rect width="100%" height="100%" fill="#fdfdfb"\/>/);
  get('undoBtn').click();
  assert.ok(await copy() === sample);
  get('redoBtn').click();
  assert.ok(await copy() === empty);
  get('demoBtn').click();
  assert.ok(await copy() === sample);
  get('smoothRange').value = '0';
  get('smoothRange').dispatchEvent(new window.Event('input'));
  assert.equal((await copy()).match(/<line /g).length, 160);
  assert.equal(get('pointCount').textContent, '161');
});

test('上一笔取当前末笔，跟随自由笔触、手动识别、历史、擦除、清空与示例', async t => {
  const {window, get, draw, read, copy} = openLab(t);
  assert.deepEqual(read(), [4, '直线 · 线宽 4']);
  get('clearBtn').click();
  assert.deepEqual(read(), [0, '—']);
  get('recognizeToggle').click();
  draw('pen', [[10, 20], [30, 20], [50, 20], [70, 20], [90, 20], [110, 20]]);
  assert.deepEqual(read(), [1, '自由笔触 6 点 · 线宽 4']);
  assert.equal((await copy()).match(/<line /g).length, 23);
  get('recognizeLastBtn').click();
  assert.deepEqual(read(), [1, '直线 · 线宽 4']);
  assert.equal((await copy()).match(/<line /g).length, 1);
  get('sizeRange').value = '7';
  get('sizeRange').dispatchEvent(new window.Event('input'));
  draw('rect', [[120, 90], [260, 130]]);
  assert.deepEqual(read(), [2, '矩形 · 线宽 7']);
  draw('eraser', [[120, 100]]);
  assert.deepEqual(read(), [1, '直线 · 线宽 4']);
  get('undoBtn').click();
  assert.deepEqual(read(), [2, '矩形 · 线宽 7']);
  get('redoBtn').click();
  assert.deepEqual(read(), [1, '直线 · 线宽 4']);
  draw('eraser', [[60, 20]]);
  assert.deepEqual(read(), [0, '—']);
  get('demoBtn').click();
  assert.deepEqual(read(), [4, '直线 · 线宽 4']);
});

test('剪贴板拒绝写入时选中本次生成的全文，保留手动复制路径', async t => {
  const {window, get, output} = openLab(t);
  get('exportBtn').click();
  get('clearBtn').click();
  window.navigator.clipboard.writeText = async () => {throw new Error('拒绝写入');};
  get('copySvgBtn').click();
  await setImmediate();
  assert.match(get('live').textContent, /复制失败.*手动复制/);
  assert.equal(window.document.activeElement, output);
  assert.equal(output.value.match(/<\w+/g).length, 2);
  assert.equal(output.selectionStart, 0);
  assert.equal(output.selectionEnd, output.value.length);
});
