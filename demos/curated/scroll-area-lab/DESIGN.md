# 在线自定义滚动区域 · 拇指几何与显隐口径

## 来源与边界

- 灵感来自 Ark UI 的 ScrollArea 组件方向（ark-ui.com/docs/components/scroll-area，chakra-ui/ark，MIT 许可证，Chakra Systems Inc.），登记在已有参考项目 `ref-chakra-ui-ark` 下。
- 只根据「原生滚动容器 + 自绘拇指 + 显隐模式」的通用效果概念独立重实现；未复制 Ark UI 源码、文案或素材。拇指几何公式、显隐口径、状态模型与虚构长文均为原创。
- 地名、机构、人物与数字均为本地虚构占位。页面不联网、不保存，计数只在当前页面内存中，刷新即清空。

## 状态模型

- `viewport.scrollTop` 是唯一滚动事实；拇指高度、拇指位置、滚动百分比、到顶/到底、进度条与全部读数由 `deriveScrollAreaState` 按实测 `clientHeight` / `scrollHeight` / `trackHeight` 派生，不回存第二份呈现状态。尺寸是测量值而非状态，窗口缩放或内容长度变化后重新测量即可。
- 显隐输入与滚动位置分开存：`mode`（always / hover / scroll）、`pointerInside`、`focusInside`、`dragging` 与 `hideDeadline`。隐藏期限单独存、单独计数，不与滚动位置混算。
- `counters` 只做审计：拖拽、轨道翻页、键盘滚动、显示、自动隐藏、延期、到顶、到底分别计数。

## 几何口径

- 原始拇指高 `rawThumbHeight = trackHeight × clientHeight / scrollHeight`，即轨道高乘可视比例；实际拇指高 `= clamp(rawThumbHeight, minThumbHeight, trackHeight)`，最小高度默认 44px、24–96px 可调。
- 钳制生效时拇指不再与可视比例等比（页面公式区与拇指内描边明示），但位置公式 `thumbTop = progress × (trackHeight − thumbHeight)` 不变，顶/底两端仍精确对齐；拖拽按同一行程反算 `ΔscrollTop = ΔpointerY / thumbTravel × maxScroll`，因此钳制只改变拇指外观比例，不改变落点口径。
- 进度 `progress = scrollTop / maxScroll`；到顶为 `scrollTop <= 0`，到底为 `scrollTop >= maxScroll − 1`（容忍亚像素）。内容不可滚动时轨道整体隐藏、进度为 0。

## 输入与显隐口径

- 滚轮、触摸与惯性滚动全部交给原生容器，自绘层只负责呈现、拖拽与轨道点击，不劫持滚动物理。
- 拖拽拇指用 pointer capture，拖拽期间隐藏期限作废；点击轨道按点击点在拇指上方/下方以 0.9 屏翻页并计数。
- 键盘在正文区域聚焦时接管：↑↓ 单步 48px，PageUp / PageDown 翻 0.9 屏，Home / End 到顶/到底，逐次计数；工具按钮与键盘共用同一 `scrollToTopValue` 落点钳制。
- 显隐三模式：常显永不隐藏；悬停显在指针进入、焦点进入或拖拽时显示，离开后隐藏；滚动后隐藏在滚动时显示并设定 `hideDeadline = now + hideDelayMs`（默认 1200ms、400–3000ms 可调），期限由独立 tick 检查——到期时若指针/焦点仍在区域内或正在拖拽则延期并计数，否则自动隐藏并计数。模式切换立即按新口径重算可见性。
- 内容长度（5/10/18 章）切换时按原进度比例恢复 `scrollTop`，用于观察可视比例变化与钳制生效点。

## 无障碍与响应式

- 正文区域为可聚焦 `role="region"` 并有可访问名称说明键盘操作；自绘轨道与拇指为 `aria-hidden` 装饰层，键盘与工具按钮提供等价路径，不制造第二个 Tab 停靠点。
- 到顶/到底与模式切换通过 `aria-live="polite"` 日志播报；滚动过程本身不逐帧播报，避免刷屏。
- 窄屏时双栏堆叠、视口高度降为 420px；`prefers-reduced-motion` 或手动开关时取消显隐过渡与程序化平滑滚动，隐藏期限是功能口径，保留不变。

## 与近邻实验的区别

- `virtual-scroll-lab` 研究长列表窗口化渲染；本实验内容全量渲染，只研究滚动条拇指几何与显隐。
- `scroll-snap-lab` 研究原生吸附停靠；本实验不吸附，落点完全由输入决定。
- `scroll-reveal-lab` 研究元素进入视口的显现；本实验的显隐对象是滚动条本身。
- `pinned-horizontal-scroll-lab` 是纵滚驱动横移的映射；本实验是同轴滚动的比例呈现与拖拽反算。

## 精调优先点

- 最小拇指高度默认值与轨道宽度的手感（触摸目标是否需扩到 24px 以上）。
- 滚动后隐藏期限默认值与延期口径：悬停停留是否应直接暂停期限而非到期延期。
- 悬停显模式下焦点进入即显示，是否应只在键盘焦点时显示、鼠标点击聚焦不显示。
- 横向滚动与双轴角落处理未覆盖；真实浏览器视觉与触摸拖拽手感未做验收。
