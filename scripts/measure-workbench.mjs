// 手动诊断，不接入 check。--registry 单独运行原有冻结场景及其仓库外证据约束。
import {execFileSync} from 'node:child_process';
import {cpus,platform,arch} from 'node:os';
import {ROOT} from './lib/catalog.mjs';
import {datasets,nodeBaseline,sampling} from './lib/workbench-baseline.mjs';
import {browserBaselines,browserSampling,browserSettings} from './lib/workbench-browser.mjs';

function sourceHead(){
  try{return execFileSync('git',['rev-parse','--short=12','HEAD'],{cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}
  catch{return null;}
}

function summary(report){
  const {environment:env}=report;
  const ms=value=>value?value.p50Ms+' / '+value.p95Ms:'未实测';
  const viewport=env.viewport.width+'×'+env.viewport.height;
  const lines=[
    [env.dateUTC,env.sourceHead,env.artifacts,env.node,env.platform,env.browser??'浏览器未运行','目标视口 '+viewport].join('  '),
    '耗时为 P50 / P95 毫秒，体积为响应体原始字节 / 分文件 gzip 估算字节。'
  ];
  for(const row of report.datasets){
    const {transfer,catalog,directory,search,browser}=row;
    lines.push('\n'+(row.kind==='real'?'真实目录':'合成目录')+'  '+row.assets+' 项  '+transfer.fingerprint);
    for(const [name,group] of Object.entries(transfer.groups))lines.push('  '+name+'  '+group.bytes+' / '+group.gzipBytes);
    if(!transfer.complete)lines.push('  仅已知文件小计，缺少 '+transfer.missing.join('、'));
    lines.push(
      '  首个目录结果 '+ms(browser.firstRow),
      '  JSON 解析 '+ms(catalog.parse)+'，驻留解码 '+ms(catalog.decode)+'，运行时校验 '+ms(catalog.validate),
      '  搜索计算 '+ms(search.compute)+'，输入到渲染 '+ms(browser.inputToRender),
      '  分面匹配 '+ms(directory.match)+'（'+directory.matches+' 项），候选数计算 '+ms(directory.candidateCounts)+
        '，技术分组 '+ms(directory.group)+'（'+directory.groups+' 组）'
    );
    if(browser.status!=='measured')lines.push('  浏览器 '+browser.status+'  '+(browser.reason??''));
    if(browser.firstFullText)lines.push('  首次全文输入到渲染 '+browser.firstFullText.elapsedMs.toFixed(2)+' ms，按需清单 '+browser.firstFullText.bytes+' / '+browser.firstFullText.gzipBytes);
    if(browser.afterSearch)lines.push('  收藏 / 搜索后保留 iframe '+browser.afterFavorite.sameNode+' / '+browser.afterSearch.sameNode);
    for(const s of browser.switches??[])lines.push('  切换 '+s.id+' '+s.selectionToPreviewMs.toFixed(2)+' ms，地址变化 '+s.previewChanged+'，保留节点 '+s.sameNode);
    if(browser.cancellation)lines.push('  源码请求取消 '+browser.cancellation.aborted+'，返回到取消 '+(browser.cancellation.backToAbortMs??'未测得')+' ms');
    for(const item of row.ai)lines.push('  AI '+item.id+'  读取 '+item.reads+'，附带 '+item.included+'，遗漏 '+item.omitted+
      ' '+JSON.stringify(item.omissions)+'，总耗时 '+ms(item.total));
  }
  return lines.join('\n');
}

const args=process.argv.slice(2);
if(args.length===1&&args[0]==='--registry'){
  await import('./measure-workbench-registry.mjs');
}else{
  if(args.some(arg=>!['--dist','--json','--browser'].includes(arg))){
    throw Error('用法 node scripts/measure-workbench.mjs [--dist] [--browser] [--json] 或单独 --registry');
  }
  const artifacts=args.includes('--dist')?'dist':'source';
  const inputs=await datasets(artifacts);
  const report={
    format:'ui-vault-workbench-baseline/1',
    environment:{dateUTC:new Date().toISOString(),sourceHead:sourceHead(),artifacts,node:process.version,
      platform:platform()+'-'+arch(),cpu:cpus()[0]?.model,browser:null,...browserSettings},
    sampling:{node:sampling,browser:browserSampling,percentiles:'nearest-rank',transfer:'response-body + per-file gzip',ai:'local-file'},
    datasets:[]
  };
  for(const input of inputs)report.datasets.push({...await nodeBaseline(input),browser:{status:'not-requested'}});
  if(args.includes('--browser'))await browserBaselines(report,inputs);
  if(args.includes('--json')){
    console.error(summary(report));
    console.log(JSON.stringify(report,null,2));
  }else console.log(summary(report));
}
