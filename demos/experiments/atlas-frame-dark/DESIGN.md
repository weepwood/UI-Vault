# Frame Lab · 深色科技

## 设计依据
深灰分层结合紫色强调，适合开发者和数据界面。

## 登记设计参数
- 画布 #141627、表面 #212437、正文 #F4F3FC、强调 #A18AFF。
- 圆角 12px；用途 开发工具；密度 高；视觉重点 深色高聚焦。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
突出深色背景与卡片色差，不以紫色填满页面；真实高密度表格需要文字对比、行选中与错误状态，不把示意指标当作真实数据。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/shots/26606308-Dark-Futuristic-Dashboard-Code-Collaboration-UI)

数据依据：content/tokens/style-atlas/frame-dark.json；实际页面：demos/experiments/atlas-frame-dark/index.html。
