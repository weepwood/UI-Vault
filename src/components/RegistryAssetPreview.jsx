// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useReducer, useState } from 'react';
import { HexColorInput } from './MaterialColorInput.jsx';
import { GradientStopEditor } from './GradientStopEditor.jsx';
import { ShadowActions } from './ShadowLayerEditor.jsx';
import { ContinuousDisclosure } from './ContinuousDisclosure.jsx';
import { SpringDisclosure } from './SpringDisclosure.jsx';
import { AnimatedTabs } from './AnimatedTabs.jsx';
import { SortableList } from './SortableList.jsx';
import { MATERIAL_FIELDS, MATERIAL_DEFAULTS, materialStyle } from './material-contract.js';
import { createMaterialHistory, reduceMaterialHistory } from './material-history.js';
const materialIds = ['foundation-react-hex-color', 'foundation-react-gradient-editor', 'foundation-react-shadow-editor'];
const motionId = 'foundation-react-continuous-disclosure', springId = 'foundation-react-spring-disclosure', tabsId = 'foundation-react-animated-tabs', sortId = 'foundation-react-sortable-list';
export function supportsRegistryPreview(id) { return materialIds.includes(id) || id === motionId || id === springId || id === tabsId || id === sortId; }
function MaterialPreview({ id }) {
    const [state, dispatch] = useReducer(reduceMaterialHistory, { ...MATERIAL_DEFAULTS, gradient: true, gradientMid: true, gradientMid2: true, shadowOpacity: 15, shadow2Opacity: 20 }, createMaterialHistory);
    const [disabled, setDisabled] = useState(false);
    const patch = (patch) => dispatch({ type: 'patch', patch }), begin = () => dispatch({ type: 'begin' }), end = () => dispatch({ type: 'end' });
    const props = { values: state.values, disabled, onPatch: patch, onEditStart: begin, onEditEnd: end, numberProps: (key) => {
            const field = MATERIAL_FIELDS.find(f => f.key === key);
            return { type: 'number', min: field?.min, max: field?.max, step: field?.step || 1, value: state.values[key], disabled, onChange: (e) => { if (e.target.value !== '' && Number.isFinite(e.target.valueAsNumber))
                    patch({ [key]: Math.round(Math.min(field?.max ?? 0, Math.max(field?.min ?? 0, e.target.valueAsNumber))) }); } };
        } };
    return <>
  <div className="registry-material-sample" role="img" style={materialStyle(state.values)} aria-label="实际材质预览"/>
  <div className="registry-preview-tools"><button type="button" disabled={!state.past.length || !!state.transaction} onClick={() => dispatch({ type: 'undo' })}>撤销</button><button type="button" disabled={!state.future.length || !!state.transaction} onClick={() => dispatch({ type: 'redo' })}>重做</button><label><input type="checkbox" checked={disabled} onChange={e => setDisabled(e.target.checked)}/>禁用编辑</label></div>
  {id === materialIds[0] ? <HexColorInput color={state.values.surface} disabled={disabled} label="表面 HEX" onCommit={surface => patch({ surface })}/> : id === materialIds[1] ? <GradientStopEditor {...props} onStart={begin} onMove={(key, value) => patch({ [key]: value })} onEnd={end}/> : <ShadowActions {...props}/>}
 </>;
}
function MotionPreview({ spring }) {
    const Panel = spring ? SpringDisclosure : ContinuousDisclosure;
    const [open, setOpen] = useState(true), [count, setCount] = useState(2);
    return <><Panel open={open} onOpenChange={setOpen} label="进度面板"><div className="registry-motion-content">{Array.from({ length: count }, (_, i) => <label key={i}><input type="checkbox"/>阶段 {i + 1}</label>)}</div></Panel><div className="registry-preview-tools"><button type="button" onClick={() => setCount(n => Math.min(5, n + 1))} disabled={count === 5}>增加内容</button><button type="button" onClick={() => setCount(n => Math.max(1, n - 1))} disabled={count === 1}>减少内容</button></div></>;
}
const tabExamples = [
    { value: 'overview', label: '概览', heading: '工作区概览', detail: '检查组件从设计到交付的进度。', facts: [['待复核', '2 个组件'], ['可复用', '3 个样例']] },
    { value: 'activity', label: '活动记录', heading: '最近更新、任务与变更', detail: '查看最近一次变更为什么发生。', facts: [['刚刚', '补齐禁用状态'], ['昨天', '加入键盘操作示例']] },
    { value: 'settings', label: '详细设置', heading: '工作区配置', detail: '这是设置内容的展示样例，不修改主站。', facts: [['默认视图', '组件预览'], ['访问权限', '仅示例']] },
    { value: 'locked', label: '禁用', disabled: true }
];
const tabItems = tabExamples.map(({ value, label, heading, detail, facts, disabled }) => ({ value, label, ...(disabled ? { disabled } : {}), content: disabled ? null :
        <div className="registry-tab-example">
  <strong>{heading}</strong><p>{detail}</p>
  <dl>{facts?.map(([key, result]) => <div key={key}><dt>{key}</dt><dd>{result}</dd></div>)}</dl>
 </div> }));
