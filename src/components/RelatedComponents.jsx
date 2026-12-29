// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useMemo } from 'react';
import { companionIdOf, relatedNavigationAssets, referenceExampleIds } from '../../assets/core/component-families.js';
// 方向键只移动焦点，让浏览者可以先读完名称与分类，再用原生按钮确认切换。
function moveFocus(event) {
    const { key, currentTarget, target } = event;
    if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key))
        return;
    const buttons = Array.from(currentTarget.querySelectorAll('button'));
    const index = buttons.findIndex(button => button === target);
    if (index < 0)
        return;
    event.preventDefault();
    const next = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1 : index + (key === 'ArrowRight' ? 1 : -1);
    buttons[next]?.focus();
}
export function RelatedComponents({ asset, assets, labels, onSelect }) {
    const items = useMemo(() => relatedNavigationAssets(asset, assets), [asset, assets]);
    if (!items.length)
        return null;
    const companionId = companionIdOf(asset);
    const examples = referenceExampleIds(asset);
    const showExamples = examples.length > 0 && items.every(item => item.source === 'local' && examples.includes(item.id));
    return <nav className="related-components" aria-labelledby="related-title">
    <h2 id="related-title">{showExamples ? '本地案例' : '相关组件'}</h2>
    <div className="related-items" onKeyDown={moveFocus}>
      {items.map(item => <button key={item.id} type="button" title={item.title} onClick={() => onSelect(item.id)}>
        <span>{item.title}</span>
        <small>{item.id === companionId ? '配套案例 · ' : ''}{labels[item.type] || item.type}</small>
      </button>)}
    </div>
  </nav>;
}
