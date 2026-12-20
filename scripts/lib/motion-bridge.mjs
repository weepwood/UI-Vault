import {MOTION_SLOT} from '../../assets/core/motion-playground.js';
// 保留单 HTML 可复制性。只提取现有的纯校验、协议与当前资产字段，不打包其他 Demo。
import {
  MOTION_DEMOS,PARAMETER_CHANNEL,PARAMETER_VERSION,validParameter,normalizeParameters,
  parameterMessage,validParameterMessage,installParameterBridge
} from '../../assets/core/demo-parameters.js';

export function motionBridgeSource(id){
  if(!Object.hasOwn(MOTION_DEMOS,id))throw new TypeError('未登记动效');
  const helpers=[validParameter,normalizeParameters,parameterMessage,validParameterMessage,installParameterBridge];
  return [
    '/* UI Vault 单文件参数协议 */',
    'const PARAMETER_CHANNEL='+JSON.stringify(PARAMETER_CHANNEL)+',PARAMETER_VERSION='+PARAMETER_VERSION+';',
    'const fields='+JSON.stringify(MOTION_DEMOS[id].fields)+';',
    ...helpers.map(fn=>fn.toString().replace(/assetId\s*=\s*FOUNDATION_ID/g,'assetId')),
    'const defaults=Object.fromEntries(fields.map(field=>[field.key,field.default]));',
    MOTION_SLOT,
    'let settings={...defaults};',
    'function connectMotion(update,read=()=>settings){',
    '  function apply(next){settings=next;update(next);}',
    '  if(initialParameters)apply(normalizeParameters(fields,initialParameters,{complete:true}));',
    '  installParameterBridge('+JSON.stringify(id)+',fields,{read,apply,reset:()=>apply({...defaults})});',
    '}',
    '/* 参数协议结束 */'
  ].join('\n');
}
