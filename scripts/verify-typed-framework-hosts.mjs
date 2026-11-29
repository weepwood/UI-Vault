// Validate the delivered .d.ts in actual installed React/Vue profiles, not only in the source tree.
import {execFileSync} from 'node:child_process';
import {writeFile,readFile,mkdir,realpath} from 'node:fs/promises';
import {join,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=await realpath('.'),data=await realpath(process.env.UI_VAULT_DATA),name=process.env.UI_VAULT_TYPES_TRIAL;
if(root===data||root.startsWith(data+sep)||data.startsWith(root+sep)||!/^[a-z0-9][a-z0-9-]{0,79}$/.test(name||''))throw Error('独立新试验目录必填');
try{execFileSync('git',['-C',data,'rev-parse','--is-inside-work-tree'],{stdio:'ignore'});throw Error('私有目录位于 Git 中');}catch(e){if(e.status!==128)throw e;}
const target=join(data,'reuse-trial',name);await mkdir(target,{mode:0o700});
const digest=b=>createHash('sha256').update(b).digest('hex');
const lock=await readFile('tests/registry-runtime/package-lock.json');
for(const file of ['package.json','package-lock.json'])await writeFile(join(target,file),await readFile(join('tests/registry-runtime',file)),{flag:'wx'});
const run=(file,args,cwd=target)=>execFileSync(file,args,{cwd,stdio:'inherit'});
run('npm',['ci','--offline','--ignore-scripts','--no-audit','--no-fund']);
if(digest(await readFile(join(target,'package-lock.json')))!==digest(lock))throw Error('原宿主锁变化');
run('npm',['install','--save-dev','--save-exact','--offline','--ignore-scripts','--no-audit','--no-fund','@types/react@19.2.7','@types/react-dom@19.2.3']);
run(process.execPath,['scripts/verify-registry-frameworks.mjs',target],root);
const fixture=`import React from 'react';
import {h} from 'vue';
import {UiButton} from './react/ui-foundation/adapters/react/UiButton.jsx';
import {UiInput} from './react/ui-foundation/adapters/react/UiInput.jsx';
import {UiSwitch} from './react/ui-foundation/adapters/react/UiSwitch.jsx';
import {UiSelect as RSelect,UiDialog as RDialog} from './react/ui-foundation/adapters/react/UiPrimitives.jsx';
import {UiSelect as VSelect,UiDialog as VDialog} from './vue/ui-foundation/adapters/vue/src/components/UiPrimitives.js';
const items=[{value:'a',label:'甲'}];
const a=React.createElement(RSelect,{items,label:'选择',value:'a',onValueChange:v=>v.toUpperCase()});
const b=h(VSelect,{items,label:'选择',modelValue:'a','onUpdate:modelValue':(v:string)=>v.toUpperCase()});
const c=React.createElement(RDialog,{trigger:'打开',title:'标题',description:'说明',open:true,onOpenChange:v=>!v});
const d=h(VDialog,{trigger:'打开',title:'标题',description:'说明',open:true,'onUpdate:open':(v:boolean)=>!v});
const e=React.createElement(UiInput,{value:'abc',onChange:e=>e.target.value.toUpperCase()});
const f=React.createElement(UiSwitch,{checked:true,onChange:e=>!e.target.checked});
const g=React.createElement(UiButton,{variant:'outline',loading:true});
// @ts-expect-error numeric selection rejected
React.createElement(RSelect,{items,label:'选择',value:4});
// @ts-expect-error numeric Vue selection rejected
const bad:InstanceType<typeof VSelect>['$props']={items,label:'选择',modelValue:4};
// @ts-expect-error unsupported button variant
React.createElement(UiButton,{variant:'giant'});
void [a,b,c,d,e,f,g,bad];
`;
await writeFile(join(target,'typed-consumer.ts'),fixture,{flag:'wx'});
run(process.execPath,[join(root,'node_modules/typescript/bin/tsc'),'--noEmit','--strict','--skipLibCheck','false','--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--jsx','react-jsx','--types','react,react-dom','typed-consumer.ts']);
const result={status:'passed',originalLockSha256:digest(lock),fixtureLockSha256:digest(await readFile(join(target,'package-lock.json'))),scope:'React/Vue actual installed declarations; runtime adapters unchanged'};
await writeFile(join(target,'typed-result.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
