import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join,posix} from 'node:path';
import {componentGeneratedEntries} from './component-assets.mjs';

const generatedMarker='// Generated from canonical TypeScript';
export const generatedHeader=generatedMarker+' by npm run types:sync; do not edit.';

// 保留目录级规则，即使某个目录的最后一个规范文件被移走，仍会检查原输出目录。
const autoTargets=[
  {directory:'core/',target:'assets/core/'},
  {directory:'components/',target:'src/components/'},
  {directory:'',target:'src/'}
];
const appTarget='assets/';

// source 是维护入口，emitted 是 tsc 临时目录中的相对路径，destination 是仓库中的兼容路径。
export function typedOutputPlan(root){
  const entries=componentGeneratedEntries();
  entries.push(['scripts/typed/registry-install.mjs','scripts/lib/registry-install.mjs'],['scripts/typed/registry-install.d.mts','scripts/lib/registry-install.d.mts'],['scripts/typed/registry-contract.d.mts','scripts/lib/registry-contract.d.mts']);
  for(const name of ['shared/primitive-contract','react/UiPrimitives','react/UiButton','react/UiInput','react/UiSwitch','vue/src/components/UiPrimitives'])entries.push(['src/typed/adapters/'+name+'.d.ts','subprojects/ui-foundation-kit/adapters/'+name+'.d.ts']);
  entries.push(['scripts/typed/reuse-registry.mjs','scripts/lib/reuse-registry.mjs'],['scripts/typed/reuse-registry.d.mts','scripts/lib/reuse-registry.d.mts']);
  entries.push(['src/typed/core/workbench-state.js','assets/core/workbench-state.js'],['src/typed/core/workbench-state.d.ts','assets/core/workbench-state.d.ts']);
  // 规范 TS 的目录决定产物位置；导入路径在生成时上移一层，调用方与公开路径保持不变。
  //   src/typed/core/X.ts        → assets/core/X.js（仅运行时；assets/ 不发布 .d.ts，workbench-state 除外）
  //   src/typed/components/X.tsx → src/components/X.jsx + .d.ts
  //   src/typed/X.tsx            → src/X.jsx + .d.ts；app.ts 例外，产物为 assets/app.js
  // Registry 已显式登记部分组件。其他源码按目录和扩展名映射到兼容路径。
  const registered=new Set(entries.map(([,destination])=>destination));
  for(const {directory,target} of autoTargets){
   const base='src/typed/'+directory;
   for(const name of readdirSync(join(root,base)).sort()){
    if(!/\.tsx?$/.test(name)||name.endsWith('.d.ts')||name.endsWith('-types.ts'))continue;
    const stem=name.replace(/\.tsx?$/,'');
    const extension=name.endsWith('.tsx')?'.jsx':'.js';
    const output=!directory&&name==='app.ts'?appTarget:target;
    for(const suffix of output.startsWith('assets/')?[extension]:[extension,'.d.ts']){
     const destination=output+stem+suffix;
     if(!registered.has(destination))entries.push([base+stem+suffix,destination]);
    }
   }
  }

  const emittedPaths=new Set(entries.map(([emitted])=>emitted));
  return entries.map(([emitted,destination])=>{
    const declaration=/\.d\.m?ts$/.test(emitted);
    const stem=emitted.replace(/\.(?:d\.m?ts|m?js|jsx)$/,'');
    // 声明与运行文件同源。只有声明的适配器和脚本分别来自 .ts 和 .mts。
    const extension=/\.(?:mjs|mts)$/.test(emitted)?'.mts':emittedPaths.has(stem+'.jsx')?'.tsx':'.ts';
    return {source:stem+extension,emitted,destination,kind:declaration?'declaration':'runtime'};
  });
}

// 只在兼容产物所在目录寻找带生成标记的文件，不把同目录手写模块当作残留。
export function typedOutputProblems(root,outputs){
  const problems=[],destinations=new Set();
  for(const {source,destination} of outputs){
    if(destinations.has(destination))problems.push('重复的类型产物目标：'+destination);
    destinations.add(destination);
    if(!existsSync(join(root,source)))problems.push('类型化兼容产物缺少规范源码：'+destination+' ← '+source);
  }
  const directories=new Set([
    ...outputs.map(output=>posix.dirname(output.destination)),
    ...autoTargets.map(({target})=>target.slice(0,-1)),appTarget.slice(0,-1)
  ]);
  for(const directory of directories){
    if(!existsSync(join(root,directory)))continue;
    for(const entry of readdirSync(join(root,directory),{withFileTypes:true})){
      if(!entry.isFile()||!/(?:\.m?js|\.jsx|\.d\.m?ts)$/.test(entry.name))continue;
      const path=directory+'/'+entry.name;
      if(destinations.has(path))continue;
      if(readFileSync(join(root,path),'utf8').startsWith(generatedMarker)){
        problems.push('未登记的类型化兼容产物，请人工确认：'+path);
      }
    }
  }
  return problems.sort();
}

// 仅在核对兼容 JS 后调用，保持现有内嵌协议的登记顺序和目标路径校验。
export function embeddedOutputPlan(outputs,{MOTION_DEMOS,FOUNDATION_ID,FOUNDATION_PREVIEW}){
  const via='assets/core/demo-parameters.js';
  const owner=outputs.find(output=>output.destination===via);
  const slot=outputs.find(output=>output.destination==='assets/core/motion-playground.js');
  if(!owner||!slot)throw Error('参数协议缺少生成归属：'+(!owner?via:'assets/core/motion-playground.js'));
  // 某一页需要回退时，仅为该行指定第三个参数 'full'，再运行 types:sync。
  const core=(id,destination,mode='scoped')=>({source:owner.source,via,destination,kind:'parameter-core',generator:'scripts/lib/motion-bridge.mjs',id,mode});
  const bridges=[
    core(FOUNDATION_ID,FOUNDATION_PREVIEW),
    core('aurora-field','demos/effects/aurora-field/index.html'),
    core('liquid-orb','demos/components/liquid-orb/index.html'),
    core('warm-workbench','demos/layouts/warm-workbench/index.html')
  ];
  for(const [id,{preview}] of Object.entries(MOTION_DEMOS)){
    if(!/^[a-z0-9-]+$/.test(id)||!['components','curated','experiments'].some(folder=>preview==='demos/'+folder+'/'+id+'/index.html'))throw Error('动效预览路径无效：'+id);
    bridges.push({source:owner.source,via,destination:preview,kind:'motion-bridge',generator:'scripts/lib/motion-bridge.mjs',id,slot:{source:slot.source,via:slot.destination}});
  }
  if(new Set(bridges.map(item=>item.destination)).size!==bridges.length)throw Error('重复的内嵌协议目标');
  return bridges;
}
