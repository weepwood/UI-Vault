# Atlas · Fluent 云母

## 设计依据
沉浸式桌面材质、自然导航与轻量窗口层级。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#E8EDF7 / #DDE4F0 / #2E64A5 / #202E45 / #FFFFFF。
- surface：#F7F9FC。
- radius：12px。
- accent：#2E64A5。
- sidebar：#DDE4F0。
- stroke：rgba(45,74,112,.14)。

## 当前预览与具体取舍
- 实际 .preview-fluent-mica：background:linear-gradient(140deg,#dfe8f6,#e8edf7 55%,#d4dfea)；color:#202e45。
浅蓝底色与低对比窗口层表达系统融合；用户资料、设置卡、操作区形成稳定层级。该 CSS 渐变不是 Windows Mica 系统采样；正文优先实色表面，真实桌面应用优先平台原生材质。

## 适用与限制
适用：Windows / Tauri 桌面客户端；轻量办公工具；文件与任务管理。
风险：半透明不能牺牲文字对比；材质模拟不能替代系统原生控件。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/fluent-mica.json；实际页面：demos/experiments/atlas-fluent-mica/index.html。
