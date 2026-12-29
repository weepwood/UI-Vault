// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React, { useEffect, useState } from 'react';
import { downloadSourceText, isPrivateSourceAsset, readSourceText, safeSourcePath } from '../../assets/core/source-files.js';
import { resolveAsset } from '../../assets/core/render.js';
import { Icon } from './Icon.jsx';
// 仅缓存用户实际打开的设计指南，不预加载数百篇长文档。
const guideCache = new Map();
const MAX_CACHED_GUIDES = 12;
const INLINE = /(\*\*[^*]+\*\*|\u0060[^\u0060]+\u0060|\[[^\]]+\]\(https:\/\/[^)\s]+\))/g;
function Inline({ text }) {
    return <>{String(text).split(INLINE).map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
                return <strong key={index}>{part.slice(2, -2)}</strong>;
            if (part.charCodeAt(0) === 96 && part.charCodeAt(part.length - 1) === 96)
                return <code key={index}>{part.slice(1, -1)}</code>;
            const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
            if (link && link[1] !== undefined && link[2] !== undefined)
                return <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
            return <React.Fragment key={index}>{part}</React.Fragment>;
        })}</>;
}
const HEADER = /^(#{1,6})\s+(.+)$/;
const LIST = /^\s*(?:[-*+]|\d+\.)\s+(.+)$/;
const RULE = /^\s*(?:-{3,}|\*{3,})\s*$/;
const FENCE = /^(`{3,})([^`]*)$/;
function tableCells(line) { return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim()); }
function isTableRule(line) { return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-'); }
function startsBlock(line) {
    const value = line.trim();
    return !value || HEADER.test(value) || LIST.test(value) || RULE.test(value) ||
        FENCE.test(value) || value.startsWith('|') || value.startsWith('>');
}
export function MarkdownGuide({ text }) {
    const lines = String(text).replace(/\r\n?/g, '\n').split('\n'), content = [];
    let i = 0;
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
                if (closing.length >= fence[1].length && /^`+$/.test(closing))
                    break;
                code.push(body);
            }
            content.push(<pre className="guide-code" key={start} data-language={language || undefined}><code>{code.join('\n')}</code></pre>);
            continue;
        }
        const heading = line.match(HEADER);
        if (heading) {
            const level = Math.min((heading[1] ?? '').length, 4);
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
    return <article className="design-guide-markdown">{content}</article>;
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
    {ready ? <MarkdownGuide text={text}/> : status === 'error'
            ? <div className="design-guide-state" role="alert"><strong>暂时无法读取设计指南</strong>
        <p>可能是网络中断或 UI-Vault 尚未发布此文件。{url ? attempt?.error : '未登记有效的公开 Markdown 路径。'}</p>
        {url && <button type="button" onClick={() => setRetry(n => n + 1)}>重试加载</button>}
      </div>
            : <div className="design-guide-state" role="status">正在从 UI-Vault 加载 Markdown…</div>}
  </div>;
}
