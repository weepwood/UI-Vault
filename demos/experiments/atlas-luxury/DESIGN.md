# Atlas · 奢华极简

## 设计依据
以高质量字体、极少配色和精确留白营造稀缺、安静的高级感。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#181713 / #E6DBC3 / #8B7A5F / #625B4E / #F4F0E8。
- background：#181713。
- ivory：#E6DBC3。
- gold：#8B7A5F。
- letterSpacing：.16em。
- motion：900ms cubic-bezier(.2,.8,.2,1)。

## 当前预览与具体取舍
- 实际 .preview-luxury：background: #181713； color: #e6dbc3。
- 实际 .luxury-ui：border: 1px solid #625b4e； padding: 18px。
深色背景、金色细线与大面积留白构成克制品牌首屏。字距 .16em 仅建议用于短标签，避免用于长中文；900ms 是登记动效建议，不是已实测的交互时长，常用操作应更快。

## 适用与限制
适用：高端酒店、珠宝与时装；建筑与室内设计工作室；精品品牌和限量产品；艺术家与摄影师作品集。
风险：缺少高质量内容时会显得空洞；过度留白可能降低信息效率；细字体与低对比配色需注意可读性。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/luxury.json；实际页面：demos/experiments/atlas-luxury/index.html。
