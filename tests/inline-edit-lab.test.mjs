import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html = await readFile(new URL('../demos/curated/inline-edit-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t, motion = 'no-preference') {
  const window = new Window({width: 320, height: 700, settings: {device: {prefersReducedMotion: motion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  // 单步完成模拟保存和撤销窗口，检查回调前后的真实字段与记录。
  let save, tick, now = 0;
  window.Date.now = () => now;
  window.setTimeout = (fn, delay) => {
    assert.equal(delay, 450);
    assert.equal(save, undefined);
    save = fn;
    return 1;
  };
  window.setInterval = fn => { tick = fn; return 2; };
  window.clearInterval = () => { tick = undefined; };
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const rows = () => [...document.querySelectorAll('.history-row')].map(el => el.textContent);
  const fill = value => {
    const input = get('.editor input');
    input.value = value;
    input.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  const key = (key, options) => document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true, ...options
  }));
  const finish = () => {
    assert.ok(get('.editor :disabled'));
    const fn = save;
    save = undefined;
    fn();
  };
  const advance = ms => { now += ms; tick(); };
  const paint = () => new Promise(resolve => window.requestAnimationFrame(resolve));
  return {window, document, get, rows, fill, key, finish, advance, paint};
}

test('预算拒绝错误分组、小数、越界与非十进制写法，保留原稿，取消不写历史', t => {
  const {document, get, fill, key, rows} = openLab(t);
  get('#view-budget').click();
  const input = get('#input-budget');
  for (const raw of ['1,5', '12.75', '1,00,000', ',123', '1234,567', '0,123', '1,,200', '1,', '1 000',
    '¥100', '1e3', '0x10', '-1', '+50', '1000001', '1,000,001', '']) {
    fill(raw);
    key('Enter');
    assert.equal(input.getAttribute('aria-invalid'), 'true', raw);
    assert.equal(input.value, raw);
    assert.ok(document.activeElement === input && !input.disabled);
    assert.match(input.getAttribute('aria-describedby'), /hint-budget error-budget/);
    assert.match(get('#error-budget').textContent, /整数/);
    assert.equal(get('#error-budget').getAttribute('role'), 'alert');
    assert.deepEqual(rows(), []);
    assert.ok(!get('#undo-bar').classList.contains('show'));
  }
  key('Escape');
  assert.equal(get('#view-budget').textContent, '¥ 120,000');
  assert.deepEqual(rows(), []);
});

test('预算合法分组、整数与上下界在显示、撤销和变更记录中一致，相同金额不重复写入', t => {
  const {get, fill, key, finish, rows} = openLab(t);
  for (const [raw, formatted] of [['1,235', '¥ 1,235'], ['0', '¥ 0'], ['12600', '¥ 12,600'], ['1,000,000', '¥ 1,000,000']]) {
    const before = rows();
    get('#view-budget').click();
    fill(raw);
    get('#save-budget').click();
    assert.deepEqual(rows(), before);
    finish();
    assert.equal(get('#view-budget').textContent, formatted);
    assert.equal(get('#undo-text').textContent, '预算上限已从「¥ 120,000」改为「' + formatted + '」。');
    const saved = '保存 · 预算上限：「¥ 120,000」→「' + formatted + '」';
    assert.deepEqual(rows(), [saved, ...before]);
    get('#view-budget').click();
    fill(raw.replaceAll(',', ''));
    key('Enter');
    assert.deepEqual(rows(), [saved, ...before]);
    get('#undo-btn').click();
    assert.equal(get('#view-budget').textContent, '¥ 120,000');
    assert.deepEqual(rows(), ['撤销 · 预算上限：「' + formatted + '」→「¥ 120,000」', saved, ...before]);
  }
});

test('宽松模式解除业务上限，仍拒绝不合法的分组和会丢失精度的金额', t => {
  const {get, fill, key, finish, rows} = openLab(t);
  get('#strict').click();
  get('#view-budget').click();
  assert.doesNotMatch(get('#hint-budget').textContent, /1,000,000/);
  for (const raw of ['9,007,199,254,740,993', '1,5', '12.75']) {
    fill(raw);
    key('Enter');
    assert.equal(get('#input-budget').getAttribute('aria-invalid'), 'true');
    assert.equal(get('#input-budget').value, raw);
    assert.deepEqual(rows(), []);
  }
  fill('1,000,001');
  assert.equal(get('#error-budget').textContent, '');
  key('Enter');
  finish();
  assert.equal(get('#view-budget').textContent, '¥ 1,000,001');
  assert.equal(rows().length, 1);
});

test('失焦到空白也保存，离开编辑区校验失败回焦，按钮之间移动不提交且可 Esc', async t => {
  const {document, get, rows, fill, key, finish, paint} = openLab(t);
  get('#view-name').focus();
  key('F2');
  fill('新名称');
  get('#input-name').blur();
  finish();
  assert.equal(get('#view-name').textContent, '新名称');
  get('#view-owner').click();
  fill('bad@');
  get('#view-budget').focus();
  await paint();
  assert.equal(document.activeElement.id, 'input-owner');
  assert.equal(get('#input-owner').value, 'bad@');
  assert.match(get('#error-owner').textContent, /Esc/);
  key('Escape');
  assert.equal(document.activeElement.id, 'view-owner');
  get('#view-owner').click();
  fill('test@example.com');
  get('#save-owner').focus();
  get('.editor button:last-child').focus();
  key('Escape');
  assert.equal(document.activeElement.id, 'view-owner');
  assert.equal(get('#view-owner').textContent, 'lin.wei@example.com');
  assert.equal(rows().length, 1);
});

test('切行失败或点击取消保留上次撤销，单选即存只产生一条新记录', t => {
  const {window, document, get, rows, fill, key, finish} = openLab(t);
  get('#view-name').click();
  fill('项目甲');
  key('Enter');
  finish();
  const receipt = get('#undo-text').textContent;
  get('#view-budget').click();
  fill('1,5');
  get('[data-field=owner] .edit-btn').click();
  assert.equal(document.activeElement.id, 'input-budget');
  assert.equal(get('#input-budget').value, '1,5');
  assert.ok(!get('#input-owner'));
  get('.editor button:last-child').click();
  assert.equal(get('#undo-text').textContent, receipt);
  assert.equal(rows().length, 1);
  get('#undo-btn').click();
  assert.equal(get('#view-name').textContent, '星桥数据平台');
  get('#view-status').click();
  get('#input-status').value = '已暂停';
  get('#input-status').dispatchEvent(new window.Event('change', {bubbles: true}));
  finish();
  assert.equal(get('#view-status').textContent, '已暂停');
  assert.equal(get('#undo-bar').previousElementSibling.dataset.field, 'status');
  assert.equal(rows().length, 3);
});

test('双入口切换时保存一次，延迟期间锁定原稿，结束后只打开最后点选的字段', t => {
  const {document, get, rows, fill, key, finish} = openLab(t);
  get('[data-field=name] .edit-btn').click();
  fill('排队保存');
  get('#view-budget').click();
  assert.equal(get('#input-name').value, '排队保存');
  assert.equal(get('#save-name').textContent, '保存中…');
  get('[data-field=owner] .edit-btn').click();
  assert.deepEqual(rows(), []);
  finish();
  assert.equal(document.activeElement.id, 'input-owner');
  assert.equal(get('#view-name').textContent, '排队保存');
  assert.ok(get('#undo-btn').disabled);
  key('Escape');
  key('z', {ctrlKey: true});
  assert.equal(get('#view-name').textContent, '星桥数据平台');
  assert.equal(rows().length, 2);
});

test('组词期间 Enter 与 Esc 交给输入法，普通 Enter 才保存，取消编辑不写记录', t => {
  const {window, get, rows, fill, key, finish} = openLab(t);
  const compose = type => get('#input-name').dispatchEvent(new window.CompositionEvent(type, {bubbles: true}));
  for (const action of ['Escape', 'Enter']) {
    get('#view-name').click();
    compose('compositionstart');
    fill('雾港');
    assert.ok(key('Enter'));
    assert.ok(key('Escape'));
    compose('compositionend');
    assert.ok(key('Enter', {isComposing: true}));
    assert.ok(key('Enter', {keyCode: 229}));
    assert.deepEqual(rows(), []);
    assert.ok(!get('#input-name').disabled);
    key(action);
    if (action === 'Enter') finish();
  }
  assert.equal(get('#view-name').textContent, '雾港');
  assert.equal(rows().length, 1);
});

test('窄屏值入口至少 44px，撤销紧随已改行，减动效仅更新秒数，到期归还焦点', t => {
  const {window, document, get, rows, fill, key, finish, advance} = openLab(t, 'reduce');
  for (const el of document.querySelectorAll('.view-value')) {
    assert.ok(parseFloat(window.getComputedStyle(el).minHeight) >= 44);
  }
  get('#view-name').click();
  fill('新名称');
  key('Enter');
  finish();
  assert.equal(get('#undo-bar').previousElementSibling.dataset.field, 'name');
  get('#undo-btn').focus();
  advance(1000);
  assert.match(get('#undo-count').textContent, /^7 秒/);
  assert.equal(get('#undo-track-fill').style.width, '');
  advance(7000);
  assert.ok(!get('#undo-bar').classList.contains('show'));
  assert.equal(document.activeElement.id, 'view-name');
  key('z', {metaKey: true});
  assert.equal(rows().length, 1);
});
