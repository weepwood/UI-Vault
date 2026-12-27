/* global window, document, location, assetId, connectMotion */
import ts from 'typescript';
import {MOTION_SLOT} from '../../assets/core/motion-playground.js';
// 保留单 HTML 可复制性。只提取现有的纯校验、协议与当前资产字段，不打包其他 Demo。
import {
  FOUNDATION_ID,MOTION_DEMOS,PARAMETER_CHANNEL,PARAMETER_VERSION,parameterSchemaFor,validParameter,normalizeParameters,
  parameterMessage,validParameterMessage,installParameterBridge
} from '../../assets/core/demo-parameters.js';

// 从同一份 tsc 产物原样截取声明，保留字段冻结、枚举选项、默认参数和函数体。
// Foundation 使用页面自己的消息监听和 Token 导出，其余三页使用公共桥接。
const pageDeclarations={
  [FOUNDATION_ID]:['FOUNDATION_FIELDS','tokenExport'],
  'aurora-field':['enumField','BACKDROP_FIELDS','installParameterBridge'],
  'liquid-orb':['ORB_FIELDS','installParameterBridge'],
  'warm-workbench':['WARM_LAYOUT_FIELDS','warmLayoutCssValues','installParameterBridge']
};
export function parameterCoreSource({id,destination,mode},core){
  if(!parameterSchemaFor({id,source:'local',preview:destination})||!Object.hasOwn(pageDeclarations,id)){
    throw Error('未登记的参数核心入口：'+destination);
  }
  let body=core;
  if(mode==='scoped'){
    const names=new Set(['PARAMETER_CHANNEL','PARAMETER_VERSION','FOUNDATION_ID',
      'validParameter','normalizeParameters','parameterMessage','validParameterMessage',...pageDeclarations[id]]);
    const file=ts.createSourceFile('demo-parameters.js',core,ts.ScriptTarget.Latest,false,ts.ScriptKind.JS);
    const declarations=[];
    for(const statement of file.statements){
      const name=ts.isFunctionDeclaration(statement)?statement.name:
        ts.isVariableStatement(statement)&&statement.declarationList.declarations.length===1?
          statement.declarationList.declarations[0].name:null;
      if(name&&ts.isIdentifier(name)&&names.delete(name.text))declarations.push(statement.getText(file));
    }
    if(names.size)throw Error(id+' 参数核心缺少声明：'+[...names].join(', '));
    body=declarations.join('\n');
  }else if(mode!=='full')throw Error('未知参数核心生成模式：'+mode);
  return '/* UI Vault 参数核心开始 */\n'+body+'\n/* UI Vault 参数核心结束 */';
}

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

// 独立示例保留自身渲染与事件逻辑。原生控件只通知主站重新读取，不能主动写入主站状态。
export function nativeBridgeSource(id){
  if(!MOTION_DEMOS[id]?.nativeControls)throw Error('未登记原生控件');
  return [
    motionBridgeSource(id),
    'const assetId='+JSON.stringify(id)+';',
    bindControls.toString(),bindRanges.toString()
  ].join('\n');
}

function bindControls({read,apply,inputs=[],buttons=[]}){
  let lastRequest=null;
  if(window.parent!==window){
    window.addEventListener('message',event=>{
      if(event.source===window.parent&&event.origin===location.origin&&
        validParameterMessage(event.data,['read','apply','reset'],assetId)){
        lastRequest={id:event.data.requestId,origin:event.origin};
      }
    });
    const changed=()=>{
      if(lastRequest)window.parent.postMessage(parameterMessage('changed',lastRequest.id,undefined,assetId),lastRequest.origin);
    };
    for(const id of inputs)document.getElementById(id).addEventListener('change',changed);
    for(const id of buttons)document.getElementById(id).addEventListener('click',changed);
  }
  connectMotion(apply,read);
}

// 仅手工声明的原生滑块使用此适配。缩放在 DOM 边界完成，协议与快照始终使用整数。
function bindRanges(mapping,buttons=[]){
  const ranges=Object.entries(mapping).map(([key,[id,scale=1]])=>{
    const input=document.getElementById(id);
    if(input?.type!=='range')throw Error('缺少滑块 '+id);
    return {key,id,input,scale};
  });
  bindControls({
    inputs:ranges.map(item=>item.id),buttons,
    read:()=>Object.fromEntries(ranges.map(({key,input,scale})=>[key,Math.round(input.valueAsNumber*scale)])),
    apply(next){
      for(const {key,input,scale} of ranges){
        const value=next[key]/scale;
        if(input.valueAsNumber===value)continue;
        input.valueAsNumber=value;
        input.dispatchEvent(new Event('input'));
      }
    }
  });
}
