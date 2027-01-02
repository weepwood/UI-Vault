// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { externalIndexInfo, projectInfoMarkup } from '../../assets/core/workbench.js';
import { Icon } from './WorkbenchSelect.jsx';
import { ShowcaseGuide } from './ShowcaseGuide.jsx';
import { DesignGuide } from './DesignGuide.jsx';
import { PanelPending, usePanelModule, tabKeys } from './PanelLoader.jsx';
import { SourceReader } from './SourceReader.jsx';
import { loadParameterDock } from '../panelModules.js';
import { parameterSchemaFor } from '../../assets/core/demo-parameters.js';
import { DIALOG_CLOSE_DURATION, PANEL_MOTION_EASE, panelMotionReduced, watchPanelMotion } from '../../assets/core/panel-motion.js';
// 复用资料模块，避免为内嵌源码再拆一个共享块。
export { SourceReader };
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
const INFO_TABS = [
    ['overview', '项目说明', 'book-open'], ['source', '源代码', 'code-xml'],
    ['page-info', '页面信息', 'info'], ['design-guide', '设计指南', 'file-text']
];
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
            typeof marker.animate !== 'function' || panelMotionReduced())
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
        const unwatch = watchPanelMotion(() => { if (panelMotionReduced())
            settle(); }, settle);
        return () => { settle(); unwatch(); };
    }, [open]);
    function prepare(next, input) {
        const list = tabList.current;
        if (!list || next === tab || panelMotionReduced())
            return;
        const visibleIndicator = active.current ? indicator.current : list.querySelector('[role="tab"][aria-selected="true"]');
        const rect = visibleIndicator?.getBoundingClientRect();
        if (rect?.width)
            pending.current = { tab: next, assetId, input, rect };
    }
    return { tabList, indicator, prepare };
}
const PageInfoPanel = memo(function PageInfoPanel({ info, asset }) {
    if (!info) {
        const index = asset && externalIndexInfo(asset);
        if (index)
            return <div className="page-info-empty"><strong>{index.title}</strong><p>{index.description}</p></div>;
        return <div className="page-info-empty"><strong>{asset?.title || '当前页面'}</strong><p>此页面暂未提供额外的组件说明。可在预览中查看交互与视觉效果。</p></div>;
    }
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
export function ProjectDialog({ root, takePendingOpener, AIContextPanel, asset, pageInfo = null, versionId = "original", labels, project = null, projectAssetCount = 0, componentFamily, showcaseAssets = [], relatedComponents = [], consolidatedTheme, relatedThemes = [], open, openSource, dockOpen, onOpenChange, onCopySource, onCopyLink, onCopyText, notify, onEditParameters, onRelatedAsset, detailReady = true, retryDetail }) {
    const assetId = asset?.id, assetSource = asset?.source;
    const sourceKey = assetId + ':' + versionId;
    const direct = Boolean(open && openSource);
    const [entry, setEntry] = useState({ sourceKey, direct });
    const [tab, setTab] = useState(direct ? 'source' : 'overview');
    // 参数栏可直接进入源码，随后仍可在同一弹窗内切换资料。
    const changed = entry.sourceKey !== sourceKey;
    if (changed || entry.direct !== direct) {
        setEntry({ sourceKey, direct });
        if (changed || direct)
            setTab(direct ? 'source' : 'overview');
    }
    const { tabList, indicator, prepare: prepareTabIndicator } = useDialogTabIndicator(tab, open, assetId);
    const infoMarkup = useMemo(() => ({ __html: asset ? projectInfoMarkup(asset, labels) : '' }), [asset, labels]);
    const pageParameters = useMemo(() => open && tab === 'page-info' && parameterSchemaFor(asset), [open, tab, asset]);
    const parameters = usePanelModule(Boolean(pageParameters && !dockOpen), loadParameterDock);
    const DemoParameterPanel = parameters.value?.DemoParameterPanel;
    const savedFocus = useRef(null);
    const lastTabPointer = useRef('pointer');
    useLayoutEffect(() => {
        if (!root)
            return;
        if (open && assetId) {
            const opener = takePendingOpener();
            if (opener || !root.open) {
                savedFocus.current = opener || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
                if (!root.open)
                    root.showModal();
                else
                    root.querySelector('#dialog-close')?.focus({ preventScroll: true });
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
    }, [root, open, assetId, takePendingOpener]);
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
    function clickTab(event) {
        const { pointerType, detail } = event.nativeEvent;
        const next = event.currentTarget.dataset.infoTab;
        prepareTabIndicator(next, detail === 0 ? 'keyboard' : pointerType === 'touch' ? 'touch' : pointerType ? 'pointer' : lastTabPointer.current);
        setTab(next);
    }
    const overview = open && tab === 'overview';
    const kind = asset ? (labels[asset.type] || asset.type) + ' · ' +
        (asset.privateSnapshot ? '本地源码档案' : asset.source === 'local' ? '本地 Demo' : asset.siteUrl ? '在线预览' : '外部项目') : '项目资料';
    return createPortal(<div className="dialog-shell" data-external-index={asset?.source === 'external' && !asset.siteUrl || undefined}>
    <header className="dialog-header">
      <div className="dialog-heading">
        <span className="dialog-kind" id="dialog-kind">{kind}</span>
        <h2 id="dialog-title">{asset?.title || '项目说明与源码'}</h2>
      </div>
      <button type="button" id="dialog-close" className="dialog-close" aria-label="关闭项目说明" onClick={() => onOpenChange(false)}><Icon name="x"/></button>
    </header>
    <div className="dialog-tabs" ref={tabList} role="tablist" aria-label="项目资料类型" onKeyDown={tabKeys} onPointerDownCapture={event => { lastTabPointer.current = event.pointerType === 'touch' ? 'touch' : 'pointer'; }}>
      {INFO_TABS.map(([id, label, icon]) => id === 'design-guide' && !asset?.designGuidePath ? null :
            <button key={id} id={'tab-' + id} type="button" role="tab" data-info-tab={id} aria-selected={tab === id} aria-controls={'dialog-' + id} tabIndex={tab === id ? 0 : -1} onClick={clickTab}>
          <Icon name={icon}/><span>{label}</span>
        </button>)}
      <span className="dialog-tab-indicator" ref={indicator} aria-hidden="true"/>
    </div>
    <section id="dialog-overview" className="dialog-pane" role="tabpanel" aria-labelledby="tab-overview" tabIndex={0} hidden={tab !== 'overview'}>
      {overview && asset && !asset.privateSnapshot && (retryDetail
            ? <p role="alert">资产详情加载失败。<button type="button" className="text-reset" onClick={retryDetail}>重新加载详情</button></p>
            : <AIContextPanel key={sourceKey} asset={asset} version={versionId} notify={notify} onCopyText={onCopyText} detailReady={detailReady}/>)}
      {['ui-foundation-kit', 'workbench-components'].includes(asset?.id || '') && <button type="button" className="parameter-dock-launch" onClick={() => onRelatedAsset?.('interaction-examples')}>查看材质与连续交互组件</button>}
      {overview && <ShowcaseGuide asset={asset} assets={showcaseAssets} onSelect={onRelatedAsset}/>}
      <div id="project-info" className="project-info" onClick={infoClick} dangerouslySetInnerHTML={infoMarkup}/>
      {componentFamily && relatedComponents.length > 0 && <section className="project-info"><h3>相关实现 · {componentFamily.name}</h3><p>同类组件的不同实现，具体行为与复用条件以各自说明为准。</p><div className="project-links related-implementations">{relatedComponents.map(item => <div className="related-implementation" key={item.id}><button type="button" aria-describedby={item.subtitle ? "related-desc-" + item.id : undefined} onClick={() => onRelatedAsset?.(item.id)}>{item.title}</button>{item.subtitle && <span id={"related-desc-" + item.id}>{item.subtitle}</span>}</div>)}</div></section>}
      {consolidatedTheme && relatedThemes.length > 0 && <section className="project-info"><h3>同主题实现 · {consolidatedTheme.name}</h3><p>{consolidatedTheme.difference} 默认目录合并同主题入口，搜索、收藏、来源筛选和原链接仍可访问各自实现。</p><div className="project-links">{relatedThemes.map(item => <button key={item.id} type="button" onClick={() => onRelatedAsset?.(item.id)}>{item.title}</button>)}</div></section>}
      {!!asset?.relatedAssets?.length && <section className="project-info"><h3>同类设计研究</h3><p>参考候选，不表示实现等价或已通过复用验证。</p><div className="project-links">{asset.relatedAssets.map(r => <button key={r.id} type="button" onClick={() => onRelatedAsset?.(r.id)}>{r.title} · {r.relationship}</button>)}</div></section>}
    </section>
    <section id="dialog-source" className="dialog-pane dialog-source-pane" role="tabpanel" aria-labelledby="tab-source" tabIndex={0} hidden={tab !== 'source'}>
      {asset && <SourceReader key={sourceKey} asset={asset} active={open && tab === 'source'} onCopyText={onCopyText} notify={notify}/>}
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
      {pageParameters && !dockOpen && asset && (DemoParameterPanel ? <DemoParameterPanel key={asset.id + ':' + asset.preview} asset={asset} notify={notify} onCopy={onCopyText}/> :
            <PanelPending name="参数编辑器" failed={parameters.failed} retry={parameters.retry} close={() => setTab('overview')}/>)}
      <PageInfoPanel info={pageInfo} asset={asset}/>
    </section>
    {asset?.designGuidePath && <section id="dialog-design-guide" className="dialog-pane design-guide-pane" role="tabpanel" aria-labelledby="tab-design-guide" tabIndex={0} hidden={tab !== 'design-guide'}>
      {tab === 'design-guide' && <DesignGuide asset={asset} onCopyText={onCopyText} notify={notify}/>}
    </section>}
  </div>, root);
}
