import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

function openDemo(t, name, theme = 'light', motion = 'no-preference') {
  const html = readFileSync(new URL('../demos/components/' + name + '/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  const window = new Window({width: 1280, height: 800, settings: {device: {prefersReducedMotion: motion}}});
  t.after(() => window.happyDOM.close());
  const {document} = window;
  // Happy DOM 不解析 light-dark()，只替换主题分支，保留控件实际的样式层叠。
  document.write(html.replace(script[0], '')
    .replace(/light-dark\((#[\da-f]+),(#[\da-f]+)\)/gi, theme === 'dark' ? '$2' : '$1'));
  document.close();
  window.eval(script[1]);
  const get = id => document.getElementById(id);
  return {get, document, style: id => window.getComputedStyle(get(id))};
}

test('步骤器只在方向按钮即将禁用时移焦到新标题，跳回保留步骤焦点', t => {
  const {get, document} = openDemo(t, 'adaptive-stepper');
  const next = get('nextBtn'), back = get('backBtn'), title = get('stepTitle');
  const steps = [...document.querySelectorAll('.step')];
  const check = (index, focus) => {
    assert.ok(document.activeElement === focus, '焦点应在 ' + (focus.id || focus.textContent));
    assert.deepEqual(steps.map(el => el.disabled), steps.map((_, i) => i > index));
    assert.equal(document.querySelectorAll('[aria-current="step"]').length, 1);
    assert.equal(steps[index].getAttribute('aria-current'), 'step');
    assert.equal(next.disabled, index === 3);
    assert.equal(back.disabled, index === 0);
    const name = steps[index].querySelector('.sname').textContent;
    assert.equal(title.textContent, `第 ${index + 1} 步 · ${name}`);
    assert.equal(get('live').textContent, index === 3 ? '流程已完成' : `当前第 ${index + 1} 步：${name}`);
  };
  check(0, document.body);
  next.focus();
  next.click();
  check(1, next);
  next.click();
  check(2, next);
  next.click();
  check(3, title);
  assert.equal(title.getAttribute('tabindex'), '-1');
  back.focus();
  back.click();
  check(2, back);
  back.click();
  check(1, back);
  back.click();
  check(0, title);
  next.focus();
  next.click();
  next.click();
  steps[0].focus();
  steps[0].click();
  check(0, steps[0]);
});

test('步骤器桌面两个方向按钮高度下限为 44px', t => {
  const {style} = openDemo(t, 'adaptive-stepper');
  for (const id of ['backBtn', 'nextBtn']) assert.ok(parseFloat(style(id).minHeight) >= 44, id);
});

test('步骤器减少动效时标题焦点环不参与过渡', t => {
  const {style} = openDemo(t, 'adaptive-stepper', 'dark', 'reduce');
  assert.equal(style('stepTitle').transition, 'none');
});

for (const theme of ['light', 'dark']) {
  test('高级设置的格式框与空倍率框对内外背景均达到 3∶1，分组线保留弱层级 · ' + theme, t => {
    const {get, style} = openDemo(t, 'advanced-setting-disclosure', theme);
    get('advanced').open = true;
    get('scale').value = '';
    const panel = style('form').backgroundColor;
    for (const id of ['format', 'scale']) {
      const field = style(id);
      assert.equal(field.borderTopStyle, 'solid');
      const edge = field.borderTopColor;
      for (const bg of [panel, field.backgroundColor]) {
        const ratio = contrastRatio(edge, bg);
        assert.ok(ratio >= 3, `${id} ${edge} / ${bg} = ${ratio}`);
      }
      assert.ok(contrastRatio(style('advanced').borderTopColor, panel) < contrastRatio(edge, panel));
    }
  });
}
