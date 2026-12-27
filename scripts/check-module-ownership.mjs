// node scripts/check-module-ownership.mjs [--json] [仓库相对路径 ...]
import {moduleOwnership} from './lib/module-ownership.mjs';

const args=process.argv.slice(2);
const selected=args.filter(arg=>arg!=='--json');
const report=await moduleOwnership();
const {modules,rules,entries,issues,unresolved}=report;
const matches=modules.filter(row=>selected.includes(row.path)||selected.includes(row.source));
for(const path of selected){
  if(!matches.some(row=>row.path===path||row.source===path))issues.push('查询路径不在报告范围内');
}

function detail(row){
  console.log('\n'+row.path+'  '+row.roles.join('、'));
  if(row.source)console.log('  规范源码  '+row.source);
  for(const [name,chains] of [['主站',row.main],['展厅/图鉴',row.showcase],['打包输入',row.bundles],['工程脚本',row.scripts],['测试',row.tests]]){
    console.log('  '+name+'  '+(chains.map(chain=>chain.join(' → ')).join('\n    ')||'未发现入口链'));
  }
  console.log('  直接引用  '+(row.references.map(r=>r.at+' ('+r.kind+')').join('、')||'无'));
  if(row.pathHints.length)console.log('  字符串线索  '+row.pathHints.map(r=>r.from+':'+r.line).join('、'));
  if(row.excludedFromAssets)console.log('  公开静态排除  '+rules.coreSkip+'，产物检查 '+rules.coreCheck);
  for(const key of ['sourceFiles','publish','registryFiles','copiedBy'])console.log('  '+key+'  '+(row[key].join('、')||'无'));
}

if(args.includes('--json')){
  console.log(JSON.stringify({...report,modules:selected.length?matches:modules},null,2));
}else{
  console.log('模块归属静态检查 · 未执行发布构建');
  console.log('登记预览页面 '+report.previewPages+'，公开源码路径 '+modules.filter(m=>m.sourceFiles.length).length);
  for(const {input,output,at} of entries){
    const count=modules.flatMap(row=>row.bundles).filter(chain=>chain[0]===input).length;
    console.log('  '+input+' → '+output+'  本地输入 '+count+'  '+at);
  }
  console.log('公共资源递归复制 '+rules.assets+'，登记源码复制 '+rules.sourceFiles+'、'+rules.copy);
  console.log('历史模块排除 '+rules.excludedCore.length+' 项  '+rules.coreSkip+'，登记冲突拒绝 '+rules.coreConflict+'，产物检查 '+rules.coreCheck);
  console.log('私有拒绝 '+rules.privateAsset+'、'+rules.privatePath+'，产物排除 '+rules.exclusionCheck+'  '+rules.excluded.join('、'));
  if(selected.length){
    matches.forEach(detail);
  }else{
    console.log('\n主站和展厅入口均未到达的核心模块（脚本、测试为可达文件数，含传递引用）');
    for(const row of modules.filter(m=>m.path.startsWith('assets/core/')&&!m.main.length&&!m.showcase.length)){
      const publication=row.excludedFromAssets?'公开静态排除':'复制 '+(row.copiedBy.join('、')||'无');
      console.log('  '+row.path+'  脚本 '+row.scripts.length+'  测试 '+row.tests.length+'  源码登记 '+row.sourceFiles.length+'  '+publication);
    }
    console.log('待确认  '+modules.filter(row=>row.roles.includes('待确认')).map(row=>row.path).join('、'));
    console.log('提供仓库相对路径查看逐项证据，--json 输出完整报告。未发现入口链不能证明旧地址没有使用者。');
  }
  for(const {file,line,kind} of unresolved)console.log('待确认动态引用 '+file+':'+line+' '+kind);
  for(const issue of issues)console.error(issue);
}
if(issues.length)process.exitCode=1;
