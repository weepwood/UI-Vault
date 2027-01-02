import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Window } from 'happy-dom';

async function openDemo(t, id) {
  const html = await readFile(new URL(`../demos/curated/${id}/index.html`, import.meta.url), 'utf8');
  const window = new Window({ width: 320, height: 740 });
  t.after(() => window.happyDOM.close());
  const { document } = window;
  const [script, js] = html.match(/<script>([\s\S]*?)<\/script>/);
  document.write(html.replace(script, ''));
  document.close();
  window.eval(js);
  const get = selector => document.querySelector(selector);
  const press = (key, repeat = false) => {
    const event = new window.KeyboardEvent('keydown', { key, repeat, bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
  };
  return { document, get, press };
}

async function openMap(t) {
  const demo = await openDemo(t, 'seat-map-lab');
  const { document, get } = demo;
  // Happy DOM 不计算布局。独立控制几何和中心命中，真实尺寸及滚动由浏览器复核。
  const port = get('.map-scroll');
  port.getBoundingClientRect = () => ({ left: 39, top: 100 });
  Object.defineProperties(port, { clientWidth: { value: 242 }, clientHeight: { value: 440 } });
  const rect = { left: 59, right: 103, top: 430, bottom: 474, width: 44, height: 44 };
  const seat = id => get(`[data-id="${id}"]`);
  for (const el of document.querySelectorAll('.seat')) el.getBoundingClientRect = () => rect;
  document.elementFromPoint = () => document.activeElement;
  seat('D8').focus();
  return { ...demo, seat, rect, price: () => get('#totalText').textContent };
}

test('11J 座位滚出视野、焦点框被裁或中心被挡时，空格和回车只找回焦点，不选座计价', async t => {
  const { get, document, seat, press, rect, price } = await openMap(t);
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'Home']) press(key);
  const g1 = seat('G1');
  assert.equal(document.activeElement, g1);
  const reveal = t.mock.method(g1, 'scrollIntoView', () => {});
  for (const left of [-27.5, 42, 234, 300]) {
    rect.left = left;
    rect.right = left + rect.width;
    press(' ');
    press('Enter');
    assert.equal(price(), '¥0');
    assert.equal(g1.getAttribute('aria-pressed'), 'false');
    assert.equal(get('.chip'), null);
  }
  rect.left = 59;
  rect.right = 103;
  document.elementFromPoint = () => document.body;
  press('Enter');
  assert.equal(reveal.mock.callCount(), 9);
  assert.equal(price(), '¥0');
  document.elementFromPoint = () => g1;
  press(' ', true);
  assert.equal(price(), '¥0');
  press(' ');
  assert.equal(price(), '¥48');
  assert.equal(document.activeElement, g1);
  assert.equal(g1.getAttribute('aria-pressed'), 'true');
  assert.equal(get('.chip button').getAttribute('aria-label'), '取消座位 G1');
  rect.top = 600;
  rect.bottom = 644;
  press('Enter');
  assert.equal(price(), '¥48');
});

test('11J 删除座位后优先聚焦下一项，末项回前一项，删空回原座，保留唯一 Tab 入口', async t => {
  const { get, document, seat, press, price } = await openMap(t);
  press('Enter');
  press('ArrowRight');
  press(' ');
  seat('G1').click();
  assert.equal(price(), '¥184');
  const remove = id => get(`[aria-label="取消座位 ${id}"]`);
  remove('D8').focus();
  remove('D8').click();
  assert.equal(document.activeElement, remove('D9'));
  assert.equal(price(), '¥116');
  remove('G1').focus();
  remove('G1').click();
  assert.equal(document.activeElement, remove('D9'));
  document.activeElement.click();
  assert.equal(document.activeElement, seat('D9'));
  assert.equal(price(), '¥0');
  assert.deepEqual([...document.querySelectorAll('.seat[tabindex="0"]')], [seat('D9')]);
});

