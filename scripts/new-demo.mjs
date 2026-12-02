#!/usr/bin/env node
import { resolve, join } from 'node:path';
import { ENTRY_DIR, ROOT, SLUG, inspectCatalog, syncCatalogManifests } from './lib/catalog.mjs';
import {withCatalogWriteLock,withNewCatalogFiles} from './lib/catalog-write.mjs';

const kinds={components:['component','glass'],effects:['effect','aurora'],layouts:['layout','warm'],experiments:['demo','style']};
const [kind,id,...rest]=process.argv.slice(2);
const usage='用法：node scripts/new-demo.mjs <components|effects|layouts|experiments> <slug> <中文标题>';
if(!kind || kind==='--help'){console.log(usage);process.exit(0);}
if(!Object.hasOwn(kinds,kind) || !SLUG.test(id??'') || !rest.join(' ').trim()){
  console.error('参数无效。\n'+usage);process.exit(1);
}
const title=rest.join(' ').trim(),rel='demos/'+kind+'/'+id+'/index.html';
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lines=[
'<!doctype html>','<html lang="zh-CN">','<head>',
'  <meta charset="utf-8">','  <meta name="viewport" content="width=device-width,initial-scale=1">',
'  <title>'+escape(title)+' · UI Vault</title>',
'  <style>',
'    :root { font-family: system-ui, sans-serif; color: #312b26; background: #f6f4f0; }',
'    * { box-sizing: border-box; }',
'    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; }',
'    .demo { width: min(100%, 450px); padding: 35px; background: #fffefa; border: 1px solid #ebe1d7; border-radius: 18px; }',
'    h1 { font-size: 28px; letter-spacing: -.04em; margin: 0 0 8px; }',
'    p { font-size: 13px; color: #897f73; line-height: 1.7; }',
'    button { cursor: pointer; background: #d98e60; color: white; border: 0; border-radius: 9px; padding: 12px 18px; }',
'    button:focus-visible { outline: 2px solid #84553b; outline-offset: 3px; }',
'    @media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation: none !important; transition: none !important; } }',
'  </style>','</head>','<body>',
'  <main class="demo">',
'    <h1>'+escape(title)+'</h1>',
'    <p>独立 Demo 模板：请替换为实际设计，并完善交互与响应式。</p>',
'    <button type="button" id="action">体验交互</button>',
'    <p id="feedback" aria-live="polite">等待交互。</p>',
'  </main>',
'  <script>',
'    document.querySelector("#action").addEventListener("click", () => {',
'      document.querySelector("#feedback").textContent = "交互正常。";',
'    });',
'  </script>','</body>','</html>',''
];
const entry={id,title,subtitle:'Original UI Demo',description:'新建 Demo，待补充设计说明与使用场景。',type:kinds[kind][0],source:'local',tags:['设计实验'],technologies:['HTML','CSS','JavaScript'],preview:rel,code:rel,copyable:true,license:'原创示例',cover:kinds[kind][1],featured:false,projectId:'ui-vault',created:new Date().toISOString().slice(0,10)};
try{
  await withCatalogWriteLock(ROOT,async()=>{
    const existing=await inspectCatalog();
    if(existing.errors.length)throw Error(existing.errors.join('\n'));
    if(existing.items.some(x=>x.id===id))throw Error('已存在同名资产：'+id);
    await withNewCatalogFiles(ROOT,[
      {path:resolve(ROOT,rel),contents:lines.join('\n')},
      {path:join(ENTRY_DIR,id+'.json'),contents:JSON.stringify(entry,null,2)+'\n'}
    ],syncCatalogManifests);
    console.log('已创建 '+rel+'\n元数据：catalog/assets/'+id+'.json\n已更新 content/assets.json');
  });
}catch(error){
  console.error('创建失败：'+error.message);process.exitCode=1;
}
