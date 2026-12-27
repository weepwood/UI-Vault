// 只读构建声明。不能 import 构建脚本，它们在模块顶层生成文件或替换 dist。
import ts from 'typescript';
import {safeRelativePath} from './catalog.mjs';
import {moduleReferences} from './module-graph.mjs';
import {EXCLUDED_CORE_MODULES} from './public-assets.mjs';

function script(file,text){
  const source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
  if(source.parseDiagnostics.length)throw Error(file+' 无法解析');
  return source;
}

function location(source,node){
  return source.fileName+':'+(source.getLineAndCharacterOfPosition(node.getStart(source)).line+1);
}

export function bundleEntries(text){
  const source=script('scripts/build-react.mjs',text);
  const entries=[];
  function visit(node){
    if(!ts.isCallExpression(node)||node.expression.getText(source)!=='build'){
      ts.forEachChild(node,visit);
      return;
    }
    const [config]=node.arguments;
    const property=name=>config?.properties?.find(p=>p.name?.getText(source)===name)?.initializer;
    const points=property('entryPoints');
    const at=location(source,node);
    function path(call){
      if(call&&ts.isCallExpression(call)&&call.expression.getText(source)==='resolve'&&
        call.arguments.length===2&&call.arguments[0].getText(source)==='ROOT'&&ts.isStringLiteralLike(call.arguments[1])){
        return call.arguments[1].text;
      }
      throw Error(at+' 入口或输出不是静态仓库路径');
    }
    let input,output;
    if(points&&ts.isArrayLiteralExpression(points)&&points.elements.length===1){
      input=path(points.elements[0]);
      output=path(property('outfile'));
    }else if(points&&ts.isObjectLiteralExpression(points)&&points.properties.length===1){
      const [entry]=points.properties;
      const names=property('entryNames'),chunks=property('chunkNames');
      if(!ts.isPropertyAssignment(entry)||!ts.isStringLiteralLike(entry.name)||!/^[-\w]+$/.test(entry.name.text)||
        property('splitting')?.kind!==ts.SyntaxKind.TrueKeyword||property('outfile')||
        !names||!ts.isStringLiteralLike(names)||names.text!=='[name]'||
        !chunks||!ts.isStringLiteralLike(chunks)||chunks.text!=='chunks/[name]-[hash]')throw Error(at+' 无法核对分块入口');
      input=path(entry.initializer);
      output=path(property('outdir'))+'/'+entry.name.text+'.js';
    }else throw Error(at+' 无法核对 entryPoints');
    if(!(safeRelativePath(input,'src/')||safeRelativePath(input,'demos/'))||!safeRelativePath(output,'assets/')){
      throw Error(at+' 入口或输出越界');
    }
    if(entries.some(entry=>entry.output===output))throw Error(at+' 输出重复');
    entries.push({input,output,at});
  }
  visit(source);
  if(!entries.length)throw Error('没有找到浏览器打包入口');
  return entries;
}

