# Frame Lab · 复古数字

## 设计依据
像素感、复古奶油色和强烈分割创造独特性格。

## 登记设计参数
- 画布 #E6D7B5、表面 #F1E5C9、正文 #463F55、强调 #D76D50。
- 圆角 3px；用途 音乐 / 独立应用；密度 中；视觉重点 复古符号。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
实际 variant 使用等宽字体且全局圆角归零，登记 3px 圆角并非实际值；等宽仅用于短标签和数据，长文本适当改用比例字体。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/search/retro-digital-ui)

数据依据：content/tokens/style-atlas/frame-retro.json；实际页面：demos/experiments/atlas-frame-retro/index.html。
