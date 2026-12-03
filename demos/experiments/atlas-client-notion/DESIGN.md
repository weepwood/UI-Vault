# 客户端 · Notion · 内容工作区

## 设计依据
把文档、数据库和协作任务组织进一个空间：左侧树状导航与低干扰的内容编辑区形成核心体验。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：workspace；密度：中；圆角：7px。
- 画布 #f7f7f5、表面 #fff、正文 #242424、强调 #333333。
- 设计观察：内容主导的布局；树状可折叠侧边栏；低对比度工具区域。

## 实际预览与适配
当前客户端模拟使用通用指标/表格内容，而非完整块编辑器；借鉴暖灰导航和文档层级即可，真实编辑采用独立编辑模型。
预览的局部主题变量：--ca-accent:#333333；--ca-bg:#f7f7f5；--ca-panel:#fff；--ca-text:#242424；--ca-radius:7px。

## 使用与核对
适用：笔记与知识库；文档协作与内容平台。
风险：低对比度控件易降低可发现性；复杂数据操作需要清楚的导航定位。
登记来源（未重新核验最新版）：
- [Notion 工作区与界面介绍](https://www.notion.com/help/intro-to-workspaces)
- [Notion 侧边栏使用指南](https://www.notion.com/help/navigate-with-the-sidebar)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-notion.json；实际页面：demos/experiments/atlas-client-notion/index.html。
