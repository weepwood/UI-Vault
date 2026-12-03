import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {withStagedOutput} from '../scripts/lib/build-output.mjs';

async function fixture(t,existing=true){
  const folder=await mkdtemp(join(tmpdir(),'ui-vault-output-test-'));
  t.after(()=>rm(folder,{recursive:true,force:true}));
  const dist=join(folder,'dist');
  if(existing){
    await mkdir(dist);
    await writeFile(join(dist,'entry.html'),'previous');
  }
  return {folder,dist,readEntry:()=>readFile(join(dist,'entry.html'),'utf8')};
}

test('构建过程中原 dist 完整可读，成功后成套替换且不混入旧文件',async t=>{
  const {folder,dist,readEntry}=await fixture(t);
  await writeFile(join(dist,'stale.txt'),'old only');
  await withStagedOutput(dist,async next=>{
    await writeFile(join(next,'entry.html'),'next');
    await writeFile(join(next,'download.zip'),'new package');
    assert.equal(await readEntry(),'previous');
  });
  assert.equal(await readEntry(),'next');
  assert.deepEqual((await readdir(dist)).sort(),['download.zip','entry.html']);
  assert.deepEqual(await readdir(folder),['dist']);
});

test('第一次构建成功后创建产物且不留下暂存目录',async t=>{
  const {folder,dist,readEntry}=await fixture(t,false);
  await withStagedOutput(dist,next=>writeFile(join(next,'entry.html'),'first'));
  assert.equal(await readEntry(),'first');
  assert.deepEqual(await readdir(folder),['dist']);
});

test('生成下载包等后置阶段失败时保留旧版本并清理本次临时文件',async t=>{
  const {folder,dist,readEntry}=await fixture(t);
  await assert.rejects(withStagedOutput(dist,async next=>{
    await writeFile(join(next,'entry.html'),'incomplete');
    throw Error('ZIP failed');
  }),/ZIP failed/);
  assert.equal(await readEntry(),'previous');
  assert.deepEqual(await readdir(folder),['dist']);
});

test('发布切换失败后恢复上一份 dist',async t=>{
  const {folder,dist,readEntry}=await fixture(t);
  await assert.rejects(withStagedOutput(dist,next=>rm(next,{recursive:true})),{code:'ENOENT'});
  assert.equal(await readEntry(),'previous');
  assert.deepEqual(await readdir(folder),['dist']);
});

test('存在发布锁时拒绝覆盖，并且不删除他人的锁',async t=>{
  const {folder,dist,readEntry}=await fixture(t);
  await mkdir(dist+'.publish-lock');
  await assert.rejects(withStagedOutput(dist,next=>writeFile(join(next,'entry.html'),'another')),/锁定/);
  assert.equal(await readEntry(),'previous');
  assert.deepEqual((await readdir(folder)).sort(),['dist','dist.publish-lock']);
});
