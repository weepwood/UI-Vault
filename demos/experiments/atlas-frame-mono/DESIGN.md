# Frame Lab · 黑白理性

## 设计依据
将装饰压到最低，依靠字体、尺寸与规则线分组。

## 登记设计参数
- 画布 #F5F5F2、表面 #FFFFFF、正文 #191919、强调 #202020。
- 圆角 2px；用途 专业工具；密度 高；视觉重点 字体层级。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
靠字号、字重、线条、留白区分主次；黑白状态增加形状或文字语义，不让颜色消失后所有行无法区分。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/search/monochrome-dashboard)

数据依据：content/tokens/style-atlas/frame-mono.json；实际页面：demos/experiments/atlas-frame-mono/index.html。
