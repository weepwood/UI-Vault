import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {releaseVersion} from '../scripts/release-plan.mjs';
const base={event:'push',ref:'refs/heads/main',previous:'0.4.0',current:'0.5.0'};
test('仅 main 实际版本增长生成发布计划',()=>{
  assert.equal(releaseVersion(base),'0.5.0');
  assert.equal(releaseVersion({...base,current:'0.4.0'}),null);
  assert.equal(releaseVersion({...base,event:'pull_request'}),null);
  assert.equal(releaseVersion({...base,event:'schedule'}),null);
  assert.equal(releaseVersion({...base,ref:'refs/tags/v0.5.0'}),null);
  assert.throws(()=>releaseVersion({...base,current:'0.3.0'}),/降级/);
  assert.throws(()=>releaseVersion({...base,current:'0.5.0-rc.1'}),/正式版本/);
});

test('发布说明在 PR 和 main 共用校验，只有 main 上调允许发布',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'ui-vault-release-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'});
  const packagePath=join(cwd,'package.json');
  const setVersion=version=>writeFileSync(packagePath,JSON.stringify({version}));
  git('init','--quiet');
  setVersion('0.14.1');
  git('add','package.json');
  git('-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','--quiet','-m','base');
  const SHA=git('rev-parse','HEAD').trim();
  const script=fileURLToPath(new URL('../scripts/release-plan.mjs',import.meta.url));
  const output=join(cwd,'github-output');
  const run=(event,ref,previous=SHA)=>{
    writeFileSync(output,'');
    const r=spawnSync(process.execPath,[script],{cwd,encoding:'utf8',env:{...process.env,
      CI_EVENT:event,CI_REF:ref,CI_PREVIOUS:previous,GITHUB_OUTPUT:output,
    }});
    if(r.error)throw r.error;
    return {...r,output:readFileSync(output,'utf8')};
  };
  const pr=()=>run('pull_request','refs/pull/12/merge');
  const main=()=>run('push','refs/heads/main');
  assert.equal(pr().output,'release=false\nversion=\n');
  assert.equal(main().output,'release=false\nversion=\n');
  setVersion('0.14.2');
  const noNotes=pr();
  assert.equal(noNotes.status,1);
  assert.match(noNotes.stderr,/docs\/releases\/v0\.14\.2\.md/);
  assert.equal(noNotes.output,'');
  assert.equal(main().status,1);
  assert.equal(run('push','refs/tags/v0.14.2','').output,'release=false\nversion=\n');
  assert.equal(run('workflow_dispatch','refs/heads/main','').output,'release=false\nversion=\n');
  mkdirSync(join(cwd,'docs/releases'),{recursive:true});
  const path=join(cwd,'docs/releases/v0.14.2.md');
  writeFileSync(path,' \n');
  assert.equal(pr().status,1);
  assert.equal(main().status,1);
  writeFileSync(path,'# UI-Vault v0.14.2\n');
  assert.equal(pr().output,'release=false\nversion=\n');
  assert.equal(main().output,'release=true\nversion=0.14.2\n');
  assert.equal(run('pull_request','refs/pull/12/merge','').status,1);
  setVersion('0.14.0');
  assert.match(pr().stderr,/降级/);
});
