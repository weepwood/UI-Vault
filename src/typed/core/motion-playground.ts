import {isMotionDemo,normalizeParameters,parameterSchemaFor} from './demo-parameters.js';
import type {ParameterValues} from './demo-parameters.js';
import {getSourceFiles} from './source-files.js';
import type {CatalogAsset} from './catalog-types.js';

export type MotionOptionGroup=[string,CatalogAsset[]];
export type MotionRhythmPreset=readonly [string,ParameterValues];

const groups:readonly (readonly [string,readonly string[]])[]=[
  ['文字与数字',['split-flap-display','decrypted-text','shine-text','split-text-reveal','circular-text','animated-counter']],
  ['按钮与反馈',['magnetic-button','hold-to-confirm-button','like-particle-button']],
  ['卡片与导航',['glare-hover','border-beam-card','dock-magnifier']]
];

export function motionOptionsFor(assets:readonly CatalogAsset[]):MotionOptionGroup[]{
  const available=new Map(assets.filter(isMotionDemo).map(item=>[item.id,item]));
  return groups.map(([label,ids]):MotionOptionGroup=>[label,ids.map(id=>available.get(id)).filter((item):item is CatalogAsset=>Boolean(item))])
    .filter(([,items])=>items.length);
}

export function canExportMotion(asset:CatalogAsset|null|undefined):boolean{
  return Boolean(asset&&isMotionDemo(asset)&&asset.copyable===true&&asset.code===asset.preview&&
    getSourceFiles(asset).some(file=>file.path===asset.code));
}

// 唯一的定制位置是固定数据槽。文案永远作为 JSON 字符串，不能提前结束脚本。
export const MOTION_SLOT='const initialParameters=null; /* UI Vault preset */';
export function configuredMotionHtml(asset:CatalogAsset,values:unknown,html:string):string{
  if(!canExportMotion(asset)||html.split(MOTION_SLOT).length!==2||
    !html.includes('installParameterBridge('+JSON.stringify(asset.id)+',fields,')){
    throw new Error('独立示例版本或资产身份不匹配');
  }
  const schema=parameterSchemaFor(asset);
  if(!schema)throw new TypeError('未登记的 Demo');
  const normalized=normalizeParameters(schema,values,{complete:true});
  const json=JSON.stringify(normalized).replaceAll('<','\\u003c');
  return html.replace(MOTION_SLOT,()=> 'const initialParameters='+json+';');
}

// 只改示例节奏，保留用户文案和颜色。实际应用仍走面板的校验、撤销与同步队列。
export const rhythms:Record<string,readonly MotionRhythmPreset[]>={
  'split-flap-display':[['快讯',{step:42,stagger:18,hold:1600}],['老式站牌',{step:145,stagger:105,hold:6000}]],
  'decrypted-text':[['瞬时锁定',{perChar:32,hold:80}],['慢速破译',{perChar:160,hold:650}]],
  'shine-text':[['窄束快扫',{duration:1400,width:5,angle:120}],['柔和漫反射',{duration:6000,width:32,angle:80}]],
  'split-text-reveal':[['紧凑标题',{stagger:22,duration:420,delay:280,phrase:80}],['渐次展开',{stagger:80,duration:1100,delay:950,phrase:260}]],
  'circular-text':[['唱片',{speed:32,hover:35,inertia:600}],['阅读',{speed:8,hover:0,inertia:130}]],
  'magnetic-button':[['轻触',{pull:20,radius:120,spring:10}],['强吸附',{pull:58,radius:210,spring:21}]],
  'hold-to-confirm-button':[['快速确认',{duration:650,decay:90}],['谨慎确认',{duration:2200,decay:320}]],
  'like-particle-button':[['细碎火花',{count:18,radius:36,duration:350}],['礼花',{count:26,radius:80,duration:880}]],
  'dock-magnifier':[['低幅跟随',{zoom:28,radius:90,lift:12}],['波浪',{zoom:72,radius:180,lift:32}]],
  'glare-hover':[['固定斜光',{angle:130,width:6,duration:550,follow:false}],['柔光跟随',{angle:80,width:22,duration:1600,follow:true}]],
  'border-beam-card':[['细线巡游',{width:1,duration:4500,radius:8}],['醒目边缘',{width:5,duration:2400,radius:24}]],
  'animated-counter':[['同时跃入',{duration:700,power:6,stagger:0}],['依次递增',{duration:2100,power:4,stagger:320}]]
};
