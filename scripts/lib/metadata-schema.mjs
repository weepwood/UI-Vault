// The checked-in draft 2020-12 schemas are the structural authority.
// Semantic/path/authorization rules remain in the existing validators.
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {readFileSync} from 'node:fs';
const load=name=>JSON.parse(readFileSync(new URL('../../catalog/'+name+'.schema.json',import.meta.url),'utf8'));
export const assetSchema=load('asset');
export const projectSchema=load('project');
// Conditional required/not branches refer to properties defined on the parent.
// strictRequired is an Ajv schema authoring lint, not an instance validation rule.
const ajv=new Ajv2020({allErrors:true,strict:true,strictRequired:false});
addFormats(ajv);
const checks={asset:ajv.compile(assetSchema),project:ajv.compile(projectSchema)};
const pointerPart=value=>value.replaceAll('~','~0').replaceAll('/','~1');
const kindLabel={asset:'资产',project:'项目'};
const typeLabel={string:'字符串',number:'数字',integer:'整数',boolean:'布尔值',array:'数组',object:'对象'};
export function checkMetadataShape(kind,value,label){
 const check=checks[kind];
 if(check(value))return [];
 return check.errors.filter(error=>error.keyword!=='if').map(({instancePath,keyword,params,message})=>{
   const property=keyword==='required'?params.missingProperty:params.additionalProperty;
   const path=instancePath+(property?'/'+pointerPart(property):'');
   let detail=message;
   if(keyword==='required')detail='缺少必填字段';
   else if(keyword==='additionalProperties')detail='未知'+kindLabel[kind]+'字段 '+property;
   else if(keyword==='type')detail='应为'+(typeLabel[params.type]||params.type);
   else if(keyword==='enum')detail=(path==='/curationStage'?'未知的手工精调状态；':'')+'可选值：'+params.allowedValues.join('、');
   else if(keyword==='uniqueItems')detail='数组元素重复（下标 '+params.i+'、'+params.j+'）';
   return label+': Schema '+(path||'/')+' '+keyword+' '+detail;
 });
}
