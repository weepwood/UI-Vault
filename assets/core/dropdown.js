// Generated from canonical TypeScript by npm run types:sync; do not edit.
const opened=new Set;export function trackDropdown(dropdown){opened.add(dropdown);return()=>{opened.delete(dropdown)}}export function closeDropdowns(){for(const dropdown of[...opened])dropdown.close()}
