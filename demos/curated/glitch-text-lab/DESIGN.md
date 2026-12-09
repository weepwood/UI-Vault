# 故障文字 · RGB 分离、切片错位与触发口径

手工精选实验，状态 `draft`，待人工评审。本轮从 2026-12-09 新登记的设计资源（React Bits）中人工选定 GlitchText 一个组件精调，不做批量仓库扫描。故障文字的关键不在红青错位的样式，而在三件事：真实文本必须始终可读（故障只发生在副本层）、切片与偏移要有可核对的派生口径、触发模式要区分周期/悬停/手动三种节奏。

## 来源与授权

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 GlitchText 组件，实施前核实其仓库为 MIT 许可证，复用已注册参考项目 `ref-davidhdev-react-bits`。
- 方式：只参考交互方向（RGB 通道分离 + 切片错位），独立重实现，未复制其源码、未引入依赖（原生 JS 逻辑时钟 + CSS clip-path）；页面页脚保留署名与原链接。标题文案为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 唯一状态：`mode`（burst/hover/manual）、`intensity` 偏移上限、`sliceCount` 切片数、`intervalMs` 周期、`bursting` 与本轮起止时刻、三项读数计数（burstCount/tickCount/shiftNow/sliceNow）。副本层呈现全部由 render() 从状态派生，不另存 DOM 状态。
- 副本层口径：真实文本只有一份（.glitch-base）；两个副本层 aria-hidden、pointer-events:none，分别着通道色并按 ±shiftNow 偏移，mix-blend-mode:screen 叠加。切片用 clip-path inset 按 sliceCount 等分，A/B 两层取相邻两条横带，避免整词同时错位到不可读。
- 触发口径：burst 模式由逻辑时钟按 intervalMs 周期触发一轮（BURST_MS=420ms 内多次重随机）；hover 模式指针悬停/键盘聚焦舞台期间持续重随机；manual 只认按钮与舞台区空格键。stepFrame 单步 dt 钳制 DT_CLAMP=100ms，切页回来不跳一大步。

## 键盘与减少动效口径

- 键盘：全部控件为原生元素；舞台区可聚焦，聚焦即进入 hover 触发，空格触发一轮。读屏读到的只有基础层原文，副本层 aria-hidden；触发经 aria-live 播报轮次，不逐帧播报。
- 减少动效：prefers-reduced-motion 时不自动触发；手动触发只显示一帧静态双色偏移（不抖动、不切片），计数口径保留。CSS 侧 `@media (prefers-reduced-motion: reduce)` 关掉副本层过渡。

## 近邻区别

- 普通资产 `decrypted-text`（文字解码揭示）：字符逐个由乱码收敛为原文，推进的是字符确定度；本实验原文从不改变，推进的是切片位置与偏移量。
- 普通资产 `shine-text`（微光文字）：渐变扫光的色彩流动，没有错位与切片。
- curated `typewriter-lab`：单行文本四阶段逐字状态机；本实验是整词的空间错位，无逐字推进。

## 复用边界

- 切片数与字号：切片按百分比等分，字号很小时横带高度不足、错位会糊成一片；生产使用时切片数应随字号缩放，或改用固定像素带高。
- 通道色与底色：screen 混合只在深底上成立；浅底使用时应改普通偏移 + 低透明度，不要套用本实验的混合模式。
- 频率边界：周期触发是注意力劫持型动效，生产环境建议默认 hover/manual，把周期模式留给展陈页；本实验保留周期模式是为了摊开三种触发口径的差异。
