import {readFileSync,realpathSync,lstatSync} from 'node:fs';
import {join,posix} from 'node:path';
import {getSourceFiles} from '../../assets/core/source-files.js';
import {ROOT,inspectCatalog,safeRelativePath} from './catalog.mjs';
import {componentAssets} from './component-assets.mjs';
import {typedOutputPlan} from './typed-outputs.mjs';
import {moduleFiles,isModule,moduleReferences,resolveModule} from './module-graph.mjs';
import {bundleEntries,publicationEvidence,pageReferences,cssReferences} from './site-entries.mjs';

function append(map,key,value){
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(value);
}

// 只读公开登记。源码浏览、Demo 明确发布和历史 Registry 文件是三种独立证据。
export function catalogPaths(items){
  const pages=new Set(),sources=new Map(),published=new Map();
  for(const item of items){
    if(item.privateSnapshot||item.id.startsWith('private-'))throw Error('私有记录不得进入公开归属报告');
    if(item.source!=='local')continue;
    for(const path of [item.preview,...(item.versions??[]).map(version=>version.preview),...(item.publish??[])]){
      if(!safeRelativePath(path,'demos/'))throw Error('预览或发布路径越界');
      if(path.endsWith('.html'))pages.add(path);
    }
    for(const path of item.publish??[])append(published,path,item.id);
    if(!item.sourceFiles)continue;
    const files=getSourceFiles(item);
    if(files.length!==item.sourceFiles.length)throw Error(item.id+' 的 sourceFiles 与公开源码白名单不一致');
    for(const file of files)append(sources,file.path,item.id);
  }
  return {pages,sources,published};
}

// 每个入口保留一条最短链。建图时不折叠 JS / TS，否则会给另一个入口凭空补上边。
function trace(graph,roots,{browser=false}={}){
  const paths=new Map();
  for(const root of roots){
    const queue=[[root]],seen=new Set([root]);
    for(const chain of queue){
      const node=chain.at(-1);
      append(paths,node,chain);
      for(const edge of graph.get(node)??[]){
        // Worker 在页面运行时单独加载，不能算进调用方的打包输入。
        if(seen.has(edge.path)||!browser&&(edge.kind==='bundle'||edge.kind==='worker'))continue;
        seen.add(edge.path);
        queue.push([...chain,edge.path]);
      }
    }
  }
  return paths;
}

export function ownershipRows({graph,files,outputs,entries,pages,sources,published,registry,rules,hints,unknown}){
  const incoming=new Map();
  for(const [from,edges] of graph){
    for(const {path,kind,line,at} of edges)append(incoming,path,{from,kind,at:at??from+':'+line,to:path});
  }
  const roots=[...graph.keys()].sort();
  const groups={
    main:trace(graph,['index.html','settings.html'],{browser:true}),
    showcase:trace(graph,[...pages].sort(),{browser:true}),
    bundles:trace(graph,entries.map(entry=>entry.input)),
    scripts:trace(graph,roots.filter(path=>path.startsWith('scripts/'))),
    tests:trace(graph,roots.filter(path=>path.startsWith('tests/')))
  };
  const canonical=new Map(outputs.map(({source,destination})=>[destination,source]));
  const paths=new Set([...canonical.keys(),...sources.keys()]);
  for(const path of files){
    if(path.startsWith('assets/')||path.startsWith('demos/')&&graph.has(path))paths.add(path);
  }
  return [...paths].sort().map(path=>{
    const source=canonical.get(path);
    const aliases=source?[source,path]:[path];
    const collect=map=>aliases.flatMap(p=>map.get(p)??[]);
    const chains=Object.fromEntries(Object.entries(groups).map(([name,map])=>[name,collect(map)]));
    const sourceFiles=sources.get(path)??[],publish=published.get(path)??[],registryFiles=registry.get(path)??[];
    const copiedBy=[];
    const excludedFromAssets=rules.excludedCore?.includes(path)??false;
    if(path.startsWith('assets/')&&!excludedFromAssets&&rules.extensions.includes(posix.extname(path).toLowerCase()))copiedBy.push('assets');
    if(sourceFiles.length)copiedBy.push('sourceFiles');
    if(publish.length)copiedBy.push('publish');
    const roles=[];
    if(chains.main.length)roles.push('主站');
    if(chains.showcase.length)roles.push('展厅/图鉴');
    if(sourceFiles.length)roles.push('公开源码');
    if(registryFiles.length)roles.push('历史 Registry 登记');
    const compatibility=source&&!chains.main.length&&!chains.showcase.length&&!sourceFiles.length&&!registryFiles.length;
    if(chains.scripts.length)roles.push('工程脚本');
    if(chains.tests.length)roles.push('测试');
    if(!roles.length||aliases.some(p=>unknown.has(p)))roles.push('待确认');
    if(compatibility)roles.push('历史兼容');
    return {path,source,roles,...chains,sourceFiles,publish,registryFiles,copiedBy,excludedFromAssets,
      references:collect(incoming),pathHints:collect(hints)};
  });
}

