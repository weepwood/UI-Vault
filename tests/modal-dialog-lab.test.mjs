import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/modal-dialog-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t, {width = 1024, height = 768, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, height, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 不做指针命中测试，用等权重属性触发原样式。
  document.write(html.replace(script[0], '').replace(/:(hover|active)\b/g, '[data-$1]'));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const style = target => window.getComputedStyle(typeof target === 'string' ? get(target) : target);
  function click(selector) {
    const button = get(selector);
    button.focus();
    button.click();
  }
  function change(selector, value) {
    const control = get(selector);
    control.value = value;
    control.dispatchEvent(new window.Event('input', {bubbles: true}));
    control.dispatchEvent(new window.Event('change', {bubbles: true}));
  }
  function key(key, options = {}) {
    const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options});
    document.activeElement.dispatchEvent(event);
    return event.defaultPrevented;
  }
  function focused(selector) {
    assert.ok(document.activeElement === get(selector), '焦点应在 ' + selector);
  }
  function stack(ids, locked = ids.length > 0) {
    assert.equal(get('#roDepth').textContent, String(ids.length));
    const labels = {confirmDialog:'删除确认', formDialog:'编辑资料', nestedDialog:'嵌套确认', longDialog:'长说明'};
    assert.equal(get('#roCurrent').textContent, labels[ids.at(-1)] ?? '无');
    assert.deepEqual(all('.backdrop.is-open').map(el => el.dataset.backdropFor), ids);
    assert.deepEqual(all('.dialog[aria-modal="true"]').map(el => el.id), ids.slice(-1));
    assert.equal(get('#pageWrap').inert, ids.length > 0);
    for (const layer of all('.backdrop')) {
      const top = layer.dataset.backdropFor === ids.at(-1);
      assert.equal(layer.inert, !top);
      assert.equal(window.getComputedStyle(layer).pointerEvents, top ? 'auto' : 'none');
    }
    for (const root of [document.documentElement, document.body]) {
      assert.equal(root.classList.contains('scroll-locked'), locked);
      assert.equal(window.getComputedStyle(root).overflow === 'hidden', locked);
    }
  }
  return {window, document, get, all, style, click, change, key, focused, stack};
}

test('modal-dialog-lab 删除先聚焦取消，双向 Tab 回绕，Esc 解除滚动锁并回到入口', t => {
  const {click, get, key, focused, stack} = openLab(t);
  stack([]);
  click('#triggerDelete');
  stack(['confirmDialog']);
  focused('#confirmCancel');
  assert.ok(get('#removeOption').hidden);
  get('#confirmOk').focus();
  assert.ok(key('Tab'));
  focused('#confirmDialog .x');
  assert.ok(key('Tab', {shiftKey:true}));
  focused('#confirmOk');
  assert.equal(get('#roWraps').textContent, '2');
  assert.ok(key('Escape'));
  stack([]);
  focused('#triggerDelete');
  assert.ok(!key('Escape'));
});

test('modal-dialog-lab 嵌套层独占焦点，Esc 逐层返回，持续按住和输入法确认不误关', t => {
  const {get, click, key, focused, stack} = openLab(t);
  click('#triggerEdit');
  focused('#nameInput');
  click('#openNested');
  stack(['formDialog', 'nestedDialog']);
  focused('#nestedKeep');
  get('#nestedDiscard').focus();
  assert.ok(key('Tab'));
  focused('#nestedDialog .x');
  assert.ok(key('Tab', {shiftKey:true}));
  focused('#nestedDiscard');
  click('#nestedKeep');
  stack(['formDialog']);
  focused('#openNested');
  click('#openNested');
  assert.ok(!key('Escape', {isComposing:true}));
  stack(['formDialog', 'nestedDialog']);
  key('Escape');
  focused('#openNested');
  key('Escape', {repeat:true});
  stack(['formDialog']);
  key('Escape');
  stack([]);
  focused('#triggerEdit');
});

