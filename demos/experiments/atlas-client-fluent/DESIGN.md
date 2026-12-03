# 客户端 · Windows · Fluent 2

## 设计依据
强调自然、清晰、一致的 Windows 桌面体验：分层导航、上下文操作和可组合的设计 Token。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：native；密度：中；圆角：10px。
- 画布 #f1f3f7、表面 #fff、正文 #202630、强调 #146dc8。
- 设计观察：层次明确的系统表面；圆角与柔和中性色；完整状态反馈。

## 实际预览与适配
原生式功能卡与设置入口借鉴系统导航；Web 模拟不等于 Windows 原生组件，按真实平台采用成熟控件，保持键盘操作和密度。
预览的局部主题变量：--ca-accent:#146dc8；--ca-bg:#f1f3f7；--ca-panel:#fff；--ca-text:#202630；--ca-radius:10px。

## 使用与核对
适用：Windows 桌面工具；办公与管理客户端。
风险：区分 Fluent 设计理念与具体 Windows 控件；信息密度不能单靠加大间距来解决。
登记来源（未重新核验最新版）：
- [Fluent 2 设计指南与 Figma UI Kits](https://fluent2.microsoft.design/get-started/design)
- [Fluent UI 开源仓库](https://github.com/microsoft/fluentui)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-fluent.json；实际页面：demos/experiments/atlas-client-fluent/index.html。
