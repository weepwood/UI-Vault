# Atlas · 极光界面

## 设计依据
将模糊的多色光带置于深色空间中，形成流动、沉浸的科技氛围。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#0E1026 / #5658FF / #E45CFF / #54E8D1 / #F6F4FF。
- background：#0E1026。
- glowA：#5658FF。
- glowB：#E45CFF。
- panel：rgba(13,16,38,.58)。
- border：rgba(255,255,255,.18)。

## 当前预览与具体取舍
- 实际 .preview-aurora：background: #0e1026。
- 实际 .aurora-ui：padding: 19px； border-radius: 23px； background: rgba(13,16,38,.58)； border: 1px solid rgba(255,255,255,.18)； color: #f6f4ff； backdrop-filter: blur(18px)。
背景光斑置于内容后方，实际面板 blur 18px、圆角 23px、暗色透明表面。适合低密度状态区或创意工具，不要在密集表格每行使用滤镜；对比最亮光斑后的文字并提供静态背景。

## 适用与限制
适用：AI、Web3 与开发者产品；发布会和沉浸式专题页；音乐与数字艺术产品；高端科技品牌首页。
风险：渐变过亮会影响文字可读性；大面积滤镜可能增加 GPU 开销；容易沦为缺乏品牌差异的通用科技风。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/aurora.json；实际页面：demos/experiments/atlas-aurora/index.html。
