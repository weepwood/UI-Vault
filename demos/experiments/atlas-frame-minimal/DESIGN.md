# Frame Lab · 干净极简

## 设计依据
留白与排版主导，让内容和交互成为视觉焦点。

## 登记设计参数
- 画布 #F7F8FA、表面 #FFFFFF、正文 #242736、强调 #6564DF。
- 圆角 12px；用途 效率工具；密度 中高；视觉重点 低对比层级。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
弱边界、单一强调与稳定留白优先；减少外框前先确认焦点和选中态仍能辨认，勿把低对比直接等同极简。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/search/minimal-dashboard)

数据依据：content/tokens/style-atlas/frame-minimal.json；实际页面：demos/experiments/atlas-frame-minimal/index.html。
