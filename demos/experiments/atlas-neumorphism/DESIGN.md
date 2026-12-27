# Atlas · 新拟物柔光

## 设计依据
通过同色系高光与阴影塑造轻微浮雕，让控件像从背景中生长出来。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#E7ECF2 / #F8FBFF / #AAB4C2 / #5576FF / #273142。
- background：#E7ECF2。
- raised：-10px -10px 22px #fff, 10px 10px 22px #bcc5d1。
- inset：inset 5px 5px 10px #c6ced8, inset -5px -5px 10px #fff。
- radius：24px。
- accent：#5576FF。

## 当前预览与具体取舍
- 实际 .preview-neumorphism：background:#e7ecf2。
- 实际 .neumorphism-ui：padding:18px； color:#273142。
凸起旋钮和凹陷控制区体现同色表面上的阴影对比。选中态补边线、标签或图标，避免仅依靠光照方向；减少阴影堆叠，不适合高密度表格。

## 交互与状态
专注计时器可在 1 到 99 分钟间调整，运行中可以暂停。重置返回当前设定的时长。倒计时按经过的时间校正，后台停止刷新，返回时更新。秒数关闭实时播报，只播报状态变化。

## 适用与限制
适用：轻量控制器与播放器；健康、习惯和专注应用；智能家居控制面板；低信息密度的概念产品。
风险：边界不清会降低可访问性；大量阴影会增加视觉疲劳；不适合复杂表格与高密度后台。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/neumorphism.json；实际页面：demos/experiments/atlas-neumorphism/index.html。
