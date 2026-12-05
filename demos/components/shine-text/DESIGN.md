# 文字流光

标题文字以背景裁剪渐变呈现，一道高光每约 3 秒扫过一次；可暂停、可切换慢速，减少动效时以正文色静态显示。

交互形态参考 [Magic UI 的 Animated Shiny Text](https://magicui.design)，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/shine-text/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 高光周期性扫过标题文字；具体操作见 Demo 内说明文字。
- 支持键盘操作与可见焦点，状态变化按需用 aria-live 播报。
- `prefers-reduced-motion` 时取消位移/弹性/循环动画，保留全部功能。

## 关键实现要点

- background-clip:text 让渐变只落在字形上，背景尺寸放大到 220% 后动画 background-position 完成扫光。
- 基础色用低对比灰、高光用接近正文的亮色，扫过是「提亮」而不是变色。
- 暂停用 animation-play-state，慢速只改 animation-duration，状态用 aria-pressed 同步。

## 复用注意事项

- 只用于一句短标题，长文案扫光会干扰阅读节奏。
- 高光与底色的对比别太强，否则像广告横幅。
- 减少动效时必须去掉裁剪渐变直接给正文色，避免低对比灰字。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「文字流光」组件：一句大号粗体标题，文字用 background-clip:text 裁剪一条横向渐变（两端低对比灰、中间接近正文的亮色），渐变背景放大到约 220% 宽度并以约 3.2 秒周期动画 background-position，让高光反复扫过文字。提供暂停/继续与慢速/常速两个切换按钮（aria-pressed 同步状态）。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用外部库、CDN、字体或图片；中文文案；CSS 变量与 light-dark() 支持深浅色，高光参数两套主题分别给；320px 可用；按钮键盘可达、焦点可见；prefers-reduced-motion 时取消动画并直接以正文色显示文字（不要停留在低对比灰）。如需 React 版：状态用 useState 控制 class 与 animationDuration 即可。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
