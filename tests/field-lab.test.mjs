import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

const html = await readFile(new URL('../demos/curated/field-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);

function openField(t, {width = 1024, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference'} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  // happy-dom 无指针命中测试。只替换这两个伪类，保留选择器权重、层叠和实际主题。
  document.write(html.replace(script[0], '').replace(/:(hover|active)\b/g, '[data-$1]'));
  document.close();
  window.eval(script[1]);
  const get = selector => document.querySelector(selector);
  const style = selector => window.getComputedStyle(get(selector));
  const text = selector => get(selector).textContent;
  const click = selector => get(selector).click();
  const fill = (field, value) => {
    field.value = value;
    field.dispatchEvent(new window.InputEvent('input', {bubbles: true}));
  };
  return {document, get, style, text, click, fill,
    nick: get('#field-nickname'), invite: get('#field-invite'), note: get('#field-note')};
}

function imeEvents(input) {
  const {CompositionEvent, KeyboardEvent} = input.ownerDocument.defaultView;
  const compose = (type, data = '') => input.dispatchEvent(new CompositionEvent(type, {data, bubbles: true}));
  const key = (type, options) => input.dispatchEvent(new KeyboardEvent(type, {
    key: 'Enter', keyCode: 13, bubbles: true, cancelable: true, ...options
  }));
  return {compose, key};
}

test('field-lab 组词确认时忽略隐式点击与表单提交，下一次普通 Enter 只报名一次', t => {
  const {document, nick, get, text, fill, click} = openField(t);
  const {compose, key} = imeEvents(nick);
  click('#submitButton');
  click('#resetButton');
  nick.focus();
  compose('compositionstart');
  fill(nick, '雾港');
  // happy-dom 不会自动激活默认按钮，显式重放 Chromium 的 click 路径。
  assert.ok(key('keydown', {isComposing: true}), '保留输入法的候选确认');
  click('#submitButton');
  assert.equal(text('#roSubmits'), '1 / 0 / 1');
  assert.ok(get('#submitBanner').hidden && document.activeElement === nick);
  const submit = new document.defaultView.SubmitEvent('submit', {bubbles: true, cancelable: true});
  get('#fieldStage').dispatchEvent(submit);
  assert.ok(submit.defaultPrevented);
  assert.equal(text('#roSubmits'), '1 / 0 / 1');
  assert.equal(text('#roAnnounces'), '2');
  key('keyup');
  compose('compositionend', '雾港之春');
  fill(nick, '雾港之春');
  assert.ok(!nick.closest('.is-success') && get('#submitBanner').hidden);
  key('keydown');
  click('#submitButton');
  key('keyup');
  assert.equal(text('#roSubmits'), '2 / 1 / 1');
  assert.equal(text('#roAnnounces'), '3');
  assert.ok(!get('#submitBanner').hidden && document.activeElement === nick);
});

test('field-lab 取消候选不触发拒绝，组合结束与按钮激活交错时仍可继续编辑', t => {
  const {document, invite, get, text, fill, click} = openField(t);
  const {compose, key} = imeEvents(invite);
  invite.focus();
  compose('compositionstart');
  fill(invite, '雾');
  click('#submitButton');
  key('keydown', {key: 'Escape', keyCode: 27, isComposing: true});
  compose('compositionend');
  fill(invite, '');
  key('keyup', {key: 'Escape', keyCode: 27});
  assert.equal(text('#roSubmits'), '0 / 0 / 0');
  assert.ok(document.activeElement === invite && !get('[aria-invalid]'));
  for (const options of [{isComposing: true}, {keyCode: 229}]) {
    key('keydown', options);
    click('#submitButton');
    key('keyup');
  }
  compose('compositionstart');
  key('keydown');
  compose('compositionend');
  click('#submitButton');
  key('keyup');
  assert.equal(text('#roSubmits'), '0 / 0 / 0');
  assert.equal(text('#roAnnounces'), '0');
  assert.ok(document.activeElement === invite && get('#submitBanner').hidden);
  click('#submitButton');
  assert.equal(text('#roSubmits'), '1 / 0 / 1');
  assert.equal(document.activeElement.id, 'field-nickname');
});

for (const timing of ['blur', 'live', 'submit']) {
  test('field-lab ' + timing + ' 按可见变化计数，提交拒绝只播报汇总，改对和重置保留累计值', t => {
    const {document, nick, get, text, click, fill} = openField(t);
    const mode = '[value="' + timing + '"]';
    const check = (visible, transitions, announces) => {
      assert.equal(get('#field-nickname-error').hidden, !visible);
      assert.equal(nick.getAttribute('aria-invalid'), visible ? 'true' : null);
      assert.equal(nick.getAttribute('aria-describedby'), 'field-nickname-helper' + (visible ? ' field-nickname-error' : ''));
      assert.equal(text('#roTransitions'), transitions);
      assert.equal(text('#roAnnounces'), String(announces));
    };
    click(mode);
    nick.focus();
    fill(nick, '雾');
    if (timing === 'live') check(true, '1 / 0', 1);
    else check(false, '0 / 0', 0);
    nick.blur();
    const prior = timing === 'submit' ? 0 : 1;
    check(Boolean(prior), prior + ' / 0', prior);
    click('#submitButton');
    check(true, '1 / 0', prior + 1);
    assert.equal(text('#liveRegion'), '提交未完成，有 1 个字段需要修正');
    assert.ok(document.activeElement === nick && get('#submitBanner').hidden);
    fill(nick, '雾港');
    check(false, '1 / 1', prior + 2);
    assert.equal(text('#liveRegion'), '昵称的错误已清除');
    click('#submitButton');
    assert.ok(!get('#submitBanner').hidden);
    click('#resetButton');
    check(false, '1 / 1', prior + 4);
    assert.equal(text('#roSubmits'), '2 / 1 / 1');
    assert.equal(text('#liveRegion'), '表单已重置');
    assert.ok(get(mode).checked && get('#submitBanner').hidden && !nick.value);
    click('#submitButton');
    click('#submitButton');
    check(true, '2 / 1', prior + 6);
    click('#resetButton');
    check(false, '2 / 1', prior + 7);
  });
}

test('field-lab 默认失焦校验，已填与通过分开，描述只引用可见的帮助和错误', t => {
  const {document, nick, get, text, fill, click} = openField(t);
  const field = nick.closest('.field');
  const describedBy = () => nick.getAttribute('aria-describedby');
  assert.equal(get('#field-nickname-label').htmlFor, nick.id);
  assert.equal(nick.getAttribute('aria-required'), 'true');
  assert.equal(describedBy(), 'field-nickname-helper');
  assert.ok(!nick.hasAttribute('aria-invalid') && get('#field-nickname-error').hidden);
  assert.ok(!field.classList.contains('is-filled'));
  nick.focus();
  fill(nick, '雾港');
  assert.ok(field.classList.contains('is-filled') && !field.classList.contains('is-success'));
  fill(nick, '雾');
  assert.ok(!nick.hasAttribute('aria-invalid'));
  nick.blur();
  assert.equal(nick.getAttribute('aria-invalid'), 'true');
  assert.equal(describedBy(), 'field-nickname-helper field-nickname-error');
  assert.ok(!get('#field-nickname-error').hidden);
  assert.match(text('#field-nickname-error'), /2–12 个字/);
  assert.equal(get('.error-mark').getAttribute('aria-hidden'), 'true');
  click('#keepHelperToggle');
  assert.ok(get('#field-nickname-helper').hidden);
  assert.equal(describedBy(), 'field-nickname-error');
  click('#helperToggle');
  nick.focus();
  fill(nick, '雾港');
  assert.ok(document.activeElement === nick && field.classList.contains('is-success'));
  assert.equal(text('.field-status'), '校验通过');
  assert.equal(describedBy(), null);
  assert.ok(!nick.hasAttribute('aria-invalid') && get('#field-nickname-error').hidden);
  assert.equal(text('#roTransitions'), '1 / 1');
  assert.match(text('#liveRegion'), /错误已清除/);
  click('#requiredToggle');
  fill(nick, '  ');
  assert.ok(!nick.hasAttribute('aria-required') && !nick.hasAttribute('aria-invalid'));
  assert.ok(!field.classList.contains('is-success') && !field.classList.contains('is-filled'));
});

test('field-lab 即时校验按字符计数，超长时只播报一次，改对与清空同步撤销旧状态', t => {
  const {note, text, fill, click} = openField(t);
  click('[value="live"]');
  const sample = '🌱'.repeat(20);
  fill(note, sample);
  assert.match(text('#field-note-helper'), /20 \/ 20/);
  assert.ok(note.closest('.is-success'));
  fill(note, sample + '一');
  assert.ok(!note.closest('.is-success'));
  assert.match(text('#liveRegion'), /21 个/);
  fill(note, sample + '一二');
  assert.match(text('#field-note-error'), /22 个/);
  assert.equal(text('#roAnnounces'), '1');
  assert.equal(text('#roTransitions'), '1 / 0');
  fill(note, '一');
  assert.ok(note.closest('.is-success'));
  assert.equal(text('#roAnnounces'), '2');
  fill(note, '');
  assert.ok(!note.closest('.is-success,.is-filled'));
  assert.equal(text('#roAnnounces'), '2');
});

test('field-lab 服务端与本地错误交替时播报新原因，不重复计为错误显现', t => {
  const {invite, text, fill, click} = openField(t);
  click('[value="live"]');
  fill(invite, 'AB');
  assert.match(text('#liveRegion'), /格式/);
  click('#externalErrorButton');
  assert.match(text('#liveRegion'), /已被使用/);
  fill(invite, 'ABC');
  assert.match(text('#liveRegion'), /格式/);
  assert.equal(text('#roAnnounces'), '3');
  assert.equal(text('#roTransitions'), '1 / 0');
  assert.equal(text('#roExternal'), '1 / 1');
  fill(invite, 'ABCD-1234');
  assert.equal(text('#roTransitions'), '1 / 1');
});

test('field-lab 仅提交时汇总并聚焦首错，编辑、模拟服务端错误和重置均清理旧回执', t => {
  const {document, nick, invite, get, text, fill, click} = openField(t);
  click('[value="submit"]');
  nick.focus();
  fill(nick, '雾');
  nick.blur();
  fill(invite, 'AB');
  assert.ok(!get('[aria-invalid],.is-success'));
  click('#submitButton');
  assert.ok(document.activeElement === nick);
  assert.match(text('#liveRegion'), /2 个字段/);
  assert.equal(text('#roAnnounces'), '1');
  assert.equal(text('#roTransitions'), '2 / 0');
  assert.equal(text('#roSubmits'), '1 / 0 / 1');
  fill(nick, '雾港');
  assert.equal(text('#roTransitions'), '2 / 1');
  fill(invite, 'MIST-2049');
  assert.equal(text('#roTransitions'), '2 / 2');
  click('#submitButton');
  assert.equal(text('#roSubmits'), '2 / 1 / 1');
  assert.ok(!get('#submitBanner').hidden);
  click('#externalErrorButton');
  assert.ok(get('#submitBanner').hidden && !invite.closest('.is-success'));
  assert.match(text('#field-invite-error'), /已被使用/);
  fill(invite, 'MIST-2050');
  assert.ok(invite.closest('.is-success'));
  assert.equal(text('#roExternal'), '1 / 1');
  click('#submitButton');
  fill(nick, '雾港旅人');
  assert.ok(get('#submitBanner').hidden);
  click('#resetButton');
  assert.equal(nick.value + invite.value, '');
  assert.ok(!get('[aria-invalid],.is-success,.is-filled'));
  assert.equal(text('#liveRegion'), '表单已重置');
  assert.ok(get('[value="submit"]').checked);
});

test('field-lab 邀请码禁用时跳过校验，备注只读可聚焦且保留值与校验', t => {
  const {document, invite, note, get, text, click, fill} = openField(t);
  click('#requiredToggle');
  click('#externalErrorButton');
  assert.equal(invite.getAttribute('aria-invalid'), 'true');
  click('#disabledToggle');
  assert.ok(invite.disabled && !invite.hasAttribute('aria-invalid'));
  assert.equal(invite.closest('.field').querySelector('.field-status').textContent, '已禁用');
  fill(note, '保留内容');
  click('#readonlyToggle');
  assert.ok(note.readOnly && !note.disabled);
  assert.equal(note.closest('.field').querySelector('.field-status').textContent, '只读');
  note.focus();
  assert.ok(document.activeElement === note);
  fill(note, '无法改写');
  assert.equal(note.value, '保留内容');
  click('#submitButton');
  assert.ok(!get('#submitBanner').hidden && !note.closest('.is-success'));
  click('#disabledToggle');
  assert.ok(get('#submitBanner').hidden && !invite.disabled);
  assert.equal(invite.getAttribute('aria-invalid'), 'true');
  fill(invite, 'MIST-2049');
  click('#readonlyToggle');
  fill(note, '字'.repeat(21));
  click('#readonlyToggle');
  click('#submitButton');
  assert.ok(document.activeElement === note);
  assert.match(text('#field-note-error'), /取消「备注只读」/);
  click('#readonlyToggle');
  fill(note, '改好');
  assert.ok(note.closest('.is-success'));
});

for (const prefersColorScheme of ['light', 'dark']) {
  test('field-lab ' + prefersColorScheme + ' 文字对比度 ≥ 4.5，悬停与按压不覆盖状态和焦点环', t => {
    const {get, document, nick, note, invite, fill, click, style} = openField(t, {prefersColorScheme});
    const root = style(':root');
    const color = name => root.getPropertyValue('--' + name);
    const panel = style('.card').backgroundColor;
    const field = () => style('#field-nickname');
    const aa = (fg, bg) => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
    };
    assert.equal(root.colorScheme, prefersColorScheme);
    for (const label of ['.field-label', '.required-mark', '.field-helper', '.optional-mark', '.stage-hint']) {
      aa(style(label).color, panel);
    }
    for (const label of ['.intro', '.control-label', '.switch-row label', '.readouts b', '.field-readout .warn', 'footer a']) {
      aa(style(label).color, style('body').backgroundColor);
    }
    const placeholder = [...document.styleSheets[0].cssRules].find(rule => rule.selectorText === '.field-input::placeholder').style;
    assert.equal(placeholder.color, 'var(--placeholder)');
    assert.equal(placeholder.opacity, '1');
    const normal = field().backgroundColor;
    nick.dataset.hover = '';
    const hover = field().backgroundColor;
    nick.dataset.active = '';
    const pressed = field().backgroundColor;
    assert.equal(new Set([normal, hover, pressed]).size, 3);
    for (const bg of [normal, hover, pressed]) {
      aa(field().color, bg);
      aa(color('placeholder'), bg);
    }
    nick.focus();
    fill(nick, '雾');
    assert.equal(field().outlineWidth, '3px');
    assert.equal(field().outlineStyle, 'solid');
    assert.equal(field().outlineOffset, '2px');
    aa(field().outlineColor, panel);
    click('[value="live"]');
    assert.equal(field().borderColor, style('.field-error').color);
    assert.notEqual(field().outlineColor, field().borderColor);
    assert.equal(get('.field-error .error-mark').getAttribute('stroke'), 'currentColor');
    aa(style('.field-error').color, panel);
    aa(style('.field-readout .error').color, style('body').backgroundColor);
    fill(nick, '雾港');
    assert.equal(field().borderColor, style('.field-status').color);
    aa(style('.field-status').color, panel);
    delete nick.dataset.active;
    delete nick.dataset.hover;
    assert.notEqual(field().backgroundColor, normal);
    aa(field().color, field().backgroundColor);
    click('#disabledToggle');
    click('#readonlyToggle');
    for (const input of [note, invite]) {
      const selector = '#' + input.id;
      const bg = style(selector).backgroundColor;
      input.dataset.hover = '';
      input.dataset.active = '';
      assert.equal(style(selector).backgroundColor, bg);
      aa(style(selector).color, bg);
      aa(color('placeholder'), bg);
    }
    for (const button of ['#submitButton', '#resetButton']) {
      const backgrounds = [style(button).backgroundColor];
      get(button).dataset.hover = '';
      backgrounds.push(style(button).backgroundColor);
      get(button).dataset.active = '';
      backgrounds.push(style(button).backgroundColor);
      assert.equal(new Set(backgrounds).size, 3);
      for (const bg of backgrounds) aa(style(button).color, bg);
    }
    click('#submitButton');
    aa(style('#submitBanner').color, style('#submitBanner').backgroundColor);
  });
}

test('field-lab 桌面与窄屏保持控件尺寸、字号、等宽数字和表单优先的阅读顺序', t => {
  for (const width of [320, 390, 768, 860, 861, 1440]) {
    const {document, get, style} = openField(t, {width});
    assert.ok(get('.layout').firstElementChild === get('.card'));
    assert.equal(style('.layout').gridTemplateColumns, width <= 860 ? 'minmax(0,1fr)' : 'minmax(0,7fr) minmax(0,5fr)');
    assert.equal(style('.form-actions').display, width <= 480 ? 'grid' : 'flex');
    for (const item of document.querySelectorAll('.field-input,.btn,.switch-row label,footer a')) {
      const css = document.defaultView.getComputedStyle(item);
      assert.ok(parseFloat(css.minHeight) >= 44);
      assert.ok(parseFloat(css.fontSize) >= (item.matches('.field-input') ? 16 : 14));
    }
    for (const selector of ['.field-label', '.optional-mark', '.field-status', '.field-helper', '.field-error', '.control-label', '.field-readout dt', 'footer']) {
      assert.ok(parseFloat(style(selector).fontSize) >= 14, selector);
    }
    for (const selector of ['.field-input', '.field-helper', '.field-error', '.readouts b', '.field-readout dd']) {
      assert.equal(style(selector).fontVariantNumeric, 'tabular-nums');
    }
  }
});

test('field-lab 120/160/220ms 反馈可由系统或手动关闭，校验仍生效', t => {
  // happy-dom 会缓存后代样式，各模式在独立文档内操作后再取样。
  for (const mode of ['default', 'manual', 'system']) {
    const {nick, invite, click, fill, style} = openField(t, {
      prefersReducedMotion: mode === 'system' ? 'reduce' : 'no-preference'
    });
    fill(nick, '雾港');
    fill(invite, 'ABC');
    click('#submitButton');
    const success = '.is-success .field-status';
    const error = '#field-invite-error';
    if (mode === 'default') {
      assert.match(style('.field-input').transition, /border-color 120ms.*background-color 160ms/);
      assert.match(style(success).animation, /220ms/);
      assert.match(style(error).animation, /220ms/);
      continue;
    }
    if (mode === 'manual') click('#motionToggle');
    for (const control of ['.field-input', '.btn', '.switch-row label']) assert.equal(style(control).transition, 'none');
    assert.equal(style(success).animation, 'none');
    assert.equal(style(error).animation, 'none');
    assert.equal(invite.getAttribute('aria-invalid'), 'true');
    fill(invite, 'MIST-2049');
    click('#submitButton');
    assert.equal(style('#submitBanner').animation, 'none');
    assert.ok(invite.closest('.is-success'));
  }
});
