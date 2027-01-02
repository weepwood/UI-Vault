import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Window } from 'happy-dom';

async function openDemo(t, path, { reduced = false, prepare } = {}) {
  const html = await readFile(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const window = new Window({ width: 320, height: 740, settings: {
    navigator: { maxTouchPoints: 1 },
    device: { prefersReducedMotion: reduced ? 'reduce' : 'no-preference' }
  } });
  t.after(() => window.happyDOM.close());
  const { document } = window;
  const script = /<script>([\s\S]*?)<\/script>/.exec(html);
  document.write(html.replace(script[0], '').replaceAll('@media(', '@media ('));
  document.close();
  const get = selector => document.querySelector(selector);
  const timers = ['setTimeout', 'setInterval'];
  t.mock.timers.enable({ apis: timers });
  for (const name of [...timers, 'clearTimeout', 'clearInterval']) window[name] = globalThis[name];
  prepare?.(window, get);
  window.eval(script[1]);
  return { document, window, get, tick: ms => t.mock.timers.tick(ms) };
}

test('12K 通知只承诺收起，Esc、点击和自动收起都结束播报，焦点只从岛身返回', async t => {
  const { document, window, get, tick } = await openDemo(t, 'components/dynamic-island');
  const island = get('#island');
  assert.equal(island.localName, 'button');
  assert.ok(island.disabled);
  for (const button of document.querySelectorAll('[data-ev]')) {
    button.click();
    assert.equal(get('#act').textContent, '收起');
    assert.match(island.getAttribute('aria-label'), /收起/);
    island.focus();
    if (button.dataset.ev === 'msg') island.click();
    else island.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(document.activeElement, button);
    assert.ok(island.disabled);
    assert.match(get('#live').textContent, /已收起/);
  }
  get('[data-ev=rec]').click();
  tick(1000);
  assert.match(get('#txt').textContent, /00:01/);
  assert.equal(get('#live').textContent, '录音已开始');
  get('[data-ev=charge]').click();
  get('[data-ev=call]').focus();
  tick(2200);
  assert.match(get('#txt').textContent, /78%/);
  tick(1000);
  assert.equal(get('#txt').textContent, '待机中');
  assert.match(get('#live').textContent, /已收起/);
  assert.equal(document.activeElement, get('[data-ev=call]'));
});

test('12K 减少动效时录音点没有循环，走秒和超时保留', async t => {
  const { window, get, tick } = await openDemo(t, 'components/dynamic-island', { reduced: true });
  get('[data-ev=rec]').click();
  assert.equal(window.getComputedStyle(get('.rec .dot')).animation, 'none');
  assert.equal(window.getComputedStyle(get('.capsule')).transition, 'none');
  tick(2000);
  assert.match(get('#txt').textContent, /00:02/);
  tick(1200);
  assert.ok(get('#island').disabled);
  assert.match(get('#live').textContent, /待机/);
});

test('12K 两种过期选择都刷新对照、播报最新版本，重新确认前保留草稿和焦点', async t => {
  const { get, window, document, tick } = await openDemo(t, 'components/draft-save-conflict');
  const draft = get('#draft');
  get('#external').click();
  draft.value = '保留海盐蓝';
  draft.dispatchEvent(new window.Event('input'));
  tick(550);
  tick(520);
  assert.equal(get('#notice').dataset.phase, 'conflict');
  assert.equal(get('#notice').getAttribute('role'), 'status');
  for (const [button, version] of [[get('#accept'), 3], [get('#keep'), 4]]) {
    get('#external').click();
    button.focus();
    button.click();
    assert.equal(document.activeElement, button);
    assert.ok(get('#notice').textContent.includes('版本 ' + version));
    assert.match(get('#notice').textContent, /重新核对/);
    assert.ok(get('#remote-text').textContent.includes('版本 ' + version));
    assert.equal(draft.value, '保留海盐蓝');
    assert.equal(get('#revision').textContent, '已确认版本 · 1');
    assert.equal(get('#save').getAttribute('aria-disabled'), 'true');
    assert.ok(!get('#conflict').hidden);
  }
  get('#keep').click();
  assert.equal(document.activeElement, draft);
  assert.ok(get('#conflict').hidden);
  tick(520);
  assert.equal(get('#revision').textContent, '已确认版本 · 5');
  assert.equal(draft.value, '保留海盐蓝');
});

test('12K 面板固定边预留实测高度，九行和控件满足触控尺寸，连播开始前带回舞台', async t => {
  let resize, alignment;
  let stageHeight = 585;
  const { get, window, document } = await openDemo(t, 'effects/continuous-progress-panel', {
    prepare(window, get) {
      window.ResizeObserver = class {
        constructor(callback) { resize = callback; }
        observe() {}
      };
      window.requestAnimationFrame = () => 1;
      get('.sample').getBoundingClientRect = () => ({ top: -260, height: stageHeight, bottom: stageHeight - 260 });
      get('.sample').scrollIntoView = options => { alignment = options.block; };
    }
  });
  const rows = document.querySelectorAll('.lesson');
  assert.equal(rows.length, 9);
  assert.equal(window.getComputedStyle(get('.stage')).getPropertyValue('overflow-anchor'), 'none');
  for (const control of document.querySelectorAll('.lesson,select,.action,.head')) {
    assert.ok(parseFloat(window.getComputedStyle(control).minHeight) >= 44, control.outerHTML);
  }
  assert.ok(get('.sample').contains(get('#reverse')));
  const natural = get('.natural');
  let height = 429;
  natural.getBoundingClientRect = () => ({ height });
  Object.defineProperty(get('.head'), 'offsetHeight', { value: 46 });
  resize();
  assert.equal(get('.stage').style.getPropertyValue('--expanded'), '477px');
  rows[0].querySelector('input').click();
  assert.equal(get('.track').getAttribute('aria-valuenow'), '3');
  get('#reverse').click();
  assert.equal(alignment, 'nearest');
  assert.ok(natural.inert);
  height += 20;
  resize();
  assert.equal(get('.stage').style.getPropertyValue('--expanded'), '497px');
  get('#reverse').click();
  assert.equal(get('#reverse').dataset.running, 'false');
  get('#reset').click();
  assert.equal(get('#total').textContent, '0 / 40');
  assert.ok(natural.inert);
  stageHeight = window.innerHeight + 44;
  get('#reverse').click();
  assert.equal(alignment, 'end');
});

test('12K 徽章先于读数表，静音保留来源，清零和重复拒绝在本行与唯一播报区一致', async t => {
  const { get, tick, document } = await openDemo(t, 'curated/count-badge-lab');
  assert.equal(document.querySelectorAll('[aria-live]').length, 1);
  assert.deepEqual([...document.querySelectorAll('#total-bell,#sources,#item-table')].map(e => e.id),
    ['total-bell', 'sources', 'item-table']);
  const dm = get('.src');
  const result = dm.querySelector('.result');
  const clear = dm.querySelector('button:last-of-type');
  const checkResult = pattern => {
    tick(160);
    assert.match(result.textContent, pattern);
    assert.equal(get('#live').textContent, result.textContent);
  };
  get('[value="9"]').click();
  dm.querySelector('button:nth-child(3)').click();
  checkResult(/127 条.*封顶/);
  assert.equal(get('#total-badge').textContent, '9+');
  assert.match(get('#total-bell').getAttribute('aria-label'), /142 条/);
  dm.querySelector('input').click();
  checkResult(/静音/);
  assert.match(dm.querySelector('.sicon').getAttribute('aria-label'), /127 条，已静音/);
  assert.ok(dm.querySelector('.badge').classList.contains('mutedb'));
  get('[value="dot"]').click();
  assert.ok(get('#total-badge').classList.contains('dot'));
  clear.click();
  checkResult(/已清零.*127/);
  let scroll;
  dm.scrollIntoView = options => { scroll = options.block; };
  result.getBoundingClientRect = () => ({ top: -78, bottom: -8 });
  clear.focus();
  clear.click();
  checkResult(/已是 0/);
  assert.equal(scroll, 'nearest');
  assert.equal(document.activeElement, clear);
  assert.doesNotMatch(result.textContent, /already-zero/);
  assert.match(get('#total-bell').getAttribute('aria-label'), /15 条/);
  get('#reset-all').click();
  assert.equal(get('#total-badge').textContent, '22');
  assert.ok(!dm.querySelector('input').checked);
  assert.ok(!result.classList.contains('warn'));
});