// 仅核对当前发布依据与拒绝断言，结构改变时要求复核，不在这里维护第二套发布清单。
export function publicationEvidence(buildText,checkText){
  const build=script('scripts/build.mjs',buildText),check=script('scripts/check-dist.mjs',checkText);
  function find(source,predicate,description){
    function visit(node){
      return predicate(node,node.getText(source).replace(/\s+/g,''))?node:ts.forEachChild(node,visit);
    }
    const node=ts.forEachChild(source,visit);
    if(!node)throw Error(source.fileName+' 无法核对'+description);
    return node;
  }
  const extensions=find(build,node=>ts.isVariableDeclaration(node)&&node.name.getText(build)==='webAssets','公共资源扩展名');
  const assets=extensions.initializer?.arguments?.[0];
  if(!assets||!ts.isArrayLiteralExpression(assets)||!assets.elements.every(ts.isStringLiteralLike))throw Error('webAssets 不是静态列表');
  const tree=find(build,(node,code)=>ts.isCallExpression(node)&&/^copyTree\(['"]assets['"],webAssets\)$/.test(code),'公共资源复制');
  const recurse=find(build,(node,code)=>ts.isFunctionDeclaration(node)&&node.name?.text==='copyTree'&&
    code.includes('copyTree(rel,extensions)')&&code.includes('extensions.has(extname(')&&code.includes('copy(rel)'),'递归复制');
  const sources=find(build,(node,code)=>ts.isForOfStatement(node)&&node.expression.getText(build).startsWith('a.sourceFiles')&&
    code.includes('included.add(source.path)')&&code.includes('sourceFilePaths.add(source.path)'),'登记源码复制');
  const copy=find(build,(node,code)=>ts.isCallExpression(node)&&code.includes('copy(file,{sourceFile:sourceFilePaths.has(file)})'),'登记文件复制');
  const privateAsset=find(build,(node,code)=>ts.isIfStatement(node)&&ts.isThrowStatement(node.thenStatement)&&
    code.includes('a.privateSnapshot')&&/a\.id\.startsWith\(['"]private-['"]\)/.test(code)&&
    code.includes('demos/private-registry/'),'私有资产拒绝规则');
  const privatePath=find(build,(node,code)=>ts.isIfStatement(node)&&ts.isThrowStatement(node.thenStatement)&&
    code.includes('rel.toLowerCase().startsWith(')&&code.includes('demos/private-registry/'),'私有路径拒绝规则');
  const internal=find(build,(node,code)=>ts.isIfStatement(node)&&ts.isContinueStatement(node.thenStatement)&&
    code.includes('assets/core/workbench-state.d.ts'),'内部声明排除规则');
  const internalCheck=find(check,(node,code)=>ts.isCallExpression(node)&&code.startsWith('assert.rejects(')&&
    code.includes('assets/core/workbench-state.d.ts')&&code.includes('ENOENT'),'内部声明排除断言');
  for(const source of [build,check]){
    find(source,node=>ts.isImportDeclaration(node)&&node.moduleSpecifier.text==='./lib/public-assets.mjs'&&
      node.importClause?.namedBindings?.elements?.some(item=>!item.propertyName&&item.name.text==='EXCLUDED_CORE_MODULES'),
    '历史模块排除清单来源');
  }
  const coreSkip=find(build,node=>ts.isIfStatement(node)&&ts.isContinueStatement(node.thenStatement)&&
    node.expression.getText(build).replace(/\s+/g,'')==='EXCLUDED_CORE_MODULES.includes(rel)&&file.isFile()'&&
    ts.findAncestor(node,ts.isFunctionDeclaration)===recurse,'历史模块递归复制排除规则');
  const coreConflict=find(build,node=>ts.isIfStatement(node)&&ts.isThrowStatement(node.thenStatement)&&
    node.expression.getText(build).replace(/\s+/g,'')==='EXCLUDED_CORE_MODULES.includes(rel)'&&
    ts.findAncestor(node,ts.isFunctionDeclaration)?.name?.text==='copy','历史模块登记冲突拒绝规则');
  const coreCheck=find(check,(node,code)=>ts.isForOfStatement(node)&&node.expression.getText(check)==='EXCLUDED_CORE_MODULES'&&
    code.includes('assert.rejects(lstat(join(out,path))')&&code.includes('ENOENT'),'历史模块排除断言');
  const denied=find(check,(node,code)=>ts.isForOfStatement(node)&&ts.isArrayLiteralExpression(node.expression)&&
    code.includes('assert.rejects(stat(join(out,path))')&&code.includes('ENOENT'),'发布目录排除断言');
  if(!denied.expression.elements.every(ts.isStringLiteralLike))throw Error('发布排除列表不是静态路径');
  return {
    assets:location(build,tree),recursive:location(build,recurse),extensions:assets.elements.map(item=>item.text),
    sourceFiles:location(build,sources),copy:location(build,copy),
    privateAsset:location(build,privateAsset),privatePath:location(build,privatePath),
    internal:location(build,internal),internalCheck:location(check,internalCheck),
    excludedCore:EXCLUDED_CORE_MODULES,coreSkip:location(build,coreSkip),
    coreConflict:location(build,coreConflict),coreCheck:location(check,coreCheck),
    excluded:denied.expression.elements.map(item=>item.text),exclusionCheck:location(check,denied)
  };
}

const origin='https://ui-vault.invalid/';
function localPath(value,base){
  const url=new URL(value,base);
  if(url.origin+'/'!==origin)return null;
  return url.pathname.slice(1);
}

// 仅识别本地脚本与样式加载，不把展示用的代码、普通链接和外部站点算作依赖。
export function pageReferences(file,html){
  const tags=html.matchAll(/<!--[\s\S]*?-->|<(script)\b([^>]*)>([\s\S]*?)<\/script\s*>|<(base|link)\b([^>]*)>/gi);
  let base=new URL(file,origin);
  const refs=[];
  for(const match of tags){
    if(!match[1]&&!match[4])continue;
    const tag=(match[1]??match[4]).toLowerCase();
    const attrs=Object.fromEntries([...(match[2]??match[5]).matchAll(/\s([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
      .map(([,key,dq,sq,raw])=>[key.toLowerCase(),dq??sq??raw]));
    if(tag==='base'&&attrs.href){base=new URL(attrs.href,base);continue;}
    if(tag==='link'&&!attrs.rel?.toLowerCase().split(/\s+/).includes('stylesheet'))continue;
    if(tag==='script'&&attrs.type&&!/^(?:module|(?:text|application)\/javascript)$/i.test(attrs.type))continue;
    const value=tag==='script'?attrs.src:attrs.href;
    const line=html.slice(0,match.index).split('\n').length;
    const body=match[3];
    if(!value&&body&&/\b(?:import|export|Worker)\b/.test(body)){
      const offset=line+match[2].split('\n').length-2;
      for(const ref of moduleReferences(file+'.js',body,{dynamic:true})){
        if(ref.kind==='literal')continue;
        const path=ref.specifier&&localPath(ref.specifier,base);
        if(path||ref.specifier===null)refs.push({kind:ref.kind,path,line:offset+ref.line});
      }
    }
    if(!value)continue;
    const path=localPath(value,base);
    if(path)refs.push({kind:tag,path,line});
  }
  return refs;
}

export function cssReferences(file,css){
  const refs=[];
  const imports=css.matchAll(/\/\*[\s\S]*?\*\/|@import\s+(?:url\(\s*)?["']?([^"'\s);]+)/gi);
  for(const match of imports){
    if(!match[1])continue;
    const path=localPath(match[1],new URL(file,origin));
    if(path)refs.push({kind:'@import',path,line:css.slice(0,match.index).split('\n').length});
  }
  return refs;
}
