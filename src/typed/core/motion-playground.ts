import {isMotionDemo,normalizeParameters,parameterSchemaFor} from './demo-parameters.js';
import type {ParameterValues} from './demo-parameters.js';
import {getSourceFiles} from './source-files.js';
import type {CatalogAsset} from './catalog-types.js';

export type MotionOptionGroup=[string,CatalogAsset[]];
export type MotionRhythmPreset=readonly [string,ParameterValues];

const groups:readonly (readonly [string,readonly string[]])[]=[
  ['背景特效',['dither-background','heatwave-background','luminous-flow-field','meteors-background','flickering-grid-lab','interactive-grid-lab','vortex-lab','sparkles-lab']],
  ['滚动动画',['scroll-velocity-marquee','parallax-gallery-lab','scroll-velocity-lab','pinned-horizontal-scroll-lab','sticky-card-stack-lab','sticky-scrollytelling-lab','scroll-snap-lab']],
  ['材质效果',['directional-material-swatch','refractive-glass-panel','noise-overlay-lab']],
  ['布局组件',['editorial-composition-study','animated-breadcrumb','frame-design-lab']],
  ['文字与数字',['text-generate-effect','split-flap-display','decrypted-text','shine-text','split-text-reveal','circular-text','animated-counter']],
  ['按钮与反馈',['magnetic-button','hold-to-confirm-button','like-particle-button']],
  ['卡片与导航',['glare-hover','border-beam-card','dock-magnifier']]
];

const groupLabels=new Map(groups.flatMap(([label,ids])=>ids.map(id=>[id,label])));
export function motionGroupFor(asset:CatalogAsset){
  return isMotionDemo(asset)&&!asset.privateSnapshot?groupLabels.get(asset.id):undefined;
}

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
  'scroll-velocity-marquee':[['轻缓',{base:12,gain:80}],['快速',{base:40,gain:220}]],
  'text-generate-effect':[['速读',{gap:60}],['慢放',{gap:190}]],
  'parallax-gallery-lab':[['轻移',{shift:25}],['纵深',{shift:85}]],
  'scroll-velocity-lab':[['小字慢行',{base:20,gain:75,fontSize:24}],['大字加速',{base:85,gain:250,fontSize:40}]],
  'pinned-horizontal-scroll-lab':[['短行程',{scrollFactor:70}],['长行程',{scrollFactor:160}]],
  'sticky-card-stack-lab':[['紧凑',{scale:25,dim:15,lift:8}],['深叠',{scale:90,dim:40,lift:32}]],
  'sticky-scrollytelling-lab':[['紧凑',{offset:12,height:68}],['留白',{offset:60,height:102}]],
  'scroll-snap-lab':[['近距',{decay:12,proximity:60}],['远距',{decay:38,proximity:180}]],
  'directional-material-swatch':[['细砂瓷',{preset:'ceramic',rough:75,aniso:12,grain:22,rim:false}],['斜纹钛',{preset:'titanium',angle:45,grain:64,aniso:92,rim:true}]],
  'refractive-glass-panel':[['薄雾',{mode:'flat',frost:6,tint:18}],['厚玻璃',{mode:'refract',bend:26,edge:36,frost:1}]],
  'noise-overlay-lab':[['细砂',{grain:1,opacity:15}],['粗粒',{grain:4,opacity:45}]],
  'editorial-composition-study':[['夜刊',{mode:'editorial',palette:'night',margin:9,density:4}],['海报',{mode:'geometry',palette:'ember',margin:5,density:9}]],
  'animated-breadcrumb':[['窄栏',{width:320}],['宽栏',{width:800}]],
  'frame-design-lab':[['紧凑',{gap:6,padding:8}],['宽松',{gap:24,padding:26}]],
  'flickering-grid-lab':[['微光',{cell:8,gap:3,chance:4,opacity:45}],['霓虹',{cell:18,gap:6,chance:22,opacity:95}]],
  'interactive-grid-lab':[['点触',{cell:22,radius:15,decay:91}],['余晖',{cell:36,radius:40,decay:98}]],
  'vortex-lab':[['缓旋',{count:140,speed:60,drift:4,fade:12}],['湍流',{count:360,speed:210,drift:14,fade:32}]],
  'sparkles-lab':[['星尘',{density:170,speed:70,size:10}],['亮斑',{density:60,speed:180,size:24}]],
  'dither-background':[['细密微波',{cell:4,speed:60}],['粗粒涌动',{cell:12,speed:180}]],
  'heatwave-background':[['余温',{speed:40,heat:60}],['热浪',{speed:160,heat:180}]],
  'luminous-flow-field':[['琥珀流线',{palette:'ember',density:32,bend:85,phase:120}],['靛紫薄雾',{palette:'violet',density:12,bend:30,phase:285}]],
  'meteors-background':[['偶尔划过',{rate:2}],['密集星雨',{rate:10}]],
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
