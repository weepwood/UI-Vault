# 在线粘性页脚 · 短内容贴底、长内容推离与临界高度派生

链式内嵌第 116 轮手工精选实验，状态 `draft`，待人工评审。本轮补 `layout` 类（此前 22 条，为目录次薄弱类别）：已有 layout 实验里 masonry-lab 是列高分配、anchor-nav-lab 是文档 scrollspy、frozen-panes-lab 是表格冻结、split-pane-lab 是双栏比例，尚无「页面级骨架布局」实验。本实验是链式内嵌第五篇 layout 类 curated 实验。

## 来源与授权

- 布局方向参考 [MDN Web Docs · CSS Layout Cookbook — Sticky footers](https://developer.mozilla.org/en-US/docs/Web/CSS/Layout_cookbook/Sticky_footers)：该模式的要求正是本实验的两种模式——「内容短时页脚贴在视口底部；页面内容超过视口底部时，页脚被推下去、始终位于内容之后」。实施前实际打开官方页面核实以下口径：grid 做法是 wrapper 设 `min-height: 100%`、单列三行（页眉 auto / 正文 1fr / 页脚 auto），1fr 行吸收全部剩余空间把页脚推到底；flexbox 做法是纵向 flex + 正文 `flex-grow: 1`、页眉页脚 `flex-shrink: 0`。本实验采用 grid 口径实现骨架，flex 口径只在读数说明中对照提及，未在本页实现第二套。
- 独立重实现，未复制 MDN 示例代码，未引入依赖；页面页脚保留显著署名与原链接。
- 上游 MDN Web Docs（MDN contributors），文档许可证为 CC-BY-SA 2.5；本轮新建已注册参考项目 `ref-mdn-web-docs`（源码仓 mdn/content）。页面文案（云岭观测站访客须知）为自写虚构。

## 状态模型

- 固定几何：视口高 `VIEWPORT_H=420`、页眉 `HEADER_H=56`、页脚 `FOOTER_H=48`；段落高度由 `PARA_HEIGHTS` 数据固定（64/72/56/68/56/84/60/76/64/88，共 10 段），渲染按同一数据给每段定高，逻辑与渲染共用同一几何，视口内高、页眉与页脚通过 CSS 变量读取同一组常量。段间装饰包含在每段高度内，临界线说明放在滚动区外，页脚清除全局页尾的外边距。
- 临界高度同源派生：`criticalHeight() = VIEWPORT_H − HEADER_H − FOOTER_H = 316`，不单独写死；正文高度 `contentHeight(count)` 为前 n 段高度之和（0/136/316/536/688 对应空/短/临界/长/满五档）。
- 模式派生 `modeFor(h)`：`h <= critical` 为贴底 stuck（1fr 行撑开，页脚贴视口底，空隙 `gapFor = critical − h`，无滚动）；`h > critical` 为推离 pushed（骨架被内容撑高，`maxScrollFor = h − critical`，页脚位于文档末尾）。**恰好等于临界仍算贴底**：临界档 5 段恰为 316px、空隙为 0，这是本实验特意保留的边界档位——再加一段（400px）立即转推离并出现 84px 滚动范围，模式切换点可被直接操作验证。
- 页脚位置 `footerTopFor(h, scroll)`：贴底恒为 `VIEWPORT_H − FOOTER_H = 372`；推离为文档坐标 `HEADER_H + h` 减滚动位置。两种模式在「滚到底」时收敛到同一 372px——推离滚到底与贴底的视觉结果一致，差别只在到达路径（是否需要滚动、正文是否被撑高），读数面板同时给出模式与页脚距视口顶以便对照。
- 单入口状态机：改段落数走 `setCount`（`clampCount` 钳制 0–10、非法值整步拦截、无变化返回 false；模式变化计入 `modeChanges`、滚动位置按新最大滚动重钳制）；改滚动走 `setScrollTop`（原生滚动、滑杆、步进按钮、键盘共用，`clampScroll` 钳制）。档位 `setPreset`、步进 `stepContent`/`stepScroll` 都是这两个入口的薄封装。读数（正文高度/临界/模式/空隙或最大滚动/页脚位置/进度）全部由 `summary` 同源派生。
- 临界线标记：虚线画在文档坐标 372px 处（页眉 56 + 临界 316），即正文恰达临界时正文的终点；正文越过这条线即转推离，标记随文档滚动移动而不是钉在视口上——它标记的是文档内的切换点，不是视口位置。

## 驱动与减少动效口径

- 视口容器原生滚动与程序滚动共用 `setScrollTop`：原生 scroll 事件回填状态（`syncing` 标志防止程序赋值回环），滑杆与步进按钮改状态后回写 `viewport.scrollTop`。视口可聚焦，键盘 ↑/↓ 40px、PageUp/PageDown 200px、Home/End 到顶/底、+/− 增删段落，与按钮完全等价。
- 模式切换经 aria-live 播报（只在模式真正变化时，不随每次增删播报）；`prefers-reduced-motion` 时无平滑滚动与过渡、直接落位，状态机不变。

## 近邻区别

- `anchor-nav-lab`：同为 layout 类，但对方是长文档内的章节 scrollspy（判定线派生当前章节、已读累积），滚动是为定位章节；本实验无章节语义，滚动只在推离模式下存在，研究对象是页脚定位模式本身。
- `frozen-panes-lab`：对方的「粘性」是滚动容器内表头/列的 `position: sticky` 钉住；本实验的页脚不是 sticky 元素，而是文档流中被 1fr 行推到底或被内容推离，机制与状态机都不同。
- `split-pane-lab`：对方是分隔条改双栏比例；本实验是纵向骨架高度分配（auto/1fr/auto），无拖拽。
- `masonry-lab`：对方是多列列高贪心分配；本实验是单列三段骨架。

## 复用边界

- 段落高度靠数据定高：真实页面正文高度由内容自然撑开，复用时应以实测高度回填同一状态机（临界比较、模式派生口径不变），本页定高是为了让临界点可精确复现与断言。
- 本页骨架在固定高视口容器内演示：整页使用时 wrapper 的 `min-height` 应取 `100vh`（或 dvh 处理移动端地址栏伸缩），模式口径不变；本页未处理移动端动态视口高度。
- flex 口径未实现：MDN 同时给出 flexbox 做法（正文 flex-grow:1），与 grid 口径的差别主要在多列正文与嵌套场景，本页只做 grid 一套以免双实现漂移，差异在此注明。
- 临界档「恰等于仍算贴底」是本页口径：若产品要求正文触及临界即预留滚动，应把判定改为 `h < critical`，切换点会提前一段，本页未做该变体。
