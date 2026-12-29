import {posix} from 'node:path';

// Only rewrite the workbench's registered relative CSS imports. External URLs,
// existing queries, fragments and ordinary CSS declarations are left unchanged.
export function versionCssImports(source,revision){
  if(!/^[a-f0-9]{16}$/.test(revision))throw Error('CSS 版本指纹无效');
  return source.replace(/(@import\s+url\(\s*["'])(\.\/[^"'?#\s]+\.css)(["']\s*\))/g,
    (_match,prefix,path,suffix)=>prefix+path+'?v='+revision+suffix);
}

// 被内联文件中的相对 url() 以其所在目录为基准；合并到入口文件后需改写为
// 以入口文件目录为基准的相对路径。绝对地址、协议地址、data: 与片段引用不动。
function rebaseUrls(css,importPath){
  const dir=posix.dirname(importPath);
  if(dir==='.')return css;
  return cssAtoms(css).map(({text,url})=>{
    if(!url)return text;
    const match=text.match(/^url\(\s*(["']?)([^"'\\]+?)\1\s*\)$/i);
    if(!match||/^(?:[a-z][a-z0-9+.-]*:|[/?#])/i.test(match[2]))return text;
    const [,quote,target]=match;
    const end=target.search(/[?#]/);
    const path=posix.join(dir,end<0?target:target.slice(0,end));
    const relative=path.startsWith('../')?path:'./'+path;
    return 'url('+quote+relative+(end<0?'':target.slice(end))+quote+')';
  }).join('');
}

// 构建期合并：把入口 CSS 中登记的相对 @import 依次内联到原位置，保持级联
// 顺序与源文件组织不变。contents 是 Map（键为 @import 写法的相对路径）。
// 未在 contents 中登记的 @import（外部地址等）原样保留。
export function bundleCssImports(entrySource,contents){
  return entrySource.replace(/@import\s+url\(\s*["'](\.\/[^"'?#\s]+\.css)["']\s*\)\s*;/g,
    (match,path)=>{
      if(!contents.has(path))return match;
      return rebaseUrls(contents.get(path),path);
    });
}

// URL 重定位和压缩共用词法边界，不改写字符串或注释中的 url() 示例。
function cssAtoms(source,stripComments=false){
  const atoms=[];
  let buffer='',i=0;
  const flush=()=>{if(buffer){atoms.push({text:buffer,raw:false});buffer='';}};
  while(i<source.length){
    const ch=source[i];
    if(ch==='/'&&source[i+1]==='*'){
      const end=source.indexOf('*/',i+2);
      if(!stripComments)buffer+=source.slice(i,end===-1?source.length:end+2);
      i=end===-1?source.length:end+2;
      continue;
    }
    if(ch==='"'||ch==="'"){
      flush();
      let j=i+1;
      while(j<source.length&&source[j]!==ch){if(source[j]==='\\')j++;j++;}
      atoms.push({text:source.slice(i,Math.min(j+1,source.length)),raw:true});
      i=j+1;
      continue;
    }
    if((ch==='u'||ch==='U')&&source.slice(i,i+4).toLowerCase()==='url('&&!/[\w-]/.test(source[i-1]??'')){
      flush();
      let j=i+4,quote=null;
      while(j<source.length){
        const c=source[j];
        if(c==='\\'){j+=2;continue;}
        if(quote){if(c===quote)quote=null;j++;continue;}
        if(c==='"'||c==="'"){quote=c;j++;continue;}
        if(c===')'){j++;break;}
        j++;
      }
      atoms.push({text:source.slice(i,j),raw:true,url:true});
      i=j;
      continue;
    }
    buffer+=ch;i++;
  }
  flush();
  return atoms;
}

// 字符串与 url() 内容逐字保留；calc() 中 + / - 两侧空格、选择器后代
// 组合符（: 前的空格）等语义空格一律不动。
export function minifyCss(source){
  const atoms=cssAtoms(source,true);
  // 注意：':' 不进 DROP_BEFORE——选择器里冒号前的空格是后代组合符（.a :hover），删掉会改变语义。
  const DROP_AFTER=new Set(['{','}',':',';',',','>','~','(']);
  const DROP_BEFORE=new Set(['{','}',';',',','>','~',')']);
  let out='';
  for(const atom of atoms){
    if(atom.raw){out+=atom.text;continue;}
    const text=atom.text;
    for(let k=0;k<text.length;k++){
      const c=text[k];
      if(/\s/.test(c)){
        while(k+1<text.length&&/\s/.test(text[k+1]))k++;
        const next=text[k+1];
        const prev=out.at(-1)||'';
        if(!prev||DROP_AFTER.has(prev)||DROP_BEFORE.has(next))continue;
        out+=' ';
        continue;
      }
      if(c==='}'&&out.at(-1)===';')out=out.slice(0,-1);
      out+=c;
    }
  }
  return out.trim();
}
