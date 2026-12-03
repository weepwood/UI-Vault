# Atlas · 瑞士国际主义

## 设计依据
严谨网格、无衬线字体和克制配色，建立清晰而可信的信息秩序。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#F7F7F5 / #111111 / #FF2B21 / #C9C9C5 / #6F6F6A。
- grid：12 columns。
- accent：#FF2B21。
- font：Arial, sans-serif。
- border：#C9C9C5。
- radius：0px。

## 当前预览与具体取舍
- 实际 .preview-swiss：background: #f7f7f5； color: #111。
- 实际 .swiss-ui：display: grid； grid-template-columns: 40px 1fr； border-left: 7px solid #ff2b21。
实际主布局 40px 索引列加弹性正文、7px 红色左线；登记 12 列是扩展设计网格建议，并非实际列数。强调网格、对齐和文字，保留主次字号；移动端允许索引移至正文上方。

## 适用与限制
适用：企业官网和专业服务；公共信息与数据发布；设计系统和产品文档；文化机构与展览信息。
风险：缺少内容策略时容易显得冷淡；网格过于严格会限制表现力；排版细节不足时会看起来像未完成稿。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/swiss.json；实际页面：demos/experiments/atlas-swiss/index.html。
