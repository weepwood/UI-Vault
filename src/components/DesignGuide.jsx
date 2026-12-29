// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { downloadSourceText, isPrivateSourceAsset, readSourceText, safeSourcePath } from '../../assets/core/source-files.js';
import { resolveAsset } from '../../assets/core/render.js';
import { Icon } from './Icon.jsx';
// 仅缓存用户实际打开的设计指南，不预加载数百篇长文档。
const guideCache = new Map();
const MAX_CACHED_GUIDES = 12;
const INLINE = /(\*\*[^*]+\*\*|\u0060[^\u0060]+\u0060|\[[^\]]+\]\(https:\/\/[^)\s]+\))/g;
function Inline({ text, plain = false }) {
    return <>{String(text).split(INLINE).map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
                return plain ? part.slice(2, -2) : <strong key={index}>{part.slice(2, -2)}</strong>;
            if (part.charCodeAt(0) === 96 && part.charCodeAt(part.length - 1) === 96)
                return plain ? part.slice(1, -1) : <code key={index}>{part.slice(1, -1)}</code>;
            const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
            if (link && link[1] !== undefined && link[2] !== undefined)
                return plain ? link[1] : <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
            return <React.Fragment key={index}>{part}</React.Fragment>;
        })}</>;
}
const HEADER = /^(#{1,6})\s+(.+)$/;
const LIST = /^\s*(?:[-*+]|\d+\.)\s+(.+)$/;
const RULE = /^\s*(?:-{3,}|\*{3,})\s*$/;
const FENCE = /^(`{3,}(?=[^`]*$)|~{3,})(.*)$/;
function tableCells(line) { return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim()); }
function isTableRule(line) { return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-'); }
function startsBlock(line) {
    const value = line.trim();
    return !value || HEADER.test(value) || LIST.test(value) || RULE.test(value) ||
        FENCE.test(value) || value.startsWith('|') || value.startsWith('>');
}
// 使用真实按钮和局部滚动，避免锚点改写工作台的分享地址、历史或外层滚动位置。
function moveInGuide(event) {
    const button = event.currentTarget;
    const target = button.ownerDocument.getElementById(button.getAttribute('aria-controls') || '');
    if (!target || !button.closest('.design-guide-markdown')?.contains(target))
        return;
    const toc = target.closest('details');
    if (toc)
        toc.open = true;
    target.focus({ preventScroll: true });
    const pane = target.closest('.design-guide-pane');
    if (!pane)
        return;
    const rect = target.getBoundingClientRect(), start = toc?.getBoundingClientRect().top;
    // 回到前几项时同时露出目录标题，长目录的后半段则直接对准对应按钮。
    const top = start !== undefined && rect.bottom - start <= pane.clientHeight - 24 ? start : rect.top;
    pane.scrollTop = Math.max(0, pane.scrollTop + top - pane.getBoundingClientRect().top - pane.clientTop - 12);
}
export function MarkdownGuide({ text }) {
    const prefix = useId();
    const article = useRef(null);
    useLayoutEffect(() => {
        const pane = article.current?.closest('.design-guide-pane');
        if (pane) {
            pane.scrollTop = 0;
            pane.scrollLeft = 0;
        }
    }, [text]);
    const source = String(text).replace(/\r\n?/g, '\n');
    const lines = source.split('\n'), content = [], sections = [];
    let i = 0, tocSlot = 0;
    while (i < lines.length) {
        const line = (lines[i] ?? '').trim();
        if (!line) {
            i++;
            continue;
        }
        const fence = line.match(FENCE);
        if (fence?.[1]) {
            const language = fence[2]?.trim(), start = ++i, code = [];
            while (i < lines.length) {
                const body = lines[i++] ?? '', closing = body.trim();
                if (closing.length >= fence[1].length && closing[0] === fence[1][0] && /^(`+|~+)$/.test(closing))
                    break;
                code.push(body);
            }
            content.push(<pre className="guide-code" key={start} data-language={language || undefined}><code>{code.join('\n')}</code></pre>);
            continue;
        }
        const heading = line.match(HEADER);
        if (heading) {
            const level = Math.min((heading[1] ?? '').length, 4);
            if (level === 1 && !content.length)
                tocSlot = 1;
            // 在渲染器识别标题时保留位置。代码块、引用、表格内的文本都不会再次解析。
            if (level === 2 || level === 3) {
                sections.push({ id: prefix + '-section-' + i, level, title: heading[2] ?? '', slot: content.length });
                content.push(null);
            }
            else
                content.push(React.createElement('h' + level, { key: i }, <Inline text={heading[2]}/>));
            i++;
            continue;
        }
        if (RULE.test(line)) {
            content.push(<hr key={i}/>);
            i++;
            continue;
        }
        if (line.startsWith('|') && i + 1 < lines.length && isTableRule(lines[i + 1] ?? '')) {
            const key = i, headers = tableCells(line);
            i += 2;
            const rows = [];
            while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
                rows.push(tableCells(lines[i] ?? ''));
                i++;
            }
            content.push(<div className="guide-table-scroll" key={key}><table><thead><tr>{headers.map((cell, j) => <th key={j}><Inline text={cell}/></th>)}</tr></thead>
        <tbody>{rows.map((row, j) => <tr key={j}>{headers.map((_, k) => <td key={k}><Inline text={row[k] || ''}/></td>)}</tr>)}</tbody></table></div>);
            continue;
        }
        if (LIST.test(line)) {
            const key = i, items = [], ordered = /^\s*\d+\./.test(line);
            while (i < lines.length && LIST.test(lines[i] ?? '')) {
                items.push((lines[i] ?? '').trim().match(LIST)?.[1] ?? '');
                i++;
            }
            const children = items.map((item, index) => <li key={index}><Inline text={item}/></li>);
            content.push(ordered ? <ol key={key}>{children}</ol> : <ul key={key}>{children}</ul>);
            continue;
        }
        if (line.startsWith('>')) {
            const key = i, parts = [];
            while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
                parts.push((lines[i] ?? '').trim().replace(/^>\s?/, ' '));
                i++;
            }
            content.push(<blockquote key={key}><Inline text={parts.join(' ').trim()}/></blockquote>);
            continue;
        }
        const key = i, paragraph = [line];
        i++;
        while (i < lines.length && !startsBlock(lines[i] ?? '')) {
            paragraph.push((lines[i] ?? '').trim());
            i++;
        }
        content.push(<p key={key}><Inline text={paragraph.join(' ')}/></p>);
    }
    const showToc = sections.length >= 4 && source.trim().length >= 900;
    for (const { id, level, title, slot } of sections) {
        const heading = React.createElement(level === 2 ? 'h2' : 'h3', { key: id, id: showToc ? id : undefined, tabIndex: showToc ? -1 : undefined }, <Inline text={title}/>);
        content[slot] = showToc ? <div key={id} className="guide-section-heading">
      {heading}
      <button type="button" aria-controls={id + '-entry'} onClick={moveInGuide}>回到目录</button>
    </div> : heading;
    }
    if (showToc)
        content.splice(tocSlot, 0, <nav key="toc" className="guide-toc" aria-labelledby={prefix + '-toc'}>
      <details open={sections.length <= 8}>
        <summary id={prefix + '-toc'}>本页目录 <span>{sections.length} 节</span></summary>
        <ol>{sections.map(({ id, level, title }, index) => <li key={id} data-level={level}>
          <button type="button" id={id + '-entry'} aria-controls={id} onClick={moveInGuide}>
            <span>{index + 1}.</span><span><Inline text={title} plain/></span>
          </button>
        </li>)}</ol>
      </details>
    </nav>);
    return <article ref={article} className="design-guide-markdown">{content}</article>;
}
export function DesignGuide({ asset, onCopyText, notify }) {
    const path = asset?.designGuidePath;
    const assetId = asset?.id;
    const url = asset?.source === 'local' && !isPrivateSourceAsset(asset) && safeSourcePath(path, assetId) && path.endsWith('.md') ? resolveAsset(path) : null;
    const [retry, setRetry] = useState(0);
    // 只保存“真正取回的内容”：缓存命中与加载中的状态不再写进 effect，
    // 而是在渲染期由缓存 + 本次请求键（url+retry）派生。
    const [loaded, setLoaded] = useState({ url: null, retry: 0, status: 'idle', text: '', error: '' });
    useEffect(() => {
        if (!url || guideCache.has(url))
            return;
        const controller = new AbortController();
        readSourceText(path, { assetId, signal: controller.signal })
            .then(text => {
            if (!text.trim() || text.includes('\0'))
                throw Error('设计指南内容无效');
            if (controller.signal.aborted)
                return;
            guideCache.set(url, text);
            if (guideCache.size > MAX_CACHED_GUIDES)
                guideCache.delete(guideCache.keys().next().value ?? '');
            setLoaded({ url, retry, status: 'ready', text, error: '' });
        }).catch(error => {
            if (controller.signal.aborted)
                return;
            // catch 变量类型为 unknown；readSourceText / fetch 都以 Error 拒绝，这里只读取 Error.message。
            const message = error;
            setLoaded({ url, retry, status: 'error', text: '', error: message.message || '网络请求失败' });
        });
        return () => controller.abort();
    }, [url, path, assetId, retry]);
    // 缓存命中直接可读；否则只有与当前 url+retry 对应的那次请求结果才算数。
    const cached = url ? guideCache.get(url) : undefined;
    const attempt = loaded.url === url && loaded.retry === retry ? loaded : null;
    const ready = cached !== undefined || attempt?.status === 'ready';
    const text = cached !== undefined ? cached : attempt ? attempt.text : '';
    const status = !url ? 'error' : ready ? 'ready' : attempt ? attempt.status : 'loading';
    function download() {
        if (!ready)
            return;
        try {
            downloadSourceText(text, path?.split('/').at(-1));
            notify('设计指南已下载');
        }
        catch {
            notify('下载失败，请在 UI-Vault 仓库中保存文件');
        }
    }
    return <div className="design-guide-view">
    <div className="design-guide-toolbar">
      <div className="design-guide-toolbar-title"><strong>Design.md</strong>
        <span role="status">{ready ? text.split('\n').length + ' 行 · Markdown' : status === 'error' ? '读取失败' : '正在读取设计指南…'}</span>
      </div>
      <div className="source-buttons">
        <button type="button" disabled={!ready} onClick={() => onCopyText(text, '设计指南已复制')}>
          <Icon name="copy"/>复制
        </button>
        <button type="button" disabled={!ready} onClick={download}>
          <Icon name="download"/>下载
        </button>
        {url && <a href={url} target="_blank" rel="noopener noreferrer"><Icon name="external-link"/>查看归档文件</a>}
      </div>
    </div>
    {ready ? <MarkdownGuide key={assetId + ':' + url} text={text}/> : status === 'error'
            ? <div className="design-guide-state" role="alert"><strong>暂时无法读取设计指南</strong>
        <p>可能是网络中断或 UI-Vault 尚未发布此文件。{url ? attempt?.error : '未登记有效的公开 Markdown 路径。'}</p>
        {url && <button type="button" onClick={() => setRetry(n => n + 1)}>重试加载</button>}
      </div>
            : <div className="design-guide-state" role="status">正在从 UI-Vault 加载 Markdown…</div>}
  </div>;
}
