# Frame Lab · 便当网格

## 设计依据
大中小卡片组成模块化布局，信息聚合更有秩序。

## 登记设计参数
- 画布 #EDF2FF、表面 #FFFFFF、正文 #1C2851、强调 #4368EA。
- 圆角 17px；用途 Dashboard；密度 中；视觉重点 模块节奏。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
共用样板是三张指标卡和活动区，并非真正跨列 Bento；在真实应用按指标重要性增加跨列，手机恢复逻辑阅读顺序。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/shots/26188407-Bento-Grid-UI-Team-Productivity-Dashboard)

数据依据：content/tokens/style-atlas/frame-bento.json；实际页面：demos/experiments/atlas-frame-bento/index.html。
