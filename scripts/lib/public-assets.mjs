// 仅从公开静态站点排除。仓库中的兼容文件仍供历史组件、CLI 和测试使用。
// 逐项证据、旧 URL 风险和回退见 docs/MODULE-OWNERSHIP.md。
export const EXCLUDED_CORE_MODULES=Object.freeze([
  'assets/core/design-material.js',
  'assets/core/design-plan.js',
  'assets/core/design-plan-style.js',
  'assets/core/design-registry-delivery.js',
  'assets/core/knowledge-composition.js',
  'assets/core/knowledge-record.js',
  'assets/core/knowledge-search.js',
  'assets/core/knowledge-template.js',
  'assets/core/project-health.js',
  'assets/core/registry-browser.js',
  'assets/core/registry-profiles.js',
  'assets/core/reuse-manifest.js'
]);