test('modal-dialog-lab 空名称保留编辑框，禁用保存并退出 Tab 顺序，纠正后可保存', t => {
  const {get, click, key, change, focused, stack} = openLab(t);
  click('#triggerEdit');
  change('#nameInput', '   ');
  click('#formSave');
  stack(['formDialog']);
  focused('#nameInput');
  assert.equal(get('#nameInput').getAttribute('aria-invalid'), 'true');
  assert.ok(!get('#nameInput').hasAttribute('data-valid'));
  assert.equal(get('#nameInput').getAttribute('aria-describedby'), 'nameError');
  assert.ok(get('#formSave').disabled);
  get('#formDialog .x').focus();
  assert.ok(key('Tab', {shiftKey:true}));
  focused('#formDialog .btn[data-close]');
  change('#nameInput', '  示例设计师  ');
  assert.ok(get('#nameInput').hasAttribute('data-valid'));
  assert.ok(!get('#formSave').disabled);
  assert.ok(!get('#nameInput').hasAttribute('aria-invalid'));
  assert.ok(!get('#nameInput').hasAttribute('aria-describedby'));
  change('#roleSelect', '工程');
  click('#formSave');
  stack([]);
  focused('#triggerEdit');
  click('#triggerEdit');
  assert.equal(get('#nameInput').value, '示例设计师');
  assert.ok(!get('#nameInput').hasAttribute('data-valid'));
  assert.equal(get('#roleSelect').value, '工程');
});

test('modal-dialog-lab 连关两层只恢复一次焦点，不保留未保存内容', t => {
  const {get, click, change, focused, stack, document} = openLab(t);
  click('#triggerEdit');
  const saved = get('#nameInput').value;
  change('#nameInput', '未保存资料');
  click('#openNested');
  get('#nestedDiscard').focus();
  const returns = [];
  document.addEventListener('focusin', event => returns.push(event.target.id));
  get('#nestedDiscard').click();
  stack([]);
  focused('#triggerEdit');
  assert.deepEqual(returns, ['triggerEdit']);
  click('#triggerEdit');
  assert.equal(get('#nameInput').value, saved);
});

test('modal-dialog-lab 移除触发按钮时使用备用入口，其他确认不会误删触发器', t => {
  const {get, click, key, focused, stack} = openLab(t);
  click('#triggerVanish');
  assert.ok(!get('#removeOption').hidden);
  click('#removeTriggerOnClose');
  key('Escape');
  stack([]);
  assert.equal(get('#triggerVanish'), null);
  focused('#fallbackTrigger');
  click('#fallbackTrigger');
  assert.ok(get('#removeOption').hidden && !get('#removeTriggerOnClose').checked);
  click('#confirmOk');
  focused('#fallbackTrigger');
});

test('modal-dialog-lab 返回目标不可用时逐层回退，读数和播报对应实际落点', t => {
  const {get, click, key, focused, stack} = openLab(t);
  click('#triggerEdit');
  click('#openNested');
  get('#openNested').disabled = true;
  key('Escape');
  stack(['formDialog']);
  focused('#nameInput');
  assert.match(get('#roReturn').textContent, /显示名称/);
  get('#triggerEdit').closest('.card').style.display = 'none';
  key('Escape');
  focused('#fallbackTrigger');
  assert.match(get('#roReturn').textContent, /备用入口/);
  click('#fallbackTrigger');
  get('#fallbackTrigger').remove();
  key('Escape');
  stack([]);
  focused('h1');
  assert.equal(get('#roReturn').textContent, get('h1').textContent);
  assert.equal(get('#announcer').textContent, get('#statusLine').textContent);
});

test('modal-dialog-lab 回绕会跳过整组隐藏控件，无可用控件时聚焦标题且 Esc 仍有效', t => {
  const {get, click, key, focused} = openLab(t);
  click('#triggerEdit');
  get('#formDialog .actions').style.display = 'none';
  get('#roleSelect').focus();
  assert.ok(key('Tab'));
  focused('#formDialog .x');
  assert.ok(key('Tab', {shiftKey:true}));
  focused('#roleSelect');
  get('#editForm').hidden = true;
  get('#formDialog .x').disabled = true;
  assert.ok(key('Tab'));
  focused('#formTitle');
  key('Escape');
  focused('#triggerEdit');
});

