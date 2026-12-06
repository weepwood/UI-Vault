# 光束背景

深色横幅里，光束沿预设 SVG 曲线流动，为标题区垫一层安静的能量感。

交互形态参考 [Aceternity UI 的 Background Beams](https://ui.aceternity.com)，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/background-beams/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 7 条贝塞尔曲线路径上，光段以不同时长与相位错峰流动，互不重复。
- 「暂停光束」按钮把全部光束停在当前相位（animation-play-state），不跳变、不消失。
- 光束层对辅助技术隐藏，正文保持高对比可读。

## 关键实现要点

- 每条路径设 pathLength=1 归一化，stroke-dasharray 取「短光段 + 长间隔」，@keyframes 只动 stroke-dashoffset，光段便沿路径匀速巡游。
- 渐变描边两端透明，光段头尾自然淡出；粗细两档（1.6 / 1）拉开层次。
- 暂停只切换容器的 animation-play-state，不销毁动画，恢复时从原相位继续。

## 复用注意事项

- 光束是纯装饰：宿主里任何真实信息都不要依赖它传达。
- 路径数量超过 10 条后收益递减且容易显乱；保持低透明度（≤.85）。
- 深色背景专用；浅色主题请整体换深色横幅，不要把光束改浅硬套。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「光束背景」组件：一个深色渐变横幅（标题 + 一段说明 + 一个按钮居中），背景层有 6–8 条贝塞尔曲线，光段沿曲线持续流动。实现：SVG 铺满横幅，每条 path 设置 pathLength=1，stroke 用两端透明的线性渐变，stroke-dasharray 取短光段加长间隔，@keyframes 动画 stroke-dashoffset 实现巡游；各路径动画时长 7–12 秒、负延迟错相。提供「暂停/继续」按钮切换 animation-play-state。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用外部库、CDN、字体或图片；中文文案；页面外壳用 CSS 变量与 light-dark() 支持深浅色（横幅本身保持深色）；320px 下不溢出；光束层 aria-hidden；prefers-reduced-motion 时光束静止为低透明度静态线条。如需 React 版：路径数据抽为数组映射渲染，暂停状态用 useState 管理。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
