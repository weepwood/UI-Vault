// Material-only host contract derived from the existing workbench schema.
// Keep the original parameter validator and CSS generation as the single source.
import {WARM_LAYOUT_FIELDS,normalizeParameters,warmLayoutCssValues} from '../../assets/core/demo-parameters.js';
export const MATERIAL_FIELDS=Object.freeze(WARM_LAYOUT_FIELDS.filter(f=>f.key==='surface'||f.group==='表面渐变'||f.group==='阴影'));
export const MATERIAL_DEFAULTS=Object.freeze(Object.fromEntries(MATERIAL_FIELDS.map(f=>[f.key,f.default])));
const warmDefaults=Object.freeze(Object.fromEntries(WARM_LAYOUT_FIELDS.map(f=>[f.key,f.default])));
export function normalizeMaterial(values,{complete=true}={}){
 return normalizeParameters(MATERIAL_FIELDS,values,{complete});
}
export function materialStyle(values){
 const normalized=normalizeMaterial(values);
 const css=warmLayoutCssValues({...warmDefaults,...normalized});
 return {backgroundColor:normalized.surface,backgroundImage:css['--warm-card-gradient'],boxShadow:css['--warm-card-shadow']};
}
