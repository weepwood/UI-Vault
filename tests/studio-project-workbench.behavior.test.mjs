import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Window } from 'happy-dom';

const html = await readFile(new URL('../demos/curated/studio-project-workbench/index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length, 1, '工作台 Demo 应保持单脚本独立交付');
const script = scripts[0][1];

function createWorkbench({ width = 1280 } = {}) {
  const window = new Window({ url: 'https://ui-vault.local/studio-project-workbench' });
  window.matchMedia = query => ({
    matches: query.includes('max-width:760px') ? width <= 760
      : query.includes('max-width:960px') ? width <= 960 : false,
    addEventListener() {},
    removeEventListener() {},
  });
  window.document.write(html.replace(/<script(?:\s[^>]*)?>[\s\S]*?<\/script>/gi, ''));
  window.document.close();
  window.eval(script);
  return { window, document: window.document, close: () => window.happyDOM.close() };
}

function key(window, target, value, init = {}) {
  const event = new window.KeyboardEvent('keydown', {
    key: value, bubbles: true, cancelable: true, ...init,
  });
  target.dispatchEvent(event);
  return event;
}

function input(window, element, value) {
  element.value = value;
  element.dispatchEvent(new window.Event('input', { bubbles: true }));
}

test('任务筛选更新后保持焦点，点击完成标签只切换对应任务', t => {
  const { window, document, close } = createWorkbench();
  t.after(close);
  document.querySelector('[data-view="tasks"]').click();
  const filter = document.querySelector('#task-filter');
  filter.focus();
  filter.value = '进行中';
  filter.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.equal(document.activeElement, document.querySelector('#task-filter'));
  assert.equal(document.activeElement.value, '进行中');
  const toggle = document.querySelector('#task-list .task-toggle');
  const task = toggle.querySelector('[data-complete]').dataset.complete;
  const count = document.querySelectorAll('#task-list .task-row').length;
  toggle.click();
  assert.equal(document.querySelectorAll('#task-list .task-row').length, count - 1);
  assert.equal(document.querySelector('[data-complete="' + task + '"]'), null);
  assert.equal(document.activeElement, document.querySelector('#task-filter'));
});

test('命令面板提供可访问的活动选项与完整方向键导航', t => {
  const { window, document, close } = createWorkbench();
  t.after(close);
  const trigger = document.querySelector('#command-trigger');
  const field = document.querySelector('#command-input');
  const dialog = document.querySelector('#command-dialog');

  trigger.focus();
  trigger.click();
  assert.equal(dialog.open, true);
  assert.equal(field.getAttribute('role'), 'combobox');
  assert.equal(field.getAttribute('aria-controls'), 'command-list');
  assert.equal(field.getAttribute('aria-expanded'), 'true');
  assert.equal(field.getAttribute('aria-activedescendant'), 'command-option-0');

  key(window, field, 'ArrowDown');
  assert.equal(field.getAttribute('aria-activedescendant'), 'command-option-1');
  assert.equal(document.querySelector('#command-option-1').getAttribute('aria-selected'), 'true');
  const optionCount = document.querySelectorAll('#command-list [role="option"]').length;
  key(window, field, 'End');
  assert.equal(field.getAttribute('aria-activedescendant'), 'command-option-' + (optionCount - 1));
  key(window, field, 'Home');
  assert.equal(field.getAttribute('aria-activedescendant'), 'command-option-0');
  key(window, field, 'ArrowUp');
  assert.equal(field.getAttribute('aria-activedescendant'), 'command-option-' + (optionCount - 1));

  input(window, field, '没有此命令');
  assert.equal(field.hasAttribute('aria-activedescendant'), false);
  key(window, field, 'Enter');
  assert.equal(dialog.open, true, '无结果时 Enter 不应误执行第一条命令');
  assert.equal(document.querySelector('#task-dialog').open, false);
  key(window, field, 'Escape');
  assert.equal(dialog.open, false);
  assert.equal(field.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, trigger, '关闭后焦点应返回原触发器');
});

test('输入法组合输入期间 Enter 不执行命令，组合结束后可正常执行', t => {
  const { window, document, close } = createWorkbench();
  t.after(close);
  const trigger = document.querySelector('#command-trigger');
  const field = document.querySelector('#command-input');
  const commandDialog = document.querySelector('#command-dialog');
  const taskDialog = document.querySelector('#task-dialog');

  trigger.click();
  input(window, field, '新建任务');
  const composingEnter = key(window, field, 'Enter', { isComposing: true, keyCode: 229, which: 229 });
  assert.equal(composingEnter.defaultPrevented, false, '组合输入 Enter 不应被命令面板拦截');
  assert.equal(commandDialog.open, true, '组合输入期间命令面板应保持打开');
  assert.equal(taskDialog.open, false, '组合输入期间不得执行新建任务');

  key(window, field, 'Enter');
  assert.equal(commandDialog.open, false);
  assert.equal(taskDialog.open, true, '组合结束后 Enter 才能执行命令');
  assert.equal(document.activeElement.id, 'task-name');
  document.querySelector('#cancel-task').click();
});

test('命令面板触发器在打开期间变为隐藏时，关闭焦点回退到可见搜索按钮', t => {
  const { window, document, close } = createWorkbench();
  t.after(close);
  const railSettings = document.querySelector('#rail-settings');
  const commandTrigger = document.querySelector('#command-trigger');
  const field = document.querySelector('#command-input');

  railSettings.click();
  assert.equal(document.querySelector('#command-dialog').open, true);
  railSettings.hidden = true;
  railSettings.getClientRects = () => [];
  key(window, field, 'Escape');
  assert.equal(document.activeElement, commandTrigger);
  assert.equal(field.getAttribute('aria-expanded'), 'false');
});

test('移动端侧栏与检查器关闭后将焦点返回各自触发器', t => {
  const { window, document, close } = createWorkbench({ width: 390 });
  t.after(close);
  const sidebarToggle = document.querySelector('#toggle-sidebar');
  const inspectorToggle = document.querySelector('#toggle-inspector');
  const scrim = document.querySelector('#scrim');

  sidebarToggle.click();
  assert.equal(document.querySelector('#sidebar').dataset.open, 'true');
  assert.equal(document.activeElement.classList.contains('project-item'), true);
  scrim.click();
  assert.equal(document.querySelector('#sidebar').dataset.open, 'false');
  assert.equal(document.activeElement, sidebarToggle);

  inspectorToggle.click();
  assert.equal(document.querySelector('#inspector').dataset.open, 'true');
  assert.equal(document.activeElement.id, 'inspector-close');
  key(window, document, 'Escape');
  assert.equal(document.querySelector('#inspector').dataset.open, 'false');
  assert.equal(document.activeElement, inspectorToggle);
});

test('底部面板分隔条键盘调节严格遵守最小和最大高度', t => {
  const { window, document, close } = createWorkbench();
  t.after(close);
  const bar = document.querySelector('#bottom-resizer');

  bar.focus();
  key(window, bar, 'End');
  assert.equal(bar.getAttribute('aria-valuenow'), '280');
  assert.equal(bar.getAttribute('aria-valuetext'), '280 像素');
  key(window, bar, 'ArrowDown', { shiftKey: true });
  assert.equal(bar.getAttribute('aria-valuenow'), '256');
  key(window, bar, 'Home');
  assert.equal(bar.getAttribute('aria-valuenow'), '96');
  key(window, bar, 'ArrowUp', { shiftKey: true });
  assert.equal(bar.getAttribute('aria-valuenow'), '120');
  assert.equal(document.documentElement.style.getPropertyValue('--bottom-height'), '120px');
});

test('桌面分隔条键盘操作保持 ARIA 边界与数值一致', t => {
  const { window, document, close } = createWorkbench();
  t.after(close);
  const bar = document.querySelector('[data-edge="sidebar"]');

  bar.focus();
  key(window, bar, 'Home');
  assert.equal(Number(bar.getAttribute('aria-valuenow')), Number(bar.getAttribute('aria-valuemin')));
  key(window, bar, 'End');
  assert.equal(Number(bar.getAttribute('aria-valuenow')), Number(bar.getAttribute('aria-valuemax')));
  assert.ok(Number.isFinite(Number(bar.getAttribute('aria-valuenow'))));
  assert.equal(bar.getAttribute('aria-valuetext'), Number(bar.getAttribute('aria-valuenow')) + ' 像素');
});


test('任务表单在沙箱中显式处理点击与 Enter，并保护输入法组合', t => {
  const { window, document, close } = createWorkbench();
  t.after(close);
  const trigger = document.querySelector('#create-task');
  const dialog = document.querySelector('#task-dialog');
  const field = document.querySelector('#task-name');
  const submit = dialog.querySelector('button[type="submit"]');

  trigger.click();
  field.value = '组合输入保护任务';
  const composingEnter = key(window, field, 'Enter', { isComposing: true, keyCode: 229, which: 229 });
  assert.equal(composingEnter.defaultPrevented, true);
  assert.equal(dialog.open, true, '输入法组合期间不能创建任务');

  key(window, field, 'Enter');
  assert.equal(dialog.open, false, '普通 Enter 应显式创建任务');
  assert.equal(document.querySelector('.task-title').textContent, '组合输入保护任务');

  trigger.click();
  field.value = '按钮创建任务';
  submit.click();
  assert.equal(dialog.open, false, '按钮点击应直接创建任务，不依赖 iframe 原生 form submit');
  assert.equal(document.querySelector('.task-title').textContent, '按钮创建任务');
});

test('任务表单保留必填校验，不允许空标题创建', t => {
  const { document, close } = createWorkbench();
  t.after(close);
  document.querySelector('#create-task').click();
  document.querySelector('#task-name').value = '   ';
  document.querySelector('#task-dialog button[type="submit"]').click();
  assert.equal(document.querySelector('#task-dialog').open, true);
  assert.equal(document.querySelector('.task-title').textContent, '梳理基础色彩与语义 Token');
  document.querySelector('#cancel-task').click();
  assert.equal(document.querySelector('#task-dialog').open, false);
});

test('任务对话框可打开、聚焦任务名称并正常取消', t => {
  const { document, close } = createWorkbench();
  t.after(close);
  const trigger = document.querySelector('#create-task');
  trigger.focus();
  trigger.click();
  assert.equal(document.querySelector('#task-dialog').open, true);
  assert.equal(document.activeElement.id, 'task-name');
  document.querySelector('#cancel-task').click();
  assert.equal(document.querySelector('#task-dialog').open, false);
});
