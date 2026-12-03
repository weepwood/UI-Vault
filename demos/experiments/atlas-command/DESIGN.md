# Atlas · 指挥仪表盘

## 设计依据
高密度指标、细分隔线与可扫描的模块化数据视图。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#0C1724 / #152538 / #38D1BE / #F8BC66 / #DDE8F2。
- background：#0C1724。
- surface：#152538。
- line：#2C4257。
- accent：#38D1BE。
- digits：tabular-nums。

## 当前预览与具体取舍
- 实际 .preview-command：background:#0c1724；color:#dde8f2。
- 实际 .nsp-command：padding:15px；background:repeating-linear-gradient(0deg,transparent 0 24px,#fff1 24px 25px),#0c1724；font-family:Consolas,monospace。
指标、时间序列和柱状分布承担不同信息层级；以等宽数字、稳定列宽和低噪声网格组织数据。将告警配文字/图标，不能仅靠青色或红色；接入真实单位、时间窗口和无数据状态。

## 适用与限制
适用：运维监控和控制台；医疗与工业数据；业务运营仪表盘。
风险：颜色不能是状态的唯一信号；信息密度要结合任务优先级。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/command.json；实际页面：demos/experiments/atlas-command/index.html。
