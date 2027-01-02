import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function openForm(t, id, theme = 'light') {
  const html = readFileSync(new URL('../demos/components/' + id + '/index.html', import.meta.url), 'utf8');
  const [script, body] = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({settings: {device: {prefersColorScheme: theme}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script, '').replaceAll('@media(', '@media ('));
  document.close();
  window.eval(body);
  const get = id => document.getElementById(id);
  const fill = (id, value) => {
    const field = get(id);
    field.focus();
    field.value = value;
    field.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  return {document, get, fill, style: el => window.getComputedStyle(el)};
}

test('提醒设置逐项纠错，最后一项改对后提示待应用，再次出错时恢复纠错提示', t => {
  const {document, get, fill} = openForm(t, 'form-controls');
  for (const id of ['date', 'time', 'minutes']) fill(id, '');
  assert.equal(document.querySelector('[aria-invalid]'), null);
  get('apply').click();
  assert.equal(document.activeElement, get('date'));
  assert.equal(document.querySelectorAll('[aria-invalid=true]').length, 3);
  fill('time', '08:45');
  fill('date', '2027-01-03');
  fill('minutes', '7');
  assert.match(get('minutes-error').textContent, /5 的倍数/);
  assert.equal(get('minutes').value, '7');
  assert.match(get('result').textContent, /请修正/);
  fill('minutes', '10');
  assert.equal(document.querySelector('[aria-invalid]'), null);
  assert.equal(get('result').textContent, '当前草稿尚未应用。');
  fill('minutes', '121');
  assert.match(get('minutes-error').textContent, /0–120/);
  assert.match(get('result').textContent, /请修正/);
  fill('minutes', '120');
  assert.equal(get('result').textContent, '当前草稿尚未应用。');
});

test('开关、失败重试和修正中的草稿均保留上次应用值，重新应用才更新，恢复默认清空回执', t => {
  const {get, fill} = openForm(t, 'form-controls');
  get('apply').click();
  const receipt = get('result').textContent;
  assert.match(receipt, /上次应用：.*09:00 · 提前 15 分钟 · 开启/);
  get('enabled').click();
  assert.match(get('result').textContent, /尚未应用/);
  assert.equal(get('receipt').textContent, receipt);
  fill('date', '');
  get('apply').click();
  assert.match(get('result').textContent, /请修正/);
  assert.equal(get('receipt').textContent, receipt);
  fill('date', '2027-01-04');
  assert.match(get('result').textContent, /尚未应用/);
  assert.equal(get('receipt').textContent, receipt);
  get('apply').click();
  assert.match(get('result').textContent, /^上次应用：2027-01-04 09:00 · 提前 15 分钟 · 关闭/);
  get('reset').click();
  assert.equal(get('result').textContent, '尚未应用设置。');
  assert.ok(get('enabled').checked);
});

for (const theme of ['light', 'dark']) {
  test('空白日期和时间具有独立于面板的边线，对比至少 3∶1 · ' + theme, t => {
    const {document, get, style} = openForm(t, 'form-controls', theme);
    const surface = style(document.documentElement).getPropertyValue('--surface').trim();
    assert.equal(surface, theme === 'light' ? '#fff' : '#222825');
    for (const id of ['date', 'time']) {
      get(id).value = '';
      const color = style(get(id)).borderTopColor;
      assert.notEqual(color, style(document.querySelector('.panel')).borderTopColor);
      assert.ok(contrastRatio(color, surface === '#fff' ? '#ffffff' : surface) >= 3);
    }
  });
}

test('摘要的整行链接按字段顺序定位，逐项消错，最后一次修正仍须显式检查', t => {
  const {document, get, fill, style} = openForm(t, 'form-error-summary');
  const links = () => [...get('errors').querySelectorAll('a')];
  fill('name', '   ');
  assert.ok(get('summary').hidden && get('review').hidden);
  get('action').click();
  assert.equal(document.activeElement, get('summary'));
  assert.deepEqual(links().map(link => link.hash), ['#name', '#contact']);
  for (const link of links()) {
    assert.equal(style(link).display, 'flex');
    assert.ok(parseFloat(style(link).minHeight) >= 44);
    assert.equal(style(link).textDecorationLine, 'underline');
  }
  links()[0].click();
  assert.equal(document.activeElement, get('name'));
  fill('name', '雾港');
  assert.equal(links().length, 1);
  assert.match(get('problem').textContent, /1 处/);
  links()[0].click();
  assert.equal(document.activeElement, get('contact'));
  for (const value of ['bad@', 'ui@example.com', '', 'ui@example.org']) {
    fill('contact', value);
    const valid = value.startsWith('ui@');
    assert.equal(get('summary').hidden, valid);
    assert.equal(get('review').hidden, !valid);
    assert.equal(links().length, valid ? 0 : 1);
    assert.equal(get('contact').getAttribute('aria-describedby'), valid ? 'hint' : 'hint contact-error');
    assert.equal(document.activeElement, get('contact'));
    assert.equal(get('notice').textContent, '');
  }
  assert.equal(get('name').value, '雾港');
  get('action').click();
  assert.ok(get('review').hidden);
  assert.match(get('notice').textContent, /未发送/);
  fill('name', '雾港封面');
  assert.ok(get('summary').hidden && get('review').hidden);
  assert.equal(get('notice').textContent, '');
});
