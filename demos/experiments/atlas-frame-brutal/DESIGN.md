# Frame Lab · 新粗野主义

## 设计依据
强硬边框、高饱和色、硬阴影和鲜明几何感。

## 登记设计参数
- 画布 #FFF5DB、表面 #FFFCF3、正文 #181717、强调 #EC6048。
- 圆角 2px；用途 创意产品；密度 中；视觉重点 粗边框 / 强调。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
实际 variant 为指标卡、活动区、动作加 3px 边框与 5px 硬阴影；注意相邻控件间距，键盘焦点不能只靠同色硬阴影。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/shots/21285880-Dashboard-in-Neo-Brutalism-style)

数据依据：content/tokens/style-atlas/frame-brutal.json；实际页面：demos/experiments/atlas-frame-brutal/index.html。
