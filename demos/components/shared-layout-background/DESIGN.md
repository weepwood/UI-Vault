# 共享布局背景

两个选项组（横向段控 + 纵向菜单）共用同一种机制：全局只有一个高亮背景元素，选中项变化时它滑过去，而不是每个选项各画一份选中态——这就是「共享布局」动效的最小形态。

交互形态参考 [beUI 共享布局背景（Shared Layout Background）](https://beui.dev/components/motion)，代码、文案与样例内容均为本仓原创，未复制第三方源码。预览：`demos/components/shared-layout-background/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 段控：5 个视图选项排成胶囊条，选中项下方有一块共享高亮胶囊，切换时以带轻微过冲的曲线滑到新选项并同步伸缩。
- 菜单：4 行设置分组共用一块整行高亮背景，切换时纵向滑到新行。
- 两组都支持点击与键盘：焦点在组内时 ←/→（菜单另支持 ↑/↓）逐项移动，Home/End 跳首尾，焦点跟随选中项。
- 下方读出区同步显示当前视图与当前设置分组。

## 关键实现要点

- 高亮元素本体固定为 1×1px，靠 `transform: translate + scale` 定位与定尺寸（含换行时的纵向位移），全程只动画 transform，不触发布局；过渡曲线给出布局动画特有的轻过冲——段控 `.38s cubic-bezier(.3,1.4,.4,1)`、菜单 `.34s cubic-bezier(.3,1.3,.4,1)`（纵向行距短，过冲略收）。
- 位置用 `offsetLeft/offsetTop` 与 `getBoundingClientRect()` 的实测尺寸计算，窗口 resize 时按当前选中项重新放置。
- 选项是原生 `<button>`，`aria-pressed` 表示选中；高亮元素 `aria-hidden` 且 `pointer-events:none`，不进无障碍树也不挡点击。
- `prefers-reduced-motion` 时关闭高亮过渡，切换变为即时定位，功能不变。

## 复用注意事项

- 选项增删或字体变化后必须重新测量放置一次（本例在 resize 时重放；宿主里可在 ResizeObserver 或路由切换后调用同一放置函数）。
- 段控在窄屏允许换行，高亮的 translate 已包含 offsetTop，换行后仍准确贴合选中项（第八轮截图验收发现初版高亮按整容器高度拉伸，已修复为双轴 translate+scale）。
- 与 FLIP 展开（本仓 shared-element-motion）区别：这里是同一容器内多个静止选项共享一个背景，不涉及元素跨位置搬家。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「共享布局背景」组件，包含两个选项组：一个横向胶囊段控（5 个视图选项）和一个纵向菜单（4 行设置分组）。核心机制：每组只有一个共享高亮背景元素，选中项变化时高亮滑过去并同步伸缩，而不是给每个选项单独画选中态。高亮元素本体宽/高固定 1px，用 transform 的 translate + scale 定位定尺寸（transform-origin 对齐起点），过渡用带轻微过冲的曲线（段控约 .38s cubic-bezier(.3,1.4,.4,1)、菜单约 .34s cubic-bezier(.3,1.3,.4,1)）；位置用选项的 offset 与实测尺寸计算，窗口 resize 时按当前选中项重放。选项用原生 button、以 aria-pressed 表示选中，高亮元素 aria-hidden 且不拦截点击；点击切换，焦点在组内时 ←/→（纵向组加 ↑/↓）逐项移动、Home/End 跳首尾且焦点跟随；下方读出区显示两组的当前选择。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不用外部库/CDN/字体/图片；中文文案；颜色用 light-dark() 给深浅两套；375px 不横向溢出；prefers-reduced-motion 时关闭高亮过渡、即时定位，功能保留。
```

代码、文案及样例内容为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
