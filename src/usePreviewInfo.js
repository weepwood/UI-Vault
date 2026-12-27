// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useLayoutEffect, useState } from 'react';
import { resolveAsset } from '../assets/core/render.js';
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
                setPageInfo({ id: assetId, preview: assetPreview, info: event.data.info });
        };
        window.addEventListener('message', receive);
        return () => window.removeEventListener('message', receive);
    }, [assetId, assetPreview, assetSource]);
    return pageInfo?.info ?? null;
}
