// Generated from canonical TypeScript by npm run types:sync; do not edit.
var p=Object.defineProperty;var o=(a,n)=>p(a,"name",{value:n,configurable:!0});import{normalizeDesignTokens as d,contrastRatio as c}from"./design-plan.js";export function designPlanStyle(a,n){const e=d(a);if(!["light","dark"].includes(n))throw Error("主题无效");return{"--plan-surface":e.surface,"--plan-text":e.text,"--plan-border":e.border,"--plan-font":e.fontSize+"px","--plan-space":e.spacing+"px","--plan-radius":e.radius+"px","--plan-duration":e.duration+"ms","--plan-error":n==="dark"?"#ffaaa0":"#a43d34","color-scheme":n}}o(designPlanStyle,"designPlanStyle");export const DESIGN_PLAN_RULES=`.wb-reuse-theme.wb-design-plan[data-theme] {
  --surface:var(--plan-surface); --canvas:var(--plan-surface);
  --ink:var(--plan-text); --text:var(--plan-text); --muted:var(--plan-text); --subtle:var(--plan-text);
  --line:var(--plan-border); --line-soft:var(--plan-border);
  --accent:var(--plan-text); --accent-line:var(--plan-text); --accent-line-strong:var(--plan-text);
  --accent-soft:var(--plan-surface); --focus:var(--plan-text);
  --hover:var(--plan-surface); --hover-strong:var(--plan-surface); --parameter-error:var(--plan-error);
  --motion-fast:var(--plan-duration); --motion-base:var(--plan-duration); --motion-slow:var(--plan-duration);
  --workbench-control-radius:var(--plan-radius);
  display:grid; gap:var(--plan-space); padding:var(--plan-space); min-width:0;
  border:1px solid var(--line); border-radius:var(--plan-radius);
  color:var(--ink); background:var(--surface); font:var(--plan-font)/1.5 system-ui,sans-serif;
  box-sizing:border-box;
}
.wb-reuse-theme.wb-design-plan .search-field,
.wb-reuse-theme.wb-design-plan .select-trigger {
  border-radius:var(--plan-radius); min-height:max(38px,calc(var(--plan-font) + 16px));
  height:auto; box-sizing:border-box; padding:6px 10px;
}
.wb-reuse-theme.wb-design-plan .search-field .search-icon {
  display:flex; align-items:center; justify-content:center; color:var(--ink);
}
.wb-reuse-theme.wb-design-plan .search-field input {
  font:inherit; color:var(--ink); border:0; border-radius:0; padding:0;
  background:transparent; min-width:0; outline:none; box-shadow:none;
}
.wb-reuse-theme.wb-design-plan :is(.select-trigger,.select-option) {font:inherit}
.wb-reuse-theme.wb-design-plan .select-popover {border-radius:var(--plan-radius)}
.wb-reuse-theme.wb-design-plan .select-option {border-radius:min(8px,var(--plan-radius))}
.wb-reuse-theme.wb-design-plan .select-option[aria-selected=true] {outline:1px solid var(--plan-border);outline-offset:-1px}
.wb-reuse-theme.wb-design-plan .search-field:focus-within,
.wb-reuse-theme.wb-design-plan :is(button,.select-option):focus-visible {outline:2px solid var(--focus);outline-offset:2px}
.wb-reuse-theme.wb-design-plan .search-clear {padding:0;min-width:24px;min-height:24px}
.wb-reuse-theme.wb-design-plan .ui-icon {width:16px;height:16px;flex:none}
.wb-reuse-theme.wb-design-plan [hidden] {display:none!important}
.wb-reuse-theme.wb-design-plan .plan-result {overflow-wrap:anywhere}
@media(prefers-reduced-motion:reduce){
 .wb-reuse-theme.wb-design-plan :is(.search-field,.search-clear,.select-trigger,.select-chevron,.select-option){transition:none}
 .wb-reuse-theme.wb-design-plan .select-popover{animation:none}
}
.wb-reuse-theme.wb-design-plan[data-motion=reduced] :is(.search-field,.search-clear,.select-trigger,.select-chevron,.select-option){transition:none}
.wb-reuse-theme.wb-design-plan[data-motion=reduced] .select-popover{animation:none}
`;export function designPlanCSS(a,n){const e=Object.entries(designPlanStyle(a,n)).map(([r,t])=>"  "+r+":"+t+";").join(`
`);return`/* UI-Vault: opt-in Workbench adapter. Load after shared controls CSS. Material intent is not rendered. */
.wb-reuse-theme.wb-design-plan[data-theme="`+n+`"] {
`+e+`
}
`+DESIGN_PLAN_RULES}o(designPlanCSS,"designPlanCSS");export function foundationPlanStates(a,n){const e=d(a);if(!["light","dark"].includes(n))throw Error("主题无效");const r=c("#000000",e.surface)>=c("#ffffff",e.surface)?"#000000":"#ffffff",t=o(u=>c(u,e.surface)>=4.5?u:r,"pick"),i=n==="light"?{accent:"#4355cb",success:"#0c766d",danger:"#b42337"}:{accent:"#a6b0ff",success:"#72d9c3",danger:"#ff9aa7"},s=t(i.accent),l=c("#000000",s)>=c("#ffffff",s)?"#000000":"#ffffff";return{accent:s,on:l,success:t(i.success),danger:t(i.danger),focus:s,borderContrast:c(e.border,e.surface)}}o(foundationPlanStates,"foundationPlanStates");export function foundationPlanCSS(a,n){const e=d(a),r=foundationPlanStates(e,n),t={"--ui-surface":e.surface,"--ui-canvas":e.surface,"--ui-text":e.text,"--ui-muted":e.text,"--ui-subtle":e.text,"--ui-border":e.border,"--ui-border-strong":e.border,"--ui-type-base":e.fontSize+"px","--ui-type-sm":e.fontSize+"px","--ui-radius-md":e.radius+"px","--ui-radius-lg":e.radius+"px","--ui-space-3":e.spacing+"px","--ui-motion-fast":e.duration+"ms","--ui-motion-normal":e.duration+"ms","--ui-accent":r.accent,"--ui-accent-on":r.on,"--ui-accent-hover":r.accent,"--ui-accent-soft":e.surface,"--ui-success":r.success,"--ui-danger":r.danger,"--ui-hover":e.surface},i='.ui-design-plan[data-theme="'+n+'"]',s='.ui-design-plan-portal[data-theme="'+n+'"]';return i+", "+s+` {
`+Object.entries(t).map(([l,u])=>"  "+l+": "+u+";").join(`
`)+`
  color:var(--ui-text);font:var(--ui-type-base)/1.5 var(--ui-font-sans);color-scheme:`+n+`;
}
`+i+` {background:var(--ui-surface);display:grid;gap:var(--ui-space-3);padding:var(--ui-space-3);min-width:0;}
.ui-design-plan .ui-input {font-size:var(--ui-type-base);min-width:0}
:is(.ui-design-plan,.ui-design-plan-portal) :is(.ui-button,.ui-input,.ui-primitive-trigger,.ui-switch):focus-visible {outline:2px solid var(--ui-accent);outline-offset:2px}
:is(.ui-design-plan,.ui-design-plan-portal) .ui-primitive-option[data-highlighted] {outline:2px solid var(--ui-accent);outline-offset:-2px}
`}o(foundationPlanCSS,"foundationPlanCSS");
