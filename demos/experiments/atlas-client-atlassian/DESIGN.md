# 客户端 · Atlassian · 协作应用

## 设计依据
跨多个协作产品共享的 Token、布局和交互组件，适合多人任务流与工作管理。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：workspace；密度：中；圆角：8px。
- 画布 #f7f8fa、表面 #fff、正文 #172b4d、强调 #1868db。
- 设计观察：明确的导航层级；组件化工作流；一致的语义状态。

## 实际预览与适配
样板为导航、搜索、指标和状态表格的通用工作区；真实协作需要权限、审计、长流程与状态变更建模，不把模拟菜单当完整 Jira。
预览的局部主题变量：--ca-accent:#1868db；--ca-bg:#f7f8fa；--ca-panel:#fff；--ca-text:#172b4d；--ca-radius:8px。

## 使用与核对
适用：团队协作；工单、项目与知识管理。
风险：权限与长流程需要额外建模；避免多个入口同时争夺注意力。
登记来源（未重新核验最新版）：
- [Atlassian Design System](https://atlassian.design/)
- [Atlassian Foundation](https://atlassian.design/foundations)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-atlassian.json；实际页面：demos/experiments/atlas-client-atlassian/index.html。
