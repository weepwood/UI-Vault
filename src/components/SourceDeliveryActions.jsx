// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useState } from 'react';
import { resolveAsset } from '../../assets/core/render.js';
import { downloadSourceText, safeSourcePath } from '../../assets/core/source-files.js';
import { getRepositoryArchiveUrl, getStandaloneBundlePath } from '../../assets/core/project-delivery.js';
import { githubSourceLink } from '../../assets/core/github-source-link.js';
import { parameterSchemaFor } from '../../assets/core/demo-parameters.js';
import { canCopyAIContext } from '../../assets/core/ai-context-policy.js';
import { AIQuickCopy } from './AIQuickCopy.jsx';
import { Icon } from './Icon.jsx';
function sourceLink(asset, file) {
    if (asset.privateSnapshot || asset.privateLive)
        return;
    if (asset.source === 'local')
        return githubSourceLink(file ? { source: asset.source, code: file.path } : asset) ?? undefined;
    return asset.sourceUrl || asset.url || asset.originRepo || 'https://github.com/weepwood/UI-Vault';
}
function CopyFile({ source, onCopyText, inlineName, label = '复制源码' }) {
    return <button type="button" id={inlineName ? undefined : 'source-copy'} disabled={!source.ready} onClick={() => onCopyText(source.text, inlineName ? '已复制 ' + inlineName : '项目源码已复制')}>
    <Icon name="copy"/><span>{label}</span>
  </button>;
}
function BundleLink({ path, id, notify, inline = false }) {
    return <a id={inline ? undefined : 'source-bundle'} href={resolveAsset(path)} download={id + '.zip'} className="source-standalone-action" title="仅包含该 Demo 已审核的独立文件" onClick={() => notify('已请求下载 ' + id + '.zip，请查看浏览器下载记录')}>
    <Icon name="download"/><span>{inline ? '下载独立 ZIP' : '下载独立演示 ZIP'}</span>
  </a>;
}
function originLink(asset) {
    const candidates = asset.source === 'external'
        ? [asset.url, asset.originRepo, asset.sourceUrl, asset.siteUrl]
        : [asset.sourceUrl, asset.originRepo, asset.originDemoUrl, safeSourcePath(asset.code, asset.id) && sourceLink(asset)];
    for (const value of candidates) {
        if (typeof value !== 'string' || !value.startsWith('https://'))
            continue;
        try {
            const url = new URL(value);
            if (!url.username && !url.password)
                return url;
        }
        catch {
            continue;
        }
    }
}
function upstreamSourceLabel(asset) {
    return asset.sourceUrl?.toLowerCase().endsWith('.xaml') ? '关键 XAML 源码' : 'GitHub 源码';
}
// 当前版本可阅读的文件、独立交付能力和第三方许可分别判断。
export function SourceUsage({ asset, capabilities, selectedFile, source, version, detailReady, onCopyText, notify }) {
    const [expanded, setExpanded] = useState(true);
    const { deliveryLabel, previewKind, singleFile, externalReference } = capabilities;
    const archived = previewKind === 'archive' || asset.privateLive;
    const local = !archived && asset.source === 'local';
    const bundle = local && getStandaloneBundlePath(asset);
    const standalone = singleFile && selectedFile?.path === asset.code;
    const ai = local && detailReady && Boolean(selectedFile || bundle) && canCopyAIContext(asset);
    const origin = archived ? undefined : originLink(asset);
    const credit = origin?.hostname === 'github.com'
        ? origin.pathname.split('/').filter(Boolean).slice(0, 2).join(' / ') : origin?.hostname;
    const preview = local && safeSourcePath(asset.preview, asset.id) ? asset.preview : undefined;
    const entry = preview?.split('/').at(-1);
    const zipLink = bundle && <BundleLink path={bundle} id={asset.id} notify={notify} inline/>;
    const zipUsage = bundle ? '下载独立 ZIP，完整解压后打开 ' + (entry || '入口文件') + '。' : '';
    const instructions = archived ? '请在预览中查看「历史与源码」，本地档案不提供独立交付。'
        : externalReference ? '外部参考不提供第三方源码。请前往来源网站查看用法和许可。'
            : standalone ? '复制源码，保存为 .html 文件后用浏览器打开。' + (bundle ? '也可' + zipUsage : '')
                : bundle ? zipUsage
                    : selectedFile ? '仅复制当前文件。使用前请按原项目说明核对许可和依赖。'
                        : '此项目尚未登记公开源码，仅供参考。';
    return <section className="source-usage" aria-label="获取与用法">
    <div className="source-usage-heading">
      <h2>获取与用法</h2>
      <span>{archived ? '本地档案' : deliveryLabel}</span>
      {local && parameterSchemaFor(asset) && <span>可调参数</span>}
      {selectedFile && <button type="button" aria-expanded={expanded} aria-controls="source-usage-notes" onClick={() => setExpanded(value => !value)}>{expanded ? '收起说明' : '展开说明'}<Icon name="chevron-down"/></button>}
    </div>
    {!archived && (selectedFile || bundle || preview || origin) && <div className="source-buttons" role="group" aria-label="获取方式">
      {!standalone && zipLink}
      {local && selectedFile && <CopyFile inlineName={selectedFile.name} source={source} onCopyText={onCopyText} label={standalone ? '复制源码' : '复制当前文件'}/>}
      {standalone && zipLink}
      {ai && <AIQuickCopy inline asset={asset} version={version} onCopyText={onCopyText} notify={notify}/>}
      {preview && <a href={resolveAsset(preview)} target="_blank" rel="noopener noreferrer"><Icon name="external-link"/>单独打开</a>}
      {origin && <a href={origin.href} target="_blank" rel="noopener noreferrer"><Icon name="external-link"/>查看来源</a>}
    </div>}
    <div id="source-usage-notes" hidden={!expanded && !!selectedFile}>
      <p role={selectedFile ? undefined : 'status'}>{instructions}
        {ai && '把资料粘贴给 AI，说明要复用的外观和交互。'}</p>
      {!archived && <p>来源 · {asset.originName || credit || asset.projectId || '未标注'}
        <span className="source-license">许可 · {asset.license?.trim() || '未核实'}</span></p>}
    </div>
  </section>;
}
// 交付操作与对应说明共用同一份 ZIP 判定。读取状态和重试入口由弹窗传入。
export function SourceDeliveryActions({ asset, selectedFile, source, onCopyText, notify, children }) {
    // 独立交付文件通过静态白名单生成；外部仓库由 GitHub 提供整仓快照。
    const standaloneBundle = getStandaloneBundlePath(asset);
    const repositoryArchive = getRepositoryArchiveUrl(asset);
    function downloadCurrent() {
        if (!source.ready || !selectedFile)
            return;
        try {
            const name = downloadSourceText(source.text, selectedFile.name);
            notify('已下载 ' + name);
        }
        catch {
            notify('下载失败，请通过 GitHub 查看并保存文件');
        }
    }
    return (<>
      <div className="source-actions">
        {children}
        <div className="source-buttons" role="group" aria-label="源码操作">
          {asset.source === 'external' && <a id="source-repo" hidden={asset.privateSnapshot} className="source-upstream-action" href={sourceLink(asset, selectedFile)} target="_blank" rel="noopener noreferrer">
            <Icon name="external-link"/><span>{upstreamSourceLabel(asset)}</span>
          </a>}
          <CopyFile source={source} onCopyText={onCopyText}/>
          <button type="button" id="source-download" disabled={!source.ready} onClick={downloadCurrent}>
            <Icon name="download"/><span>下载文件</span>
          </button>
          {standaloneBundle && <BundleLink path={standaloneBundle} id={asset.id} notify={notify}/>}
          {repositoryArchive && <a id="source-repo-archive" href={repositoryArchive} target="_blank" rel="noopener noreferrer" title="包含 GitHub 仓库全部目录">
            <Icon name="download"/><span>下载完整仓库 ZIP</span>
          </a>}
          {asset.source !== 'external' && <a id="source-repo" hidden={asset.privateSnapshot} className="source-upstream-action" href={sourceLink(asset, selectedFile)} target="_blank" rel="noopener noreferrer">
            <Icon name="external-link"/><span>GitHub 源码</span>
          </a>}
        </div>
      </div>
      <p className="source-delivery-note" role="note">
        {asset.privateSnapshot ? '历史源码与版本证据请看预览，无独立交付包。' : asset.source === 'external'
            ? asset.id === 'nexadesk-command-ui'
                ? '关键 XAML 文件用于研究动作检索、历史记录与快捷键；上游完整仓库 ZIP 不是本站可复制资产。作者及各项许可待核实。'
                : '仓库 ZIP 包含完整项目，请核对许可与依赖。'
            : standaloneBundle
                ? '独立演示 ZIP 含已审核的运行文件，可独立打开。'
                : asset.copyable === true
                    ? '可独立保存为单文件。复用请保留来源与许可。'
                    : '源码供参考，依赖与构建请查阅原项目。'}
      </p>
    </>);
}
