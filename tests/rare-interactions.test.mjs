import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const htmlFile = new URL('../demos/curated/rare-interactions/index.html', import.meta.url);
const metaFile = new URL('../catalog/assets/rare-interactions.json', import.meta.url);

test('Rare UI 启发交互精选：八组可操作组件与来源声明', async () => {
  const html = await readFile(htmlFile, 'utf8');
  const meta = JSON.parse(await readFile(metaFile, 'utf8'));
  assert.equal((html.match(/class="sample"/g) || []).length, 8);
  for (const id of ['navSlider','modelTrigger','counterValue','bellButton','taskList','promptForm','deleteTrigger','toastHost']) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /aria-live/);
  assert.match(html, /https:\/\/rareui\.com/);
  assert.match(html, /不包含 Rare UI 组件源码/);
  assert.doesNotMatch(html, /<script[^>]+src=/);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/);
  const source = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(source && source[1]);
  assert.doesNotThrow(() => new Function(source[1]));
  assert.equal(meta.copyable, true);
  assert.equal(meta.curated, true);
  assert.equal(meta.curationStage, 'draft');
  assert.equal(meta.originRepo, 'https://github.com/swamimalode07/rare-ui');
});

test('学习索引固定上游版本，公开预览独立于本机学习服务',async()=>{
  const meta=JSON.parse(await readFile(metaFile,'utf8'));
  assert.equal(meta.preview,'demos/curated/rare-interactions/index.html');
  assert.equal(meta.code,meta.preview);
  assert.equal(meta.designGuidePath,'demos/curated/rare-interactions/DESIGN.md');
  const guide=await readFile(new URL('../'+meta.designGuidePath,import.meta.url),'utf8');
  const links=[...guide.matchAll(/https:\/\/github\.com\/swamimalode07\/rare-ui\/blob\/([0-9a-f]{40})\/components\/ui\/([\w-]+)\.tsx/g)];
  assert.equal(new Set(links.map(([,version])=>version)).size,1);
  assert.equal(new Set(links.map(([, ,name])=>name)).size,32);
  assert.match(guide,/family-drawer\.tsx/);
  assert.doesNotMatch(JSON.stringify(meta)+guide+await readFile(htmlFile,'utf8'),/rare-ui-study|127\.0\.0\.1|localhost:3000/);
});
