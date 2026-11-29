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
export function checkMetadataShape(kind,value,label){
 const check=checks[kind];
 if(check(value))return [];
 return check.errors.map(error=>label+': Schema '+(error.instancePath||'/')+' '+error.keyword+' '+JSON.stringify(error.params));
}
