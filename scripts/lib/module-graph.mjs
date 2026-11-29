// Static relative runtime import graph for maintained source only.
// Type-only edges, package imports, dynamic imports and independent demos are excluded.
import ts from 'typescript';
import {readdirSync,readFileSync} from 'node:fs';
import {resolve,dirname,relative,sep,extname} from 'node:path';
export function moduleGraph(root,roots=['src','assets/core','scripts/lib','scripts/typed']){
 const files=new Set();
 function walk(dir){
  for(const row of readdirSync(dir,{withFileTypes:true})){
   const path=resolve(dir,row.name);
   if(row.isDirectory())walk(path);
   else if(row.isFile()&&/\.(?:js|jsx|mjs|ts|tsx|mts)$/.test(path)&&!(/\.d\.(?:ts|mts)$/.test(path)))files.add(path);
  }
 }
 for(const dir of roots)walk(resolve(root,dir));
 const edges=new Map();
 for(const file of files){
  const source=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  const links=[];
  for(const statement of source.statements){
   if(!ts.isImportDeclaration(statement)&&!ts.isExportDeclaration(statement))continue;
   if(statement.isTypeOnly||statement.importClause?.isTypeOnly)continue;
   const spec=statement.moduleSpecifier;if(!spec||!ts.isStringLiteral(spec)||!spec.text.startsWith('.'))continue;
   const path=resolve(dirname(file),spec.text),ext=extname(path);
   const variants=[path,...(ext==='.jsx'?[path.slice(0,-4)+'.tsx']:ext==='.js'?[path.slice(0,-3)+'.ts']:ext==='.mjs'?[path.slice(0,-4)+'.mts']:[])];
   const target=variants.find(p=>files.has(p));if(target)links.push(target);
  }
  edges.set(file,links);
 }
 const active=new Set(),done=new Set(),stack=[],cycles=[];
 function visit(file){
  if(active.has(file)){cycles.push([...stack.slice(stack.indexOf(file)),file].map(p=>relative(root,p).split(sep).join('/')));return;}
  if(done.has(file))return;active.add(file);stack.push(file);
  for(const next of edges.get(file))visit(next);
  stack.pop();active.delete(file);done.add(file);
 }
 for(const file of files)visit(file);
 return {modules:files.size,edges:[...edges.values()].reduce((n,items)=>n+items.length,0),cycles};
}
