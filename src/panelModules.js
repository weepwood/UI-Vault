// Generated from canonical TypeScript by npm run types:sync; do not edit.
// 指向或聚焦真实入口时预取，点击与快捷键复用同一次请求。预取失败不能阻止再次尝试。
function moduleLoader(request) {
    let pending;
    return () => {
        pending ??= request().catch(error => { pending = undefined; throw error; });
        return pending;
    };
}
export const loadSearchPanel = moduleLoader(() => import('./components/CompactSearchPanel.jsx'));
export const loadSettingsPanel = moduleLoader(() => import('./components/SettingsPanel.jsx'));
export const loadParameterDock = moduleLoader(() => import('./components/ParameterDock.jsx'));
export const loadAIContext = moduleLoader(() => import('./components/AIContext.jsx'));
// 内嵌阅读器与弹窗复用同一个按需块。只读源码时无需等待 AI 资料模块。
export const loadSourcePanel = moduleLoader(() => import('./components/ProjectDialog.jsx'));
export const loadProjectDialog = moduleLoader(async () => {
    // 独立的入口可以并行启动，避免浏览器先拿到说明模块才发现共享的 AI 依赖。
    const [dialog, ai] = await Promise.all([loadSourcePanel(), loadAIContext()]);
    return { ProjectDialog: dialog.ProjectDialog, AIContextPanel: ai.AIContextPanel };
});
export function preloadPanel(load) {
    void load().catch(() => { });
}
