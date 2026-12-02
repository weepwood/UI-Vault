import React from 'react';
import './dnd-kit-react19.js';
import {DndContext,KeyboardSensor,PointerSensor,closestCenter,useSensor,useSensors} from '@dnd-kit/core';
import type {Announcements,DragEndEvent} from '@dnd-kit/core';
import {SortableContext,arrayMove,sortableKeyboardCoordinates,useSortable,verticalListSortingStrategy} from '@dnd-kit/sortable';
import {CSS} from '@dnd-kit/utilities';

export interface SortableItem {id:string;label:string;content?:React.ReactNode}
export interface SortableListProps {
 items:readonly SortableItem[];
 onReorder:(ids:string[])=>void;
 label:string;
 disabled?:boolean;
 /** Also offer click/tap controls that do not require dragging. */
 showMoveButtons?:boolean;
}
export function reorderIds(ids:readonly string[],active:string,over:string):string[]{
 const from=ids.indexOf(active),to=ids.indexOf(over);
 return from<0||to<0||from===to?[...ids]:arrayMove([...ids],from,to);
}
function useReducedMotion(){
 const query='(prefers-reduced-motion: reduce)';
 const subscribe=React.useCallback((notify:()=>void)=>{const m=matchMedia(query);m.addEventListener('change',notify);return()=>m.removeEventListener('change',notify);},[]);
 return React.useSyncExternalStore(subscribe,()=>matchMedia(query).matches,()=>true);
}
type Direction=-1|1;
function MoveButton({direction,label,disabled,atEdge,onMove}:{
 direction:Direction;label:string;disabled:boolean;atEdge:boolean;onMove:(direction:Direction)=>void
}){
 const name=(direction===-1?'上移 ':'下移 ')+label;
 return <button type="button" className="ui-sortable-step" disabled={disabled} aria-disabled={atEdge||undefined} aria-label={name} title={name}
  onClick={()=>{if(!disabled&&!atEdge)onMove(direction);}}>
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
   <path d={direction===-1?'M5 15.5 12 9l7 6.5':'M5 8.5 12 15l7-6.5'}/>
  </svg>
 </button>;
}
function Row({item,index,total,disabled,reduced,showMoveButtons,onMove}:{
 item:SortableItem;index:number;total:number;disabled:boolean;reduced:boolean;showMoveButtons:boolean;onMove:(id:string,direction:Direction)=>void
}){
 const sortable=useSortable({id:item.id,disabled,...(reduced?{transition:null,animateLayoutChanges:()=>false}:{})});
 const {attributes,listeners,setNodeRef,setActivatorNodeRef,transform,transition,isDragging}=sortable;
 return <li ref={setNodeRef} data-sortable-id={item.id} data-dragging={isDragging} className="ui-sortable-row" style={{transform:CSS.Translate.toString(transform),transition:reduced?'none':transition}}>
  <button ref={setActivatorNodeRef} type="button" className="ui-sortable-handle" {...attributes} {...listeners} disabled={disabled} aria-label={'移动 '+item.label}><span aria-hidden="true">⠿</span></button>
  <div className="ui-sortable-content">{item.content??item.label}</div>
  {showMoveButtons&&<div className="ui-sortable-steps">
   <MoveButton direction={-1} label={item.label} disabled={disabled} atEdge={index===0} onMove={direction=>onMove(item.id,direction)}/>
   <MoveButton direction={1} label={item.label} disabled={disabled} atEdge={index===total-1} onMove={direction=>onMove(item.id,direction)}/>
  </div>}
 </li>;
}
/** Controlled single-column ordering. dnd-kit owns drag sensors and collisions. */
export function SortableList({items,onReorder,label,disabled=false,showMoveButtons=false}:SortableListProps){
 const reduced=useReducedMotion();
 const [directMove,setDirectMove]=React.useState<{id:string;to:number}|null>(null);
 const ids=items.map(item=>item.id);
 if(new Set(ids).size!==ids.length||ids.some(id=>!id))throw Error('SortableList requires unique non-empty IDs');
 const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:5}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
 const itemLabel=(id:string|number)=>items.find(item=>item.id===id)?.label??String(id);
 const position=(id:string|number)=>ids.findIndex(key=>key===id)+1;
 const announcements:Announcements={
  onDragStart:({active})=>`已拿起「${itemLabel(active.id)}」，第 ${position(active.id)} 项，共 ${ids.length} 项。`,
  onDragOver:({active,over})=>over?`「${itemLabel(active.id)}」移到第 ${position(over.id)} 项。`:'未找到放置位置。',
  onDragEnd:({active,over})=>over&&active.id!==over.id?`「${itemLabel(active.id)}」的放置位置：第 ${position(over.id)} 项。`:'顺序未改变。',
  onDragCancel:({active})=>`已取消移动「${itemLabel(active.id)}」，顺序未改变。`
 };
 const finish=({active,over}:DragEndEvent)=>{
  if(!disabled&&over&&active.id!==over.id&&typeof active.id==='string'&&typeof over.id==='string'&&ids.includes(active.id)&&ids.includes(over.id))onReorder(reorderIds(ids,active.id,over.id));
 };
 const move=(id:string,direction:Direction)=>{
  const from=ids.indexOf(id),to=from+direction,target=ids[to];
  if(disabled||from<0||target===undefined)return;
  setDirectMove({id,to});
  onReorder(reorderIds(ids,id,target));
 };
 const confirmed=directMove&&items[directMove.to]?.id===directMove.id;
 return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={()=>setDirectMove(null)} onDragEnd={finish} accessibility={{announcements,screenReaderInstructions:{draggable:'按空格开始移动，用上下方向键调整顺序，再按空格确认，Escape 取消。'}}}>
  <SortableContext items={ids} strategy={verticalListSortingStrategy}>
   <ul className="ui-sortable-list" aria-label={label}>{items.map((item,index)=><Row key={item.id} item={item} index={index} total={items.length} disabled={disabled} reduced={reduced} showMoveButtons={showMoveButtons} onMove={move}/>)}</ul>
  </SortableContext>
  {showMoveButtons&&<span className="ui-sortable-status" role="status">{confirmed?`已将「${itemLabel(directMove.id)}」移到第 ${directMove.to+1} 项。`:''}</span>}
 </DndContext>;
}
