# Atlas · 液态光学玻璃

## 设计依据
半透明叠层、边缘高光与浮动工具栏构建深度。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#CFEFFF / #F1F7FF / #4F7DC8 / #142B53 / #F4BED8。
- surface：rgba(255,255,255,.54)。
- blur：20px。
- outline：1px solid rgba(255,255,255,.8)。
- radius：30px。
- glow：#86BBFF。

## 当前预览与具体取舍
- 实际 .preview-liquid：background:linear-gradient(137deg,#87c4e9,#f7d6e7 60%,#7f8bd3)；color:#142b53。
- 实际 .nsp-liquid：isolation:isolate；background:radial-gradient(circle at 25% 12%,#edfdff,transparent 40%),linear-gradient(145deg,#8aa6e6,#e7a8c8 54%,#7ed6dc)；padding:16px。
光斑、球体、悬浮面板及 dock 形成层次。此样板为 CSS 光效与透明材质，不等同真实折射或系统 Liquid Glass；用有限滤镜、实色后备与明确交互边界，复杂光学另验证着色器。

## 适用与限制
适用：影像与创意应用；音乐和媒体界面；轻量控制台。
风险：大量 backdrop-filter 会消耗 GPU；需要无透明降级和背景对比验证。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/liquid.json；实际页面：demos/experiments/atlas-liquid/index.html。
