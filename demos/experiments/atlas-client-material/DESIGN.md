# 客户端 · Google · Material 3

## 设计依据
使用官方 @material/web 组件构建的本地交互图鉴，涵盖按钮、输入、导航、反馈和设计 Token。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：component-gallery；密度：中；圆角：22px。
- 画布 #f3effa、表面 #fff、正文 #2c2637、强调 #6750a4。
- 设计观察：Material 3 语义色彩、表面层级与排版 Token；按钮、芯片、表单、导航、列表与反馈组件；官方核心组件与 Labs 组件清楚区分。

## 实际预览与适配
实际 Material Web 展厅包含原生 Web Components 示例、Token 色板与文字层级，不是全部 Material 3 组件的保证；使用目标依赖已支持的组件，核对当前版本 API。

## 使用与核对
适用：学习 Material 3 Web 组件和设计 Token；在 Web Components、React 或 Vue 项目中集成 Material Web。
历史登记风险（需核对当前官方路线图）：Material Web 处于维护模式，组件范围以官方包为准；Labs 组件仍属实验性 API，使用前应查看官方路线图。
登记来源（未重新核验最新版）：
- [Material Design 3](https://m3.material.io/)
- [Material Web 组件源码与路线图](https://github.com/material-components/material-web)
- [Material 3 Expressive](https://developer.android.com/design/ui/mobile/guides/material3-expressive)
- [Material Components for Android](https://github.com/material-components/material-components-android)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-material.json；实际页面：demos/experiments/atlas-client-material/index.html。
