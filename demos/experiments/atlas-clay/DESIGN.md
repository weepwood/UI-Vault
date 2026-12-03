# Atlas · 黏土拟态

## 设计依据
圆润体块、内外阴影与低攻击性配色，带来可触摸的玩具感。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#D8ECFF / #FF9A92 / #33425D / #ECF6FF / #8BA7C7。
- radius：28px。
- highlight：inset 10px 10px 20px rgba(255,255,255,.48)。
- depth：16px 18px 32px rgba(80,113,160,.25)。
- surface：#ECF6FF。
- accent：#FF9A92。

## 当前预览与具体取舍
- 实际 .preview-clay：background: #d8ecff。
- 实际 .clay-ui：padding: 18px； color: #33425d。
圆润物体、眼睛和嘴部属于装饰性构图；提取双向明暗与体积感即可，不必复制角色。用明确边线和文本区分可点击状态，不仅依赖内阴影；检查阴影预算与窄屏文字。

## 适用与限制
适用：儿童教育与学习产品；健康、习惯和生活方式应用；轻量游戏与虚拟角色；品牌吉祥物展示。
风险：复杂阴影会增加实现和维护成本；组件过度圆润可能削弱信息效率；不适合承载超高密度表格与后台任务。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/clay.json；实际页面：demos/experiments/atlas-clay/index.html。
