# Atlas · 水墨留白

## 设计依据
笔触墨阶、宣纸留白与含蓄的非对称编排。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#ECE8DE / #222C28 / #68756C / #B95E4E / #C6C0B4。
- paper：#ECE8DE。
- ink：#222C28。
- accent：#B95E4E。
- serif：Georgia, serif。
- rule：1px solid #C6C0B4。

## 当前预览与具体取舍
- 实际 .preview-ink-wash：background:#ece8de；color:#222c28。
山形、月亮、留白和印章是视觉层，不是交互入口；正文与墨色装饰分离，使用有限红色强调。山形可用局部 CSS/SVG 或获准素材，测试中文排版、图文不重叠。

## 适用与限制
适用：文学、茶艺与摄影；文化类知识内容；艺术家的个人站点。
风险：水墨纹理应当避开正文区域；中英文字体应分别校对。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/ink-wash.json；实际页面：demos/experiments/atlas-ink-wash/index.html。