test('modal-dialog-lab 嵌套时背景提交和其他层的关闭事件不影响栈顶，表单提交只返回一次', t => {
  const {window, document, get, click, change, focused, stack} = openLab(t);
  const submit = () => get('#editForm').dispatchEvent(new window.Event('submit', {bubbles:true, cancelable:true}));
  click('#triggerEdit');
  change('#nameInput', '新名称');
  click('#openNested');
  assert.equal(submit(), false);
  get('#triggerLong').click();
  get('#formDialog .x').click();
  get('#confirmOk').click();
  stack(['formDialog', 'nestedDialog']);
  focused('#nestedKeep');
  click('#nestedDialog .x');
  focused('#openNested');
  const returns = [];
  document.addEventListener('focusin', event => returns.push(event.target.id));
  assert.equal(submit(), false);
  stack([]);
  assert.deepEqual(returns, ['triggerEdit']);
  click('#triggerEdit');
  assert.equal(get('#nameInput').value, '新名称');
});

test('modal-dialog-lab 参数切换不削弱危险操作的安全焦点，关闭回绕仍保留背景隔离', t => {
  const {get, click, key, change, focused, stack} = openLab(t);
  click('.controls summary');
  click('#scrollLock');
  click('#trapStrict');
  change('#initialFocus', 'primary');
  click('#triggerDelete');
  focused('#confirmCancel');
  stack(['confirmDialog'], false);
  get('#confirmOk').focus();
  assert.ok(!key('Tab'));
  key('Escape');
  click('#triggerEdit');
  focused('#formSave');
  click('#openNested');
  focused('#nestedKeep');
  stack(['formDialog', 'nestedDialog'], false);
  click('#nestedDiscard');
  change('#initialFocus', 'title');
  click('#triggerEdit');
  focused('#formTitle');
  key('Escape');
  change('#initialFocus', 'first');
  click('#triggerLong');
  focused('#longDialog .x');
});

