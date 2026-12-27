import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

// 设置切换的滚动容器身份和归零行为见 workbench-interactions.test.mjs W5。

test('项目说明与源码切换保留弹窗高度且不重复加载已经读取的文件',()=>{
  const code=read('src/typed/components/ProjectDialog.tsx');
  const css=read('assets/ui/dialog.css');
  assert.match(code,/root\.dataset\.stableHeight='true'/);
  assert.match(code,/root\.style\.removeProperty\('height'\)/);
  assert.match(code,/source\.id===asset\.id&&source\.path===path&&source\.ready/);
  assert.match(css,/\.project-dialog\[data-stable-height="true"\] \.dialog-shell\{height:100%\}/);
  assert.match(css,/\.project-dialog\[data-stable-height="true"\] \.dialog-pane\{flex:1 1 auto;min-height:0\}/);
});
