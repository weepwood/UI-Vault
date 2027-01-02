import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const source = (id, file) => readFileSync(new URL('../demos/components/' + id + '/' + file, import.meta.url), 'utf8');

function openDemo(t, id, setup) {
  const window = new Window({width: 320, height: 700});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = source(id, 'index.html');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  document.write(html.replace(script[0], ''));
  document.close();
  const get = id => document.getElementById(id);
  setup(window, get);
  window.eval(script[1]);
  const key = (id, key) => get(id).dispatchEvent(new window.KeyboardEvent('keydown', {key, cancelable: true}));
  return {window, get, key};
}

function openTimeline(t) {
  let width = 220.4, resize;
  const demo = openDemo(t, 'timeline-range-selector', (window, get) => {
    get('rail').getBoundingClientRect = () => ({left: 0, width});
    Object.defineProperty(get('start'), 'offsetWidth', {value: 44});
    window.ResizeObserver = class {
      constructor(callback) { resize = callback; }
      observe(target) { assert.equal(target, get('rail')); }
    };
  });
  const draft = (start, end) => {
    demo.get('from').value = start;
    demo.get('to').value = end;
    demo.key('to', 'Enter');
  };
  return {...demo, draft, resizeTo: size => { width = size; resize(); }};
}

test('时间轴默认段及首尾五秒用同一秒数定位选区、手柄和波形样本', t => {
  const {get, draft} = openTimeline(t);
  const bars = [...get('wave').children];
  assert.equal(bars.length, 96);
  function check(start, end, first, last) {
    for (const [id, seconds] of [['start', start], ['end', end]]) {
      assert.equal(Number(get(id).getAttribute('aria-valuenow')), seconds);
      assert.equal(get('rail').style.getPropertyValue('--' + id), seconds / 120 * 100 + '%');
    }
    const selected = bars.flatMap((bar, i) => bar.dataset.selected === 'true' ? [i] : []);
    assert.deepEqual(selected, Array.from({length: last - first + 1}, (_, i) => first + i));
  }
  check(18, 90, 14, 71);
  draft('00:00', '00:05');
  check(0, 5, 0, 3);
  draft('01:55', '02:00');
  check(115, 120, 92, 95);
  assert.equal(get('duration').textContent, '00:05');
});

test('两端间隔不足一个热区时错开，切换焦点不换端，容器变宽后恢复', t => {
  const {get, draft, resizeTo, key, window} = openTimeline(t);
  const close = () => get('rail').hasAttribute('data-close');
  assert.ok(!close());
  draft('00:00', '00:12');
  assert.ok(close());
  for (const id of ['end', 'start', 'end']) {
    get(id).focus();
    assert.ok(close());
    assert.equal(window.getComputedStyle(get(id)).height, '44px');
  }
  resizeTo(440);
  assert.ok(!close());
  key('start', 'ArrowRight');
  assert.ok(close());
  assert.equal(get('to').value, '00:12');
  key('end', 'Home');
  assert.equal(get('from').value, '00:01');
  assert.equal(get('to').value, '00:06');
  resizeTo(586);
  assert.ok(close());
  get('reset').click();
  assert.ok(!close());
});

function openWheel(t) {
  const demo = openDemo(t, 'wheel-picker', (window, get) => {
    // Happy DOM 不做排版和原生吸附，按该页声明的行高模拟滚动位置。
    Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', {
      configurable: true, get() { return parseFloat(window.getComputedStyle(this).height); }
    });
    const wheel = get('wheel');
    wheel.scrollTo = ({top}) => { wheel.scrollTop = top; };
  });
  const {get, window} = demo;
  const wheel = get('wheel');
  const check = (index, minutes) => {
    assert.equal(wheel.getAttribute('aria-activedescendant'), 'opt-' + index);
    assert.deepEqual([...wheel.querySelectorAll('[aria-selected=true]')].map(el => el.id), ['opt-' + index]);
    assert.equal(get('out').textContent, '提前 ' + minutes + ' 分钟提醒');
    assert.equal(get('status').textContent, '当前选择：' + get('out').textContent);
    assert.equal(wheel.scrollTop, index * 44);
    assert.equal(window.document.querySelectorAll('output,[role=status],[aria-live]').length, 1);
  };
  return {...demo, check};
}

test('滚轮从方向键切到点按，连续到边界再反向时只保留一份读数', t => {
  const {check, key, get} = openWheel(t);
  check(2, 15);
  key('wheel', 'ArrowDown');
  check(3, 20);
  get('opt-4').click();
  check(4, 30);
  for (let i = 0; i < 10; i++) key('wheel', 'ArrowDown');
  check(8, 120);
  key('wheel', 'ArrowUp');
  check(7, 90);
  for (let i = 0; i < 10; i++) key('wheel', 'ArrowUp');
  check(0, 5);
  key('wheel', 'ArrowDown');
  check(1, 10);
});

test('滚动停稳提交和点按走同一读数，点按取消尚未执行的回调', async t => {
  const {check, get, window} = openWheel(t);
  const scroll = top => {
    get('wheel').scrollTop = top;
    get('wheel').dispatchEvent(new window.Event('scroll'));
  };
  scroll(176);
  scroll(220);
  await window.happyDOM.waitUntilComplete();
  check(5, 45);
  get('opt-6').click();
  check(6, 60);
  // 新的平滑滚动还没到目标位置时，旧防抖回调不能把 45 分钟改回 30 分钟。
  const wheel = get('wheel');
  let target;
  wheel.scrollTo = ({top}) => { target = top; };
  scroll(176);
  get('opt-5').click();
  await window.happyDOM.waitUntilComplete();
  assert.equal(get('out').textContent, '提前 45 分钟提醒');
  assert.equal(target, 220);
  scroll(target);
  await window.happyDOM.waitUntilComplete();
  check(5, 45);
});

test('滚轮提示词的行高、内边距及含边框高度匹配五行布局', t => {
  const {get, window} = openWheel(t);
  const row = get('opt-0').offsetHeight;
  assert.equal(row, 44);
  assert.equal(window.document.querySelector('.band').offsetHeight, row);
  const prompt = source('wheel-picker', 'DESIGN.md').split('```text')[1].split('```')[0];
  for (const px of [row, row * 2, row * 5, row * 5 + 2]) assert.ok(prompt.includes(px + 'px'));
  assert.doesNotMatch(prompt, /\b(?:40|80|200)px|scrollTop\s*\/\s*40\b/);
});