// 即使主站不加载某个保留的 JS，它的独立公开地址也不能引入已排除的模块。
export function publicationIssues(modules,rules){
  const issues=[];
  const publicPaths=new Set(modules.filter(row=>row.copiedBy.length).map(row=>row.path));
  for(const row of modules){
    if(row.path.startsWith('assets/')&&!row.excludedFromAssets&&!row.copiedBy.includes('assets')){
      issues.push('未命中公共资源复制规则 '+row.path);
    }
  }
  for(const path of rules.excludedCore){
    const row=modules.find(item=>item.path===path);
    if(!row?.source){
      issues.push('排除清单缺少对应的历史兼容模块 '+path);
      continue;
    }
    const consumers=row.references.filter(ref=>publicPaths.has(ref.from));
    if(row.main.length||row.showcase.length||row.bundles.length||row.copiedBy.length||
       row.registryFiles.length||publicPaths.has(row.source)||consumers.length){
      const locations=consumers.map(ref=>ref.at).join('、');
      issues.push('历史模块排除清单与公开依赖或登记冲突 '+path+(locations?' '+locations:''));
    }
  }
  return issues;
}

export async function moduleOwnership(){
  const {errors,items}=await inspectCatalog();
  if(errors.length)throw Error('公开目录校验未通过，请先运行 npm run catalog:check');
  const {pages,sources,published}=catalogPaths(items);
  const read=path=>readFileSync(join(ROOT,path),'utf8');
  const entries=bundleEntries(read('scripts/build-react.mjs'));
  const rules=publicationEvidence(read('scripts/build.mjs'),read('scripts/check-dist.mjs'));
  const outputs=typedOutputPlan(ROOT).filter(item=>item.kind==='runtime'&&item.source.startsWith('src/'));
  const registry=new Map(),issues=[],unresolved=[],unknown=new Set();
  const base=realpathSync(ROOT);
  function checkFile(path){
    const file=join(base,path);
    if(!lstatSync(file,{throwIfNoEntry:false})?.isFile()||realpathSync(file)!==file){
      issues.push('缺失普通文件或路径含符号链接 '+path);
      return false;
    }
    return true;
  }
  for(const asset of componentAssets){
    for(const path of asset.publicFiles)append(registry,path,asset.id);
  }
  for(const path of new Set([...sources.keys(),...registry.keys(),...published.keys()]))checkFile(path);

  // 不遍历 Demo 库和子项目。只补充实际打包入口所在的目录和登记页面加载的资源。
  const demoDirs=entries.filter(e=>e.input.startsWith('demos/')&&checkFile(e.input)).map(e=>posix.dirname(e.input));
  const files=moduleFiles(ROOT,['src','assets','scripts','tests',...demoDirs],path=>{
    // 工作台分块由打包入口的真实源码图覆盖，不能将上次构建残留当成独立的发布依据。
    if(path.startsWith('assets/chunks/'))return false;
    if(isModule(path))return true;
    // 工程脚本和测试可导入 JSON 数据，作为依赖叶节点，不解析为脚本或纳入公开资源。
    if(path.startsWith('scripts/')||path.startsWith('tests/'))return path.endsWith('.json');
    return /\.(?:css|svg)$/.test(path);
  });
  for(const path of published.keys())if(isModule(path)||path.endsWith('.css'))files.add(path);
  for(const {source,destination} of outputs){
    if(!files.has(source)||!files.has(destination))issues.push('规范源码或兼容文件缺失 '+source+' → '+destination);
  }
  const graph=new Map(),hints=new Map();
  for(const {input,output,at} of entries){
    if(!files.has(input))issues.push('打包入口缺失 '+input);
    files.add(output);
    graph.set(output,[{kind:'bundle',path:input,at}]);
  }
  // 字体样式与打包 JS 都是构建时生成的，不能依赖工作区里残留的上次产物。
  const fontScript=read('scripts/build-fonts.py');
  const fontStyle='assets/fonts/975-yuan.css';
  if(!/^OUTPUT\s*=\s*ROOT\s*\/\s*"assets"\s*\/\s*"fonts"/m.test(fontScript)||
    !/^\s*\(stage\s*\/\s*"975-yuan\.css"\)\.write_text\(/m.test(fontScript)||
    !/^\s*\(stage\s*\/\s*"975-yuan\.css"\)\.replace\(OUTPUT\s*\/\s*"975-yuan\.css"\)/m.test(fontScript)){
    issues.push('无法核对字体样式生成路径 '+fontStyle);
  }
  files.add(fontStyle);
  graph.set(fontStyle,[]);

  function link(file,ref){
    if(!ref.path){
      unresolved.push({file,line:ref.line,kind:ref.kind});
      unknown.add(file);
      return;
    }
    if(!files.has(ref.path)){
      issues.push(file+':'+ref.line+' 未找到本地依赖 '+(safeRelativePath(ref.path,'')?ref.path:'（路径未通过白名单）'));
      unknown.add(file);
      return;
    }
    graph.get(file).push(ref);
  }
  for(const file of ['index.html','settings.html',...pages]){
    graph.set(file,[]);
    if(!checkFile(file))continue;
    for(const ref of pageReferences(file,read(file))){
      // HTML 直接加载的文件需要独立公开路径，打包入口内部的依赖则允许只存在于源码树。
      if(ref.path&&files.has(ref.path)&&!ref.path.startsWith('assets/')&&!published.has(ref.path)&&!sources.has(ref.path)){
        issues.push(file+':'+ref.line+' 页面加载的依赖缺少公开复制依据 '+ref.path);
      }
      link(file,ref);
    }
  }
  for(const file of [...files].sort()){
    if(graph.has(file)||!checkFile(file))continue;
    graph.set(file,[]);
    if(file.endsWith('.css')){
      for(const ref of cssReferences(file,read(file)))link(file,ref);
    }
    if(!isModule(file))continue;
    for(const {specifier,kind,line} of moduleReferences(file,read(file),{dynamic:true})){
      if(kind==='literal'){
        if(files.has(specifier))append(hints,specifier,{from:file,line});
        continue;
      }
      if(!specifier){link(file,{kind,line,path:null});continue;}
      const path=kind==='worker'?specifier.replace(/^\.\//,'').split(/[?#]/,1)[0]:resolveModule(files,file,specifier);
      if(!path){
        const target=posix.join(posix.dirname(file),specifier);
        if(/^(tests|scripts)\//.test(file)&&/^(docs|subprojects)\//.test(target))continue;
        link(file,{path:target,kind,line});
        continue;
      }
      link(file,{path,kind,line});
    }
  }
  const modules=ownershipRows({graph,files,outputs,entries,pages,sources,published,registry,rules,hints,unknown});
  for(const {input,output} of entries){
    const row=modules.find(m=>m.path===output);
    const host=input.startsWith('demos/')?'showcase':'main';
    if(!row?.[host].length)issues.push('没有找到加载打包输出的页面 '+output);
  }
  issues.push(...publicationIssues(modules,rules));
  return {entries,rules,generatedStyles:{[fontStyle]:'scripts/build-fonts.py'},previewPages:pages.size,modules,issues,unresolved};
}