test('modal-dialog-lab 遮罩按下保留焦点，跨边界拖动、取消指针和关闭遮罩选项均不误关', t => {
  const {window, document, get, click, stack, focused} = openLab(t);
  const mask = get('#backdrop-confirmDialog');
  const panel = get('#confirmDialog');
  let release;
  t.mock.method(document, 'elementFromPoint', () => release);
  function pointer(target, type, options) {
    const event = new window.PointerEvent(type, {button:0, pointerId:1, isPrimary:true, bubbles:true, cancelable:true, ...options});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  function gesture(start, end, {cancel = false, down, up} = {}) {
    release = end;
    const retained = pointer(start, 'pointerdown', down);
    if (cancel) pointer(start, 'pointercancel');
    pointer(end, 'pointerup', up);
    start.closest('.backdrop').click();
    return retained;
  }
  click('.controls summary');
  click('#backdropClose');
  click('#triggerDelete');
  assert.ok(gesture(mask, mask));
  stack(['confirmDialog']);
  focused('#confirmCancel');
  click('#confirmCancel');
  click('#backdropClose');
  click('#triggerDelete');
  assert.ok(!gesture(panel, mask));
  gesture(mask, panel);
  gesture(mask, mask, {cancel:true});
  gesture(mask, mask, {down:{button:2}});
  gesture(mask, mask, {up:{pointerId:2}});
  stack(['confirmDialog']);
  gesture(mask, mask);
  stack([]);
  focused('#triggerDelete');
  click('#triggerEdit');
  click('#openNested');
  const nested = get('#backdrop-nestedDialog');
  gesture(nested, nested);
  stack(['formDialog']);
  focused('#openNested');
});

test('modal-dialog-lab 长说明每次从顶部开始，标题与正文均可到达', t => {
  const {get, click, key, focused} = openLab(t);
  click('#triggerLong');
  focused('#longTitle');
  assert.ok(key('Tab'));
  focused('#longDialog .x');
  const body = get('#longDialog .dialog-body');
  assert.equal(body.tabIndex, 0);
  body.scrollTop = 120;
  click('#longOk');
  click('#triggerLong');
  assert.equal(body.scrollTop, 0);
  focused('#longTitle');
  assert.ok(key('Tab', {shiftKey:true}));
  focused('#longOk');
});

for (const prefersColorScheme of ['light', 'dark']) {
  test('modal-dialog-lab ' + prefersColorScheme + ' 外壳、正文、错误、按钮各状态与焦点环均达 4.5∶1', t => {
    const {get, all, style, click, key, change} = openLab(t, {prefersColorScheme});
    let minimum = Infinity;
    const aa = (fg, bg) => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
      minimum = Math.min(minimum, ratio);
    };
    const root = style(':root');
    assert.equal(root.colorScheme, prefersColorScheme);
    const page = style('body').backgroundColor;
    const stage = style('.stage').backgroundColor;
    click('.controls summary');
    for (const el of all('h1,.sub,.controls summary,.note,.ctl label,.controls .switch,.readout,.readout strong,footer,footer a')) {
      aa(style(el).color, page);
    }
    for (const el of all('.card h2,.card p,.filler,.filler a,.status')) aa(style(el).color, stage);
    for (const opener of all('.stage [data-open]')) {
      assert.equal(style(opener).backgroundColor, stage);
      aa(style(opener).color, stage);
    }
    aa(root.getPropertyValue('--focus'), page);
    aa(style('#initialFocus').color, style('#initialFocus').backgroundColor);
    for (const [trigger, panel] of [
      ['#triggerDelete','#confirmDialog'], ['#triggerLong','#longDialog'],
      ['#triggerEdit','#formDialog'], ['#openNested','#nestedDialog'],
    ]) {
      if (trigger === '#openNested') click('#triggerEdit');
      click(trigger);
      const surface = style(panel).backgroundColor;
      const bar = style(panel + ' .actions').backgroundColor;
      assert.notEqual(bar, surface);
      const danger = panel === '#confirmDialog' || panel === '#nestedDialog';
      const action = get(panel + (danger ? ' .danger' : ' .primary'));
      assert.equal(style(action).backgroundColor, root.getPropertyValue(danger ? '--danger' : '--accent'));
      assert.equal(style(panel + ' .actions .btn[data-close]:not(.primary):not(.danger)').backgroundColor, surface);
      for (const el of get(panel).querySelectorAll('h2,p,label')) aa(style(el).color, surface);
      aa(root.getPropertyValue('--focus'), bar);
      aa(root.getPropertyValue('--focus'), surface);
      if (panel === '#formDialog') {
        change('#nameInput', ' ');
        click('#formSave');
        assert.equal(style('#nameError').display, 'block');
        aa(style('#nameError').color, surface);
        for (const field of ['#nameInput', '#roleSelect']) aa(style(field).color, style(field).backgroundColor);
        change('#nameInput', '示例');
      }
      if (danger) {
        const warning = get(panel + ' h2 svg[aria-hidden="true"]');
        assert.ok(warning);
        aa(style(warning).color, style(warning).backgroundColor);
      }
      for (const button of all(panel + ' button')) {
        const backgrounds = new Set();
        button.focus();
        for (const mode of ['normal', 'hover', 'active', 'disabled']) {
          if (mode === 'disabled') button.disabled = true;
          else if (mode !== 'normal') button.dataset[mode] = '';
          const css = style(button);
          backgrounds.add(css.backgroundColor);
          aa(css.color, css.backgroundColor === 'transparent' ? surface : css.backgroundColor);
          if (mode === 'hover' || mode === 'active') {
            assert.equal(css.outlineWidth, '3px');
            assert.equal(css.outlineStyle, 'solid');
            assert.equal(css.outlineOffset, '2px');
            aa(css.outlineColor, button.closest('.actions') ? bar : surface);
          }
        }
        assert.equal(backgrounds.size, 4);
        assert.equal(style(button).cursor, 'not-allowed');
        assert.equal(style(button).borderTopStyle, 'dashed');
        const disabled = style(button).backgroundColor;
        delete button.dataset.active;
        delete button.dataset.hover;
        assert.equal(style(button).backgroundColor, disabled);
        button.disabled = false;
      }
      key('Escape');
      if (panel === '#nestedDialog') key('Escape');
    }
    t.diagnostic('最低对比度 ' + minimum.toFixed(3) + '∶1');
  });
}

