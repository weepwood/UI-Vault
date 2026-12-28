// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { loadAIContext as loadModule, preloadPanel } from '../panelModules.js';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AIContextAbortError, canCopyAIContext } from '../../assets/core/ai-context-policy.js';
import { writePreparedClipboard } from '../../assets/core/source-files.js';
import { Icon } from './Icon.jsx';
export function AIQuickCopy({ asset, version, notify, onCopyText, detailReady = true, inline = false }) {
    const plan = useMemo(() => detailReady && canCopyAIContext(asset) ? { asset, version } : null, [asset, version, detailReady]);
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
            // 将 Promise 直接交给剪贴板，保留点击手势。切换资产或版本后不再发起旧文件读取。
            const prepared = loadModule().then(({ loadAIContext }) => {
                controller.signal.throwIfAborted();
                return loadAIContext(asset, version, { signal: controller.signal });
            });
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
    // 阅读区准备资料时保留键盘焦点，pending 同步拦截重复触发。
    return <button type="button" id={inline ? 'source-ai-copy' : 'preview-ai-copy'} className={inline ? undefined : 'info-action ai-copy-action'} aria-label={inline ? '复制给 AI 作为参考' : '复制给 AI'} title="复制给 AI：设计提示词与可附带源码" disabled={!onCopyText || !plan || (!inline && busy)} aria-disabled={inline && busy || undefined} aria-busy={busy || undefined} onPointerEnter={() => preloadPanel(loadModule)} onFocus={() => preloadPanel(loadModule)} onClick={copy}>
   <Icon name="copy"/><span className="ai-action-label">{busy ? '准备中…' : '复制给 AI'}</span>
   {!inline && <span className="ai-action-short" aria-hidden="true">{busy ? '…' : 'AI'}</span>}
 </button>;
}
