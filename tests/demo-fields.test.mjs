import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

// 扫描器隔离了 Demo 脚本。这里单独走真实事件，避免只有样式、没有状态切换。
function openDemo(t, path, setup) {
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({settings: {device: {prefersReducedMotion: 'reduce'}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  document.write(html.replace(script[0], ''));
  document.close();
  // happy-dom 支持 option 元素，但当前版本没有浏览器的 Option(text, value) 简写。
  window.Option ??= function Option(text, value) {
    const option = document.createElement('option');
    option.textContent = text;
    option.value = value;
    return option;
  };
  window.structuredClone ??= structuredClone;
  setup?.(window);
  window.eval(script[1]);
  const get = selector => {
    const el = document.querySelector(selector);
    assert.ok(el, path + ' ' + selector);
    return el;
  };
  const click = selector => get(selector).click();
  const fill = (selector, value, change = false) => {
    const el = get(selector);
    el.value = value;
    el.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
    if (change) el.dispatchEvent(new window.Event('change', {bubbles: true}));
  };
  const key = (selector, key) => get(selector).dispatchEvent(new window.KeyboardEvent('keydown', {key, bubbles: true}));
  const state = (selector, expected) => {
    const el = get(selector);
    assert.equal(el.hasAttribute('data-valid'), expected === 'valid', selector + ' 成功标记');
    assert.equal(el.getAttribute('aria-invalid') === 'true', expected === 'invalid', selector + ' 错误标记');
  };
  assert.equal(document.querySelector('[data-valid]'), null, path + ' 初始未校验');
  return {get, click, fill, key, state};
}

test('取色器调节色相和透明度时保留焦点，色带与复制色值同步', t => {
  const {get, fill} = openDemo(t, 'components/color-picker-pro');
  const hue = get('#hue'), alpha = get('#alpha');
  for (const slider of [hue, alpha]) {
    const style = slider.ownerDocument.defaultView.getComputedStyle(slider);
    assert.equal(style.height, '44px');
    assert.match(style.getPropertyValue('--track'), /linear-gradient/);
  }
  hue.focus();
  fill('#hue', 120);
  assert.equal(hue.ownerDocument.activeElement, hue);
  assert.equal(get('#formats .v').textContent, '#2EA32E');
  assert.equal(alpha.style.getPropertyValue('--ac'), 'rgb(46,163,46)');
  alpha.focus();
  fill('#alpha', 37);
  assert.equal(alpha.ownerDocument.activeElement, alpha);
  assert.equal(get('#formats .fmt:last-child .v').textContent, 'rgba(46, 163, 46, 0.37)');
});

test('背景参数的标签与读数都指向各自的滑杆', t => {
  const window = new Window();
  t.after(() => window.happyDOM.close());
  for (const name of ['dither-background', 'heatwave-background', 'meteors-background']) {
    const html = readFileSync(new URL('../demos/components/' + name + '/index.html', import.meta.url), 'utf8');
    const document = new window.DOMParser().parseFromString(html, 'text/html');
    const sliders = document.querySelectorAll('input[type=range]');
    assert.equal(sliders.length, name === 'meteors-background' ? 1 : 2);
    for (const slider of sliders) {
      assert.ok(document.querySelector('label[for="' + slider.id + '"]')?.textContent.trim(), name);
      assert.ok(document.querySelector('output[for="' + slider.id + '"]'), name);
    }
  }
});

test('冻结窗格仅禁用没有滚动空间的轴，收窄后恢复原滑杆', t => {
  let resize, width = 1120;
  const {get, fill} = openDemo(t, 'curated/frozen-panes-lab', window => {
    const viewport = window.document.getElementById('viewport');
    Object.defineProperty(viewport, 'clientWidth', {get: () => width});
    Object.defineProperty(viewport, 'clientHeight', {value: 352});
    window.ResizeObserver = class {
      constructor(callback) { resize = callback; }
      observe(element) { assert.equal(element, viewport); }
    };
  });
  const horizontal = get('#pos-x');
  assert.ok(horizontal.disabled);
  assert.ok(!get('#pos-y').disabled);
  width = 560;
  resize();
  assert.equal(horizontal.max, '540');
  assert.ok(!horizontal.disabled);
  fill('#pos-x', 120);
  assert.equal(get('#viewport').scrollLeft, 120);
  width = 1120;
  resize();
  assert.equal(get('#pos-x'), horizontal);
  assert.ok(horizontal.disabled);
  assert.equal(horizontal.value, '0');
  assert.equal(get('#viewport').scrollLeft, 0);
});

test('翻转计数器连续调节步长后用最新读数走字', t => {
  const {get, fill, click} = openDemo(t, 'curated/flip-counter-lab');
  const step = get('#step');
  step.focus();
  for (const value of [24, 105]) {
    fill('#step', value);
    assert.equal(get('#stepVal').textContent, String(value));
    assert.equal(step.ownerDocument.activeElement, step);
  }
  click('#plusBtn');
  assert.equal(get('#statValue').textContent, '105');
});

test('勾选线程标签只更新批选，不展开邮件或改变未读数', t => {
  const {get, click} = openDemo(t, 'curated/email-thread-lab');
  const unread = get('#cnt-unread').textContent;
  const expanded = get('.thread-toggle').getAttribute('aria-expanded');
  click('.thread-check');
  assert.ok(get('.thread-check input').checked);
  assert.equal(get('#batch-label').textContent, '已选 1 个线程');
  assert.equal(get('#cnt-unread').textContent, unread);
  assert.equal(get('.thread-toggle').getAttribute('aria-expanded'), expanded);
  click('.thread-check');
  assert.ok(get('#batch').hidden);
});

test('商品和优惠券的复选框标签与名称操作同一项，重绘后保留键盘焦点', t => {
  const {get, click} = openDemo(t, 'curated/coupon-promo-lab');
  const total = get('#lines .total').textContent;
  for (const [row, field] of [['#cart', '#item-earbuds'], ['#promos', '#promo-digital60']]) {
    const checked = get(field).checked;
    get(field).focus();
    click(row + ' .check-target');
    assert.equal(get(field).checked, !checked);
    assert.equal(get(field).ownerDocument.activeElement, get(field));
    click('label[for="' + field.slice(1) + '"]');
    assert.equal(get(field).checked, checked);
  }
  assert.equal(get('#lines .total').textContent, total);
});

test('权限矩阵的标签支持行列和单格操作，锁定项不变，方向键从重绘后的格子继续', t => {
  const {get, click, key} = openDemo(t, 'curated/permission-matrix-lab');
  const cell = '[data-cell="content.publish|editor"]';
  const locked = get('.is-locked input');
  assert.ok(locked.disabled && locked.checked);
  click('.is-locked .cell-target');
  assert.equal(get('#ro-changed').textContent, '0');
  get(cell).focus();
  get(cell).closest('label').click();
  assert.ok(get(cell).checked);
  assert.equal(get(cell).ownerDocument.activeElement, get(cell));
  key(cell, 'ArrowRight');
  assert.equal(get(cell).ownerDocument.activeElement, get('[data-cell="content.publish|reviewer"]'));
  get('[data-row-select="content.publish"]').closest('label').click();
  assert.ok(get('[data-cell="content.publish|viewer"]').checked);
  assert.ok(get('[data-cell="content.edit|viewer"]').checked);
  get('[data-col-select="viewer"]').closest('label').click();
  assert.ok(get('[data-col-select="viewer"]').checked);
  click('#undo-btn');
  assert.ok(!get(cell).checked);
  assert.equal(get('#ro-changed').textContent, '0');
});

test('婚礼预算连续调整和任务勾选保留原控件，重置同步读数和完成状态', t => {
  const {get, click, fill} = openDemo(t, 'curated/wedding-planning-lab');
  const slider = get('.budget-row input');
  const task = get('.tasks input');
  const initial = get('.budget-row .nums strong').textContent;
  slider.focus();
  for (const pct of ['26', '27']) {
    fill('.budget-row input', pct);
    assert.equal(get('.budget-row input'), slider);
    assert.equal(slider.ownerDocument.activeElement, slider);
    assert.ok(get('.budget-row .nums strong').textContent.startsWith(pct + '%'));
  }
  task.focus();
  click('.tasks label');
  assert.equal(task.ownerDocument.activeElement, task);
  assert.ok(task.checked);
  assert.ok(task.nextElementSibling.classList.contains('done'));
  assert.match(get('#taskHint').textContent, /已完成 1\//);
  click('#resetBtn');
  assert.equal(slider.value, '25');
  assert.equal(get('.budget-row .nums strong').textContent, initial);
  assert.ok(!task.checked);
  assert.ok(!task.nextElementSibling.classList.contains('done'));
  assert.match(get('#taskHint').textContent, /已完成 0\//);
});

test('穿梭选择无匹配时禁用全选，移动后聚焦目标行，撤销恢复筛选', t => {
  const {get, click, fill} = openDemo(t, 'components/transfer-picker');
  const search = '#available input[type=search]';
  fill(search, '无匹配的作品');
  assert.ok(get('#available .all').disabled);
  fill(search, '窗边');
  assert.equal(get('#available .all').disabled, false);
  click('#available .all');
  assert.ok(get('#available .item input[value="02"]').checked);
  click('#available .action');
  const moved = get('#chosen .item input[value="02"]');
  assert.equal(moved.ownerDocument.activeElement, moved);
  assert.ok(get('#chosen .item input[value="01"]').disabled);
  click('#undo');
  assert.equal(get(search).value, '窗边');
  assert.ok(get('#available .item input[value="02"]').checked);
});

test('向导沿用前进校验，返回时恢复输入和原先选择的岗位与班次', t => {
  const {get, click, fill} = openDemo(t, 'curated/wizard-lab');
  click('input[name=job]');
  click('#nextBtn');
  fill('#fName', '示例');
  fill('#fYears', 'x');
  click('#nextBtn');
  assert.ok(get('[data-field=years]').classList.contains('invalid'));
  assert.ok(!get('[data-field=name]').classList.contains('invalid'));
  fill('#fYears', '12');
  click('#nextBtn');
  click('input[name=shift]');
  click('#backBtn');
  assert.equal(get('#fName').value, '示例');
  assert.equal(get('#fYears').value, '12');
  click('#backBtn');
  assert.ok(get('input[name=job]').checked);
  click('#nextBtn');
  click('#nextBtn');
  assert.ok(get('input[name=shift]').checked);
});

test('主题工作室的预置色和自定义色相同步，灰阶与预设互不重置', t => {
  const {get, click, fill} = openDemo(t, 'components/theme-studio-page');
  click('input[name=hue][value="4"]');
  assert.equal(get('#hueRange').value, '4');
  click('input[name=gray][value=warm]');
  click('input[name=preset][value=compact]');
  fill('#hueRange', '17');
  assert.equal(get('#swatches').querySelector('input:checked'), null);
  fill('#hueRange', '222');
  assert.ok(get('input[name=hue][value="222"]').checked);
  assert.ok(get('input[name=gray][value=warm]').checked);
  assert.ok(get('input[name=preset][value=compact]').checked);
  assert.match(get('#hueRange').getAttribute('aria-valuetext'), /^222 /);
});

test('切换取药方式只更新费用，保留单选框焦点，确认后锁定选择', t => {
  const {get, click} = openDemo(t, 'curated/telehealth-lab');
  click('.doctor[aria-label*="前方0人"]');
  click('#startQueueBtn');
  click('#finishBtn');
  const selector = '#pharmacyOptions input[value="delivery"]';
  const delivery = get(selector);
  const total = () => Number(get('#billBody .total').textContent.slice(1));
  const pickupTotal = total();
  delivery.focus();
  click(selector);
  assert.equal(get(selector), delivery);
  assert.equal(delivery.ownerDocument.activeElement, delivery);
  assert.ok(delivery.checked);
  assert.equal(total(), pickupTotal + 8);
  click('#confirmPickupBtn');
  assert.ok(get(selector).checked);
  assert.ok(get(selector).disabled);
  click('#pharmacyOptions input[value="express"]');
  assert.equal(total(), pickupTotal + 8);
});

test('调色滑杆实时更新读数，提交后才写入历史，重置同步勾选和文本框', t => {
  const {get, fill, click} = openDemo(t, 'curated/color-picker-lab');
  const slider = get('#slider-h');
  const before = get('#history').children.length;
  slider.focus();
  fill('#slider-h', '120');
  assert.equal(get('#val-h').textContent, '120°');
  assert.equal(get('#history').children.length, before);
  fill('#slider-h', '120', true);
  assert.equal(get('#history').children.length, before + 1);
  assert.equal(slider.ownerDocument.activeElement, slider);
  click('#raw-samples');
  assert.ok(get('#raw-samples').checked);
  fill('#hex-input', '#036');
  click('#reset-all');
  assert.equal(get('#raw-samples').checked, false);
  assert.equal(get('#hex-input').value, '');
});

test('合并冲突的手动结果可继续编辑，切换共同祖先不丢失内容', t => {
  const {get, click, fill, key} = openDemo(t, 'curated/merge-conflict-lab');
  key('.conflict', 'm');
  const area = get('.manual textarea');
  assert.equal(area.ownerDocument.activeElement, area);
  fill('.manual textarea', '第一行\n第二行');
  key('.manual textarea', 'c');
  assert.match(get('#result').textContent, /第二行/);
  assert.equal(area.ownerDocument.activeElement, area);
  click('#show-base');
  assert.equal(get('.manual textarea').value, '第一行\n第二行');
});

test('剪贴板拒绝写入时选中只读原文，焦点留在手动复制框', async t => {
  const {get, click} = openDemo(t, 'curated/clipboard-lab');
  click('#forceFallbackBtn');
  click('.copy-btn');
  await Promise.resolve();
  const field = get('.copy-row[data-state="fallback"] .value-input');
  assert.ok(field.readOnly && field.value);
  assert.equal(field.ownerDocument.activeElement, field);
  assert.equal(field.selectionStart, 0);
  assert.equal(field.selectionEnd, field.value.length);
});

test('公式栏切换绝对引用时同步高亮层，取消后恢复原值', t => {
  const {get, fill, key} = openDemo(t, 'curated/spreadsheet-formula-lab');
  const field = get('#fxInput');
  const original = field.value;
  field.focus();
  fill('#fxInput', '=B2+C2');
  field.setSelectionRange(field.value.length, field.value.length);
  key('#fxInput', 'F4');
  assert.equal(field.value, '=B2+$C$2');
  assert.equal(get('#fxBackdrop').textContent, field.value);
  assert.equal(field.ownerDocument.activeElement, field);
  key('#fxInput', 'Escape');
  assert.equal(field.value, original);
});

test('字段映射更新后仍可用键盘继续修改同一列', t => {
  const {get, fill} = openDemo(t, 'curated/import-mapping-lab');
  const selector = '#mapping-body select';
  const field = get(selector);
  assert.ok(field.value);
  field.focus();
  fill(selector, '', true);
  assert.equal(get(selector).value, '');
  assert.equal(field.ownerDocument.activeElement, get(selector));
});

test('点击通知复选框外的标签区域只切换选择，保留未读状态', t => {
  const {get, click} = openDemo(t, 'curated/notification-center-lab');
  const item = get('.item.is-unread');
  const selector = '.item[data-id="' + item.dataset.id + '"]';
  click(selector + ' .item-check');
  assert.ok(get(selector).classList.contains('is-unread'));
  assert.equal(get(selector + ' input').checked, true);
  click(selector + ' .item-check');
  assert.equal(get(selector + ' input').checked, false);
});

test('续方列表更新后保留复选框的焦点和关联名称', t => {
  const {get, click} = openDemo(t, 'curated/prescription-refill-lab');
  const field = get('[data-med]');
  const checked = field.checked;
  field.focus();
  click('[data-med]');
  const updated = get('#' + field.id);
  assert.equal(updated.checked, !checked);
  assert.equal(updated.ownerDocument.activeElement, updated);
  assert.ok(get('label[for="' + field.id + '"]').textContent.trim());
});

test('桌面壳层切换外观后，焦点留在当前设置并同步检查器', t => {
  const {get, click, fill} = openDemo(t, 'curated/desktop-shell-lab');
  click('[data-page="settings"]');
  for (const [name, value] of [['theme', 'light'], ['density', 'compact']]) {
    const selector = '#setting-' + name;
    get(selector).focus();
    fill(selector, value, true);
    assert.equal(get(selector).ownerDocument.activeElement, get(selector));
    assert.equal(get(selector).value, value);
    assert.equal(get('#' + name).value, value);
    assert.equal(get('body').dataset[name], value);
  }
  get('#theme').focus();
  fill('#theme', 'dark', true);
  assert.equal(get('#theme').ownerDocument.activeElement, get('#theme'));
  assert.equal(get('#setting-theme').value, 'dark');
});

test('标签到达上限后禁用输入框，移除一项即可恢复输入', t => {
  const {get, click, fill, key} = openDemo(t, 'curated/tag-input-lab');
  fill('#maxcount-range', '4', true);
  fill('#tag-input', '星空');
  key('#tag-input', 'Enter');
  assert.equal(get('#tag-input').disabled, true);
  assert.equal(get('#full-note').hidden, false);
  assert.equal(get('#tag-input').ownerDocument.activeElement, get('#chips [data-remove="3"]'));
  click('#chips [data-remove="3"]');
  assert.equal(get('#tag-input').disabled, false);
  assert.equal(get('#full-note').hidden, true);
  fill('#tag-input', '溪流');
  key('#tag-input', 'Enter');
  assert.match(get('#chips').textContent, /溪流/);
});

for (const [kind, invalid, valid, start] of [
  ['date', '2026-02-29', '2026-12-01', '2026-12-02'],
  ['time', '25:00', '07:30', '08:00']
]) {
  test(kind + ' 更改边界重判已校验的输入，清空、编辑、重置都撤销旧结果', t => {
    const {get, fill, click, state, key} = openDemo(t, 'curated/' + kind + '-input-lab');
    const input = '#' + kind + '-input';
    fill(input, invalid);
    state(input, 'neutral');
    key(input, 'Enter');
    state(input, 'invalid');
    fill(input, valid);
    state(input, 'neutral');
    click('#commit-btn');
    state(input, 'valid');
    const historyCount = get('#history').children.length;
    fill('#range-start', start);
    click('#set-start');
    state('#range-start', 'valid');
    state(input, 'invalid');
    assert.match(get(input + '-error').textContent, /范围/);
    click('input[value="any"]');
    state(input, 'valid');
    assert.equal(get('#history').children.length, historyCount);
    click('#clear-start');
    state('#range-start', 'neutral');
    click('#reset-all');
    state(input, 'neutral');
  });
}

test('时间轴按整段校验，编辑、恢复、重复应用和回车提交均同步两端状态', t => {
  const {get, click, key, fill, state} = openDemo(t, 'components/timeline-range-selector');
  fill('#from', '02:00');
  click('#apply');
  state('#from', 'invalid');
  fill('#from', '00:15');
  click('#apply');
  state('#from', 'valid');
  state('#to', 'valid');
  assert.ok(get('#apply').disabled);
  fill('#to', '00:16');
  state('#from', 'neutral');
  state('#to', 'neutral');
  key('#to', 'Enter');
  state('#to', 'invalid');
  click('#reset');
  state('#from', 'neutral');
  state('#to', 'neutral');
  fill('#from', '00:15');
  assert.ok(get('#apply').disabled);
  key('#from', 'Enter');
  state('#from', 'valid');
  state('#to', 'valid');
});

test('步进后可以继续键入，回车、库存变化和再次编辑不会留下旧状态', t => {
  const {get, fill, click, key, state} = openDemo(t, 'curated/stepper-lab');
  get('#qty').focus();
  key('#qty', 'ArrowUp');
  fill('#qty', '5');
  key('#qty', 'Enter');
  state('#qty', 'valid');
  assert.equal(get('#qty').getAttribute('aria-valuenow'), '5');
  click('#stock-dec');
  state('#qty', 'neutral');
  get('#qty').focus();
  fill('#qty', 'x');
  get('#qty').blur();
  state('#qty', 'invalid');
  assert.equal(get('#qty').value, '5');
  click('#btn-inc');
  state('#qty', 'neutral');
});

test('行内编辑使用当前严格度，保存被拒、改对及切换规则互斥', t => {
  const {click, fill, state} = openDemo(t, 'curated/inline-edit-lab');
  click('#view-name');
  fill('#input-name', '甲');
  click('#save-name');
  state('#input-name', 'invalid');
  fill('#input-name', '甲乙');
  state('#input-name', 'valid');
  click('#strict');
  state('#input-name', 'neutral');
});

test('领养表单按当前步骤和实际字段校验，未填写的下一项不能提前通过', t => {
  const {get, click, fill, state} = openDemo(t, 'curated/pet-adoption-lab');
  const next = '#applyNav .primary';
  click(next);
  state('#applyBody select', 'invalid');
  fill('#applyBody select', get('#applyBody select').options[1].value, true);
  state('#applyBody select', 'valid');
  click(next);
  const name = '#applyBody input[type=text]';
  const phone = '#applyBody input[type=tel]';
  fill(name, '示例', true);
  state(name, 'valid');
  state(phone, 'neutral');
  click(next);
  state(phone, 'invalid');
  assert.equal(get(phone).getAttribute('aria-describedby'), 'applyError');
  fill(phone, '1');
  state(phone, 'neutral');
  assert.ok(!get(phone).hasAttribute('aria-describedby'));
});

test('多步表单只标记已验证且非空的输入，修改和重置清除回执', t => {
  const {click, fill, state} = openDemo(t, 'curated/multi-step-form-lab');
  fill('#f-name', '示例');
  click('#nextBtn');
  state('#f-name', 'valid');
  state('#f-email', 'invalid');
  state('#f-phone', 'neutral');
  fill('#f-email', 'demo@example.com');
  state('#f-email', 'neutral');
  click('#nextBtn');
  state('#f-email', 'valid');
  click('#clearBtn');
  state('#f-name', 'neutral');
  state('#f-email', 'neutral');
});

test('密码只用内置示例检查规则，清空时没有成功或错误', t => {
  const {click, state} = openDemo(t, 'curated/password-input-lab');
  click('#example-compliant');
  state('#pw-input', 'valid');
  click('#example-passphrase');
  state('#pw-input', 'invalid');
  click('#clear-button');
  state('#pw-input', 'neutral');
});

test('任务名称去掉空白再校验，关闭弹窗清除旧状态', t => {
  const {click, fill, state} = openDemo(t, 'curated/gr8r-task-workbench');
  click('#new-task');
  fill('#task-title', '   ');
  click('#task-form [type=submit]');
  state('#task-title', 'invalid');
  fill('#task-title', '复核条目');
  state('#task-title', 'valid');
  click('#cancel-task');
  state('#task-title', 'neutral');
});

test('订阅框只在失焦后确认有效地址，提交并清空时撤销成功样式', t => {
  const {get, click, fill, state} = openDemo(t, 'components/mega-footer-section');
  const submit = '#subForm [type=submit]';
  click(submit);
  state('#email', 'invalid');
  fill('#email', 'demo@example.com');
  state('#email', 'neutral');
  get('#email').blur();
  state('#email', 'valid');
  click(submit);
  state('#email', 'neutral');
  assert.equal(get('#email').value, '');
});

for (const [path, field, bad, good, apply, reset] of [
  ['components/advanced-setting-disclosure', '#scale', '4', '2', '#confirm'],
  ['components/canvas-alignment-workbench', '#x', '-1', '12', '#apply', '#reset'],
  ['components/contrast-proof', '#ink', '#xx', '#036', null, '#reset'],
  ['components/form-controls', '#minutes', '125', '15', '#apply', '#reset'],
  ['components/form-error-summary', '#contact', 'abc', 'demo@example.com', '#action'],
  ['curated/eyewear-lab', '#rx-pd', '0', '64', null, '#resetBtn'],
  ['curated/florist-lab', '#cardMessage', '字'.repeat(61), '示例留言', null, '#resetBtn'],
  ['curated/price-range-lab', '#inputLow', 'x', '100', null, '#clearBtn'],
  ['curated/secondhand-inspection-lab', '#offerInput', 'x', '2600', '#offerBtn', '#resetBtn'],
  ['curated/timer-lab', '#duration-m', '60', '15', '#duration-set', '#presetGroup button']
]) {
  test(path + ' 拒绝无效输入，改正后通过，再次编辑不保留成功标记', t => {
    const {get, click, fill, state} = openDemo(t, path);
    const check = value => {
      fill(field, value, true);
      if (apply) click(apply);
    };
    check(bad);
    state(field, 'invalid');
    check(good);
    state(field, 'valid');
    if (reset) {
      click(reset);
      state(field, 'neutral');
      check(good);
      state(field, 'valid');
    }
    fill(field, '');
    assert.ok(!get(field).hasAttribute('data-valid'));
  });
}
