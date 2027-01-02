import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';
import {auditDemo, createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const html = await readFile(new URL('../demos/curated/rich-text-toolbar-lab/index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
const commands = ['bold','italic','underline','code','link','heading','quote','list','clear','undo','redo'];

function openEditor(t, {width = 1024, prefersColorScheme = 'light', prefersReducedMotion = 'no-preference', mac = false} = {}) {
  const window = new Window({width, settings: {device: {prefersColorScheme, prefersReducedMotion}}});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  // happy-dom 不做指针命中，焦点切换时也可能保留旧的 CSSOM 缓存。
  document.write(html.replace(script[0], '').replace(/:(hover|active|focus-visible)\b/g, '[data-$1]'));
  document.close();
  document.addEventListener('focus', e => e.target.setAttribute('data-focus-visible', ''), true);
  document.addEventListener('blur', e => e.target.removeAttribute('data-focus-visible'), true);
  Object.defineProperty(window.navigator, 'platform', {value: mac ? 'MacIntel' : 'Linux'});
  const timers = new Map();
  let id = 0;
  window.setTimeout = (fn, delay) => {
    timers.set(++id, {fn, delay});
    return id;
  };
  window.clearTimeout = key => timers.delete(key);
  const flush = delay => {
    for (const [key, task] of [...timers]) {
      if (task.delay === delay) {
        timers.delete(key);
        task.fn();
      }
    }
  };
  const get = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const editor = get('#editor');
  const button = cmd => get('[data-cmd="' + cmd + '"]');
  const click = cmd => button(cmd).click();
  const pressed = () => all('[aria-pressed="true"]').map(el => el.dataset.cmd);
  const selection = window.getSelection();
  const select = (node, start, end, other = node) => {
    editor.focus();
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(other, end);
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new window.Event('selectionchange'));
  };
  const key = (name, opts = {}) => {
    const event = new window.KeyboardEvent('keydown', {key:name, bubbles:true, cancelable:true, ...opts});
    document.activeElement.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const type = data => {
    const e = new window.InputEvent('beforeinput', {inputType:'insertText', data, cancelable:true});
    editor.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const style = el => window.getComputedStyle(typeof el === 'string' ? get(el) : el);
  window.eval(script[1]);
  return {window, document, editor, get, all, button, click, select, pressed, selection, flush, key, type, style};
}

test('rich-text-toolbar-lab 分组和命令顺序稳定，仅格式按钮有 aria-pressed，快捷键适配平台', t => {
  for (const mac of [false, true]) {
    const {all, get, button} = openEditor(t, {mac});
    assert.equal(get('#toolbar').getAttribute('role'), 'toolbar');
    assert.deepEqual(all('#toolbar [role="group"]').map(el => el.getAttribute('aria-label')),
      ['行内格式','段落与清除格式','编辑历史']);
    assert.deepEqual(all('.tbtn').map(b => b.dataset.cmd), commands);
    assert.deepEqual(all('[aria-pressed="false"]').map(b => b.dataset.cmd), commands.slice(0,8));
    assert.ok(all('.tbtn').every(b => b.getAttribute('aria-label') && b.type === 'button'));
    assert.equal(get('#editor').getAttribute('aria-keyshortcuts'), 'Alt+F10');
    assert.equal(button('bold').getAttribute('aria-keyshortcuts'), 'Control+B Meta+B');
    assert.deepEqual(all('.kbd').map(k => k.textContent), mac ?
      ['⌘B','⌘I','⌘U','⌘Z','⇧⌘Z'] : ['Ctrl+B','Ctrl+I','Ctrl+U','Ctrl+Z','Ctrl+Shift+Z']);
    assert.equal(button('code').textContent, '</>');
  }
});

test('rich-text-toolbar-lab Alt+F10、四方向、首尾循环和 Esc 恢复选区，跳过禁用项并保留唯一 Tab 入口', t => {
  const {document, editor, all, get, button, select, key, selection, flush} = openEditor(t);
  select(get('#editor strong').firstChild, 1, 3);
  const at = name => {
    assert.ok(document.activeElement === button(name), name);
    assert.deepEqual(all('.tbtn').filter(b => b.tabIndex === 0).map(b => b.dataset.cmd), [name]);
  };
  assert.ok(key('F10', {altKey:true}));
  at('bold');
  for (const [k, cmd] of [['ArrowLeft','clear'],['ArrowRight','bold'],['ArrowDown','italic'],
    ['ArrowUp','bold'],['End','clear'],['Home','bold'],['ArrowRight','italic']]) {
    assert.ok(key(k));
    at(cmd);
  }
  assert.equal(key('Tab'), false);
  selection.removeAllRanges();
  assert.ok(key('Escape'));
  assert.ok(document.activeElement === editor);
  assert.equal(selection.toString(), '中文');
  flush(120);
  assert.match(get('#live').textContent, /已返回编辑区/);
  key('F10', {altKey:true});
  at('italic');
});

test('rich-text-toolbar-lab 选区两端须共享同一标记，混合块不误报标题，同步开关可恢复', t => {
  const {get, editor, select, pressed} = openEditor(t);
  editor.innerHTML = '<h2><strong>甲乙</strong>间隔<strong>丙丁</strong></h2><p>正文</p>';
  const a = get('h2 strong').firstChild;
  const b = get('h2 strong:last-child').firstChild;
  select(a, 0, 2);
  assert.deepEqual(pressed(), ['bold','heading']);
  select(a, 1, 1, b);
  assert.deepEqual(pressed(), ['heading']);
  get('#syncCheck').click();
  select(a, 0, 1, get('#editor p').firstChild);
  assert.deepEqual(pressed(), ['heading']);
  get('#syncCheck').click();
  assert.deepEqual(pressed(), []);
});

test('rich-text-toolbar-lab 鼠标保选区，嵌套格式与撤销重做同步按钮，失效的历史按钮交还 Tab 入口', t => {
  const {window, get, button, document, editor, select, pressed, key, click, selection} = openEditor(t);
  select(get('#editor strong').firstChild, 0, 2);
  const down = new window.MouseEvent('mousedown', {cancelable:true});
  button('italic').dispatchEvent(down);
  assert.ok(down.defaultPrevented);
  click('italic');
  assert.deepEqual(pressed(), ['bold','italic']);
  assert.equal(get('strong em').textContent, '选中');
  assert.ok(document.activeElement === editor);
  assert.ok(!button('undo').disabled && button('redo').disabled);
  key('F10', {altKey:true});
  key('End');
  assert.ok(document.activeElement === button('undo'));
  click('undo');
  assert.deepEqual(pressed(), ['bold']);
  assert.equal(selection.toString(), '选中');
  assert.equal(button('bold').tabIndex, 0);
  assert.ok(button('undo').disabled && !button('redo').disabled);
  assert.ok(key('z', {metaKey:true, shiftKey:true}));
  assert.deepEqual(pressed(), ['bold','italic']);
  assert.equal(selection.toString(), '选中');
  assert.ok(key('i', {ctrlKey:true}));
  assert.deepEqual(pressed(), ['bold']);
});

test('rich-text-toolbar-lab 清除格式仅释放选中片段，保留相邻加粗文本与原选区', t => {
  const {get, editor, select, pressed, click, selection} = openEditor(t);
  const text = editor.textContent;
  select(get('#editor strong').firstChild, 1, 3);
  click('clear');
  assert.deepEqual(pressed(), []);
  assert.equal(editor.textContent, text);
  assert.equal(selection.toString(), '中文');
  assert.deepEqual([...editor.querySelectorAll('strong')].map(el => el.textContent), ['选','字']);
});

test('rich-text-toolbar-lab 跨标题、段落和列表应用行内格式时保留块边界，不创建空标题', t => {
  const {get, editor, select, click, selection} = openEditor(t);
  editor.innerHTML = '<h2>标题甲</h2><p>段落乙丙</p><ul><li>列表丁戊</li></ul>';
  const start = get('h2').firstChild;
  const end = get('li').firstChild;
  select(start, 1, 3, end);
  const selected = selection.toString();
  click('bold');
  assert.equal(selection.toString(), selected);
  assert.deepEqual([...editor.children].map(node => node.tagName), ['H2', 'P', 'UL']);
  assert.deepEqual([...editor.children].map(node => node.textContent), ['标题甲', '段落乙丙', '列表丁戊']);
  assert.equal(editor.querySelectorAll(':scope > strong, :scope > em, :scope > u, :scope > code, :scope > a').length, 0);
  assert.equal(editor.querySelectorAll('h2:empty, p:empty, li:empty').length, 0);
  assert.equal(editor.querySelectorAll('strong').length, 3);
  assert.equal(editor.querySelector('h2 strong').textContent, '题甲');
  assert.equal(editor.querySelector('p strong').textContent, '段落乙丙');
  assert.equal(editor.querySelector('li strong').textContent, '列表丁');
});

test('rich-text-toolbar-lab 待输入标记覆盖中文组合结果并保留组合文字一次', t => {
  const {window, get, editor, select, key, selection} = openEditor(t);
  const paragraph = get('#editor p');
  const paragraphText = paragraph.firstChild;
  select(paragraphText, 0, 0);
  assert.ok(key('b', {ctrlKey:true}));
  assert.deepEqual(get('[data-cmd="bold"]').getAttribute('aria-pressed'), 'true');
  editor.dispatchEvent(new window.Event('compositionstart', {bubbles:true}));
  const range = window.document.createRange();
  range.setStart(paragraphText, 0);range.setEnd(paragraphText, 0);
  range.insertNode(window.document.createTextNode('样稿'));
  const caret = window.document.createRange();
  caret.setStart(paragraph.childNodes[1], 2);caret.collapse(true);
  selection.removeAllRanges();selection.addRange(caret);
  editor.dispatchEvent(new window.Event('compositionend', {bubbles:true}));
  assert.equal(editor.textContent.includes('样稿'), true);
  assert.equal(editor.textContent.indexOf('样稿'), editor.textContent.lastIndexOf('样稿'));
  assert.ok([...editor.querySelectorAll('p > strong')].some(node => node.textContent === '样稿'));
  assert.deepEqual(selection.toString(), '');
});

test('rich-text-toolbar-lab 光标处开启输入标记、移走光标及选中后清空，已有标记可在中间退出', t => {
  const {editor, get, select, key, pressed, type, click, selection} = openEditor(t);
  const p = get('#editor p').firstChild;
  select(p, 2, 2);
  assert.ok(key('u', {ctrlKey:true}));
  assert.deepEqual(pressed(), ['underline']);
  select(p, 4, 4);
  assert.deepEqual(pressed(), []);
  click('bold');
  click('italic');
  assert.deepEqual(pressed(), ['bold','italic']);
  assert.ok(type('测试'));
  assert.equal(editor.querySelector('em strong').textContent, '测试');
  select(p, 0, 2);
  assert.deepEqual(pressed(), []);
  select(get('#editor p > strong').firstChild, 2, 2);
  click('bold');
  assert.deepEqual(pressed(), []);
  assert.ok(selection.isCollapsed);
  assert.equal(type('无格式'), false);
  assert.equal(editor.querySelectorAll('p > strong').length, 2);
});

test('rich-text-toolbar-lab 输入后立即撤销、重做，重置取消待合并输入，历史按钮保持禁用', t => {
  const {window, editor, get, button, flush, key} = openEditor(t);
  const initial = editor.innerHTML;
  const fill = text => {
    editor.focus();
    editor.textContent = text;
    editor.dispatchEvent(new window.Event('input'));
  };
  fill('编辑测试');
  assert.equal(button('undo').disabled, false);
  assert.ok(key('z', {ctrlKey:true}));
  assert.equal(editor.innerHTML, initial);
  assert.ok(key('z', {ctrlKey:true, shiftKey:true}));
  assert.equal(editor.textContent, '编辑测试');
  fill('新内容');
  get('#resetBtn').click();
  flush(600);
  assert.ok(button('undo').disabled && button('redo').disabled);
  assert.equal(editor.innerHTML, initial);
});

test('rich-text-toolbar-lab 段首切换引用和列表，撤销重做不会跳到前一个标题末尾', t => {
  const {get, select, click, selection, pressed} = openEditor(t);
  select(get('#editor p').firstChild, 0, 0);
  for (const [cmd, expected] of [['quote',['quote']], ['undo',[]], ['redo',['quote']], ['list',['list']], ['list',[]]]) {
    click(cmd);
    assert.deepEqual(pressed(), expected, cmd);
    assert.equal(selection.anchorOffset, 0);
    assert.match(selection.anchorNode.textContent, /^这一季/);
  }
});

test('rich-text-toolbar-lab 占位链接要求选区，行内代码按钮随选区移动同步', t => {
  const {get, select, click, pressed, flush, selection} = openEditor(t);
  const text = get('#editor p').firstChild;
  select(text, 2, 2);
  click('link');
  flush(120);
  assert.match(get('#live').textContent, /先选中文/);
  assert.deepEqual(pressed(), []);
  select(text, 0, 3);
  click('link');
  assert.deepEqual(pressed(), ['link']);
  assert.equal(get('#editor a[data-placeholder]').textContent, selection.toString());
  select(get('#editor code').firstChild, 0, 3);
  assert.deepEqual(pressed(), ['code']);
});

test('rich-text-toolbar-lab 320–1440px 保留分组顺序和 44px 触控区，调参折叠时可直接重置', t => {
  for (const width of [320,390,500,501,768,800,801,1440]) {
    const {get, all, style} = openEditor(t, {width});
    assert.equal(get('details').open, false);
    assert.equal(get('#resetBtn').closest('details'), null);
    assert.equal(style('#toolbar').display, width > 800 ? 'flex' : 'grid');
    assert.equal(style('#toolbar').gridTemplateColumns, width > 800 ? '' : width > 500 ? 'auto 1fr' : 'minmax(0,1fr)');
    assert.deepEqual(all('.tool-group .tbtn').map(el => el.dataset.cmd), commands);
    for (const el of all('button,summary,input[type=range],.check,footer a')) {
      assert.ok(parseFloat(style(el).minHeight) >= 44, el.id || el.textContent);
    }
    for (const el of all('button')) assert.ok(parseFloat(style(el).minWidth) >= 44);
    for (const el of all('.kbd')) assert.notEqual(style(el).display, 'none');
  }
});

test('rich-text-toolbar-lab 减少动效时无位移，保留选中条、字重与焦点', t => {
  const {style} = openEditor(t);
  assert.match(style('.tbtn').transition, /background-color 120ms.*transform 160ms/);
  assert.equal(style(':root').getPropertyValue('--motion-slow'), '220ms');
  // 伪元素不在 happy-dom 的计算样式范围内。
  assert.match(html, /\.tbtn::after\s*\{[^}]*border-bottom:3px solid currentColor[^}]*scaleX\(0\)/);
  assert.match(html, /\.tbtn\[aria-pressed="true"\]::after\{transform:scaleX\(1\);transition:transform var\(--motion-slow\)/);
  assert.match(html, /prefers-reduced-motion:reduce\)\s*\{\s*\*,\*::before,\*::after\{transition:none/);
  const reduced = openEditor(t, {prefersReducedMotion:'reduce'});
  reduced.select(reduced.get('#editor strong').firstChild, 0, 2);
  reduced.key('F10', {altKey:true});
  const bold = reduced.button('bold');
  bold.dataset.active = '';
  assert.equal(reduced.style(bold).transition, 'none');
  assert.equal(reduced.style(bold).transform, 'none');
  assert.equal(reduced.style(bold).fontWeight, '700');
  assert.equal(reduced.style(bold).outlineWidth, '3px');
  assert.deepEqual(reduced.pressed(), ['bold']);
});

for (const prefersColorScheme of ['light','dark']) {
  test('rich-text-toolbar-lab ' + prefersColorScheme + ' 按钮、快捷键、选中组合、禁用和焦点对比度均 ≥ 4.5∶1', t => {
    const {get, all, button, click, style, document, select} = openEditor(t, {prefersColorScheme});
    assert.equal(style(':root').colorScheme, prefersColorScheme);
    const page = style('body').backgroundColor;
    const panel = style('#toolbar').backgroundColor;
    const surface = style('.stage').backgroundColor;
    let minimum = Infinity, keyMinimum = Infinity;
    const check = (fg, bg, isKey = false) => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, fg + ' / ' + bg + ' = ' + ratio.toFixed(3));
      minimum = Math.min(minimum, ratio);
      if (isKey) keyMinimum = Math.min(keyMinimum, ratio);
    };
    get('summary').click();
    for (const el of all('h1,.sub,.source,.note,summary,.ctl label,.ctl span,.check,.readout,.readout strong,footer,footer a')) {
      check(style(el).color, page);
    }
    for (const el of all('#editor,#editor h2,.status')) check(style(el).color, surface);
    for (const el of all('#editor blockquote,#editor code')) check(style(el).color, panel);
    const checkStates = btn => {
      const colors = new Set();
      const disabled = btn.disabled;
      if (!disabled) {
        btn.focus();
        assert.ok(document.activeElement === btn);
        assert.equal(style(btn).outlineWidth, '3px');
        check(style(btn).outlineColor, btn.closest('#toolbar') ? panel : surface);
      }
      for (const phase of ['normal','hover','active']) {
        if (phase !== 'normal') btn.dataset[phase] = '';
        const css = style(btn);
        const bg = css.backgroundColor;
        colors.add(bg);
        assert.equal(Number(css.opacity || 1), 1);
        check(css.color, bg);
        for (const span of btn.querySelectorAll('span')) {
          const child = style(span);
          assert.equal(Number(child.opacity || 1), 1);
          check(child.color, bg, span.matches('.kbd'));
        }
        if (disabled) {
          assert.equal(css.cursor, 'not-allowed');
          assert.equal(css.borderStyle, 'dashed');
          assert.equal(css.transform, 'none');
        } else if (phase === 'active') {
          assert.equal(css.transform, 'translateY(1px)');
        }
      }
      delete btn.dataset.active;
      delete btn.dataset.hover;
      assert.equal(colors.size, disabled ? 1 : 3, btn.dataset.cmd);
    };
    for (const btn of all('button')) checkStates(btn);
    select(get('#editor strong').firstChild, 0, 2);
    click('italic');
    checkStates(button('undo'));
    click('undo');
    checkStates(button('redo'));
    const bold = button('bold');
    assert.equal(bold.getAttribute('aria-pressed'), 'true');
    assert.equal(style(bold).fontWeight, '700');
    checkStates(bold);
    const auditWindow = createWindow(prefersColorScheme);
    t.after(() => auditWindow.happyDOM.close());
    const entries = auditDemo(auditWindow, html, prefersColorScheme, (...args) => prepare('rich-text-toolbar-lab', ...args));
    for (const name of ['glyph','kbd']) {
      const sample = entries.find(r => r.selector === '.tbtn[aria-pressed="true"] span.' + name);
      assert.ok(sample?.ratio >= 4.5, name);
      assert.equal(sample.fg, style(bold.querySelector('.' + name)).color);
      assert.equal(sample.bg, style(bold).backgroundColor);
    }
    t.diagnostic('快捷键最低 ' + keyMinimum.toFixed(3) + '∶1，全部测项最低 ' + minimum.toFixed(3) + '∶1');
  });
}
