// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import './dnd-kit-react19.js';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
export function reorderIds(ids, active, over) {
    const from = ids.indexOf(active), to = ids.indexOf(over);
    return from < 0 || to < 0 || from === to ? [...ids] : arrayMove([...ids], from, to);
}
function useReducedMotion() {
    const query = '(prefers-reduced-motion: reduce)';
    const subscribe = React.useCallback((notify) => { const m = matchMedia(query); m.addEventListener('change', notify); return () => m.removeEventListener('change', notify); }, []);
    return React.useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => true);
}
function Row({ item, disabled, reduced }) {
    const sortable = useSortable({ id: item.id, disabled, ...(reduced ? { transition: null, animateLayoutChanges: () => false } : {}) });
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = sortable;
    return <li ref={setNodeRef} data-sortable-id={item.id} data-dragging={isDragging} className="ui-sortable-row" style={{ transform: CSS.Translate.toString(transform), transition: reduced ? 'none' : transition }}>
  <button ref={setActivatorNodeRef} type="button" className="ui-sortable-handle" {...attributes} {...listeners} disabled={disabled} aria-label={'移动 ' + item.label}><span aria-hidden="true">⠿</span></button>
  <div className="ui-sortable-content">{item.content ?? item.label}</div>
 </li>;
}
/** Controlled single-column ordering. dnd-kit owns pointer and keyboard sensors, collision and announcements. */
export function SortableList({ items, onReorder, label, disabled = false }) {
    const reduced = useReducedMotion();
    const ids = items.map(item => item.id);
    if (new Set(ids).size !== ids.length || ids.some(id => !id))
        throw Error('SortableList requires unique non-empty IDs');
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
    const finish = ({ active, over }) => { if (!disabled && over && active.id !== over.id && typeof active.id === 'string' && typeof over.id === 'string' && ids.includes(active.id) && ids.includes(over.id))
        onReorder(reorderIds(ids, active.id, over.id)); };
    return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={finish} accessibility={{ screenReaderInstructions: { draggable: '按空格开始移动，方向键调整顺序，再按空格确认，Escape 取消。' } }}>
  <SortableContext items={ids} strategy={verticalListSortingStrategy}><ul className="ui-sortable-list" aria-label={label}>{items.map(item => <Row key={item.id} item={item} disabled={disabled} reduced={reduced}/>)}</ul></SortableContext>
 </DndContext>;
}
