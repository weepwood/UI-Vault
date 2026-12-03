# 客户端 · Figma · 设计画布

## 设计依据
以画布为中心，左图层、右属性、顶部工具，实现高维度创作任务的空间式组织。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：editor；密度：高；圆角：5px。
- 画布 #e5e6e8、表面 #fafafa、正文 #25282d、强调 #9b65f2。
- 设计观察：无限画布优先；左层级右属性；可视化操作工具条。

## 实际预览与适配
编辑区页签与代码式画布体现工作区边界，不是可编辑矢量画布。真实编辑器要有模式、选择、撤销、缩放、属性反馈；触控提供显式操作。
预览的局部主题变量：--ca-accent:#9b65f2；--ca-bg:#e5e6e8；--ca-panel:#fafafa；--ca-text:#25282d；--ca-radius:5px。

## 使用与核对
适用：设计工具；图像编辑、流程与图形软件。
风险：操作模式切换需要显著提示；触控设备与键盘桌面体验难完全一致。
登记来源（未重新核验最新版）：
- [Figma 官方学习资源](https://help.figma.com/)
- [Figma 官方 UI Kits 介绍](https://help.figma.com/hc/en-us/articles/24037724065943-Start-designing-with-UI-kits)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-figma.json；实际页面：demos/experiments/atlas-client-figma/index.html。
