# Frame Lab · 柔和拟态

## 设计依据
浅色同质背景与双向阴影，产生细腻的浮雕效果。

## 登记设计参数
- 画布 #E8EDF5、表面 #E8EDF5、正文 #49516B、强调 #6C85BF。
- 圆角 18px；用途 轻量工具；密度 中低；视觉重点 浮雕质感。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
同色底与卡片形成浮雕感，真实交互补明显焦点和边线；同色阴影不能作为唯一可点击标记。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/search/neumorphism-dashboard)

数据依据：content/tokens/style-atlas/frame-soft.json；实际页面：demos/experiments/atlas-frame-soft/index.html。
