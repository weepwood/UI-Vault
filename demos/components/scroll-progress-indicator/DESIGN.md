# 滚动进度指示

顶部进度条与百分比圆环读同一个滚动进度：读到哪里，一眼可见。

交互形态参考 [Magic UI 的 Scroll Progress](https://magicui.design)，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/scroll-progress-indicator/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 滚动演示文章区：顶部 4px 进度条从左向右长满，下方圆环同步从 0% 走到 100%。
- 读完（100%）时状态文案变为「已读完」，中途不打扰、不弹窗。
- 文章区可聚焦，键盘方向键 / PageDown 滚动同样驱动进度。
- 「上一屏」「下一屏」每次移动正文可见高度的 85%，保留一部分上屏内容供读者衔接。到末尾后「下一屏」变为「回到开头」。系统减少动效时直接定位。

## 关键实现要点

- 进度 = scrollTop ÷ (scrollHeight − clientHeight)；scroll 监听 { passive: true } + rAF 合并，每帧最多写一次样式（本仓审计后的标准写法，见同批修复说明）。
- 进度条只写 transform: scaleX（transform-origin 左），圆环只写 stroke-dashoffset，两者都是合成友好属性。
- 百分比数字变化时才写 DOM（缓存 lastPct），并用 tabular-nums 防抖宽。

## 复用注意事项

- 监听对象是实际滚动的元素：整页滚动时换成 document 滚动并注意 iOS 橡皮筋的负值钳制。
- 进度只适合线性阅读内容；跳读型页面（文档、设置）不要加，会误导。
- 圆环周长要按 r 精确计算（2πr），本 Demo r=26 → 163.4，改半径必须同步改 dasharray。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「滚动进度指示」组件：一个可滚动的文章区，顶部有进度条、下方有百分比圆环，两者同步显示阅读进度（0–100%）。实现：进度 = scrollTop / (scrollHeight - clientHeight)；scroll 监听必须 { passive: true } 并用 requestAnimationFrame 节流，每帧最多更新一次；进度条用 transform: scaleX，圆环用 SVG circle 的 stroke-dashoffset，两者都不要用 width 等布局属性。百分比数字只在整数变化时更新 DOM，用等宽数字字体。到 100% 时把状态文案改为「已读完」。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用外部库、CDN、字体或图片；中文文案；CSS 变量与 light-dark() 支持深浅色；滚动区可聚焦、键盘可滚；320px 下不溢出；prefers-reduced-motion 无特殊动画需求。如需 React 版：滚动回调放 useEffect 并在清理时移除，进度状态用 ref 写 DOM 而非 setState。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
