/** Copy-on-install: 仅将稳定 Token/CSS 的快照复制到目标仓库，拒绝建立运行时跨仓依赖。 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const flags=process.argv.slice(2).filter(x=>x.startsWith('--'));
const args=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const supported=new Set(['--force','--dry-run']);
if(args.length!==1||flags.some(x=>!supported.has(x))){
  console.error('Usage: node scripts/install.mjs /path/to/project [--dry-run] [--force]');
  process.exit(2);
}
const target=path.resolve(args[0]);
if(!fs.existsSync(target)||!fs.statSync(target).isDirectory()){
  console.error('目标项目目录不存在: '+target);
  process.exit(2);
}
const dest=path.join(fs.realpathSync(target),'ui-foundation');
const current=fs.lstatSync(dest,{throwIfNoEntry:false});
const source=fs.realpathSync(root);
const owned=['dist','styles','tokens','INTEGRATION.md'];
const ownedFiles=[...owned,'INSTALL-MANIFEST.json'];
const resolved=current?.isDirectory()?fs.realpathSync(dest):dest;
if((current&&!current.isDirectory())||resolved===source||source.startsWith(resolved+path.sep)||
  owned.some(item=>resolved.startsWith(path.join(source,item)+path.sep))){
  console.error('拒绝覆盖源码、符号链接或非目录目标');
  process.exit(2);
}
const sourcePackage=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const required=['dist/theme.css','dist/tokens.ts','dist/tokens.rs','dist/tokens.json',
  'styles/base.css','styles/components.css','tokens/foundation.json','tokens/themes.json','INTEGRATION.md'];
for(const item of owned){
  const stat=fs.lstatSync(path.join(root,item),{throwIfNoEntry:false});
  if(!(item==='INTEGRATION.md'?stat?.isFile():stat?.isDirectory())){
    console.error('基础包缺少有效的 '+item+'，请检查源码并先运行 npm run build');
    process.exit(2);
  }
}
function checkRequired(directory){
  for(const file of required){
    const stat=fs.lstatSync(path.join(directory,file),{throwIfNoEntry:false});
    if(!stat?.isFile()||!stat.size)throw Error('基础包缺少非空文件 '+file+'，请检查源码并先运行 npm run build');
  }
}
checkRequired(root);
if(current&&!flags.includes('--force')&&!flags.includes('--dry-run')){
  console.error('目标已存在，使用 --force 更新工具所属文件: '+dest);
  process.exit(1);
}
if(flags.includes('--dry-run')){
  console.log('即将'+(fs.existsSync(dest)?'更新':'安装')+' UI Foundation '+sourcePackage.version+' → '+dest);
  console.log('仅涉及: '+owned.join(', ')+' 和 INSTALL-MANIFEST.json');
  process.exit(0);
}
function prepare(snapshot){
  fs.mkdirSync(snapshot);
  for(const item of owned)fs.cpSync(path.join(root,item),path.join(snapshot,item),{recursive:true});
  checkRequired(snapshot);
  const contents=[];
  function walk(file){
    const stat=fs.lstatSync(file);
    if(stat.isDirectory()){
      for(const name of fs.readdirSync(file))walk(path.join(file,name));
      return;
    }
    if(!stat.isFile())throw Error('不允许将符号链接或特殊文件交付到独立项目: '+file);
    contents.push({
      path:path.relative(snapshot,file).split(path.sep).join('/'),
      sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    });
  }
  for(const item of owned)walk(path.join(snapshot,item));
  contents.sort((a,b)=>a.path.localeCompare(b.path,'en'));
  fs.writeFileSync(path.join(snapshot,'INSTALL-MANIFEST.json'),JSON.stringify({
    formatVersion:1,
    name:sourcePackage.name,
    version:sourcePackage.version,
    strategy:'vendored-snapshot',
    source:'https://github.com/weepwood/UI-Vault/tree/main/subprojects/ui-foundation-kit',
    files:contents
  },null,2)+'\n');
  return contents.length;
}

// 先在同一文件系统准备完整快照。更新时只替换工具所属条目，保留目标目录的其他内容。
const temporary=fs.mkdtempSync(path.join(path.dirname(dest),'.ui-foundation-'));
const snapshot=path.join(temporary,'new');
const previous=path.join(temporary,'old');
let keepBackup=false;
try{
  const count=prepare(snapshot);
  const latest=fs.lstatSync(dest,{throwIfNoEntry:false});
  if(current?.dev!==latest?.dev||current?.ino!==latest?.ino)throw Error('安装期间目标目录发生变化，请重新检查');
  if(!current){
    fs.renameSync(snapshot,dest);
  }else{
    fs.mkdirSync(previous);
    const changes=[];
    try{
      for(const item of ownedFiles){
        const file=path.join(dest,item),backup=path.join(previous,item),next=path.join(snapshot,item);
        const existed=!!fs.lstatSync(file,{throwIfNoEntry:false});
        if(existed)fs.renameSync(file,backup);
        const change={file,backup,next,existed,installed:false};
        changes.push(change);
        fs.renameSync(next,file);
        change.installed=true;
      }
    }catch(error){
      const failures=[];
      for(const {file,backup,next,existed,installed} of changes.reverse()){
        try{
          if(installed)fs.renameSync(file,next);
          if(existed)fs.renameSync(backup,file);
        }catch(failure){failures.push(failure);}
      }
      if(failures.length){
        keepBackup=true;
        throw new AggregateError([error,...failures],'更新失败，部分原件未能恢复，已保留在 '+previous);
      }
      throw error;
    }
  }
  console.log('Installed UI Foundation '+sourcePackage.version+' ('+count+' files): '+dest);
}finally{
  if(!keepBackup)fs.rmSync(temporary,{recursive:true,force:true});
}
