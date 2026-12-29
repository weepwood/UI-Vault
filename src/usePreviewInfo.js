// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useLayoutEffect, useState } from 'react';
import { resolveAsset } from '../assets/core/render.js';
// postMessage 的数据未经类型检查。拒绝结构损坏的消息，保留上一次可显示的说明。
function isPageInfo(value) {
    const record = (item) => item !== null && typeof item === 'object' && !Array.isArray(item);
    const text = (item) => item === undefined || typeof item === 'string';
    const strings = (items) => items === undefined || Array.isArray(items) && items.every(item => typeof item === 'string');
    const links = (items) => items === undefined || Array.isArray(items) && items.every((item) => typeof item === 'string' || record(item) && typeof item.url === 'string' && text(item.label) && text(item.kind));
    if (!record(value) || !text(value.summary) || !strings(value.palette) || !links(value.links))
        return false;
    const { sections, pattern } = value;
    if (sections !== undefined && (!Array.isArray(sections) || !sections.every((section) => record(section) && text(section.title) && text(section.code))))
        return false;
    return pattern === undefined || record(pattern) && links(pattern.sources) &&
        ['name', 'summary', 'category', 'platform', 'density', 'layout', 'status'].every(key => text(pattern[key])) &&
        ['characteristics', 'interactions', 'suitableFor', 'cautions'].every(key => strings(pattern[key]));
}
// 预览可能只在启动时发送一次消息，收件监听必须早于项目说明模块加载。
export function usePreviewInfo(asset) {
    const assetId = asset?.id, assetSource = asset?.source, assetPreview = asset?.preview;
    const [pageInfo, setPageInfo] = useState(null);
    if (pageInfo && (pageInfo.id !== assetId || pageInfo.preview !== assetPreview || assetSource !== 'local'))
        setPageInfo(null);
    useLayoutEffect(() => {
        if (!assetId || !assetPreview || assetSource !== 'local')
            return;
        const receive = (event) => {
            const frame = document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
            if (!frame?.contentWindow || event.source !== frame.contentWindow || event.data?.type !== 'ui-vault:page-info')
                return;
            try {
                const expected = new URL(resolveAsset(assetPreview), document.baseURI).pathname;
                if (event.data.path !== expected)
                    return;
            }
            catch {
                return;
            }
            if (isPageInfo(event.data.info))
                setPageInfo({ id: assetId, preview: assetPreview, info: event.data.info });
        };
        window.addEventListener('message', receive);
        return () => window.removeEventListener('message', receive);
    }, [assetId, assetPreview, assetSource]);
    return pageInfo?.info ?? null;
}