test('modal-dialog-lab 面板均有关联标题、描述和关闭名称，危险确认有图标、后果和明确动词', t => {
  const {all, get, style, click} = openLab(t);
  for (const trigger of all('[data-open]')) {
    assert.equal(trigger.getAttribute('aria-haspopup'), 'dialog');
    assert.ok(get('#' + trigger.dataset.open).matches('.dialog'));
  }
  for (const panel of all('.dialog')) {
    assert.equal(panel.getAttribute('role'), panel.id === 'nestedDialog' ? 'alertdialog' : 'dialog');
    for (const attr of ['aria-labelledby', 'aria-describedby']) {
      assert.ok(panel.querySelector('#' + panel.getAttribute(attr))?.textContent.trim());
    }
    assert.match(panel.querySelector('.x').getAttribute('aria-label'), /关闭/);
  }
  assert.ok(get('#confirmOk svg[aria-hidden="true"]'));
  assert.match(get('#confirmOk').textContent, /确认删除/);
  assert.match(get('#confirmDesc').textContent, /无法恢复/);
  assert.match(get('#nestedDiscard').textContent, /放弃并关闭/);
  assert.match(get('#nestedDesc').textContent, /丢失/);
  click('#triggerEdit');
  click('#openNested');
  const base = style('#backdrop-formDialog');
  const nested = style('#backdrop-nestedDialog');
  assert.ok(Number(nested.zIndex) > Number(base.zIndex));
  assert.notEqual(nested.backgroundColor, base.backgroundColor);
});

test('modal-dialog-lab 触控区至少 44px，窄屏贴底，短视口切换到整板滚动', t => {
  for (const [width, height] of [[320,280], [390,844], [420,480], [421,480], [560,768], [561,768], [640,479], [641,480], [768,900], [1440,900]]) {
    const {click, style, all} = openLab(t, {width, height});
    assert.equal(style('.cards').gridTemplateColumns, width <= 640 ? 'minmax(0,1fr)' : 'repeat(2,minmax(0,1fr))');
    for (const el of all('button, a, summary, .switch, #nameInput, select')) {
      const css = style(el);
      assert.ok(parseFloat(css.minHeight) >= 44, el.outerHTML);
      if (el.matches('button, a')) assert.ok(parseFloat(css.minWidth) >= 44);
      if (el.matches('input, select')) assert.equal(css.fontSize, '16px');
    }
    click('#triggerEdit');
    assert.equal(style('#backdrop-formDialog').alignItems, width <= 560 ? 'flex-end' : 'center');
    assert.equal(style('#formDialog').display, height < 480 ? 'block' : 'grid');
    assert.equal(style('#formDialog').overflow, height < 480 ? 'auto' : 'hidden');
    assert.equal(style('#formDialog .dialog-body').overflow, height < 480 ? 'visible' : 'auto');
    const longBody = style('#longDialog .dialog-body');
    if (height < 480) assert.equal(longBody.maxHeight, 'none');
    else {
      // happy-dom 将 rem 按默认字号换算为像素，检查正文确有独立的高度限制。
      assert.equal(longBody.overflow, 'auto');
      assert.ok(parseFloat(longBody.maxHeight) > 0 && parseFloat(longBody.maxHeight) <= 320);
    }
    assert.equal(style('#openNested').flexBasis === '100%', width <= 420);
    assert.doesNotMatch(style('#formDialog .actions').flexDirection, /reverse/);
    assert.deepEqual(all('#formDialog .actions button').map(button => button.textContent), ['放弃修改…', '取消', '保存资料']);
  }
});

test('modal-dialog-lab 120/160/220ms 过渡可中断，减少动效时开闭与返回焦点都不等待动画', t => {
  const {click, style, key, focused, stack} = openLab(t);
  click('#triggerEdit');
  assert.match(style('#formSave').transition, /120ms/);
  assert.match(style('#backdrop-formDialog').transition, /opacity 160ms/);
  assert.match(style('#formDialog').transition, /220ms/);
  key('Escape');
  assert.match(style('#formDialog').transition, /160ms/);
  click('#triggerEdit');
  stack(['formDialog']);
  focused('#nameInput');
  const reduced = openLab(t, {prefersReducedMotion:'reduce'});
  reduced.click('#triggerEdit');
  reduced.click('#openNested');
  for (const selector of ['#backdrop-formDialog','#formDialog','#formSave','#nameInput','#roleSelect','#nestedDialog','#nestedDiscard','#nestedDialog .x']) {
    assert.equal(reduced.style(selector).transition, 'none');
  }
  reduced.key('Escape');
  reduced.focused('#openNested');
  reduced.key('Escape');
  reduced.stack([]);
  reduced.focused('#triggerEdit');
  assert.equal(reduced.style('#formDialog').transition, 'none');
  assert.equal(reduced.style('#backdrop-formDialog').visibility, 'hidden');
});
