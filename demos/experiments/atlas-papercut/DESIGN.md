# Atlas · 纸雕层叠

## 设计依据
错层纸片、柔和投影与强烈的几何轮廓。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#F5F0E8 / #E8AA93 / #81B59B / #EBCF78 / #363B37。
- paper：#F5F0E8。
- layer：#E8AA93。
- shadow：6px 8px 0 rgba(25,45,35,.2)。
- radius：24px。
- ink：#363B37。

## 当前预览与具体取舍
- 实际 .preview-papercut：background:#f5f0e8；color:#363b37。
多张纸片、层间偏移与印章建立物理叠层；统一阴影方向与纸张边缘，不把每个输入都做成纸片。窄屏减少重叠层，检查正文不会被层遮挡。

## 适用与限制
适用：教育与阅读应用；节庆专题；儿童和创意品牌。
风险：多层阴影易显得繁复；同一界面统一光源位置。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/papercut.json；实际页面：demos/experiments/atlas-papercut/index.html。