function TabsPreview() {
    const [value, setValue] = useState('overview'), [disabled, setDisabled] = useState(false), [duration, setDuration] = useState(240), [activationMode, setActivationMode] = useState('automatic');
    const reset = () => { setValue('overview'); setDisabled(false); setDuration(240); setActivationMode('automatic'); };
    return <>
  <div className="registry-preview-tools">
   <label>键盘选中 <select value={activationMode} onChange={e => setActivationMode(e.target.value)}><option value="automatic">随焦点</option><option value="manual">按键确认</option></select></label>
   <label>动效时长 <select value={duration} onChange={e => setDuration(Number(e.target.value))}><option value="0">即时</option><option value="240">240ms</option><option value="500">500ms</option></select></label>
   <label><input type="checkbox" checked={disabled} onChange={e => setDisabled(e.target.checked)}/>禁用交互</label>
   <button type="button" onClick={reset}>重置状态</button>
  </div>
  <p className="registry-tab-hint">{disabled ? '所有标签暂不可切换，当前内容仍然可读。' : activationMode === 'manual' ? '用左右键移动焦点，按 Enter 或空格再切换内容。' : '用左右键移动焦点并立即切换内容，方向键会跳过禁用标签。'}</p>
  <AnimatedTabs items={tabItems} label="工作区页签" value={value} onValueChange={setValue} disabled={disabled} duration={duration} activationMode={activationMode}/>
 </>;
}
const releaseSteps = [
    { id: 'draft', label: '起草方案', detail: '定稿结构、用途与复用范围' },
    { id: 'review', label: '审查设计', detail: '核对状态、层级与可访问性' },
    { id: 'test', label: '交互验收', detail: '验证鼠标、键盘与停止操作' },
    { id: 'ship', label: '交付资产', detail: '整理源码、说明与许可' }
];
const sortableItems = releaseSteps.map(({ id, label, detail }) => ({ id, label, content: <><strong className="registry-sortable-title">{label}</strong><small className="registry-sortable-detail">{detail}</small></> }));
// Mirrors the original `find(...).label` access: ids always come from `sortableItems`, so a miss is a programming error.
const sortableItem = (id) => { const item = sortableItems.find(entry => entry.id === id); if (!item)
    throw TypeError(`未知交付步骤: ${id}`); return item; };
function SortPreview() {
    const [ids, setIds] = useState(sortableItems.map(i => i.id)), [disabled, setDisabled] = useState(false), [empty, setEmpty] = useState(false);
    return <>
  <div className="registry-preview-tools"><label><input type="checkbox" checked={disabled} onChange={e => setDisabled(e.target.checked)}/>禁用交互</label>
   <label><input type="checkbox" checked={empty} onChange={e => setEmpty(e.target.checked)}/>空列表</label>
   <button type="button" onClick={() => { setIds(sortableItems.map(i => i.id)); setDisabled(false); setEmpty(false); }}>重置状态</button></div>
  <p className="registry-sortable-hint">拖动左侧手柄，或用右侧箭头逐项移动。键盘可在手柄上用空格拿起与放下，Escape 取消。</p>
  <SortableList items={empty ? [] : ids.map(key => sortableItem(key))} label="交付步骤" onReorder={setIds} disabled={disabled} showMoveButtons/>
  {empty ? <p className="registry-sortable-empty" role="status">没有交付步骤。取消「空列表」可恢复当前顺序。</p> : <p className="registry-sortable-hint"><strong>当前顺序：</strong>{ids.map(key => sortableItem(key).label).join(' → ')}</p>}
 </>;
}
export function RegistryAssetPreview({ id }) {
    const [theme, setTheme] = useState('light'), [width, setWidth] = useState('fluid');
    if (!supportsRegistryPreview(id))
        return null;
    return <section className="registry-asset-preview" data-preview-theme={theme} aria-label="Registry 实际组件预览">
  <div className="registry-preview-tools"><strong>实际组件预览</strong><label>预览主题 <select value={theme} onChange={e => setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label><label>预览宽度 <select value={width} onChange={e => setWidth(e.target.value)}><option value="fluid">自适应</option><option value="280">280px</option><option value="480">480px</option></select></label></div>
  <div className="registry-preview-stage" style={{ maxWidth: width === 'fluid' ? '100%' : width + 'px' }}>{id === motionId || id === springId ? <MotionPreview spring={id === springId}/> : id === tabsId ? <TabsPreview /> : id === sortId ? <SortPreview /> : <MaterialPreview key={id} id={id}/>}</div>
  <p>直接运行当前站点的组件源码，供设计与交互参考。</p>
 </section>;
}
