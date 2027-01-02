import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

function openDemo(t, path) {
  const window = new Window({width: 320, height: 740});
  const {document} = window;
  const errors = [];
  window.addEventListener('error', event => errors.push(event.message));
  t.after(async () => {
    await window.happyDOM.close();
    assert.deepEqual(errors, []);
  });
  const html = readFileSync(new URL('../demos/' + path + '/index.html', import.meta.url), 'utf8');
  const [tag, script] = html.match(/<script>([\s\S]+?)<\/script>/);
  document.write(html.replace(tag, ''));
  document.close();
  window.eval(script);
  const get = selector => document.querySelector(selector);
  const key = (key, shiftKey = false) => document.activeElement.dispatchEvent(
    new window.KeyboardEvent('keydown', {key, shiftKey, bubbles: true, cancelable: true}));
  const focused = selector => assert.ok(document.activeElement === get(selector), selector);
  const scroll = target => target.dispatchEvent(new window.Event('scroll'));
  return {get, key, focused, scroll, document};
}

test('账户菜单只滚动当前列表，首末焦点、滑块与结果同步，跳过禁用项', t => {
  const {get, key, focused, document, scroll} = openDemo(t, 'components/dropdown-menu');
  const rows = get('#rows');
  // 在没有布局引擎的 DOM 中给出一个短列表视口，实测几何另用 Chromium。
  Object.defineProperty(rows, 'clientHeight', {value: 300});
  Object.defineProperties(get('.danger'), {offsetTop: {value: 520}, offsetHeight: {value: 44}});
  get('#trigger').click();
  key('End');
  focused('.danger');
  assert.equal(rows.scrollTop, 270);
  assert.equal(get('#hl').style.top, '520px');
  scroll(rows);
  assert.equal(get('#menu').hidden, false);
  key('ArrowUp');
  focused('[data-val="右侧"]');
  key(' ');
  assert.equal(get('[data-val="底部"]').getAttribute('aria-checked'), 'false');
  assert.match(get('#result').textContent, /右侧/);
  key('Home');
  focused('[data-act="个人资料"]');
  key('设');
  focused('[data-act="设置"]');
  key('End');
  key('Enter');
  focused('#trigger');
  assert.equal(get('#result').textContent, '已选择：退出登录。');
  scroll(document);
  assert.equal(get('#result').textContent, '已选择：退出登录。');
});

test('账户菜单在子级滚动时保留两级展开，Esc 逐层返回，Tab 与外部滚动清理打开提示', t => {
  const {get, key, focused, document, scroll} = openDemo(t, 'components/dropdown-menu');
  Object.defineProperty(get('#menu'), 'offsetParent', {value: get('.menuwrap')});
  get('#trigger').click();
  key('分');
  key('ArrowRight');
  focused('[data-act="邮件分享"]');
  scroll(get('#submenu'));
  assert.equal(get('#subtrigger').getAttribute('aria-expanded'), 'true');
  key('Escape');
  focused('#subtrigger');
  assert.equal(get('#submenu').hidden, true);
  key('ArrowDown');
  key(' ');
  assert.equal(get('[data-check]').getAttribute('aria-checked'), 'false');
  assert.equal(get('#menu').hidden, false);
  assert.equal(key('Tab'), true);
  for (const close of [() => scroll(document), () => key('Escape')]) {
    assert.equal(get('#result').textContent, '菜单已关闭。');
    get('#trigger').click();
    close();
    assert.equal(get('#trigger').getAttribute('aria-expanded'), 'false');
    assert.equal(get('#result').textContent, '菜单已关闭。');
  }
  focused('#trigger');
});

test('快捷动作由加号开始，三个文字和图标共用按钮，选中即退出焦点顺序并保留结果', t => {
  const {document, get, focused} = openDemo(t, 'components/floating-action-menu');
  const buttons = [...document.querySelectorAll('button')];
  assert.deepEqual(buttons.map(b => b.id || b.dataset.act), ['fabMain', '新建文档', '上传图片', '录制语音']);
  const items = [...document.querySelectorAll('.fab-item')];
  assert.ok(items.every(item => item.hasAttribute('inert')));
  assert.equal(get('#live').getAttribute('role'), 'status');
  for (const button of buttons.slice(1)) {
    for (const target of ['.chip', '.mini']) {
      buttons[0].click();
      assert.ok(items.every(item => !item.inert));
      button.focus();
      button.querySelector(target).click();
      assert.ok(items.every(item => item.inert));
      focused('#fabMain');
      assert.equal(buttons[0].getAttribute('aria-expanded'), 'false');
      assert.equal(get('#live').textContent, '已选择：' + button.dataset.act + '（演示）');
    }
  }
});

test('加号支持反向进入、Esc 返回与立即再开，离开时不循环拦截 Tab', t => {
  const {get, key, focused} = openDemo(t, 'components/floating-action-menu');
  const main = get('#fabMain');
  main.focus();
  main.click();
  assert.equal(key('Tab'), true);
  assert.equal(key('Tab', true), false);
  focused('#fabVoice button');
  key('Escape');
  focused('#fabMain');
  assert.equal(key('Tab', true), true);
  main.click();
  get('#fabDocument button').focus();
  key('Tab', true);
  focused('#fabMain');
  assert.equal(main.getAttribute('aria-expanded'), 'false');
  assert.equal(key('Tab', true), true);
});

test('虚构导航切换时保留方向，模拟选链后返回对应入口，票务直达并可重置', t => {
  const {get, key, focused} = openDemo(t, 'curated/navigation-menu-lab');
  get('#nav-trigger-visit').focus();
  key('ArrowDown');
  key('End');
  focused('#nav-panel-visit .panel-link:last-of-type');
  key('ArrowRight');
  assert.match(get('#readDirection').textContent, /从右/);
  focused('#nav-panel-exhibit .panel-link:first-of-type');
  get('.is-active .panel-link strong').click();
  focused('#nav-trigger-exhibit');
  assert.equal(get('#readDestination').textContent, '展览 / 当前展览');
  assert.equal(get('.is-active'), null);
  key('ArrowDown');
  key('ArrowLeft');
  assert.match(get('#readDirection').textContent, /从左/);
  key('Escape');
  focused('#nav-trigger-visit');
  assert.equal(get('#readDestination').textContent, '展览 / 当前展览');
  get('.nav-plain').focus();
  get('.nav-plain').click();
  focused('.nav-plain');
  assert.match(get('#readDestination').textContent, /票务/);
  assert.equal(get('#counters div:last-child strong').textContent, '2');
  get('#resetBtn').click();
  assert.equal(get('#readDestination').textContent, '—');
});

test('导航面板 Tab 与反向 Tab 均交给浏览器，按焦点离开计数', t => {
  const {get, key} = openDemo(t, 'curated/navigation-menu-lab');
  for (const shift of [false, true]) {
    get('#nav-trigger-about').focus();
    key('ArrowDown');
    assert.equal(key('Tab', shift), true);
    assert.equal(get('#nav-trigger-about').getAttribute('aria-expanded'), 'false');
  }
  assert.equal(get('#counters div:nth-child(8) strong').textContent, '2');
  assert.equal(get('#readDestination').textContent, '—');
});
