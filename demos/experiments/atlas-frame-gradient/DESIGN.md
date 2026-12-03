# Frame Lab · 渐变光晕

## 设计依据
低饱和色彩渗透与柔和渐变，让应用更有情绪。

## 登记设计参数
- 画布 #FFF4F1、表面 #FFFFFF、正文 #50364A、强调 #E77586。
- 圆角 16px；用途 创意 / AI；密度 中低；视觉重点 情绪色彩。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
暖底与粉色强调仅用于有限信息层级；正文尽量在白色卡片中，情绪化光晕不能代替数据状态。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/search/gradient-dashboard)

数据依据：content/tokens/style-atlas/frame-gradient.json；实际页面：demos/experiments/atlas-frame-gradient/index.html。
