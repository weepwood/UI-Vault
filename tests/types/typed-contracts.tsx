import React from 'react';
import type {AnimatedTabsProps} from '../../src/typed/components/AnimatedTabs.jsx';
import type {SortableListProps} from '../../src/typed/components/SortableList.jsx';
import {h} from 'vue';
import {GradientStopEditor} from '../../src/typed/components/GradientStopEditor.jsx';
import {MATERIAL_DEFAULTS,normalizeMaterial} from '../../src/typed/components/material-contract.js';
import {createMaterialHistory,reduceMaterialHistory} from '../../src/typed/components/material-history.js';
import {UiSelect as ReactSelect,UiDialog as ReactDialog} from '../../src/typed/adapters/react/UiPrimitives.js';
import {UiSelect as VueSelect,UiDialog as VueDialog} from '../../src/typed/adapters/vue/src/components/UiPrimitives.js';
import type {Option} from '../../src/typed/adapters/shared/primitive-contract.js';
import type {RegistryLock,UpdatePlan} from '../../scripts/typed/registry-contract.mjs';
const options:Option[]=[{value:'a',label:'甲'}];
const select=React.createElement(ReactSelect,{items:options,label:'选择',value:'a',onValueChange:v=>v.toUpperCase()});
const vueSelect=h(VueSelect,{items:options,label:'选择',modelValue:'a','onUpdate:modelValue':(v:string)=>v.toUpperCase()});
const dialog=React.createElement(ReactDialog,{trigger:'打开',title:'标题',description:'描述',open:true,onOpenChange:v=>!v});
const vueDialog=h(VueDialog,{trigger:'打开',title:'标题',description:'描述',open:true,'onUpdate:open':(v:boolean)=>!v});
const valid=normalizeMaterial(MATERIAL_DEFAULTS);
const history=createMaterialHistory(valid);
reduceMaterialHistory(history,{type:'patch',patch:{gradientAngle:90}});
// @ts-expect-error numeric field is not boolean
reduceMaterialHistory(history,{type:'patch',patch:{gradientAngle:true}});
// @ts-expect-error impossible action
reduceMaterialHistory(history,{type:'destroy'});
// @ts-expect-error mismatched React value
React.createElement(ReactSelect,{items:options,label:'选择',value:12});
// @ts-expect-error required label
const missing:React.ComponentProps<typeof ReactSelect>={items:options};
// @ts-expect-error wrong Vue contract
const badVue:InstanceType<typeof VueSelect>['$props']={items:options,label:'选择',modelValue:12};
// @ts-expect-error unknown numeric key
const badNumber:Parameters<React.ComponentProps<typeof GradientStopEditor>['numberProps']>[0]='surface';
// @ts-expect-error protocol version is fixed
const badLock:RegistryLock['version']=2;
// @ts-expect-error preflight never writes
const badPlan:UpdatePlan['writePerformed']=true;
// @ts-expect-error optional property is omitted or boolean, not explicitly undefined
const invalidDisabled:Pick<React.ComponentProps<typeof GradientStopEditor>,'disabled'>={disabled:undefined};
void [invalidDisabled,select,vueSelect,dialog,vueDialog,missing,badVue,badNumber,badLock,badPlan];

// @ts-expect-error sortable IDs must be strings
const badSortable:SortableListProps['items']=[{id:4,label:'x'}];
// @ts-expect-error tab values must be strings
const badTab:AnimatedTabsProps['value']=1;
void [badSortable,badTab];
