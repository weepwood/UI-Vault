# Atlas · 编辑排版

## 设计依据
以版式、留白和图文节奏为核心，让网页像一份可阅读的数字刊物。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#F2EEE5 / #1B1B19 / #D55733 / #BDC8AF / #8A857C。
- serif：Georgia, serif。
- textWidth：68ch。
- rule：1px solid currentColor。
- headlineTracking：-0.055em。
- paper：#F2EEE5。

## 当前预览与具体取舍
- 实际 .preview-editorial：background: #f2eee5； color: #1b1b19。
- 实际 .editorial-ui：border-top: 3px solid currentColor； border-bottom: 1px solid currentColor； padding-top: 8px。
侧栏索引、主栏大字、图片和图注建立杂志阅读路径。标题与正文用不同字体尺度，长文限制行宽；中文衬线与拉丁字重分开选取，移动端让图注跟随对应图文而非固定列。

## 适用与限制
适用：数字杂志与独立媒体；品牌故事与年度报告；文化、建筑和时尚网站；深度专题与长文阅读。
风险：中文衬线字体的加载与适配较复杂；移动端需要重做阅读节奏；过度追求杂志感可能牺牲操作效率。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/editorial.json；实际页面：demos/experiments/atlas-editorial/index.html。
