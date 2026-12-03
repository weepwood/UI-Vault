# Frame Lab · 高密度数据

## 设计依据
表格与信息优先，通过小间距和高效导航承载复杂工作。

## 登记设计参数
- 画布 #EEF3F0、表面 #FFFFFF、正文 #213F3B、强调 #14866F。
- 圆角 6px；用途 后台 / 管理；密度 高；视觉重点 效率优先。

## 实际样板结构
共用后台骨架：.mock 最大宽 900px、侧栏 170px、内容 padding 25px，含三个指标与活动区。不同风格复用相同内容结构，不能将风格切换理解为业务功能。
优先统一行高与列对齐、数据单位、状态反馈；共用样板只有指标和活动概览，不是完整可排序数据表，筛选与分页由目标应用实现。

## 复用边界
用目标项目的数据、导航和组件重新实现，不复制完整样板；检查长标题、键盘操作、窄屏与实际文字对比度。登记参考仅作视觉研究，原案例与共享资源许可不因此改变。
- [登记来源案例](https://dribbble.com/search/data-dense-dashboard)

数据依据：content/tokens/style-atlas/frame-data.json；实际页面：demos/experiments/atlas-frame-data/index.html。
