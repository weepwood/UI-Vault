// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useEffect, useMemo, useState } from 'react';
import { readSourceText, SourceReadError } from '../../assets/core/source-files.js';
import { getAssetCapabilities } from '../../assets/core/project-delivery.js';
import { Icon } from './Icon.jsx';
import { SourceCode } from './SourceCode.jsx';
import { SourceDeliveryActions, SourceUsage } from './SourceDeliveryActions.jsx';
const DISPLAY_LIMIT = 128 * 1024;
// 两个入口各自按资产和版本设置 key。只保留当前结果，切换文件后立即撤销旧文件的操作权限。
export function SourceReader({ asset, active, inline = false, version = 'original', detailReady = true, onCopyText, notify }) {
    const capabilities = useMemo(() => getAssetCapabilities(asset), [asset]);
    const files = asset.privateLive ? [] : capabilities.browsableSources;
    const [filePath, setFilePath] = useState('');
    const selectedFile = files.find(file => file.path === filePath) || files[0];
    const path = selectedFile?.path, language = selectedFile?.language;
    const [loaded, setLoaded] = useState(null);
    const [wrap, setWrap] = useState(false);
    const [highlight, setHighlight] = useState(inline);
    const [tools, setTools] = useState(false);
    const current = loaded?.path === path ? loaded : null;
    useEffect(() => {
        if (!active || !path || current)
            return;
        const controller = new AbortController();
        const { signal } = controller;
        readSourceText(path, { assetId: asset.id, signal }).then(text => {
            if (!signal.aborted)
                setLoaded({ path, text, status: language + ' · ' + text.split('\n').length + ' 行', ready: true });
        }).catch(error => {
            if (signal.aborted)
                return;
            const large = error instanceof SourceReadError && error.code === 'file-too-large';
            setLoaded({ path, text: large ? '文件超过 2 MiB，无法在线读取。' : '源码加载失败，请重试。',
                status: large ? '文件过大' : '源码加载失败', ready: false });
        });
        return () => controller.abort();
    }, [active, asset.id, path, language, current]);
    const xaml = asset.source === 'external' && asset.sourceUrl?.toLowerCase().endsWith('.xaml');
    const source = current ?? (selectedFile
        ? active ? { text: '正在加载本地源码…', status: '正在读取 ' + selectedFile.name, ready: false }
            : { text: '', status: '选择源码标签后加载', ready: false }
        : asset.source === 'external'
            ? { text: xaml ? '请通过「关键 XAML 源码」查看。\n本站不附带第三方源码。' : '此项目的源代码保存在原始仓库中，请通过 GitHub 源码链接查看。', status: '外部项目 · 不复制第三方源代码', ready: false }
            : { text: asset.privateSnapshot ? '真实历史源码在主预览区的「历史与源码」中。' : '此多文件项目尚未登记可直接查看的源码文件，请在 GitHub 查看完整实现。', status: '尚未登记可下载文件', ready: false });
    const truncated = inline && source.text.length > DISPLAY_LIMIT;
    const status = <div className="source-file-controls">
    {files.length === 1 && selectedFile && <span className="source-file-label" title={path}>{selectedFile.name}</span>}
    <span id={inline ? undefined : 'source-status'} role="status">{source.status}{truncated ? ' · 仅显示开头部分，复制包含全文' : ''}</span>
    {source.status === '源码加载失败' && <button type="button" className="text-reset" onClick={() => setLoaded(null)}>重新读取源码</button>}
  </div>;
    const usage = inline && <SourceUsage asset={asset} capabilities={capabilities} selectedFile={selectedFile} source={source} version={version} detailReady={detailReady} onCopyText={onCopyText} notify={notify}/>;
    if (inline && !selectedFile)
        return usage;
    return <>
    {inline ? <>{usage}<div className="source-actions">{status}</div></> : <>
      <button type="button" className="source-compact-toggle" aria-expanded={tools} aria-controls="source-delivery-tools" onClick={() => setTools(value => !value)}>{tools ? '收起交付工具' : xaml ? '查看 XAML 与仓库 ZIP' : '交付与阅读工具'}<Icon name="chevron-down"/></button>
      <div id="source-delivery-tools" className="source-delivery-tools" data-expanded={tools}>
        <SourceDeliveryActions asset={asset} selectedFile={selectedFile} source={source} onCopyText={onCopyText} notify={notify}>{status}</SourceDeliveryActions>
        {selectedFile && <div className="source-reader-tools">
          <span className="source-current-path" title={path}>{path}</span>
          <label className="source-wrap-toggle"><input type="checkbox" checked={wrap} onChange={event => setWrap(event.target.checked)}/> 自动换行</label>
          <label className="source-wrap-toggle"><input type="checkbox" checked={highlight} onChange={event => setHighlight(event.target.checked)}/> 语法高亮</label>
        </div>}
      </div>
    </>}
    <div className="source-reader-layout">
      {files.length > 1 && <details className="source-file-browser">
        <summary><span className="source-tree-current">{selectedFile?.name}</span><span className="source-tree-count">{files.length} 个文件</span></summary>
        <ul aria-label="已登记源码文件">{files.map(file => <li key={file.path}>
          <button type="button" onClick={() => setFilePath(file.path)} aria-pressed={file.path === path} title={file.path}>
            <Icon name="file-code"/><span>{file.name}</span><small>{file.path.slice(0, file.path.lastIndexOf('/'))}</small>
          </button>
        </li>)}</ul>
      </details>}
      <pre key={path} tabIndex={0} aria-label="源码阅读区" className={'source-view' + (wrap ? ' source-view-wrap' : '')}>
        <SourceCode id={inline ? 'inline-source-code' : 'source-code'} language={language} enabled={highlight && active && source.ready} text={truncated ? source.text.slice(0, DISPLAY_LIMIT).replace(/[\uD800-\uDBFF]$/, '') : source.text}/>
      </pre>
    </div>
  </>;
}
