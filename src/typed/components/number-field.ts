// Exact fixed-decimal arithmetic for professional inspector fields.
// Keep this separate from the existing integer-only Demo parameter protocol.
export interface NumberFieldRange { min:number; max:number; step:number }
export interface NumberFieldModel {
 parse:(raw:string)=>number|null;
 stepBy:(value:number,ticks:number)=>number;
 format:(value:number)=>string;
}
const MAX_PRECISION=6;
const MAX_MAGNITUDE=1_000_000_000;
function precision(value:number):number{
 if(!Number.isFinite(value)||Math.abs(value)>MAX_MAGNITUDE)throw RangeError('Unsupported numeric range');
 const text=String(value);
 if(!/^-?\d+(?:\.\d+)?$/.test(text))throw RangeError('Unsupported decimal precision');
 return text.split('.')[1]?.length??0;
}
export function createNumberFieldModel({min,max,step}:NumberFieldRange):NumberFieldModel{
 const digits=Math.max(precision(min),precision(max),precision(step));
 if(digits>MAX_PRECISION||step<=0||min>max)throw RangeError('Invalid numeric range');
 const scale=10**digits;
 const low=Math.round(min*scale),high=Math.round(max*scale),increment=Math.round(step*scale);
 if(!Number.isSafeInteger(high-low)||increment<=0||(high-low)%increment!==0)throw RangeError('Unaligned numeric range');
 function parse(raw:string):number|null{
  const text=raw.trim();
  if(text.length>64||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))return null;
  const fraction=(text.split('.')[1]??'').replace(/0+$/,'');
  if(fraction.length>digits)return null;
  const value=Number(text),scaled=Math.round(value*scale);
  if(!Number.isSafeInteger(scaled)||scaled<low||scaled>high||(scaled-low)%increment!==0)return null;
  return scaled===0?0:scaled/scale;
 }
 function assertValue(value:number):number{
  const scaled=parse(String(value));
  if(scaled===null)throw RangeError('Value outside numeric field range');
  return Math.round(scaled*scale);
 }
 return {
  parse,
  stepBy(value,ticks){
   const current=assertValue(value);
   if(!Number.isSafeInteger(ticks))throw RangeError('Invalid step count');
   // Clamp the integer tick count before multiplying; avoid overflowing the safe integer range.
   const bounded=Math.min((high-current)/increment,Math.max((low-current)/increment,ticks));
   return (current+bounded*increment)/scale;
  },
  format(value){return String(assertValue(value)/scale);}
 };
}
