import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

function openLab(t, name) {
  const html = readFileSync(new URL('../demos/curated/' + name + '-lab/index.html', import.meta.url), 'utf8');
  const [script, body] = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window();
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script, ''));
  document.close();
  window.eval(body);
  const get = selector => document.querySelector(selector);
  const click = selector => get(selector).click();
  const fill = (selector, value) => {
    const input = get(selector);
    input.focus();
    input.value = value;
    input.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  const enter = (value, selector = '#time-input') => {
    fill(selector, value);
    get(selector).dispatchEvent(new window.KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
  };
  const text = selector => get(selector).textContent;
  const focused = selector => assert.equal(document.activeElement, get(selector), selector);
  return {document, get, click, fill, enter, text, focused};
}

test('时间录入分开显示四类拒绝与生效值，换范围只重判，明确录入才写入历史', t => {
  const {document, get, click, enter, text, focused} = openLab(t, 'time-input');
  const input = get('#time-input');
  assert.match(input.getAttribute('aria-describedby'), /time-input-error entry-status fmt-help/);
  enter('８：０５');
  for (const [raw, cause] of [['8:5', /格式/], ['24:00', /0–23/], ['08:65', /00–59/], ['12:00 AM', /00:00.*06:00–18:00/]]) {
    enter(raw);
    focused('#time-input');
    assert.equal(input.value, raw);
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.match(text('#time-input-error'), cause);
    assert.match(text('#entry-status'), /已录入 08:05/);
    assert.equal(text('#big-hhmm'), '08:05');
    assert.equal(document.querySelectorAll('#history li').length, 2);
  }
  const counts = /bad-format 1 .*bad-hour 1 .*bad-minute 1 .*out-of-range 1/;
  assert.match(text('#reject-line'), counts);
  click('[value=any]');
  assert.equal(input.getAttribute('aria-invalid'), 'false');
  assert.equal(text('#time-input-error'), '');
  assert.match(text('#entry-status'), /00:00 可录入.*已录入 08:05/);
  assert.equal(text('#history .hhm'), '08:05');
  assert.equal(input.value, '12:00 AM');
  click('[value=shift-window]');
  assert.match(text('#time-input-error'), /00:00/);
  click('[value=any]');
  click('#commit-btn');
  assert.equal(input.value, '00:00');
  assert.equal(text('#entry-status'), '已录入 00:00');
  assert.equal(document.querySelectorAll('#history li').length, 3);
  click('[value=shift-window]');
  assert.match(text('#entry-status'), /已录入 00:00.*保留/);
  assert.match(text('#reject-line'), counts);
});

test('时间录入保留中文后缀和大小写兼容，整点与非整点读数分开', t => {
  const {get, enter, text} = openLab(t, 'time-input');
  assert.match(text('#fmt-help'), /3:05 下午.*8:05 pm.*大小写/);
  enter('下午 3:05');
  assert.match(text('#time-input-error'), /末尾/);
  enter('3:05 下午');
  assert.equal(get('#time-input').value, '15:05');
  assert.match(text('#item-table'), /距下个整点 55 分钟/);
  enter('12:00 PM');
  assert.equal(text('#big-hhmm'), '12:00');
  assert.match(text('#item-table'), /正值整点/);
  assert.doesNotMatch(text('#item-table'), /距下个整点 0/);
  get('[value=any]').click();
  enter('8:05 pm');
  assert.equal(text('#big-hhmm'), '20:05');
});

test('时间边界报错保留实际跨午夜范围，与录入错误互不覆盖，未提交编辑不参与重判', t => {
  const {get, enter, fill, text, click} = openLab(t, 'time-input');
  enter('22:00', '#range-start');
  enter('06:00', '#range-end');
  enter('06:01');
  enter('29:00', '#range-end');
  assert.match(text('#range-status'), /22:00 ～ 06:00（跨午夜）/);
  assert.match(text('#range-end-error'), /结束时间未更改.*0–23/);
  assert.match(get('#range-end').getAttribute('aria-describedby'), /range-end-error range-status/);
  assert.match(text('#time-input-error'), /06:01/);
  for (const time of ['05:59', '22:00', '06:00']) {
    enter(time);
    assert.equal(text('#big-hhmm'), time);
    assert.equal(text('#time-input-error'), '');
    assert.match(text('#range-end-error'), /未更改/);
  }
  fill('#time-input', '8:05');
  click('[value=any]');
  assert.doesNotMatch(text('#entry-status'), /可录入/);
  assert.equal(get('#time-input').hasAttribute('data-valid'), false);
  click('#reset-all');
  assert.equal(get('[aria-invalid=true]'), null);
  assert.equal(text('#range-end-error'), '');
  assert.equal(text('#big-hhmm'), '07:30');
});

function wizard(t) {
  const lab = openLab(t, 'wizard');
  const next = () => lab.click('#nextBtn');
  const jump = step => lab.click('.step-dot:nth-child(' + step + ')');
  const progress = count => {
    assert.equal(lab.text('#statDone'), String(count));
    assert.equal(lab.document.querySelectorAll('.step-dot.done').length, count);
    assert.equal(lab.get('#progressFill').style.width, count * 25 + '%');
  };
  return {...lab, next, jump, progress};
}

test('向导首错聚焦且关联本项说明，逐项改正不提前授予校验勾', t => {
  const {get, next, click, fill, focused, progress, text, jump} = wizard(t);
  jump(4);
  next();
  focused('[name=job]');
  assert.equal(get('[name=job]').getAttribute('aria-describedby'), 'job-error');
  click('[value="记录员"]');
  assert.ok(get('#job-error').hidden);
  assert.equal(get('[aria-invalid=true]'), null);
  next();
  fill('#fYears', '1.5');
  next();
  focused('#fName');
  for (const [selector, id] of [['#fName', 'name-error'], ['#fYears', 'years-error']]) {
    assert.equal(get(selector).getAttribute('aria-invalid'), 'true');
    assert.equal(get(selector).getAttribute('aria-describedby'), id);
    assert.equal(get('#' + id).hidden, false);
  }
  fill('#fName', '星图');
  assert.ok(get('#name-error').hidden);
  assert.equal(get('#fName').hasAttribute('aria-describedby'), false);
  assert.equal(get('#years-error').hidden, false);
  fill('#fYears', '2');
  focused('#fYears');
  assert.ok(get('#years-error').hidden);
  assert.equal(get('.invalid,[aria-invalid=true]'), null);
  progress(1);
  assert.equal(text('#statJump'), '1');
  assert.equal(text('#statReject'), '2');
  next();
  progress(2);
  next();
  focused('[name=shift]');
  click('[value="夜班"]');
  assert.ok(get('#shift-error').hidden);
});

test('向导保留长代号原文，回访修改撤勾但仍可达，复检定位首错，提交进入只读终态', t => {
  const {get, click, fill, next, jump, progress, focused, text} = wizard(t);
  const name = 'Z'.repeat(72) + '<b>星图</b>&quot;"';
  click('[value="记录员"]');
  next();
  fill('#fName', name);
  fill('#fYears', '2');
  next();
  click('[value="夜班"]');
  next();
  progress(3);
  assert.equal(text('[data-review=name]'), name);
  assert.equal(get('[data-review=name] b'), null);
  jump(2);
  focused('#fName');
  assert.equal(get('#fName').value, name);
  assert.match(text('#live'), /第 2 步/);
  fill('#fYears', '');
  progress(2);
  jump(4);
  focused('legend');
  next();
  focused('#fYears');
  progress(2);
  assert.equal(text('#statReject'), '1');
  fill('#fYears', '3');
  jump(4);
  next();
  progress(4);
  focused('#doneTitle');
  assert.ok(text('#doneSummary').includes(name));
  assert.match(text('#progressText'), /已校验 3 \/ 3.*已提交/);
  assert.ok(get('#navRow').hidden && get('#gateBtn').disabled);
  jump(1);
  assert.equal(text('#statStep'), '4 / 4');
  assert.equal(get('#donePanel').hidden, false);
  click('#againBtn');
  focused('[name=job]');
  progress(0);
  assert.equal(get('input:checked'), null);
});

test('向导演示浏览不计校验，提交复检全部步骤，失败只拒绝一次并保留可达范围', t => {
  const {click, fill, next, jump, progress, focused, text, get} = wizard(t);
  click('#gateBtn');
  next();
  next();
  next();
  progress(0);
  assert.match(text('#progressText'), /已浏览 4 \/ 4.*已校验 0 \/ 3.*未提交/);
  next();
  progress(0);
  focused('[name=job]');
  assert.equal(text('#statReject'), '1');
  assert.equal(get('.locked'), null);
  jump(3);
  focused('[name=shift]');
  assert.equal(get('#shift-error').hidden, false);
  click('[value="白班"]');
  jump(4);
  next();
  focused('[name=job]');
  progress(1);
  assert.ok(get('.step-dot:nth-child(3)').classList.contains('done'));
  click('[value="记录员"]');
  jump(2);
  fill('#fName', '星图');
  fill('#fYears', '0');
  jump(4);
  next();
  progress(4);
  focused('#doneTitle');
  assert.equal(text('#statReject'), '2');
  assert.equal(text('#statJump'), '0');
});
