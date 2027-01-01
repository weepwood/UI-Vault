import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Script} from 'node:vm';
import {ROOT} from '../scripts/lib/catalog.mjs';

const file=join(ROOT,'demos/curated/confetti-lab/index.html');

test('撒花首屏把舞台和停止操作放在参数之前',async()=>{
  const html=await readFile(file,'utf8');
  const stage=html.indexOf('class="card stage-card"');
  const controls=html.indexOf('class="card controls-card"');
  assert.ok(stage>=0&&controls>stage,'舞台必须先于参数区出现');
  assert.match(html,/<h1>撒花<\/h1>/);
  assert.doesNotMatch(html,/粒子物理、发射口径与衰减派生/);
  assert.match(html,/id="fireBtn"[^>]*>撒花！<\/button>/);
  assert.match(html,/id="stopBtn"[^>]*>停止连发<\/button>/);
  assert.match(html,/min-height:44px/);
  assert.match(html,/color:#21130e/);
});

test('撒花动画有唯一唤醒循环并在空闲时停止绘制',async()=>{
  const html=await readFile(file,'utf8');
  const script=html.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/i)?.[1];
  assert.ok(script);
  assert.doesNotThrow(()=>new Script(script,{filename:'confetti-lab.js'}));
  assert.match(script,/function isIdle\(\)\{return state\.particles\.length===0&&!state\.autoFire;\}/);
  assert.match(script,/if\(state\.frameId!==null\)return;/);
  assert.doesNotMatch(script,/requestAnimationFrame\(loop\);\s*$/);
  assert.match(script,/自动连发不可用/);
  assert.match(script,/已完成 '\+state\.burstCount\+' 次撒花/);
});
