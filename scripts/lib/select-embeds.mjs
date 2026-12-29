// 由 types:sync 维护单文件案例的下拉菜单。只改已有脚本中的标识段，不追加跨目录引用。
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
const start='/* UI-Vault select-menu start */',end='/* UI-Vault select-menu end */';
const source='src/typed/core/select-menu.ts';
const hasSelect=/<select\b|createElement\(\s*["']select["']/i;
const skip=new Set([
  // 展厅走正常的 React 构建。玻璃球已有专用列表。Forma 的 React DOM 产物只有工厂分支。
  'demos/components/workbench-system/index.html',
  'demos/components/liquid-orb/index.html',
  'demos/experiments/immersive-3d-forma/index.html'
]);
export async function syncSelectEmbeds(root,sync){
  const result=await build({stdin:{
    contents:`import {installSelectMenus} from "./${source}";if(typeof document!=="undefined"&&document.defaultView?.AbortController)installSelectMenus(document);`,
    resolveDir:root,loader:'ts'
  },target:'es2022',platform:'browser',format:'iife',bundle:true,minify:true,charset:'utf8',write:false});
  const block=start+'\n;'+result.outputFiles[0].text.trim()+'\n'+end;
  const paths=['docs/art-style-research/lab/index.html','demos/experiments/notion-design-demo/library.js','subprojects/notion-design-demo/library.js'];
  for(const folder of ['components','effects','curated','experiments','layouts']){
    const base='demos/'+folder;
    for(const item of await readdir(join(root,base),{withFileTypes:true})){
      if(item.isDirectory())paths.push(base+'/'+item.name+'/index.html');
    }
  }
  const outputs=[];
  for(const destination of paths.sort()){
    if(skip.has(destination))continue;
    let text;
    try{text=await readFile(join(root,destination),'utf8');}
    catch(error){if(error.code==='ENOENT')continue;throw error;}
    const from=text.indexOf(start),to=text.indexOf(end);
    if((from<0)!==(to<0)||from>to||from!==text.lastIndexOf(start)||to!==text.lastIndexOf(end))throw Error('下拉菜单内嵌段损坏 '+destination);
    if(from>=0)text=text.slice(0,from)+text.slice(to+end.length);
    if(!hasSelect.test(text)&&from<0)continue;
    let pos=from,body=hasSelect.test(text)?block:'';
    if(from<0){
      if(destination.endsWith('.js'))pos=text.length;
      else {
        // 不向外部脚本或 JSON 数据块追加代码。无内联脚本时使用独立的内联入口。
        for(const script of text.matchAll(/<script\b([^>]*)>[\s\S]*?<\/script\s*>/gi)){
          if(/\bsrc\s*=/i.test(script[1]))continue;
          if(/\btype\s*=/i.test(script[1])&&!/\btype\s*=\s*["']?(?:module|(?:text|application)\/javascript)\b/i.test(script[1]))continue;
          pos=script.index+script[0].lastIndexOf('<');
        }
        if(pos<0){
          pos=text.search(/<\/body\s*>/i);
          if(pos<0)throw Error('请为下拉菜单提供内联脚本入口 '+destination);
          body='<script>\n'+body+'\n</script>';
        }
      }
      body='\n'+body+'\n';
    }
    const entry={source,destination,kind:'select-menu',generator:'scripts/lib/select-embeds.mjs'};
    await sync(entry,text.slice(0,pos)+body+text.slice(pos));
    if(body)outputs.push(entry);
  }
  return outputs;
}
