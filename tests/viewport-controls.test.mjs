import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {fire} from './helpers/react-harness.mjs';
import {mountLibrary} from './helpers/workbench-harness.mjs';
import {readFileSync} from 'node:fs';
import {PREVIEW_WIDTHS} from '../assets/core/preview.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('设备预览默认仅显示当前模式，悬浮菜单包含四种设备',()=>{
  const html=read('index.html');
  const view=html.slice(html.indexOf('id="viewport-controls"'),html.indexOf('<span class="topbar-separator"'));
  assert.match(view,/id="viewport-current"/);
  assert.match(view,/id="viewport-current-label"[^>]*>自适应/);
  assert.match(view,/aria-expanded="false"/);
  assert.match(view,/aria-controls="viewport-options"/);
  assert.match(view,/id="viewport-options"[^>]*hidden/);
  assert.deepEqual([...view.matchAll(/data-preview-size="([^"]+)"/g)].map(x=>x[1]),Object.keys(PREVIEW_WIDTHS));
  assert.equal((view.match(/aria-pressed="true"/g)||[]).length,1);
  for(const width of [390,768,1280])assert.ok(view.includes(String(width)+'px'));
});

test('设备选择弹层不占用工具栏宽度，并适配小屏与深色主题',()=>{
 const css=read('assets/ui/preview-toolbar.css');
 const layout=read('assets/styles.css');
 assert.match(css,/[.]main \{ container-name: preview-toolbar;container-type:inline-size; \}/);
 assert.match(css,/[.]viewport-controls [.]viewport-options \{[\s\S]*?position:absolute/);
 assert.match(css,/[.]viewport-controls [.]viewport-options\[hidden\]\{display:none!important\}/);
 assert.match(css,/[.]viewport-controls [.]viewport-preset-list [.]viewport-preset\[aria-pressed="true"\]/);
 assert.match(layout,/@container preview-toolbar \(max-width:520px\)/);
 assert.match(css,/@container preview-toolbar \(max-width:375px\)/);
 assert.match(css,/html\[data-theme="dark"\] [.]viewport-controls/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test('Lucide Scan 与紧凑按钮、完整信息面板的视觉协议',()=>{
  const css=read('assets/ui/preview-toolbar.css');
  const sprite=read('assets/icons/lucide.svg');
  const registry=read('src/typed/core/icons.ts');
  assert.match(sprite,/<symbol id="scan" viewBox="0 0 24 24">/);
  assert.match(registry,/'scan'/);
  assert.match(css,/flex:0 0 112px;width:112px;min-width:112px;height:34px/);
  assert.match(css,/width:238px;max-width:min\(238px/);
  assert.match(css,/position:absolute;top:calc\(100% \+ 8px\);right:0/);
  assert.match(css,/width:40px;min-width:40px;flex-basis:40px/);
  assert.match(css,/\.viewport-controls \.viewport-current-icon \.ui-icon\{width:16px;height:16px/);
  assert.match(css,/viewport-preset-copy small/);
  assert.match(css,/viewport-custom-input-wrap/);
});

test('设备菜单保留旧入口边界，不得悬浮展开或接管 Tab 离开',()=>{
 const app=read('assets/app.js');
 const component=read('src/typed/components/ViewportSwitcher.tsx');
 assert.match(app,/mountWorkbench\(\)/);
 assert.doesNotMatch(component,/onPointerEnter|onPointerLeave/);
 assert.doesNotMatch(app,/viewportTrigger[.]addEventListener|viewportOptions[.]addEventListener/);
 assert.doesNotMatch(component,/event.key==='Tab'[^\n]*setExpanded/);
 assert.doesNotMatch(component,/aria-haspopup="true"/);
});

test('设备菜单本体承载内容并在退场期间保持显示',()=>{
 const css=read('assets/ui/preview-toolbar.css');
 assert.doesNotMatch(css,/[.]viewport-menu-surface/);
 assert.match(css,/hidden\]\[data-viewport-menu-in-flight\]\{display:flex!important\}/);
 assert.doesNotMatch(css,/@keyframes viewport-menu-in/);
});

test('W23 设备菜单键盘环绕，Tab 不被截断，离开控件才收起',async t=>{
  // W11 覆盖选择预设和提交自定义宽度后的持久化、缩放和预览稳定性。
  const {document,get,all,click}=await mountLibrary(t);
  const trigger=get('#viewport-current'),menu=get('#viewport-options');
  const options=all('#viewport-options [data-preview-size]');
  const key=key=>fire(document.activeElement,'keydown',{key});
  assert.equal(get('#viewport-current-label').textContent,'自适应');
  get('#viewport-current-icon use[href$="#scan"]');
  assert.deepEqual(options.map(item=>item.dataset.previewSize),Object.keys(PREVIEW_WIDTHS));
  assert.equal(all('#viewport-options').length,1);
  trigger.focus();
  key('ArrowDown');
  assert.ok(!menu.hidden&&!menu.inert);
  assert.equal(menu.getAttribute('aria-hidden'),'false');
  assert.ok(document.activeElement===options[0]);
  for(const [input,index] of [['End',3],['ArrowDown',0],['ArrowUp',3],['Home',0],['ArrowDown',1]]){
    assert.equal(key(input).defaultPrevented,true);
    assert.ok(document.activeElement===options[index],input);
  }
  key('Escape');
  assert.ok(menu.hidden&&menu.inert&&document.activeElement===trigger);
  await click('#viewport-current');
  key('ArrowDown');
  assert.ok(document.activeElement===options[0]);
  trigger.focus();
  key('ArrowUp');
  assert.ok(document.activeElement===options[3]);
  assert.equal(key('Tab').defaultPrevented,false);
  // happy-dom 不执行系统的 Tab 顺序，显式移动焦点来检查面板内外的 blur。
  const width=get('#viewport-custom-input');
  act(()=>width.focus());
  assert.equal(key('ArrowDown').defaultPrevented,false);
  assert.ok(document.activeElement===width&&!menu.hidden);
  act(()=>get('#preview-info').focus());
  assert.equal(menu.getAttribute('aria-hidden'),'true');
  assert.ok(menu.hidden&&menu.inert);
});

test('W24 拖动和键盘调宽同步预览及缩放读数，到达两端也不重新导航',async t=>{
  const {window,get,click,watchPreview}=await mountLibrary(t);
  const checkPreview=watchPreview();
  const stage=get('#preview-stage'),frame=get('#preview-stage iframe');
  Object.defineProperties(stage,{clientWidth:{value:1200},clientHeight:{value:600}});
  fire(window,'resize');
  await click('#viewport-current');
  await click('[data-preview-size="mobile"]');
  const handle=get('.preview-resize-handle');
  assert.equal(handle.hidden,false);
  assert.equal(handle.getAttribute('aria-valuenow'),'390');
  const pointer=(type,x)=>act(()=>{
    handle.dispatchEvent(new window.PointerEvent(type,{bubbles:true,button:0,isPrimary:true,pointerId:4,clientX:x}));
  });
  pointer('pointerdown',300);
  pointer('pointermove',340);
  assert.equal(frame.style.width,'470px');
  pointer('pointerup',340);
  pointer('pointermove',390);
  assert.equal(handle.getAttribute('aria-valuenow'),'470');
  for(const [key,width,scale] of [['ArrowRight',490,100],['Home',320,100],['End',2560,47]]){
    fire(handle,'keydown',{key});
    assert.equal(handle.getAttribute('aria-valuenow'),String(width));
    assert.equal(frame.style.width,width+'px');
    assert.equal(get('.viewport-menu-footer span:first-of-type').textContent,width+' px');
    assert.equal(get('.viewport-menu-footer span:last-child').textContent,'缩放 '+scale+'%');
    checkPreview();
  }
});

test('W25 设备菜单整体从当前帧反向收起，语义立即关闭，减少动效时无过渡',async t=>{
  const {window,document,get,all,click}=await mountLibrary(t);
  const menu=get('#viewport-options'),trigger=get('#viewport-current');
  const calls=[],entries=all('#viewport-options [data-preview-size]');
  assert.ok(entries.length>0);
  // 真实菜单承载全部选项，子项不再单独淡入。happy-dom 只捕获 WAAPI 输入，几何另在浏览器中验证。
  for(const node of [menu,...entries]){
    node.animate=(frames,options)=>{
      const animation={cancel:t.mock.fn()};
      calls.push({node,frames,options,animation});
      return animation;
    };
  }
  const pointerClick=()=>act(()=>{
    for(const type of ['pointerdown','pointerup','click']){
      trigger.dispatchEvent(new window.PointerEvent(type,{bubbles:true,detail:1,pointerType:'mouse',isPrimary:true}));
    }
  });
  pointerClick();
  assert.ok(!menu.hidden);
  assert.equal(calls.length,0);
  pointerClick();
  window.happyDOM.settings.device.prefersReducedMotion='no-preference';
  trigger.focus();
  fire(trigger,'keydown',{key:'ArrowDown'});
  assert.equal(calls.length,1);
  assert.ok(calls[0].node===menu);
  // 只为进行中的菜单动画提供浏览器采样值，实际中断由 Escape 触发。
  const from='matrix(0.6, 0, 0, 0.6, 0, 0)';
  const sampled=t.mock.method(globalThis,'getComputedStyle',node=>
    node===menu?{transform:from,opacity:'0.45'}:window.getComputedStyle(node));
  fire(document.activeElement,'keydown',{key:'Escape'});
  sampled.mock.restore();
  assert.ok(menu.hidden&&menu.inert&&menu.getAttribute('aria-hidden')==='true');
  assert.ok(menu.hasAttribute('data-viewport-menu-in-flight'));
  assert.equal(calls[0].animation.cancel.mock.callCount(),1);
  assert.equal(calls[1].frames[0].transform,from);
  assert.equal(calls[1].frames[0].opacity,0.45);
  assert.equal(calls[1].frames[1].opacity,0);
  assert.equal(calls[0].options.duration,150);
  assert.equal(calls[1].options.duration,100);
  calls[1].animation.onfinish();
  assert.ok(!menu.hasAttribute('data-viewport-menu-in-flight'));
  assert.ok(get('#viewport-options')===menu);
  calls.length=0;
  pointerClick();
  assert.equal(calls.length,1);
  assert.ok(calls[0].node===menu);
  assert.equal(calls[0].frames.at(-1).opacity,1);
  assert.equal(calls[0].options.duration,180);
  pointerClick();
  calls[0].animation.onfinish();
  assert.ok(menu.hasAttribute('data-viewport-menu-in-flight'),'旧动画结束不能打断正在收起的菜单');
  assert.equal(calls.length,2);
  assert.equal(calls[1].options.duration,130);
  calls[1].animation.onfinish();
  assert.ok(menu.hidden&&!menu.hasAttribute('data-viewport-menu-in-flight'));
  calls.length=0;
  await click('#settings-open');
  await click('[data-settings-section="preview"]');
  await click('#settings-motion + button');
  await click('#settings-motion-listbox [data-value="reduced"]');
  await click('[data-category="all"]');
  assert.equal(document.documentElement.dataset.motion,'reduced');
  pointerClick();
  assert.ok(!menu.hidden);
  assert.equal(calls.length,0);
});
