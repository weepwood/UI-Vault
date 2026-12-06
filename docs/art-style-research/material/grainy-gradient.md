# 颗粒渐变 · Grainy Gradient

- 稳定研究标识：art-grainy-gradient
- 类别：数字材质与界面设计 / 数字表现方法
- 状态：初步研究；未认证设计资产
- 记录日期：2026-11-29

## 艺术思想与视觉机制

细微高频噪声叠加低频色场调节材质观感。

## 代表案例与观察线索

颗粒色场海报（案例类型）。案例为检索起点；具体馆藏、年代、版本与图像授权尚待逐项确认。

## 设计迁移与技术方案（原创推演）

CSS渐变与SVG feTurbulence；固定种子。

## 适用边界与验证重点

噪点不能盖过文字，导出检查压缩伪影。

## 参考证据与下一步

- [MDN：feTurbulence](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feTurbulence)（参考入口候选；旧入口未逐项重核，具体馆藏证据见本轮专项；具体作品证据仍需逐项核对）

- 选择可合法引用的具体案例；记录色彩、构图、材质、排版和运动的实测证据，区分历史特征与现代实现。
- 在既有独立 Demo 或宿主内验证具体方案；不凭本档案声明已实现、可安装或通过视觉验收。

## 专项研究（本轮新增）

- 单变量对照假设：固定种子值噪声幅度与色场对比。
- 执行协议：[02-color](../methods/02-color.md)、[03-layout](../methods/03-layout.md)、[10-delivery](../methods/10-delivery.md)、[04-material](../methods/04-material.md)、[05-algorithm](../methods/05-algorithm.md)；同一内容、同一尺寸、仅改变指定变量。
- 可复用配方候选：atmospheric-color（见 [现有配方](../../../catalog/design-recipes.json)，不代表此风格已实现）。
- 记录：变量、基准、实际截图/数值、设备、失败条件；当前仅为逐项实验设计，未执行79项独立实验。
