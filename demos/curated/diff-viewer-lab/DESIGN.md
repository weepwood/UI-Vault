# 双栏差异对比 · 行级 diff、同步滚动与变更导航

链式内嵌第 15 轮（2026-12-07，对比交互实验），`curationStage: draft`，待人工评审。

## 来源与授权

- 粒度与交互方向参考 [jsdiff（kpdecker/jsdiff）](https://github.com/kpdecker/jsdiff) 的 `diffLines` / `diffWords` 分工（行级对齐、词级细化、`ignoreWhitespace` 选项），以及 GitHub diff 视图的双栏/统一切换、折叠未变更区段、上一处/下一处变更导航。实施前实际核实：jsdiff 为 **BSD-3-Clause** 许可证（作者 Kevin Decker）。
- 本实验为独立重实现：LCS 动态规划、行模型、同步滚动与导航均为自写，**未复制或移植 jsdiff 源码，未引入依赖**；页面页脚保留署名与原链接，文本为虚构演示数据。

## 状态模型

- `computeLineDiff`：两份文本按行切分，`lcsOps` 做 LCS 对齐产出 eq/del/add ops；`ignoreWhitespace` 开启时比较前 trim，纯缩进变化不再计为变更（演示文本里 `uploadMb` 一行就是为此埋的）。
- `pairWordDiff`：每个变更段内 del 与 add 按序配对，token 级 LCS（`tokenize` 按空白与标点切分）标出 `wordSegs`，渲染时变化段加深底色。配对数取 min，多出的纯增/纯删行不做词级高亮。
- `buildRows`：把 ops 折叠成行模型——eq 长段只保留变更两侧各 `contextLines` 行，中间变成 fold 行（点击展开，展开状态按行号 key 存在 `expandedFolds`，重算后保留）；每个变更段是一个 hunk，行带 hunk 编号。
- `renderSplit` / `renderUnified` 共用同一行模型：双栏把 del/add 配成同一行、缺位填斜纹空白行保证行高对齐；统一视图 del 在前 add 在后、双行号列。
- `syncPaneScroll`：双栏镜像 scrollTop/scrollLeft，`syncing` 标志 + rAF 防回环；可关掉独立滚动对照。
- `goToHunk`：n/p、Alt+↑/↓ 或按钮在 hunk 间循环跳转，当前 hunk 行加 accent 左边框，`aria-live` 播报位置与增删行数；`prefers-reduced-motion` 时直接定位不平滑滚动。

## 与近邻资产的区别

- `visual-comparison-slider`：图片前后对比滑杆，像素级而非文本行级。
- `virtual-scroll-lab`：长列表窗口渲染，无对齐与变更概念。
- `chart-brush-lab`：区间刷选联动统计，不是两份内容的差异。
- 本实验是「两份文本逐行对齐 + 变更导航」这一状态机，仓库此前无 diff 类资产。

## 复用边界

- LCS 动态规划是 O(n·m) 时间与内存，演示规模（几十行）无碍；真实大文件（万行级）应换 Myers O(ND) 算法或直接用 jsdiff 的 `diffLines`，本实验的 ops 结构与 jsdiff 输出同形，替换计算层即可，渲染层不用动。
- 词级配对是启发式（按序配对），行数不等或整段重写时会配错；生产可加相似度阈值，低于阈值不做词级高亮。
- 同步滚动按像素镜像，前提是双栏行高一致且已对齐填充；若允许折行（wrap），需改按行号锚点同步。
- 语法高亮、行内评论、接受/拒绝单处变更（merge 冲突解决）不在本实验范围；冲突解决是另一个状态机，可另开一轮。

## 优先精调

- 词级高亮底色与行底色的对比层级、折叠行展开后的收起入口、上下文行数为 0 时 hunk 边界方位感、同步滚动在触摸惯性下的跟随、窄屏双栏行号列宽度。
