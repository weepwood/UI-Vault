# Atlas · 等距科技空间

## 设计依据
结构线、等距网格与可解释的 3D 信息层级。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#101D2B / #20374C / #64D8C7 / #7AA7F8 / #E3F3FC。
- background：#101D2B。
- surface：#20374C。
- grid：32px。
- accent：#64D8C7。
- radius：12px。

## 当前预览与具体取舍
- 实际 .preview-isometric：background:#101d2b；color:#e3f3fc。
网格地面和塔体形成等距空间示意；在产品中用作状态总览而非真实可旋转三维编辑器。读数保持平面，移动端提供二维信息，坐标和高亮不能替代标签。

## 适用与限制
适用：开发者技术介绍；基础设施拓扑；工业与数字孪生概念。
风险：透视装饰不可妨碍数据操作；移动端优先降级为二维布局。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/isometric.json；实际页面：demos/experiments/atlas-isometric/index.html。
