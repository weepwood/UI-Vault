// Generated from canonical TypeScript by npm run types:sync; do not edit.
var c=Object.defineProperty;var m=(e,t)=>c(e,"name",{value:t,configurable:!0});import{parameterSchemaFor as f,normalizeParameters as l,FOUNDATION_ID as p,normalizeStoredParameters as h,warmLayoutCssValues as d}from"./demo-parameters.js";export function importParameterSnapshot(e,t){const n=f(e);if(!n||typeof t!="string"||t.length>65536)throw Error("无效参数文件");const r=JSON.parse(t);if(r?.format==="ui-vault-demo-parameters"&&r.version===1&&r.assetId===e.id)return h(e,r.values);if(e.id===p&&r?.format==="ui-vault-token-snapshot"&&r.version===1&&r.tokens&&typeof r.tokens=="object"&&!Array.isArray(r.tokens)){const s={};for(const[a,i]of Object.entries(r.tokens)){const o=n.find(u=>u.css===a);if(!o||typeof i!="string")throw Error("未知 Token");if(o.type==="number"){if(!i.endsWith(o.unit??"")||!/^\d+$/.test(i.slice(0,-(o.unit??"").length)))throw Error("无效单位");s[o.key]=Number(i.slice(0,-(o.unit??"").length))}else s[o.key]=i}return l(n,s,{complete:!0})}throw Error("参数文件与当前 Demo 不匹配")}m(importParameterSnapshot,"importParameterSnapshot");export function exportLayoutCss(e,t){const n=f(e);if(e?.id!=="warm-workbench"||!n)throw Error("未登记的布局");const r=d(t);return`/* Warm Workbench 参数快照；与原 Demo 样式配合使用 */
:root {
`+Object.entries(r).map(([s,a])=>"  "+s+": "+a+";").join(`
`)+`
}
`}m(exportLayoutCss,"exportLayoutCss");
