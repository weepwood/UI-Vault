# 模糊淡入揭示

首段加载时直接可读，其余段落从模糊、下移和透明状态开始。IntersectionObserver 在进入视口 20% 时一次性揭示为清晰态；顶部按钮可回滚重置重播，减少动效时直接清晰显示。

交互形态参考 [Magic UI 的 BlurFade](https://magicui.design)，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/blur-fade-reveal/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 内容滚入视口时从模糊中浮现；具体操作见 Demo 内说明文字。
- 支持键盘操作与可见焦点，状态变化按需用 aria-live 播报。
- `prefers-reduced-motion` 时取消位移/弹性/循环动画，保留全部功能。

## 关键实现要点

- .reveal 初态 blur(8px)+translateY(18px)+opacity 0，三属性同一时长过渡，收尾最自然。
- IntersectionObserver threshold 0.2 触发后 unobserve，保证只播一次。
- 重播要先移除 .in 并断开旧观察者，再回顶部重新 arm，避免状态残留。

## 复用注意事项

- 模糊半径别超过 10px，太重像渲染故障。
- 首屏内容应直接揭示，别让用户对着模糊块等滚动。
- 无障碍底线：内容在 DOM 里始终可读，视觉隐藏不能用 visibility/display。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「模糊淡入揭示」组件：页面有三段内容块，首段加载时直接可读，后两段初始状态为模糊（blur 约 8px）、下移约 18px、透明；用 IntersectionObserver 在每块进入视口约 20% 时给它加揭示类，过渡到清晰、无位移、不透明，且只播放一次（触发后取消观察）。第一段在首屏直接揭示。顶部有「回到顶部重播」按钮：移除全部揭示类、回滚到顶部并重新开始观察。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用外部库、CDN、字体或图片；中文文案；CSS 变量与 light-dark() 支持深浅色；320px 可用；内容在 DOM 中始终可被辅助技术读取；prefers-reduced-motion 时所有块直接清晰显示。如需 React 版：用一个 Reveal 包裹组件封装 IntersectionObserver 逻辑，props 控制延迟即可。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
