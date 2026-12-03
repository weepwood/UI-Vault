# 客户端 · Ant Design · 组件图鉴

## 设计依据
以官方 React 组件展示通用、表单、数据、导航、反馈与布局模式，支持本地交互体验。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：component-gallery；密度：高；圆角：6px。
- 画布 #f5f6f8、表面 #fff、正文 #1d2129、强调 #1677ff。
- 设计观察：统一的设计 Token；覆盖常见场景的组件；组件状态可交互。

## 实际预览与适配
当前实际 Ant Design 组件展厅加载已构建 ant-design-demo.js，而非静态框图。优先使用目标项目已有 Ant 组件与主题配置，选定具体组件、验证表单校验和密度；不复制打包产物。

## 使用与核对
适用：React Web 产品；企业应用与管理后台。
风险：默认组件堆叠会造成拥挤；建议将高频任务前置、减少表单步数。
登记来源（未重新核验最新版）：
- [Ant Design 设计规范](https://ant.design/docs/spec/introduce/)
- [Ant Design React 仓库](https://github.com/ant-design/ant-design)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-ant.json；实际页面：demos/experiments/atlas-client-ant/index.html。
