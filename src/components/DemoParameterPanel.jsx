// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { MotionExamples } from './MotionExamples.jsx';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { normalizeParameters, validParameter, tokenExport, exportDemoParameters, FOUNDATION_ID, warmLayoutCssValues } from '../../assets/core/demo-parameters.js';
import { downloadSourceText } from '../../assets/core/source-files.js';
import { importParameterSnapshot, exportLayoutCss } from '../../assets/core/parameter-snapshot.js';
import { MATERIAL_PRESETS, resetMaterialGroup, matchesMaterialPreset, exportMaterialSnapshot, importMaterialSnapshot, exportMaterialCss, exportMaterialTokens, readMaterialPresets, saveMaterialPresets, addMaterialPreset } from '../../assets/core/material-presets.js';
import { GradientStopEditor, ShadowActions, CurvePresets } from './MaterialActions.jsx';
import { BezierEditor } from './BezierEditor.jsx';
import { useDemoParameters } from './useDemoParameters.js';
import { readParameterPresets, saveParameterPresets, putParameterPreset, exportParameterPresets, importParameterPresets } from '../../assets/core/parameter-presets.js';
export function DemoParameterPanel({ asset, notify, liveEditing = false, onCopy }) {
    const { fields, motion, waitingForPreview, values, setValues, status, setStatus, busy, blocking, drafts, setDrafts, markEdited, readImport, autoApply, setAutoApply, request, scheduleLive, cancelQueued, confirmationRequired, setConfirmationRequired } = useDemoParameters(asset, liveEditing);
    const [filesOpen, setFilesOpen] = useState(false);
    const invalidFields = fields?.filter(field => Object.hasOwn(drafts, field.key) && (!drafts[field.key].trim() || !validParameter(field, field.type === 'text' ? drafts[field.key] : Number(drafts[field.key])))) || [];
    const invalid = invalidFields.length > 0;
    const [activeSection, setActiveSection] = useState('布局基础');
    const [history, setHistory] = useState([]), [future, setFuture] = useState([]);
    const materialGesture = useRef(null), sliderGesture = useRef(null), curveGesture = useRef(null), sectionRefs = useRef({}), toolbarRef = useRef(null);
    const [presets, setPresets] = useState(() => readParameterPresets(asset));
    const presetImport = useRef(null);
    useLayoutEffect(() => () => { presetImport.current = null; }, [asset.id, asset.preview]);
    const [presetName, setPresetName] = useState('');
    const [presetChoice, setPresetChoice] = useState('');
    const [materialPresets, setMaterialPresets] = useState(() => asset.id === 'warm-workbench' ? readMaterialPresets() : []);
    const [materialName, setMaterialName] = useState('');
    const [materialChoice, setMaterialChoice] = useState('');
    function storeMaterialPreset() {
        try {
            const items = addMaterialPreset(materialPresets, materialName, values);
            setMaterialPresets(items);
            setMaterialChoice(materialName.trim());
            setMaterialName('');
            setStatus(saveMaterialPresets(items) ? '材质预设已保存' : '材质预设仅保留当前会话');
        }
        catch {
            setStatus('材质预设名称重复、无效或已达 8 项上限');
        }
    }
    function removeMaterialPreset() {
        const items = materialPresets.filter(item => item.name !== materialChoice);
        setMaterialPresets(items);
        setMaterialChoice('');
        setStatus(saveMaterialPresets(items) ? '材质预设已删除' : '删除仅在当前会话生效');
    }
    function remember() { if (values) {
        setHistory(previous => [...previous.slice(-29), { values, confirmationRequired }]);
        setFuture([]);
    } }
    function replaceValues(next, source, group = null) {
        const gesture = materialGesture.current;
        if (!group || gesture?.key !== group)
            remember();
        else if (!gesture.recorded) {
            remember();
            gesture.recorded = true;
        }
        const needsConfirmation = source === 'file' || (source === 'edit' && confirmationRequired);
        markEdited();
        setValues(next);
        setConfirmationRequired(needsConfirmation);
        setDrafts({});
        setStatus('参数已编辑 · 尚未应用');
        if (source === 'file')
            cancelQueued();
        else
            scheduleLive(next, needsConfirmation);
    }
    function edit(field, value) {
        if (!values)
            return;
        if (!validParameter(field, value)) {
            markEdited();
            cancelQueued();
            return;
        }
        if (values[field.key] === value)
            return;
        const next = { ...values, [field.key]: value };
        markEdited();
        const gesture = sliderGesture.current;
        if (!gesture || gesture.key !== field.key)
            remember();
        else if (!gesture.recorded) {
            remember();
            gesture.recorded = true;
        }
        setValues(next);
        setStatus('参数已编辑 · 尚未应用');
        if (!invalidFields.some(item => item.key !== field.key))
            scheduleLive(next);
        else
            cancelQueued();
    }
    function editCurve(point, x, y) {
        if (blocking || !fields || !values || ![1, 2].includes(point))
            return;
        const xKey = 'curveX' + point, yKey = 'curveY' + point;
        if (!validParameter(fields.find(f => f.key === xKey), x) || !validParameter(fields.find(f => f.key === yKey), y))
            return;
        if (values[xKey] === x && values[yKey] === y)
            return;
        if (!curveGesture.current?.recorded) {
            remember();
            if (curveGesture.current)
                curveGesture.current.recorded = true;
        }
        const next = { ...values, [xKey]: x, [yKey]: y };
        markEdited();
        setValues(next);
        setDrafts(previous => { const updated = { ...previous }; delete updated[xKey]; delete updated[yKey]; return updated; });
        setStatus('参数已编辑 · 尚未应用');
        if (!invalidFields.some(f => f.key !== xKey && f.key !== yKey))
            scheduleLive(next);
        else
            cancelQueued();
    }
    function startMaterial(key) { materialGesture.current = { key, recorded: false }; }
    function endMaterial(key) { if (materialGesture.current?.key === key)
        materialGesture.current = null; }
    function applyMaterialPatch(patch) {
        if (blocking || invalid || !fields || !values)
            return;
        try {
            const next = normalizeParameters(fields, { ...values, ...patch }, { complete: true });
            if (Object.keys(patch).every(key => next[key] === values[key]))
                return;
            replaceValues(next, 'edit', Object.keys(patch).length === 1 ? Object.keys(patch)[0] : null);
        }
        catch {
            setStatus('参数不合法');
        }
    }
    const hasMaterialGroups = asset.id === 'warm-workbench' && Boolean(values);
    // Keep the full sticky toolbar only when there is enough room to edit below it.
    // ResizeObserver also covers user drag-resizing and multi-line validation status.
    useLayoutEffect(() => {
        if (!liveEditing)
            return;
        const toolbar = toolbarRef.current, dock = toolbar?.closest('#parameter-dock');
        const header = dock?.querySelector('.parameter-dock-header');
        if (!dock || !header || !toolbar)
            return;
        const measure = () => {
            const compact = dock.clientHeight - header.offsetHeight - toolbar.offsetHeight < 72;
            if (compact)
                dock.dataset.compactControls = 'true';
            else
                delete dock.dataset.compactControls;
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(dock);
        observer.observe(header);
        observer.observe(toolbar);
        return () => { observer.disconnect(); delete dock.dataset.compactControls; };
    }, [liveEditing, hasMaterialGroups]);
    useEffect(() => {
        if (!liveEditing || !hasMaterialGroups)
            return;
        const toolbar = toolbarRef.current, dock = toolbar?.closest('#parameter-dock');
        if (!dock || !toolbar)
            return;
        let frame = 0;
        const sync = () => {
            frame = 0;
            const boundary = dock.getBoundingClientRect().top + (dock.querySelector('.parameter-dock-header')?.offsetHeight || 0) + (dock.dataset.compactControls === 'true' ? 0 : toolbar.offsetHeight) + 12;
            const entries = Object.entries(sectionRefs.current).filter(([, node]) => node?.isConnected);
            if (!entries.length)
                return;
            let name = entries[0][0];
            for (const [key, node] of entries) {
                if (node && node.getBoundingClientRect().top <= boundary)
                    name = key;
            }
            if (dock.scrollTop > 0 && dock.scrollHeight - dock.clientHeight - dock.scrollTop <= 2)
                name = entries.at(-1)[0];
            setActiveSection(name);
        };
        function schedule() { if (!frame)
            frame = requestAnimationFrame(sync); }
        dock.addEventListener('scroll', schedule, { passive: true });
        const observer = new ResizeObserver(schedule);
        observer.observe(dock);
        observer.observe(toolbar);
        schedule();
        return () => { dock.removeEventListener('scroll', schedule); observer.disconnect(); if (frame)
            cancelAnimationFrame(frame); };
    }, [liveEditing, hasMaterialGroups]);
    useEffect(() => {
        if (!hasMaterialGroups)
            return;
        const nav = toolbarRef.current?.querySelector('.parameter-section-nav'), button = nav?.querySelector('[aria-current="location"]');
        if (!nav || !button)
            return;
        const outer = nav.getBoundingClientRect(), inner = button.getBoundingClientRect();
        if (inner.left < outer.left)
            nav.scrollLeft += inner.left - outer.left - 4;
        else if (inner.right > outer.right)
            nav.scrollLeft += inner.right - outer.right + 4;
    }, [activeSection, hasMaterialGroups]);
    function jumpSection(name) {
        setActiveSection(name);
        const target = sectionRefs.current[name];
        if (!target)
            return;
        target.focus({ preventScroll: true });
        const dock = target.closest('#parameter-dock');
        if (dock && toolbarRef.current) {
            const header = dock.querySelector('.parameter-dock-header');
            const offset = (header?.offsetHeight || 0) + (dock.dataset.compactControls === 'true' ? 0 : toolbarRef.current.offsetHeight) + 8;
            dock.scrollTop += target.getBoundingClientRect().top - dock.getBoundingClientRect().top - offset;
        }
        else
            target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    function restoreHistory(direction) {
        const backward = direction === 'undo', entry = (backward ? history : future).at(-1);
        if (!entry || !values)
            return;
        const pop = backward ? setHistory : setFuture, push = backward ? setFuture : setHistory;
        push(previous => [...previous.slice(-29), { values, confirmationRequired }]);
        pop(previous => previous.slice(0, -1));
        markEdited();
        setValues(entry.values);
        setConfirmationRequired(entry.confirmationRequired);
        setDrafts({});
        setStatus(backward ? '已撤销 · 尚未应用' : '已重做 · 尚未应用');
        scheduleLive(entry.values, entry.confirmationRequired);
    }
    async function loadPresets(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file)
            return;
        // 不允许较早的文件回写已被保存、删除或新一轮导入替换的预设列表。
        const token = Symbol();
        presetImport.current = token;
        try {
            if (file.size > 65536)
                throw Error('预设文件过大');
            const raw = await file.text();
            if (presetImport.current !== token)
                return;
            const result = importParameterPresets(asset, raw.replace(/^\uFEFF/, ''), presets);
            setPresets(result.items);
            const saved = saveParameterPresets(asset, result.items);
            setStatus('导入 ' + result.added + ' 项，跳过 ' + result.skipped + ' 项' + (saved ? '' : '；仅本次会话'));
        }
        catch {
            if (presetImport.current === token)
                setStatus('预设导入失败：格式、资产或参数不匹配');
        }
    }
    function savePreset() { try {
        const next = putParameterPreset(asset, presets, presetName, values);
        presetImport.current = null;
        setPresets(next);
        setPresetChoice(next[0].name);
        setPresetName('');
        setStatus(saveParameterPresets(asset, next) ? '预设已保存' : '仅本次会话保留预设');
    }
    catch {
        setStatus('请输入有效预设名称和完整参数');
    } }
    function deletePreset() { const next = presets.filter(item => item.name !== presetChoice); presetImport.current = null; setPresets(next); setPresetChoice(''); setStatus(saveParameterPresets(asset, next) ? '预设已删除' : '删除仅本次会话生效'); }
    function editNumber(field, raw) {
        editDraft(field, raw, Number(raw));
    }
    function editDraft(field, raw, value) {
        if (!values)
            return;
        setDrafts(previous => ({ ...previous, [field.key]: raw }));
        if (!raw.trim() || !validParameter(field, value)) {
            markEdited();
            cancelQueued();
            return;
        }
        if (value === values[field.key] && invalidFields.includes(field)) {
            if (!invalidFields.some(item => item.key !== field.key)) {
                setStatus('参数已编辑 · 尚未应用');
                scheduleLive(values);
            }
            return;
        }
        edit(field, value);
    }
    function draftProps(key) {
        const field = fields?.find(item => item.key === key);
        if (!field || !values || (field.type !== "text" && field.type !== "number"))
            return {};
        return {
            ...(field.type === 'text' ? { type: 'text' } : { type: 'number', min: field.min, max: field.max, step: field.step || 1 }),
            disabled: blocking, value: drafts[key] ?? values[key],
            'aria-invalid': invalidFields.includes(field) || undefined,
            onFocus: () => { sliderGesture.current = { key, recorded: false, kind: 'number' }; },
            onBlur: () => { if (sliderGesture.current?.key === key && sliderGesture.current.kind === 'number')
                sliderGesture.current = null; },
            onCompositionEnd: field.type === 'text' ? event => editDraft(field, event.currentTarget.value, event.currentTarget.value) : undefined,
            onChange: event => {
                const raw = event.target.value;
                if (event.nativeEvent.isComposing) {
                    markEdited();
                    cancelQueued();
                    setDrafts(previous => ({ ...previous, [key]: raw }));
                }
                else if (field.type === 'text')
                    editDraft(field, raw, raw);
                else
                    editNumber(field, raw);
            },
            onKeyDown: event => {
                if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.key !== 'Escape' || !invalidFields.includes(field))
                    return;
                event.preventDefault();
                event.stopPropagation();
                setDrafts(previous => { const next = { ...previous }; delete next[key]; return next; });
                if (!invalidFields.some(item => item.key !== key)) {
                    setStatus('已恢复上次有效值 · 尚未应用');
                    scheduleLive(values);
                }
            }
        };
    }
    async function loadSnapshot(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file)
            return;
        await readImport(file, 65536, raw => importParameterSnapshot(asset, raw), next => {
            replaceValues(next, 'file');
            setStatus('已导入快照 · 尚未应用');
        }, '快照无效或与当前 Demo 不匹配');
    }
    async function loadMaterial(event) {
        if (!fields)
            return;
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file || asset.id !== 'warm-workbench' || !values || invalid)
            return;
        await readImport(file, 8192, raw => importMaterialSnapshot(raw), patch => {
            replaceValues(normalizeParameters(fields, { ...values, ...patch }, { complete: true }), 'file');
            setStatus('材质已导入 · 布局与动效保留 · 尚未应用');
        }, '材质文件无效，当前参数未改变');
    }
    function download(format) {
        if (invalid)
            return;
        try {
            downloadSourceText(asset.id === FOUNDATION_ID ? tokenExport(values, format) : format === 'css' ? exportLayoutCss(asset, values) : exportDemoParameters(asset, values), asset.id + '-parameters.' + format);
            notify('参数快照已下载');
        }
        catch {
            notify('Token 下载失败');
        }
    }
    if (!fields)
        return null;
    // 唯一使用材质与曲线编辑器的资产，已由对应参数表完整校验。
    const warm = asset.id === 'warm-workbench' && values ? values : null;
    const advanced = warm ? warmLayoutCssValues(warm) : null;
    return <section className="demo-parameter-panel" data-motion={motion || undefined} aria-label="Demo 参数配置" aria-busy={busy}>
    <h3>Demo 参数配置</h3><p className="parameter-intro">{liveEditing ? '读取参数后可直接调整并观察预览；实时应用不会重载页面。' : '仅支持已登记的本地 Demo；应用后关闭说明弹窗即可查看效果，不会重载预览。'}</p>
    <div className="parameter-fixed-controls" ref={toolbarRef}><div className="demo-parameter-actions parameter-main-actions">
      {(!motion || filesOpen || !values || !autoApply) && <button type="button" aria-label="读取当前参数" disabled={busy || waitingForPreview} onClick={() => request('read')}><span className="parameter-action-full">读取当前参数</span><span className="parameter-action-short" aria-hidden="true">读取</span></button>}
      {(!motion || filesOpen || !autoApply || confirmationRequired) && <button type="button" className="parameter-primary" aria-label="应用参数" disabled={busy || waitingForPreview || !values || invalid} onClick={() => request('apply')}><span className="parameter-action-full">应用参数</span><span className="parameter-action-short" aria-hidden="true">应用</span></button>}
      <button type="button" aria-label="恢复默认" disabled={busy || waitingForPreview} onClick={() => { remember(); request('reset'); }}><span className="parameter-action-full">恢复默认</span><span className="parameter-action-short" aria-hidden="true">默认</span></button>
      {values && <button type="button" disabled={busy || !history.length} onClick={() => restoreHistory('undo')}>撤销</button>}
      {values && <button type="button" disabled={busy || !future.length} onClick={() => restoreHistory('redo')}>重做</button>}
      {liveEditing && <label className="parameter-live-toggle"><input type="checkbox" checked={autoApply} onChange={e => { setAutoApply(e.target.checked); if (!e.target.checked)
        cancelQueued(); }} aria-label="实时应用"/><span className="parameter-action-full">实时应用</span><span className="parameter-action-short" aria-hidden="true">实时</span></label>}
      {(!motion || filesOpen) && <label className="parameter-preset-import"><span className="parameter-action-full">导入 JSON</span><span className="parameter-action-short" aria-hidden="true">导入</span> <input type="file" accept="application/json,.json" aria-label="导入参数快照" disabled={busy} onChange={loadSnapshot}/></label>}
    </div>
    <p role="status" className="parameter-status">{waitingForPreview ? '预览加载中 · 完成后可读取参数' : invalid ? '请输入有效范围内的参数（Esc 恢复）：' + invalidFields.map(field => field.label).join('、') : status}</p>
    {advanced && <nav className="parameter-section-nav" aria-label="材质参数分组">{['布局基础', '表面渐变', '阴影', '动效曲线', '预设与文件'].map(name => <button key={name} type="button" data-selected={activeSection === name} aria-current={activeSection === name ? 'location' : undefined} onClick={() => jumpSection(name)}>{name}</button>)}</nav>}</div>{values && <>
      {motion && <MotionExamples asset={asset} values={values} disabled={blocking || invalid} onChange={next => replaceValues(next, 'edit')} onCopy={onCopy} notify={notify}/>}
      {advanced && <div className="material-combination-presets"><strong>材质组合</strong>{MATERIAL_PRESETS.map(preset => <button key={preset.label} type="button" disabled={blocking || invalid} aria-pressed={matchesMaterialPreset(values, preset)} onClick={() => applyMaterialPatch(preset.patch)}>{preset.label}</button>)}<small>组合预设保留布局基础与动效参数</small><div className="material-transfer-actions"><button type="button" disabled={busy || invalid} onClick={() => downloadSourceText(exportMaterialSnapshot(values), 'warm-workbench-material.json')}>导出材质 JSON</button><button type="button" disabled={busy || invalid} onClick={() => downloadSourceText(exportMaterialCss(values), 'warm-workbench-material.css')}>导出材质 CSS</button><button type="button" disabled={busy || invalid} onClick={() => downloadSourceText(exportMaterialTokens(values, 'css'), 'warm-workbench-material-tokens.css')}>Token CSS</button><button type="button" disabled={busy || invalid} onClick={() => downloadSourceText(exportMaterialTokens(values, 'json'), 'warm-workbench-material-tokens.json')}>Token JSON</button><label className="parameter-preset-import">导入材质<input type="file" aria-label="导入材质 JSON" accept=".json,application/json" disabled={busy || invalid} onChange={loadMaterial}/></label><small>仅恢复卡片颜色、渐变与阴影；导入后手动应用。Token 为已解析的可复用值，编辑恢复请使用材质 JSON。</small></div><details className="material-custom-presets"><summary>自定义材质 · {materialPresets.length}/8</summary><div className="material-transfer-actions"><label>已保存<select aria-label="自定义材质预设" value={materialChoice} disabled={busy || invalid} onChange={e => setMaterialChoice(e.target.value)}><option value="">选择材质</option>{materialPresets.map(item => <option key={item.name}>{item.name}</option>)}</select></label><button type="button" disabled={busy || invalid || !materialChoice} onClick={() => { const item = materialPresets.find(p => p.name === materialChoice); if (item)
            applyMaterialPatch(item.values); }}>应用材质预设</button><button type="button" disabled={busy || !materialChoice} onClick={removeMaterialPreset}>删除材质预设</button><label>名称<input aria-label="材质预设名称" maxLength={40} value={materialName} disabled={busy} onChange={e => setMaterialName(e.target.value)}/></label><button type="button" disabled={busy || invalid || !materialName.trim()} onClick={storeMaterialPreset}>保存当前材质</button><small>最多 8 项，不覆盖同名配置；仅保存材质，不保存布局和动效。</small></div></details></div>}<div className="demo-parameter-fields">{fields.filter(field => field.key !== 'shadowReversed').map((field, index, visibleFields) => <Fragment key={field.key}>{advanced && warm && (index === 0 || field.group !== visibleFields[index - 1]?.group) && <><div className="parameter-group-header"><h4 className="parameter-group-title" tabIndex={-1} ref={node => { sectionRefs.current[field.group || '布局基础'] = node; }}>{field.group || '布局基础'}</h4><button className="parameter-group-reset" type="button" disabled={blocking || invalid} onClick={() => applyMaterialPatch(resetMaterialGroup(field.group || '布局基础'))}>复位{field.group || '布局基础'}</button></div>{field.group === '表面渐变' && <div className="parameter-group-visual"><div className="parameter-material-swatch" style={{ backgroundColor: warm.surface, backgroundImage: advanced['--warm-card-gradient'] }}><strong>表面预览</strong><small>{values.gradient ? (2 + Number(values.gradientMid) + Number(values.gradientMid2)) + ' 色标渐变' : '纯色'}</small></div><GradientStopEditor values={warm} disabled={blocking || invalid} onPatch={applyMaterialPatch} onEditStart={startMaterial} onEditEnd={endMaterial} numberProps={draftProps} onStart={key => { sliderGesture.current = { key, recorded: false }; }} onMove={(key, value) => editNumber(fields.find(f => f.key === key), String(value))} onEnd={() => { sliderGesture.current = null; }}/></div>}{field.group === '阴影' && <div className="parameter-group-visual"><div className="parameter-shadow-sample" style={{ backgroundColor: warm.surface, boxShadow: advanced['--warm-card-shadow'] }}><span>阴影预览</span></div><ShadowActions values={warm} disabled={blocking || invalid} numberProps={draftProps} onPatch={applyMaterialPatch} onEditStart={startMaterial} onEditEnd={endMaterial}/></div>}{field.group === '动效曲线' && <div className="parameter-group-visual parameter-curve-preview"><BezierEditor values={warm} disabled={blocking} onStart={() => { curveGesture.current = { recorded: false }; }} onMove={editCurve} onEnd={() => { curveGesture.current = null; }}/><div><code>{advanced['--warm-motion-curve']}</code><CurvePresets values={values} disabled={blocking || invalid} onPatch={applyMaterialPatch}/></div></div>}</>}<div className={'parameter-field parameter-' + field.type}><span>{field.label}</span>
      {field.type === 'enum' ? <select aria-label={field.label} disabled={blocking} value={values[field.key]} onChange={event => edit(field, event.target.value)}>
        {field.choices.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select>
                    : field.type === 'boolean' ? <input aria-label={field.label} type="checkbox" disabled={blocking} checked={values[field.key]} onChange={event => edit(field, event.target.checked)}/>
                        : (field.type === 'number' || field.type === 'text') ? <input aria-label={field.label} {...draftProps(field.key)}/>
                            : <input aria-label={field.label} type="color" disabled={blocking} value={values[field.key]} onFocus={() => { sliderGesture.current = { key: field.key, recorded: false, kind: 'color' }; }} onBlur={() => { if (sliderGesture.current?.key === field.key && sliderGesture.current.kind === 'color')
                                sliderGesture.current = null; }} onChange={event => edit(field, event.target.value)}/>}
      {liveEditing && field.type === 'color' && <small className="parameter-value-hint">{values[field.key].toUpperCase()}{field.css && <span title={field.css}>{field.css}</span>}</small>}
      {liveEditing && field.type === 'number' && field.unit && <small className="parameter-unit-hint">{field.unit}</small>}
      {liveEditing && field.type === 'number' && <input className="parameter-slider" type="range" aria-label={field.label + '滑块'} min={field.min} max={field.max} step={field.step || 1} value={values[field.key]} disabled={blocking} onPointerDown={() => { sliderGesture.current = { key: field.key, recorded: false }; }} onPointerUp={() => { sliderGesture.current = null; }} onPointerCancel={() => { sliderGesture.current = null; }} onLostPointerCapture={() => { sliderGesture.current = null; }} onBlur={() => { sliderGesture.current = null; }} onChange={event => editNumber(field, event.target.value)}/>}</div></Fragment>)}</div>
      {motion && <button type="button" className="motion-files" aria-expanded={filesOpen} onClick={() => setFilesOpen(!filesOpen)}>{filesOpen ? '收起工具' : '读取、导入与预设'}</button>}
      {(!motion || filesOpen) && <><div className="parameter-presets-heading" tabIndex={-1} ref={node => { sectionRefs.current["预设与文件"] = node; }}>参数预设与文件管理</div><div className="parameter-presets">
      <label>参数预设<select aria-label="参数预设" value={presetChoice} onChange={e => setPresetChoice(e.target.value)} disabled={busy}><option value="">选择预设</option>{presets.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label>
      <label>名称<input aria-label="预设名称" value={presetName} maxLength={40} onChange={e => setPresetName(e.target.value)} disabled={busy}/></label>
      <button type="button" disabled={busy || !presetChoice} onClick={() => { const preset = presets.find(item => item.name === presetChoice); if (preset)
                replaceValues(preset.values, 'preset'); }}>应用预设</button><button type="button" disabled={busy || invalid || !presetName.trim()} onClick={savePreset}>保存预设</button><button type="button" disabled={busy || !presetChoice} onClick={deletePreset}>删除预设</button>
      <button type="button" disabled={busy || !presets.length} onClick={() => downloadSourceText(exportParameterPresets(asset, presets), asset.id + '-presets.json')}>导出预设</button>
      <label className="parameter-preset-import">导入预设<input type="file" aria-label="导入预设" accept="application/json,.json" disabled={busy} onChange={loadPresets}/></label>
    </div>
      <div className="demo-parameter-actions">{(asset.id === FOUNDATION_ID ? ['css', 'json', 'ts'] : asset.id === 'warm-workbench' ? ['css', 'json'] : ['json']).map(format => <button key={format} type="button" disabled={busy || invalid} onClick={() => download(format)}>导出 {format.toUpperCase()}</button>)}</div>
      <p>{asset.id === FOUNDATION_ID ? '导出是当前编辑值的快照，非完整 Foundation 主题；修改后请检查色彩对比度。' : asset.id === 'warm-workbench' ? 'CSS 是布局变量快照，需与原 Demo 样式配合；JSON 可导入恢复。' : 'JSON 是已登记参数的快照，不是可独立运行的效果源码；使用 Demo 自带导出或源码区下载。'}</p></>}</>}
  </section>;
}
