// 图内统一使用相对仓库根目录的 POSIX 路径，保留规范源码和兼容文件各自的边。
import ts from 'typescript';
import {readdirSync,readFileSync} from 'node:fs';
import {join,posix,relative,resolve,sep} from 'node:path';

export function isModule(path){
  return /\.(?:js|jsx|mjs|ts|tsx|mts)$/.test(path)&&!(/\.d\.m?ts$/.test(path));
}

export function moduleFiles(root,roots,accept=isModule){
  const files=new Set();
  function walk(dir){
    for(const row of readdirSync(join(root,dir),{withFileTypes:true})){
      if(row.name==='node_modules'||row.name.startsWith('.'))continue;
      const path=posix.join(dir,row.name);
      if(row.isDirectory())walk(path);
      else if(row.isFile()&&accept(path))files.add(path);
    }
  }
  for(const dir of roots)walk(relative(root,resolve(root,dir)).split(sep).join('/'));
  return files;
}

export function resolveModule(files,from,specifier){
  const path=posix.join(posix.dirname(from),specifier.split(/[?#]/,1)[0]);
  if(files.has(path))return path;
  const ext=posix.extname(path);
  const extensions={'.js':['.ts','.tsx'],'.jsx':['.tsx'],'.mjs':['.mts']};
  return (extensions[ext]??[]).map(suffix=>path.slice(0,-ext.length)+suffix).find(p=>files.has(p));
}

function typeOnly(statement){
  const clause=statement.importClause;
  if(statement.isTypeOnly||clause?.isTypeOnly)return true;
  const names=clause?.namedBindings??statement.exportClause;
  return !clause?.name&&names?.elements?.length>0&&names.elements.every(item=>item.isTypeOnly);
}

// 循环检查仍只用静态边。归属检查另取字面量动态导入、Worker 和不确定的路径线索。
export function moduleReferences(file,text,{dynamic=false,allSpecifiers=false,positions=false}={}){
  const source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
  const refs=[];
  function add(node,kind,specifier,literal=node){
    const line=source.getLineAndCharacterOfPosition(node.getStart(source)).line+1;
    const ref={kind,specifier,line};
    if(positions){
      // 分块重试需要替换整个 import()，版本化只改其中的路径字面量。
      const range=positions==='specifier'?literal:node;
      ref.start=range.getStart(source);
      ref.end=range.end;
    }
    refs.push(ref);
  }
  function visit(node){
    if(ts.isImportDeclaration(node)||ts.isExportDeclaration(node)){
      const spec=node.moduleSpecifier;
      if(!typeOnly(node)&&spec&&ts.isStringLiteralLike(spec)&&(allSpecifiers||spec.text.startsWith('.'))){
        add(spec,ts.isImportDeclaration(node)?'import':'export',spec.text);
      }
      return;
    }
    if(!dynamic||ts.isImportTypeNode(node))return;
    if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword){
      const [spec]=node.arguments;
      if(spec&&ts.isStringLiteralLike(spec)){
        if(allSpecifiers||spec.text.startsWith('.'))add(node,'dynamic',spec.text,spec);
      }else if(allSpecifiers&&spec&&ts.isBinaryExpression(spec)&&spec.operatorToken.kind===ts.SyntaxKind.PlusToken&&
        ts.isStringLiteralLike(spec.left)&&/[?&]retry=$/.test(spec.left.text)&&ts.isIdentifier(spec.right)&&spec.right.text==='attempt'){
        // 工作台构建期生成的重试只在已知分块的查询串末尾追加次数。
        add(node,'dynamic',spec.left.text,spec.left);
      }else add(node,'dynamic',null);
      return;
    }
    if(ts.isNewExpression(node)&&node.expression.getText(source)==='Worker'){
      const arg=node.arguments?.[0];
      const spec=arg&&ts.isCallExpression(arg)&&arg.expression.getText(source)==='resolveAsset'?arg.arguments[0]:arg;
      add(node,'worker',spec&&ts.isStringLiteralLike(spec)?spec.text:null);
      return;
    }
    if(ts.isStringLiteralLike(node)&&/^(?:src|assets)\/[\w./-]+\.(?:[cm]?[jt]sx?|css)$/.test(node.text)){
      add(node,'literal',node.text);
    }
    ts.forEachChild(node,visit);
  }
  for(const statement of source.statements)visit(statement);
  return refs;
}

export function moduleGraph(root,roots=['src','assets/core','scripts/lib','scripts/typed']){
  const files=moduleFiles(root,roots);
  const edges=new Map();
  for(const file of files){
    const refs=moduleReferences(file,readFileSync(join(root,file),'utf8'));
    edges.set(file,refs.map(ref=>resolveModule(files,file,ref.specifier)).filter(Boolean));
  }
  const active=new Set(),done=new Set(),stack=[],cycles=[];
  function visit(file){
    if(active.has(file)){cycles.push([...stack.slice(stack.indexOf(file)),file]);return;}
    if(done.has(file))return;
    active.add(file);stack.push(file);
    for(const next of edges.get(file))visit(next);
    stack.pop();active.delete(file);done.add(file);
  }
  for(const file of files)visit(file);
  return {modules:files.size,edges:[...edges.values()].reduce((n,items)=>n+items.length,0),cycles};
}
