# Atlas · 柔雾渐层

## 设计依据
柔雾色带、半哑光卡片与宁静的视觉呼吸。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#F4F1FC / #F5CCDF / #B8D6EC / #6C61AF / #403C59。
- surface：#FFFEFF。
- radius：26px。
- shadow：0 24px 64px rgba(97,80,150,.12)。
- accent：#6C61AF。
- gradient：linear-gradient(135deg,#F5CCDF,#B8D6EC)。

## 当前预览与具体取舍
- 实际 .preview-soft-gradient：background:#f4f1fc；color:#403c59。
淡色背景、太阳形光斑、便签和进度轨道构成柔和层次。柔和不等于低对比：重点操作用实色与明确边线；长文不跨复杂渐变，测试暗色或实色后备。

## 适用与限制
适用：习惯记录和健康生活；日程、天气与日记；柔和的个人生产力工具。
风险：低饱和按钮需足够明确；不要把所有容器都做成半透明。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/soft-gradient.json；实际页面：demos/experiments/atlas-soft-gradient/index.html。
