# 真实设计资产转化

## 转化边界
研究假设→原创小实验→实际测量→现有配方和 Registry 复用→独立宿主验收→按明确资产登记流程交付。历史风格、示例 Token 和实测实现三类证据分离，不以研究 ID 作为 Catalog 资产 ID。既有 knowledge-index 是资产版本证据唯一入口，本目录不生成第二个发布索引。
复用：Foundation tokens/foundation.json 与 themes.json；functional-grid、frosted-overlay、atmospheric-color、technical-interface、restrained-reading、spatial-motion；foundation-react-hex-color、gradient-editor、shadow-editor、continuous-disclosure、spring-disclosure、animated-tabs、sortable-list（均带 foundation-react- 前缀）。本轮不引入外部包，不修改原有组件 API、生成索引或公开发布配置。
## 验收流程
运行研究单测与既有配方、动效及 Registry 闭包单测。独立实验以本地静态 HTTP 运行（不是发布资产），验证确定性、键盘与屏幕宽度、实际绘制及外网隔离。记录未覆盖：跨端发布门禁、原生光学、完整 Shader、真实流体、用户视觉感知试验、79 个风格独立资产及逐幅原作色彩采样。不得把初步结果标为 stable/copyable。
## 来源
- [现有设计知识索引](../../KNOWLEDGE-INDEX.md)
- [Registry 交付](../../REUSE-REGISTRY.md)
- [设计配方](../../../catalog/design-recipes.json)
- [Foundation tokens](../../../subprojects/ui-foundation-kit/tokens/foundation.json)
- [现有组件登记](../../../scripts/lib/component-assets.mjs)