test('11J 已售与他人锁定仍可漫游，拒选不计费，推荐锁定后不可改选', async t => {
  const { get, document, seat, press, price } = await openMap(t);
  press('Home');
  assert.equal(document.activeElement, seat('D1'));
  assert.ok(seat('D1').classList.contains('held'));
  press('Enter');
  get('.seat.sold').focus();
  press(' ');
  assert.equal(price(), '¥0');
  get('#applyRecommend').click();
  assert.equal(price(), '¥136');
  get('#lockBtn').click();
  assert.equal(document.activeElement, get('#cancelLockBtn'));
  seat('D2').focus();
  press('Enter');
  assert.equal(price(), '¥136');
  assert.equal(get('.chip button'), null);
  get('#cancelLockBtn').focus();
  get('#cancelLockBtn').click();
  assert.equal(price(), '¥0');
  assert.equal(document.activeElement, get('#applyRecommend'));
});

test('11J 唯一一组六连座售出后，推荐不可用时焦点回到人数选择器', async t => {
  const { document, get, price } = await openMap(t);
  const party = get('#partySize');
  party.value = '6';
  party.dispatchEvent(new document.defaultView.Event('change'));
  get('#applyRecommend').click();
  assert.equal(price(), '¥408');
  get('#lockBtn').click();
  get('#payBtn').focus();
  get('#payBtn').click();
  assert.equal(price(), '¥0');
  assert.equal(get('#applyRecommend').disabled, true);
  assert.equal(document.activeElement, party);
});

test('11J 次日达确认后，同值和禁用拒绝不失效，改选再选回必须重新确认，清空亦失效', async t => {
  const { get } = await openDemo(t, 'radio-group-lab');
  const summary = () => get('#summary').textContent;
  const next = get('[data-index="1"]');
  next.click();
  get('#submitBtn').click();
  assert.match(summary(), /^已确认（虚构）.*次日达.*\+¥12/);
  next.click();
  assert.match(summary(), /^已确认/);
  get('[data-index="3"]').click();
  assert.match(get('#log').textContent, /已拒绝选中/);
  assert.match(summary(), /^已确认/);
  get('[data-index="0"]').click();
  assert.match(summary(), /^当前选择.*标准快递/);
  next.click();
  assert.match(summary(), /^当前选择.*次日达/);
  assert.match(get('#readout').textContent, /delivery=next-day/);
  assert.match(get('#readout').textContent, /选中变更3 次/);
  get('#submitBtn').click();
  assert.match(summary(), /^已确认/);
  get('#clearBtn').click();
  assert.equal(get('#submitBtn').getAttribute('aria-disabled'), 'true');
  next.click();
  assert.match(summary(), /^当前选择/);
});

test('11J 方向键环绕改选会失效，手动漫游和切换模式保留确认，空格或回车改值后需重提', async t => {
  const { get, document, press } = await openDemo(t, 'radio-group-lab');
  const summary = () => get('#summary').textContent;
  get('.option').focus();
  press('End');
  get('#submitBtn').click();
  assert.match(summary(), /^已确认.*门店自提/);
  press('Home');
  press('ArrowUp');
  assert.match(summary(), /^当前选择.*门店自提/);
  get('#submitBtn').click();
  get('[data-mode="manual"]').click();
  press('ArrowUp');
  assert.equal(document.activeElement, get('.option[data-pending="true"]'));
  assert.match(summary(), /^已确认.*门店自提/);
  assert.match(get('#readout').textContent, /delivery=pickup/);
  press('End');
  press('Enter');
  assert.match(summary(), /^已确认.*门店自提/);
  press('Home');
  press(' ');
  assert.match(summary(), /^当前选择.*标准快递/);
  press('End');
  press('Enter');
  assert.match(summary(), /^当前选择.*门店自提/);
  assert.equal(document.querySelectorAll('.option[aria-checked="true"]').length, 1);
});
