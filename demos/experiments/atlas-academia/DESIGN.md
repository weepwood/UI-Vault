# Atlas · 暗黑学院

## 设计依据
深棕、旧纸、衬线字体与档案式布局，营造知识、历史和秘密感。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#19140F / #D9C8A9 / #6C3E2E / #3D4A36 / #8F8069。
- background：#19140F。
- parchment：#D9C8A9。
- oxblood：#6C3E2E。
- forest：#3D4A36。
- border：1px solid rgba(217,200,169,.28)。

## 当前预览与具体取舍
- 实际 .preview-academia：background:#19140f； color:#d9c8a9。
- 实际 .academia-ui：padding:20px； border:1px solid rgba(217,200,169,.28)。
将羊皮纸色作为正文，而非把复古纹理覆盖在整页文字上；细框与印章形成书籍式层级。适合档案或知识阅读，正文优先使用易读中文字体；检查深色长文与链接可辨识性。

## 适用与限制
适用：文学、历史和人文内容；博物馆与档案项目；精品咖啡和服装品牌；悬疑叙事与沉浸式专题。
风险：深色背景上的正文容易疲劳；复古字体需要兼顾中文字符；装饰纹理过多会影响加载性能。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/academia.json；实际页面：demos/experiments/atlas-academia/index.html。
