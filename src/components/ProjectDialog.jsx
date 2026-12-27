// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { projectInfoMarkup } from '../../assets/core/workbench.js';
import { resolveAsset } from '../../assets/core/render.js';
import { Icon } from './WorkbenchSelect.jsx';
import { getSourceFiles, readSourceText } from '../../assets/core/source-files.js';
import { SourceDeliveryActions } from './SourceDeliveryActions.jsx';
import { ShowcaseGuide } from './ShowcaseGuide.jsx';
import { DesignGuide } from './DesignGuide.jsx';
import { AIContextPanel } from './AIContext.jsx';
import { SourceCode } from './SourceCode.jsx';
import { DemoParameterPanel } from './DemoParameterPanel.jsx';
import { parameterSchemaFor } from '../../assets/core/demo-parameters.js';
import { DIALOG_CLOSE_DURATION, PANEL_MOTION_EASE, panelMotionReduced, watchPanelMotion } from '../../assets/core/panel-motion.js';
function safeStrings(value) {
    return Array.isArray(value) ? value.filter(item => typeof item === 'string').slice(0, 12) : [];
}
// 原生 dialog 的默认高度随隐藏 pane 的内容变化；打开时锁定实际高度，避免标签切换导致整个弹窗跳动。
// 命令式修改传进来的 dialog 节点写在这里：节点是按引用修改的 DOM，而不是要改写的 props 值。
function lockDialogHeight(root) {
    const height = root.getBoundingClientRect().height;
    if (height <= 0)
        return;
    root.style.height = Math.ceil(height) + 'px';
    root.dataset.stableHeight = 'true';
}
// 退场动画的样式钩子只写 DOM 属性；封装成函数，避免把 dialog 节点的命令式修改混进渲染值。
function markDialogClosing(root, closing) {
    root.toggleAttribute('data-dialog-closing', closing);
}
const TAB_MOTION_DURATION = { pointer: 280, touch: 420, keyboard: 200 };
const TAB_MOTION_EASE = 'cubic-bezier(.32,.72,0,1)';
const TAB_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
function canMoveTabIndicator() {
    return !matchMedia(TAB_MOTION_QUERY).matches && !matchMedia('(forced-colors: active)').matches &&
        document.documentElement.dataset.motion !== 'reduced';
}
function useDialogTabIndicator(tab, open, assetId) {
    const tabList = useRef(null), indicator = useRef(null), pending = useRef(null), active = useRef(null);
    useLayoutEffect(() => {
        const list = tabList.current, marker = indicator.current;
        const request = pending.current;
        pending.current = null;
        active.current?.cancel();
        active.current = null;
        if (!list || !marker)
            return;
        delete list.dataset.indicatorMoving;
        if (!open || !request || request.tab !== tab || request.assetId !== assetId ||
            typeof marker.animate !== 'function' || !canMoveTabIndicator())
            return;
        const target = list.querySelector('[role="tab"][aria-selected="true"]')?.getBoundingClientRect();
        if (!target?.width)
            return;
        const origin = marker.getBoundingClientRect();
        const from = request.rect;
        // 静止时保留原按钮边框；移动时只画一条线。交接前后使用同一组边框坐标。
        const transform = (box) => `translate(${box.left - origin.left}px,${box.bottom - origin.bottom}px) scaleX(${box.width})`;
        const animation = marker.animate([
            { transform: transform(from) },
            { transform: transform(target) }
        ], { duration: TAB_MOTION_DURATION[request.input], easing: TAB_MOTION_EASE, fill: 'both' });
        active.current = animation;
        list.dataset.indicatorMoving = 'true';
        animation.onfinish = () => {
            if (active.current !== animation)
                return;
            delete list.dataset.indicatorMoving;
            active.current = null;
            animation.cancel();
        };
    }, [tab, open, assetId]);
    useEffect(() => {
        if (!open)
            return;
        const list = tabList.current;
        if (!list)
            return;
        const settle = () => {
            pending.current = null;
            active.current?.cancel();
            active.current = null;
            delete list.dataset.indicatorMoving;
        };
        const media = [matchMedia(TAB_MOTION_QUERY), matchMedia('(forced-colors: active)')];
        const onPreferenceChange = () => { if (!canMoveTabIndicator())
            settle(); };
        const observer = new MutationObserver(onPreferenceChange);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
        for (const query of media)
            query.addEventListener?.('change', onPreferenceChange);
        window.addEventListener('resize', settle);
        return () => {
            settle();
            observer.disconnect();
            for (const query of media)
                query.removeEventListener?.('change', onPreferenceChange);
            window.removeEventListener('resize', settle);
        };
    }, [open]);
    function prepare(next, input) {
        const list = tabList.current;
        if (!list || next === tab || !canMoveTabIndicator())
            return;
        const visibleIndicator = active.current ? indicator.current : list.querySelector('[role="tab"][aria-selected="true"]');
        const rect = visibleIndicator?.getBoundingClientRect();
        if (rect?.width)
            pending.current = { tab: next, assetId, input, rect };
    }
    return { tabList, indicator, prepare };
}
const PageInfoPanel = memo(function PageInfoPanel({ info, asset }) {
    if (!info)
        return <div className="page-info-empty"><strong>{asset?.title || '当前页面'}</strong><p>此页面暂未提供额外的组件说明。可在预览中查看交互与视觉效果。</p></div>;
    const pattern = info.pattern && typeof info.pattern === 'object' ? info.pattern : {};
    const summary = pattern.summary || info.summary;
    const facts = [['类别', pattern.category], ['平台', pattern.platform], ['密度', pattern.density], ['布局', pattern.layout], ['设计体系', pattern.status]].filter(([, value]) => typeof value === 'string' && value.trim());
    const lists = [['视觉特征', pattern.characteristics], ['交互方式', pattern.interactions], ['适用场景', pattern.suitableFor], ['设计注意', pattern.cautions]]
        .map(([title, items]) => [title, safeStrings(items)]).filter(([, items]) => items.length);
    const sections = Array.isArray(info.sections) ? info.sections.slice(0, 10) : [];
    const sources = Array.isArray(pattern.sources) ? pattern.sources : info.links || [];
    const palette = Array.isArray(info.palette) ? info.palette.filter(color => typeof color === 'string' && /^#[\da-f]{3,8}$/i.test(color)).slice(0, 10) : [];
    return <div className="page-info-content">
    <div className="page-info-intro"><span className="page-info-eyebrow">页面信息</span><h3>{pattern.name || asset?.title || '组件说明'}</h3>{summary && <p>{summary}</p>}</div>
    {!!facts.length && <dl className="page-info-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    {!!lists.length && <div className="page-info-groups">{lists.map(([title, items]) => <section className="page-info-group" key={title}><h4>{title}</h4><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></section>)}</div>}
    {!!sections.length && <div className="page-info-groups">{sections.map((section, index) => <section className="page-info-group" key={index}><h4>{section.title || '补充说明'}</h4>{safeStrings(section.paragraphs).map((item, i) => <p key={'p' + i}>{item}</p>)}{safeStrings(section.items).length > 0 && <ul>{safeStrings(section.items).map((item, i) => <li key={i}>{item}</li>)}</ul>}{typeof section.code === 'string' && <pre><code>{section.code}</code></pre>}</section>)}</div>}
    {!!palette.length && <section className="page-info-palette"><h4>常用颜色</h4><div>{palette.map(color => <span key={color} title={color}><i style={{ backgroundColor: color }}/>{color}</span>)}</div></section>}
    {!!sources.length && <section className="page-info-sources"><h4>相关链接</h4><div>{sources.slice(0, 8).map((link, index) => {
                const href = typeof link === 'string' ? link : link?.url;
                const label = typeof link === 'string' ? link : link?.label || link?.kind || href;
                if (typeof href !== 'string' || !/^https:\/\//i.test(href))
                    return null;
                return <a key={index} href={href} target="_blank" rel="noopener noreferrer">{label}</a>;
            })}</div></section>}
    {safeStrings(info.notices).map((notice, index) => <p className="page-info-notice" key={index}>{notice}</p>)}
  </div>;
});
/**
 * ProjectDialog 的标签页、异步源码、焦点、Escape 和复制逻辑全由 React 管理。
 * 保留 <dialog id="project-dialog"> 原生顶层语义，状态切换不触碰 iframe。
 */
export function ProjectDialog({ root, asset, versionId = "original", labels, project = null, projectAssetCount = 0, componentFamily, showcaseAssets = [], relatedComponents = [], consolidatedTheme, relatedThemes = [], open, openSource, dockOpen, onOpenChange, onCopySource, onCopyLink, onCopyText, notify, onEditParameters, onRelatedAsset, detailReady = true, retryDetail }) {
    const [tab, setTab] = useState('overview');
    const [sourceRequested, setSourceRequested] = useState(false);
    if (Boolean(open && openSource) !== sourceRequested) {
        setSourceRequested(Boolean(open && openSource));
        if (open && openSource)
            setTab('source');
    }
    const [filePath, setFilePath] = useState('');
    const [sourceRetry, setSourceRetry] = useState(0);
    const [wrapSource, setWrapSource] = useState(false);
    const [highlightSource, setHighlightSource] = useState(false);
    const [sourceToolsOpen, setSourceToolsOpen] = useState(false);
    // 只保存“真正取回（或失败）的源码”；加载占位与未打开时的提示由下面的 source 在渲染期派生。
    const [loadedSource, setSource] = useState({ id: null, path: null, text: '', status: '', ready: false });
    const [pageInfo, setPageInfo] = useState({ id: null, info: null });
    const assetId = asset?.id, assetSource = asset?.source, assetPreview = asset?.preview;
    const { tabList, indicator, prepare: prepareTabIndicator } = useDialogTabIndicator(tab, open, assetId);
    // 关闭时仍保留各页签的 DOM。同一 ID 切换版本也会替换资产和源码白名单。
    const files = useMemo(() => getSourceFiles(asset), [asset]);
    const selectedFile = useMemo(() => files.find(file => file.path === filePath) || files[0], [files, filePath]);
    const infoMarkup = useMemo(() => ({ __html: asset ? projectInfoMarkup(asset, labels) : '' }), [asset, labels]);
    const pageParameters = useMemo(() => open && tab === 'page-info' && parameterSchemaFor(asset), [open, tab, asset]);
    // 源码面板的显示状态按“资产 + 文件”派生：已取回的同一文件一直复用（来回切换标签不闪加载态、
    // 也不重复请求）；本次打开源码标签但尚未取回时显示加载占位；其余情况显示对应来源的提示占位。
    const sourceIntended = !!assetId && assetSource === 'local' && !!selectedFile && open && tab === 'source';
    const sourceFetched = loadedSource.id === assetId && loadedSource.path === selectedFile?.path;
    // 外部项目与未登记文件各有专门的说明文案：这两类不会发起请求，文案必须由来源决定，不能退回通用提示。
    const sourcePlaceholder = assetId && assetSource !== 'local'
        ? { id: assetId, path: null, text: '此项目的源代码保存在原始仓库中，请通过 GitHub 源码链接查看。', status: '外部项目 · 不复制第三方源代码', ready: false }
        : assetId && !selectedFile
            ? { id: assetId, path: null, text: asset?.privateSnapshot ? '真实历史源码在主预览区的「历史与源码」中。' : '此多文件项目尚未登记可直接查看的源码文件，请在 GitHub 查看完整实现。', status: '尚未登记可下载文件', ready: false }
            : { id: null, path: null, text: '选择“源代码”查看项目实现。', status: '选择源码标签后加载', ready: false };
    const source = sourceFetched ? loadedSource : sourceIntended
        ? { id: assetId, path: selectedFile.path, text: '正在加载本地源码…', status: '正在读取 ' + selectedFile.name, ready: false }
        : sourcePlaceholder;
    const savedFocus = useRef(null);
    const sourceTab = useRef(null);
    const lastTabPointer = useRef('pointer');
    // 切换资产必须同步丢弃上一次的标签页、源码与页面信息：若改成渲染期派生，
    // 再次打开同一资产时会命中旧内容而不再重新请求源码（现有测试也锁定了这个 effect 形态）。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setTab('overview'); setSourceToolsOpen(false); setFilePath(''); setSource({ id: null, path: null, text: '', status: '', ready: false }); setPageInfo({ id: null, info: null }); }, [assetId, assetPreview]);
    useEffect(() => {
        if (!root)
            return;
        if (open && assetId) {
            if (!root.open) {
                savedFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
                root.showModal();
                lockDialogHeight(root);
            }
        }
        else if (root.open) {
            if (panelMotionReduced() || typeof root.animate !== 'function') {
                root.close();
                return;
            }
            // 退场只做 4px 下移与淡出；动画结束后再 close()，让焦点归还在视觉收尾之后。
            const animation = root.animate([
                { opacity: 1, transform: 'translateY(0px)' },
                { opacity: 0, transform: 'translateY(4px)' }
            ], { duration: DIALOG_CLOSE_DURATION, easing: PANEL_MOTION_EASE.close, fill: 'both' });
            markDialogClosing(root, true);
            let finished = false;
            const stop = () => {
                if (finished)
                    return;
                finished = true;
                unwatch();
                window.clearTimeout(timer);
                animation.onfinish = null;
                animation.cancel();
                markDialogClosing(root, false);
            };
            const finish = () => {
                if (finished)
                    return;
                stop();
                if (root.open)
                    root.close();
            };
            const timer = window.setTimeout(finish, DIALOG_CLOSE_DURATION + 80);
            const unwatch = watchPanelMotion(() => { if (panelMotionReduced())
                finish(); }, finish);
            animation.onfinish = finish;
            // 切换资产或重新打开时先取消上一次退场，旧计时器不能关闭新弹窗。
            return stop;
        }
    }, [root, open, assetId]);
    useEffect(() => {
        if (!root)
            return;
        let backdropPointer = null;
        const close = () => {
            if (root.open)
                return;
            backdropPointer = null;
            root.style.removeProperty('height');
            delete root.dataset.stableHeight;
            markDialogClosing(root, false);
            onOpenChange(false);
            const target = savedFocus.current;
            if (target?.isConnected && !target.disabled && !target.closest?.('[inert]'))
                target.focus?.({ preventScroll: true });
            savedFocus.current = null;
        };
        const outside = (event) => {
            const rect = root.getBoundingClientRect();
            return event.target === root && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom);
        };
        const down = (event) => { backdropPointer = event.isPrimary && event.button === 0 && outside(event) ? event.pointerId : null; };
        const up = (event) => {
            const dismiss = backdropPointer === event.pointerId && outside(event);
            backdropPointer = null;
            if (dismiss)
                onOpenChange(false);
        };
        const cancelPointer = () => { backdropPointer = null; };
        // 原生 Escape 的 cancel 也先走退场动画；减少动效时保留浏览器即时关闭。
        const cancel = (event) => {
            backdropPointer = null;
            if (!root.open || panelMotionReduced())
                return;
            event.preventDefault();
            onOpenChange(false);
        };
        root.addEventListener('close', close);
        root.addEventListener('pointerdown', down);
        root.addEventListener('pointerup', up);
        root.addEventListener('pointercancel', cancelPointer);
        root.addEventListener('cancel', cancel);
        return () => { root.removeEventListener('close', close); root.removeEventListener('pointerdown', down); root.removeEventListener('pointerup', up); root.removeEventListener('pointercancel', cancelPointer); root.removeEventListener('cancel', cancel); };
    }, [root, onOpenChange]);
    useEffect(() => {
        if (!open || tab !== 'source' || !asset)
            return;
        // 外部项目与尚未登记文件的 Demo 都不发请求；这两种情况的占位文案由上面的 source 派生，
        // 因此不需要在 effect 里同步写一次状态。
        if (asset.source !== 'local') {
            return;
        }
        if (!selectedFile) {
            return;
        }
        const path = selectedFile.path;
        // 仅在文件发生变化或尚未成功加载时请求。来回切换说明与源码时复用已显示内容，避免先闪出加载态。
        if (source.id === asset.id && source.path === path && source.ready)
            return;
        const controller = new AbortController();
        readSourceText(path, { assetId: asset.id, signal: controller.signal })
            .then(code => {
            if (!controller.signal.aborted)
                setSource({ id: asset.id, path, text: code, status: selectedFile.language + ' · ' + code.split('\n').length + ' 行', ready: true });
        })
            .catch(error => {
            if (controller.signal.aborted)
                return;
            console.warn('UI-Vault 源码加载失败:', error);
            setSource({ id: asset.id, path, text: '无法加载此源码文件，请通过 GitHub 查看。', status: '源码加载失败', ready: false });
        });
        return () => controller.abort();
        // source 的 id/path/ready 只用于判断“同一资产的同一文件是否已加载完成”，
        // 把它们写进依赖会让本 effect 自己写入的结果再次把它唤醒（重复请求同一文件），
        // 所以这里故意只依赖请求键：资产、标签页与文件路径。
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [asset?.id, open, tab, selectedFile?.path, sourceRetry]);
    useEffect(() => {
        if (!assetId || assetSource !== 'local')
            return;
        const receive = (event) => {
            const frame = document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
            if (!frame || event.source !== frame.contentWindow || event.data?.type !== 'ui-vault:page-info')
                return;
            try {
                const expected = new URL(resolveAsset(assetPreview), document.baseURI).pathname;
                if (event.data.path !== expected)
                    return;
            }
            catch {
                return;
            }
            if (event.data.info && typeof event.data.info === 'object')
                setPageInfo({ id: assetId, info: event.data.info });
        };
        window.addEventListener('message', receive);
        return () => window.removeEventListener('message', receive);
    }, [assetId, assetPreview, assetSource]);
    useEffect(() => {
        if (!open || tab !== 'page-info' || !assetId || assetSource !== 'local')
            return;
        const frame = document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
        frame?.contentWindow?.postMessage({ type: 'ui-vault:request-page-info' }, '*');
    }, [open, tab, assetId, assetSource]);
    if (!root)
        return null;
    function infoClick(event) {
        if (!(event.target instanceof Element))
            return;
        const copy = event.target.closest('[data-copy]');
        if (copy?.dataset.copy) {
            onCopySource(copy.dataset.copy);
            return;
        }
        if (event.target.closest('[data-copy-link]'))
            onCopyLink();
    }
    function activateTab(next, input) {
        prepareTabIndicator(next, input);
        setTab(next);
    }
    function tabInput(event, fallback = 'pointer') {
        const { pointerType, detail } = event.nativeEvent;
        return detail === 0 ? 'keyboard' : pointerType === 'touch' ? 'touch' : pointerType ? 'pointer' : fallback;
    }
    function clickTab(event) {
        activateTab(event.currentTarget.dataset.infoTab, tabInput(event, lastTabPointer.current));
    }
    function tabKeys(event) {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
            return;
        event.preventDefault();
        const tabs = asset?.designGuidePath ? ['overview', 'source', 'page-info', 'design-guide'] : ['overview', 'source', 'page-info'];
        const index = tabs.indexOf(tab);
        const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) : tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        if (!next)
            return;
        activateTab(next, 'keyboard');
        document.getElementById('tab-' + next)?.focus();
    }
    const kind = asset ? (labels[asset.type] || asset.type) + ' · ' +
        (asset.privateSnapshot ? '本地源码档案' : asset.source === 'local' ? '本地 Demo' : asset.siteUrl ? '在线预览' : '外部项目') : '项目资料';
    const isCurrent = source.id === asset?.id && source.path === (selectedFile?.path ?? null);
    return createPortal(<div className="dialog-shell">
    <header className="dialog-header">
      <div className="dialog-heading">
        <span className="dialog-kind" id="dialog-kind">{kind}</span>
        <h2 id="dialog-title">{asset?.title || '项目说明与源码'}</h2>
      </div>
      <button type="button" id="dialog-close" className="dialog-close" aria-label="关闭项目说明" onClick={() => onOpenChange(false)}><Icon name="x"/></button>
    </header>
    <div className="dialog-tabs" ref={tabList} role="tablist" aria-label="项目资料类型" onKeyDown={tabKeys} onPointerDownCapture={event => { lastTabPointer.current = event.pointerType === 'touch' ? 'touch' : 'pointer'; }}>
      <button id="tab-overview" type="button" role="tab" data-info-tab="overview" aria-selected={tab === 'overview'} aria-controls="dialog-overview" tabIndex={tab === 'overview' ? 0 : -1} onClick={clickTab}>
        <Icon name="book-open"/><span>项目说明</span>
      </button>
      <button id="tab-source" type="button" role="tab" data-info-tab="source" aria-selected={tab === 'source'} aria-controls="dialog-source" tabIndex={tab === 'source' ? 0 : -1} ref={sourceTab} onClick={clickTab}>
        <Icon name="code-xml"/><span>源代码</span>
      </button>
      <button id="tab-page-info" type="button" role="tab" data-info-tab="page-info" aria-selected={tab === 'page-info'} aria-controls="dialog-page-info" tabIndex={tab === 'page-info' ? 0 : -1} onClick={clickTab}>
        <Icon name="info"/><span>页面信息</span>
      </button>
      {asset?.designGuidePath && <button id="tab-design-guide" type="button" role="tab" data-info-tab="design-guide" aria-selected={tab === 'design-guide'} aria-controls="dialog-design-guide" tabIndex={tab === 'design-guide' ? 0 : -1} onClick={clickTab}>
        <Icon name="file-text"/><span>设计指南</span>
      </button>}
      <span className="dialog-tab-indicator" ref={indicator} aria-hidden="true"/>
    </div>
    <section id="dialog-overview" className="dialog-pane" role="tabpanel" aria-labelledby="tab-overview" tabIndex={0} hidden={tab !== 'overview'}>
      {open && tab === 'overview' && asset && !asset.privateSnapshot && retryDetail && <p role="alert">资产详情加载失败。<button type="button" className="text-reset" onClick={retryDetail}>重新加载详情</button></p>}
      {open && tab === 'overview' && asset && !asset.privateSnapshot && !retryDetail && <AIContextPanel key={asset.id + ":" + asset.preview + ":" + versionId} asset={asset} version={versionId} notify={notify} onCopyText={onCopyText} detailReady={detailReady}/>}
      {['ui-foundation-kit', 'workbench-components'].includes(asset?.id || '') && <button type="button" className="parameter-dock-launch" onClick={() => onRelatedAsset?.('interaction-examples')}>查看材质与连续交互组件</button>}
      {open && tab === 'overview' && <ShowcaseGuide asset={asset} assets={showcaseAssets} onSelect={onRelatedAsset}/>}
      <div id="project-info" className="project-info" onClick={infoClick} dangerouslySetInnerHTML={infoMarkup}/>
      {componentFamily && relatedComponents.length > 0 && <section className="project-info"><h3>相关实现 · {componentFamily.name}</h3><p>同类组件的不同实现，具体行为与复用条件以各自说明为准。</p><div className="project-links related-implementations">{relatedComponents.map(item => <div className="related-implementation" key={item.id}><button type="button" aria-describedby={item.subtitle ? "related-desc-" + item.id : undefined} onClick={() => onRelatedAsset?.(item.id)}>{item.title}</button>{item.subtitle && <span id={"related-desc-" + item.id}>{item.subtitle}</span>}</div>)}</div></section>}
      {consolidatedTheme && relatedThemes.length > 0 && <section className="project-info"><h3>同主题实现 · {consolidatedTheme.name}</h3><p>{consolidatedTheme.difference} 默认目录合并同主题入口，搜索、收藏、来源筛选和原链接仍可访问各自实现。</p><div className="project-links">{relatedThemes.map(item => <button key={item.id} type="button" onClick={() => onRelatedAsset?.(item.id)}>{item.title}</button>)}</div></section>}
      {!!asset?.relatedAssets?.length && <section className="project-info"><h3>同类设计研究</h3><p>参考候选，不表示实现等价或已通过复用验证。</p><div className="project-links">{asset.relatedAssets.map(r => <button key={r.id} type="button" onClick={() => onRelatedAsset?.(r.id)}>{r.title} · {r.relationship}</button>)}</div></section>}
    </section>
    <section id="dialog-source" className="dialog-pane dialog-source-pane" role="tabpanel" aria-labelledby="tab-source" tabIndex={0} hidden={tab !== 'source'}>
      {<button type="button" className="source-compact-toggle" aria-expanded={sourceToolsOpen} aria-controls="source-delivery-tools" onClick={() => setSourceToolsOpen(value => !value)}>{sourceToolsOpen ? '收起交付工具' : '交付与阅读工具'}<Icon name="chevron-down"/></button>}
      <div id="source-delivery-tools" className="source-delivery-tools" data-expanded={sourceToolsOpen}>
      <SourceDeliveryActions asset={asset} selectedFile={selectedFile} source={source} isCurrent={isCurrent} onCopyText={onCopyText} notify={notify}>
        <div className="source-file-controls">
          {files.length === 1 && selectedFile && <span className="source-file-label">{selectedFile.name}</span>}
          <span id="source-status" role="status">{isCurrent ? source.status : '选择源码标签后加载'}</span>
          {isCurrent && source.status === '源码加载失败' && <button type="button" className="text-reset" onClick={() => { setSource({ id: null, path: null, text: '', status: '', ready: false }); setSourceRetry(n => n + 1); }}>重新读取源码</button>}
        </div>
      </SourceDeliveryActions>
      {selectedFile && <div className="source-reader-tools"><span className="source-current-path" title={selectedFile.path}>{selectedFile.path}</span><label className="source-wrap-toggle"><input type="checkbox" checked={wrapSource} onChange={event => setWrapSource(event.target.checked)}/> 自动换行</label><label className="source-wrap-toggle"><input type="checkbox" checked={highlightSource} onChange={event => setHighlightSource(event.target.checked)}/> 语法高亮</label></div>}
      </div>
      <div className="source-reader-layout">
      {files.length > 1 && <details className="source-file-browser" key={asset?.id + ':' + asset?.preview}><summary><span className="source-tree-current">{selectedFile?.name || '选择文件'}</span><span className="source-tree-count">{files.length} 个文件</span></summary><ul aria-label="已登记源码文件">{files.map(file => <li key={file.path}><button type="button" onClick={() => setFilePath(file.path)} aria-pressed={file.path === selectedFile?.path}><Icon name="file-code"/><span>{file.name}</span><small>{file.path.slice(0, file.path.lastIndexOf('/'))}</small></button></li>)}</ul></details>}
      <pre tabIndex={0} aria-label="源码阅读区" className={'source-view' + (wrapSource ? ' source-view-wrap' : '')}><SourceCode text={isCurrent ? source.text : '选择“源代码”查看项目实现。'} language={selectedFile?.language} enabled={Boolean(highlightSource && open && tab === 'source' && isCurrent && source.ready)}/></pre>
      </div>
    </section>
    <section id="dialog-page-info" className="dialog-pane page-info-pane" role="tabpanel" aria-labelledby="tab-page-info" tabIndex={0} hidden={tab !== 'page-info'}>
      {project && <section className="project-source-card" aria-label="所属来源项目">
        <div className="project-source-card-title">
          <span>所属项目</span>
          <strong>{project.name}</strong>
          <span>{projectAssetCount} 条资产</span>
        </div>
        <a hidden={project.privateSnapshot} href={project.repository} target="_blank" rel="noopener noreferrer" title="打开完整来源仓库，不改变当前预览"><Icon name="external-link"/>查看仓库</a>
      </section>}
      {pageParameters && onEditParameters && <button className="parameter-dock-launch" type="button" onClick={onEditParameters}><Icon name="sliders-horizontal"/> 在预览旁实时编辑</button>}
      {pageParameters && !dockOpen && asset && <DemoParameterPanel key={asset.id + ':' + asset.preview} asset={asset} notify={notify} onCopy={onCopyText}/>}
      <PageInfoPanel info={pageInfo.id === asset?.id ? pageInfo.info : null} asset={asset}/>
    </section>
    {asset?.designGuidePath && <section id="dialog-design-guide" className="dialog-pane design-guide-pane" role="tabpanel" aria-labelledby="tab-design-guide" tabIndex={0} hidden={tab !== 'design-guide'}>
      {tab === 'design-guide' && <DesignGuide asset={asset} onCopyText={onCopyText} notify={notify}/>}
    </section>}
  </div>, root);
}
