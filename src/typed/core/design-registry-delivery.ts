// Explicitly selected Foundation profile; not an inference about asset compatibility.
import {REGISTRY_PROFILES} from './registry-profiles.js';
import {registryDependencyList,registryClosureSummary,registryCommands} from './registry-browser.js';
import type {RegistryFile,RegistryIndex} from './registry-browser.js';

export interface DesignPlanDoc {
 format:string;version:number;
 baseline?:{version?:string;sourceFiles?:readonly RegistryFile[]};
 [key:string]:unknown;
}
export interface DesignRegistryDelivery {
 format:string;version:1|2;design:DesignPlanDoc;profile:string;registryVersion:string;
 requested:string[];modules:{id:string;fileCount:number}[];runtime:Record<string,string>;
 files?:RegistryFile[];commands:{plan:string;install:string;verify:string};notice:string;
}

export function designRegistryDelivery(doc:DesignPlanDoc|null|undefined,index:RegistryIndex,profileId:string):DesignRegistryDelivery{
 const profile=REGISTRY_PROFILES.find(p=>p.id===profileId);
 if(!profile||doc?.format!=='ui-vault-design-plan'||![1,2].includes(doc.version))throw Error('交付方案无效');
 if(doc.baseline?.version!==index.version)throw Error("Foundation 基准与 Registry 版本不一致，请重新打开工作台");
 const modules=registryDependencyList(index,profile.requested);
 const {complete:locked,files,runtime:dependencies,conflicts}=registryClosureSummary(modules);
 if(conflicts.length)throw Error('Registry 交付冲突：'+conflicts.join('、'));
 const runtime=Object.fromEntries(dependencies);
 // 混合新旧模块时仍核对已登记的基准，不能因为其他模块没有摘要就跳过。
 const tokens=modules.find(m=>m.id==='foundation-tokens');
 const sources=doc.baseline?.sourceFiles;
 const baselinePaths=['tokens/foundation.json','tokens/themes.json'];
 if(!tokens)throw Error('缺少 Foundation 基准模块');
 if(tokens.files&&(!Array.isArray(sources)||sources.length!==baselinePaths.length||!baselinePaths.every(path=>{
  const source=sources.find(file=>file?.path===path);
  return source&&tokens.files?.some(file=>file.path===path&&file.sha256===source.sha256);
 }))){
  throw Error('Foundation 基准文件摘要与 Registry 不一致，请重新打开工作台');
 }
 const [plan='',install='',verify='']=registryCommands(profile.requested);
 return {format:'ui-vault-design-registry-delivery',version:locked?2:1,design:doc,profile:profile.id,registryVersion:index.version,requested:[...profile.requested],modules:modules.map(m=>({id:m.id,fileCount:m.fileCount})),runtime,...(locked?{files}:{}),commands:{plan,install,verify},notice:'显式选择通用 Foundation 组件，非原 Workbench 组件包。安装预检须在可信本地目录执行；设计规范与 Registry 模块独立，不自动映射样式或安装依赖。'};
}
