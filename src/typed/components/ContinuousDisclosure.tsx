import React from 'react';
// Source recipe: demos/effects/continuous-progress-panel/MOTION.md.
// Native Grid transition reverses without a measurement loop.
export interface ContinuousDisclosureProps {open:boolean;onOpenChange:(open:boolean)=>void;label:React.ReactNode;children:React.ReactNode;disabled?:boolean}
export function ContinuousDisclosure({open,onOpenChange,label,children,disabled=false}:ContinuousDisclosureProps){
 const id=React.useId(),trigger=React.useRef<HTMLButtonElement>(null),content=React.useRef<HTMLDivElement>(null);
 React.useLayoutEffect(()=>{
  if(!open&&content.current?.contains(document.activeElement))trigger.current?.focus();
 },[open]);
 return <section className="ui-continuous-disclosure" data-open={open}>
  <button ref={trigger} className="ui-disclosure-trigger" type="button" aria-expanded={open} aria-controls={id} disabled={disabled} onClick={()=>onOpenChange(!open)}>{label}<span className="ui-disclosure-chevron" aria-hidden="true">›</span></button>
  <div className="ui-disclosure-fold" id={id}><div className="ui-disclosure-clip"><div ref={content} inert={!open} aria-hidden={!open}>{children}</div></div></div>
 </section>;
}
