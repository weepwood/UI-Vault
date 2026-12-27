// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { aiContextPlan, loadAIContext, AIContextAbortError } from '../../assets/core/ai-context.js';
import { downloadSourceText, writePreparedClipboard } from '../../assets/core/source-files.js';
import { Icon } from './Icon.jsx';
export function AIQuickCopy({ asset, version, notify, onCopyText, detailReady = true }) {
    const plan = useMemo(() => detailReady ? aiContextPlan(asset, version) : null, [asset, version, detailReady]);
    const [preparing, setPreparing] = useState(null);
    const busy = !!plan && preparing === plan;
    const pending = useRef(null);
    useLayoutEffect(() => () => {
        pending.current?.abort(new AIContextAbortError('asset-changed'));
        pending.current = null;
    }, [asset, version]);
    async function copy() {
        if (!plan || pending.current)
            return;
        const controller = new AbortController();
        pending.current = controller;
        setPreparing(plan);
        try {
            const prepared = loadAIContext(asset, version, { signal: controller.signal });
            const message = (result) => result.omitted.length ? 'AI 参考资料已复制（含未附带文件说明）' : 'AI 参考资料已复制';
            await writePreparedClipboard(prepared.then(result => result.text), { signal: controller.signal });
            const result = await prepared;
            controller.signal.throwIfAborted();
            notify(message(result));
        }
        catch {
            if (!controller.signal.aborted) {
                controller.abort();
                notify('未能复制。请打开「项目说明」→「查看资料与下载」，全选文本后手动复制。');
            }
        }
        finally {
            if (pending.current === controller) {
                pending.current = null;
                setPreparing(null);
            }
        }
    }
    return <button type="button" id="preview-ai-copy" className="info-action ai-copy-action" aria-label="复制给 AI" title="复制给 AI：设计提示词与可附带源码" disabled={!onCopyText || !plan || busy} onClick={copy}><Icon name="copy"/><span className="ai-action-label">{busy ? '准备中…' : '复制给 AI'}</span><span className="ai-action-short" aria-hidden="true">{busy ? '…' : 'AI'}</span></button>;
}
function resultSummary({ guideIncluded, sourceCount, omitted }) {
    const parts = [guideIncluded ? '含设计说明' : '含资产描述', sourceCount ? sourceCount + ' 个源码文件' : '无附带源码'];
    if (omitted.length)
        parts.push(omitted.length + ' 项未附带');
    const only = omitted.length === 1 ? omitted[0] : null;
    if (only?.code === 'file-too-large')
        parts.push(only.reason);
    return parts.join(' · ');
}
export function AIContextPanel({ asset, version, onCopyText, notify, detailReady = true }) {
    const plan = useMemo(() => detailReady ? aiContextPlan(asset, version) : null, [asset, version, detailReady]);
    const [result, setResult] = useState(null);
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        if (!plan)
            return;
        const controller = new AbortController();
        loadAIContext(asset, version, { signal: controller.signal }).then(value => {
            if (!controller.signal.aborted)
                setResult({ plan, retry, value });
        }).catch(error => {
            if (!controller.signal.aborted)
                setResult({ plan, retry, error: error.message });
        });
        return () => controller.abort(new AIContextAbortError('asset-changed'));
    }, [asset, version, plan, retry]);
    if (!detailReady)
        return <p role="status">正在读取资产详情，完成后可复制 AI 参考资料。</p>;
    if (!plan)
        return <p>私有源码档案不会自动复制到 AI 上下文。请在原始本地预览中查看资料。</p>;
    const current = result?.plan === plan && result.retry === retry ? result : null;
    const value = current?.value, error = current?.error;
    function download(text, name) { try {
        downloadSourceText(text, name);
        notify('已下载 ' + name);
    }
    catch {
        notify('下载失败');
    } }
    const canRetry = !!error || value?.omitted.some(file => file.retryable);
    return <section className="ai-context-panel" aria-label="AI 参考资料">
  <div className="ai-context-heading"><strong>AI 参考资料</strong><span role="status">{error ? '读取失败' : value ? resultSummary(value) : '正在准备…'}</span></div>
  <AIContextDelivery key={asset.id + ':' + asset.preview + ':' + version + ':' + retry} value={value} plan={plan} onCopyText={onCopyText} download={download}>
   {canRetry && <div className="ai-context-recovery"><span>{error || '部分文件读取失败'}</span><button type="button" onClick={() => setRetry(x => x + 1)}>重新读取资料</button></div>}
  </AIContextDelivery>
 </section>;
}
// 预览和复制共用同一份已审查的结果，不从源码浏览列表重新拼装内容。
const copyScopes = [
    { field: 'text', label: '全部参考', action: '复制 AI 参考资料', success: 'AI 参考资料已复制' },
    { field: 'prompt', label: '提示词', action: '仅复制提示词', success: 'AI 提示词已复制' },
    { field: 'sourceText', label: '获准源码', action: '仅复制获准源码', success: '参考源码已复制' }
];
function AIContextDelivery({ value, plan, onCopyText, download, children }) {
    const details = useRef(null), text = useRef(null), attempt = useRef(0);
    const [expanded, setExpanded] = useState(false);
    const [scope, setScope] = useState('text');
    const [recovery, setRecovery] = useState(null);
    const available = copyScopes.filter(({ field }) => field !== 'sourceText' || value?.sourceText);
    const current = available.find(item => item.field === scope) || copyScopes[0];
    const preview = expanded && value ? value[current.field] : '';
    const bytes = useMemo(() => new TextEncoder().encode(preview).byteLength, [preview]);
    function selectAll() {
        text.current?.focus();
        text.current?.select();
    }
    useLayoutEffect(() => {
        if (recovery && expanded)
            selectAll();
    }, [recovery, expanded]);
    async function copy(item, event) {
        if (!value)
            return;
        const seq = ++attempt.current;
        const trigger = event.currentTarget;
        const focused = document.activeElement;
        const copied = await onCopyText(value[item.field], item.success);
        // 不让过期的权限结果覆盖下一次选择，也不从其它控件抢焦点。
        if (seq !== attempt.current || !trigger.isConnected)
            return;
        if (copied !== false) {
            setRecovery(null);
            setScope(item.field);
            return;
        }
        if (document.activeElement !== focused && document.activeElement !== trigger)
            return;
        if (!details.current)
            return;
        details.current.open = true;
        setExpanded(true);
        setScope(item.field);
        setRecovery(seq);
    }
    return <>
  <div className="source-buttons ai-context-actions">
   {available.map(item => <button key={item.field} type="button" className={item.field === 'text' ? 'ai-copy-primary' : undefined} disabled={!value} onClick={event => copy(item, event)}>
    {item.field === 'text' && <Icon name="copy"/>}{item.action}
   </button>)}
  </div>
  {children}
  <details className="ai-context-details" ref={details} onToggle={event => {
            if (event.target !== details.current)
                return;
            setExpanded(event.currentTarget.open);
            if (!event.currentTarget.open) {
                attempt.current++;
                setRecovery(null);
            }
        }}>
   <summary>查看资料与下载</summary>
   {expanded && value && <div className="ai-context-review">
    <div className="ai-context-options" role="group" aria-label="预览范围">
     {available.map(({ field, label }) => <label key={field}>
      <input type="radio" name="ai-copy-scope" value={field} checked={field === current.field} onChange={() => { attempt.current++; setRecovery(null); setScope(field); }}/>{label}
     </label>)}
     <span className="ai-context-size" title="当前范围的 UTF-8 文本大小">文本大小 {bytes.toLocaleString('zh-CN')} B</span>
     <button className="ai-context-select-all" type="button" onClick={selectAll}>全选文本</button>
    </div>
    {recovery && <span role="status" id="ai-copy-help">未能写入剪贴板，请按 ⌘C 或 Ctrl+C 手动复制。</span>}
    <textarea ref={text} className="source-view" readOnly spellCheck={false} aria-label={'待复制内容：' + current.label} aria-describedby={recovery ? 'ai-copy-help' : undefined} value={preview}/>
   </div>}
   {!value && <pre className="source-view source-view-wrap" tabIndex={0} aria-label="AI 提示词">{plan.prompt}</pre>}
   <div className="source-buttons">
    <button type="button" disabled={!value} onClick={() => value && download(value.prompt, 'PROMPT.md')}><Icon name="download"/>PROMPT.md</button>
    <button type="button" disabled={!value} onClick={() => value && download(value.text, 'AI-CONTEXT.md')}>下载参考资料</button>
   </div>
   {!!value?.omitted.length && <details><summary>未附带文件（{value.omitted.length}）</summary><ul>{value.omitted.map(f => <li key={f.path}>{f.path}：{f.reason}</li>)}</ul></details>}
  </details>
 </>;
}
