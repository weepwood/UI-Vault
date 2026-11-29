# 液态玻璃 · Liquid Glass

- 稳定研究标识：art-liquid-glass
- 类别：数字材质与界面设计 / Apple平台材质及衍生视觉
- 状态：初步研究；未认证设计资产
- 记录日期：2026-11-29

## 艺术思想与视觉机制

随环境与状态响应的透明材质，主要承担控制层与导航层分离。

## 代表案例与观察线索

Apple Liquid Glass HIG。案例为检索起点；具体馆藏、年代、版本与图像授权尚待逐项确认。

## 设计迁移与技术方案（原创推演）

原生优先系统API；网页以滤镜、透明层与形变近似。

## 适用边界与验证重点

网页近似不等于原生光学；避免玻璃叠玻璃。

## 参考证据与下一步

- [Apple：Materials](https://developer.apple.com/design/human-interface-guidelines/materials)（参考入口候选；旧入口未逐项重核，具体馆藏证据见本轮专项；具体作品证据仍需逐项核对）
- [Apple：Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/)（参考入口候选；旧入口未逐项重核，具体馆藏证据见本轮专项；具体作品证据仍需逐项核对）
- [既有网页指南（同名关联候选）](../../../demos/experiments/website-designs/designs/Liquid_Glass.md)；本次只确认文件存在，未重做原指南审计。

- 选择可合法引用的具体案例；记录色彩、构图、材质、排版和运动的实测证据，区分历史特征与现代实现。
- 在既有独立 Demo 或宿主内验证具体方案；不凭本档案声明已实现、可安装或通过视觉验收。

## 专项研究（本轮新增）

- 单变量对照假设：Fresnel 曲线对照真实材质边界，CSS 仅近似。
- 执行协议：[02-color](../methods/02-color.md)、[03-layout](../methods/03-layout.md)、[10-delivery](../methods/10-delivery.md)、[04-material](../methods/04-material.md)、[06-motion](../methods/06-motion.md)；同一内容、同一尺寸、仅改变指定变量。
- 可复用配方候选：frosted-overlay（见 [现有配方](../../../catalog/design-recipes.json)，不代表此风格已实现）。
- 记录：变量、基准、实际截图/数值、设备、失败条件；当前仅为逐项实验设计，未执行79项独立实验。
