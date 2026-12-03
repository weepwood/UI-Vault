# 客户端 · IBM · Carbon

## 设计依据
系统化的 2x 网格、数据视图、组件和可访问性规范，帮助大型企业产品维持一致。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：data；密度：高；圆角：2px。
- 画布 #f4f4f4、表面 #fff、正文 #161616、强调 #0f62fe。
- 设计观察：精确的网格与排版；克制的企业中性色；表格与数据可视化。

## 实际预览与适配
数据布局的密集表格与蓝色操作适合企业后台；先明确列重要性、批量操作、加载与分页，实际采用目标 Carbon 或其他成熟表格。
预览的局部主题变量：--ca-accent:#0f62fe；--ca-bg:#f4f4f4；--ca-panel:#fff；--ca-text:#161616；--ca-radius:2px。

## 使用与核对
适用：复杂企业业务系统；数据分析与运维后台。
风险：强规范不意味着适合任何品牌；大型列表仍需考虑加载与滚动体验。
登记来源（未重新核验最新版）：
- [Carbon Design System](https://carbondesignsystem.com/)
- [Carbon React 实现](https://github.com/carbon-design-system/carbon)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-carbon.json；实际页面：demos/experiments/atlas-client-carbon/index.html。
