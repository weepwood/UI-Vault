#!/usr/bin/env node
import {join} from 'node:path';
import {ENTRY_DIR,ROOT,SLUG,inspectCatalog,syncCatalogManifests} from './lib/catalog.mjs';
import {PROJECT_ENTRY_DIR,canonicalGitHubRepository} from './lib/projects.mjs';
import {withCatalogWriteLock,withNewCatalogFiles} from './lib/catalog-write.mjs';
import {isCatalogHttps} from '../assets/core/catalog-runtime-validation.js';

const [id,url,...rest]=process.argv.slice(2);
if(!SLUG.test(id??'')||!rest.join(' ').trim()){
  console.error('用法：node scripts/new-reference.mjs <slug> <https-url> <中文标题>');process.exit(1);
}
if(!isCatalogHttps(url)){console.error('来源网址必须使用 HTTPS，且不能包含账号或密码');process.exit(1);}
try{
  await withCatalogWriteLock(ROOT,async()=>{
    const result=await inspectCatalog();
    if(result.errors.length)throw Error(result.errors.join('\n'));
    if(result.items.some(a=>a.id===id))throw Error('重复的资产 ID：'+id);

    const canonical=canonicalGitHubRepository(url);
    const matching=canonical&&result.projects.find(p=>p.repository.toLowerCase()===canonical.toLowerCase());
    let projectId=matching?.id||'ui-vault',newProject=null;
    if(canonical&&!matching){
      const match=/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/.exec(canonical);
      const owner=match[1],name=match[2];
      const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      projectId=owner.toLowerCase()==='weepwood'?normalize(name):'ref-'+normalize(owner)+'-'+normalize(name);
      if(!SLUG.test(projectId))throw Error('无法推导合法的项目 ID，请手工登记来源项目：'+canonical);
      if(result.projects.some(p=>p.id===projectId))throw Error('项目 ID 已存在但仓库地址不匹配，请人工检查：'+projectId);
      newProject={id:projectId,name:name.replace(/[-_]/g,' '),kind:owner.toLowerCase()==='weepwood'?'managed':'reference',repository:canonical};
    }
    const entry={id,title:rest.join(' ').trim(),subtitle:'External design reference',
      description:'外部参考，待补充视觉分析与复用建议。',type:'reference',source:'external',url,
      projectId,tags:['跨仓参考'],technologies:['待确认'],license:'以源仓库为准',
      cover:'style',featured:false,created:new Date().toISOString().slice(0,10)};
    const asJson=value=>JSON.stringify(value,null,2)+'\n';
    const files=newProject?[{path:join(PROJECT_ENTRY_DIR,projectId+'.json'),contents:asJson(newProject)}]:[];
    files.push({path:join(ENTRY_DIR,id+'.json'),contents:asJson(entry)});
    await withNewCatalogFiles(ROOT,files,syncCatalogManifests);
    console.log('已登记 '+id+'，所属项目 '+projectId+'。请补充视觉分析、标签与许可信息。');
  });
}catch(error){
 console.error('登记失败：'+error.message);process.exitCode=1;
}
