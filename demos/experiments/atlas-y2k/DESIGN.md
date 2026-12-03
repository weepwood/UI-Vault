# Atlas · Y2K 复古未来

## 设计依据
金属球体、糖果渐变和早期互联网符号，重建乐观的复古未来感。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#D9F6FF / #F6D7FF / #FFF7B7 / #8D78FF / #242044。
- chrome：linear-gradient(135deg,#fff,#C5E5FF,#8D78FF)。
- candyA：#F6D7FF。
- candyB：#D9F6FF。
- radius：26px。
- shadow：2px 2px #FF8BD7,4px 4px #6CE7FF。

## 当前预览与具体取舍
- 实际 .preview-y2k：background: linear-gradient(135deg,#d9f6ff,#f6d7ff 55%,#fff7b7)； color: #242044。
- 实际 .y2k-ui：border: 2px solid rgba(58,48,112,.45)； border-radius: 26px； background: rgba(255,255,255,.28)； box-shadow: inset 0 0 0 5px rgba(255,255,255,.3)。
糖果渐变、铬色标识、球形装饰和半透明窗口形成复古未来感。仅在品牌展示与低密度媒体界面使用复杂材质，业务输入保留清晰边界；检查高光与白字对比。

## 适用与限制
适用：时尚、美妆与潮流品牌；音乐、娱乐与粉丝社区；年轻化活动页；实验性个人主页。
风险：容易依赖装饰而缺少结构；对年龄层和文化语境较敏感；渐变、阴影和字体需要节制。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/y2k.json；实际页面：demos/experiments/atlas-y2k/index.html。
