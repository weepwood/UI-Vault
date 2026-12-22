import type {NumberFieldProps} from '../../src/typed/components/NumberField.js';
import {createNumberFieldModel} from '../../src/typed/components/number-field.js';

const valid: NumberFieldProps = {
 value:0.2,label:'Opacity',min:0,max:1,step:0.1,unit:'%',onCommit(value){value.toFixed(1);}
};
void valid;
// @ts-expect-error Controlled numeric values must not be strings.
const invalid: NumberFieldProps = {...valid,value:'0.2'};
void invalid;
const model=createNumberFieldModel(valid);
const next:number=model.stepBy(valid.value,1);
void next;
// @ts-expect-error The arithmetic contract requires numeric ticks.
model.stepBy(valid.value,'1');
