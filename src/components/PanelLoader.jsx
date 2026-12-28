// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useLayoutEffect, useState } from 'react';
// 仅首次进入面板时取模块。退出后忽略迟到结果，重开复用浏览器模块缓存。
// 单个模块加载失败只影响对应面板，不卸载工作台根节点或预览。
export function usePanelModule(active, load) {
    const [value, setValue] = useState(null);
    const [failed, setFailed] = useState(false);
    useLayoutEffect(() => {
        if (!active || value || failed)
            return;
        let disposed = false;
        void load().then(module => { if (!disposed)
            setValue(() => module); }, () => { if (!disposed)
            setFailed(true); });
        return () => { disposed = true; };
    }, [active, value, failed, load]);
    return { value, failed, retry: () => setFailed(false) };
}
export function PanelPending({ name, failed, retry, close }) {
    return <div className="command-palette-empty" role="status">
    <span>{failed ? name + '加载失败，请检查网络后重试。' : '正在加载' + name + '…'}</span>
    {failed && <button type="button" className="command-palette-retry" onClick={retry}>重试</button>}
    <button type="button" className="command-palette-retry" onClick={close}>取消</button>
  </div>;
}
// 慢连接下沿用原生对话框处理 Esc 与焦点。快速命中本地缓存时不闪现占位框。
export function DialogPending({ root, opener, ...props }) {
    const { failed, close } = props;
    useLayoutEffect(() => {
        const show = () => {
            if (!root.isConnected || root.open)
                return;
            opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : document.body;
            root.showModal();
        };
        const timer = window.setTimeout(show, failed ? 0 : 180);
        root.addEventListener('cancel', close);
        const onClose = () => { if (!root.open && opener.current)
            close(); };
        root.addEventListener('close', onClose);
        return () => {
            window.clearTimeout(timer);
            root.removeEventListener('cancel', close);
            root.removeEventListener('close', onClose);
            // 资料模块接管时仍使用同一个原生模态层，取消或卸载由工作台收尾。
        };
    }, [root, opener, close, failed]);
    return <div><h2 id="dialog-title">项目说明 / 源码</h2><PanelPending {...props}/></div>;
}
// 加载占位与完整搜索都在工作台外的同一模态层中，Tab 不能离开它。
export function trapSearchTab(event) {
    if (event.key !== 'Tab' || event.nativeEvent?.isComposing || event.keyCode === 229)
        return;
    const focusables = Array.from(event.currentTarget.querySelectorAll('input:not([disabled]),button:not([disabled]):not([tabindex="-1"])'));
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
    }
    else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
    }
}
// 两组水平页签共用自动激活规则。走按钮原有的 click 路径，键盘操作也能触发指示线。
export function tabKeys(event) {
    const { key, currentTarget } = event;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key))
        return;
    event.preventDefault();
    const tabs = Array.from(currentTarget.querySelectorAll('[role="tab"]:not([disabled])'));
    const index = tabs.findIndex(button => button.tabIndex === 0);
    const next = key === 'Home' ? tabs[0] : key === 'End' ? tabs.at(-1) : tabs[(index + (key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next?.focus();
    next?.click();
}
