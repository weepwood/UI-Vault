# Atlas · Material You

## 设计依据
以大圆角、分层色面和动态配色构建友好、清晰且可扩展的产品界面。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#F7F2FA / #6750A4 / #EADDFF / #1D192B / #CAC4D0。
- primary：#6750A4。
- primaryContainer：#EADDFF。
- surface：#F7F2FA。
- radius：28px。
- elevation：0 2px 8px rgba(29,25,43,.12)。

## 当前预览与具体取舍
- 实际 .preview-material：background:#f7f2fa； color:#1d192b。
- 实际 .material-ui：padding:20px。
以圆角卡片、色容器和浮动主操作建立层级；不把每个操作都做成大型 pill。此风格小样不是完整 Material 组件库；复杂输入优先目标框架的成熟组件，验证动态配色和禁用态。

## 交互与状态
右下角添加按钮每次为 TASKS 加一，撤销按钮逐次还原到初始数量。计数仅保留在预览页内，不创建真实任务。

## 适用与限制
适用：跨端应用和 PWA；生产力工具与管理后台；需要主题系统的长期产品；移动端优先的业务应用。
风险：照搬组件会缺少品牌辨识度；大圆角不适合所有信息密度；动态配色必须验证对比度。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/material.json；实际页面：demos/experiments/atlas-material/index.html。
