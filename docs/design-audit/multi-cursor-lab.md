# 11 · 代码编辑多光标

[10B 范围、证据与未测项](input-batch.md#10b) · [独立页](../../demos/curated/multi-cursor-lab/index.html) · `?asset=multi-cursor-lab` · 默认版 · 精选 `draft` · 2027-01-02 UTC · `f037b1b2` · `critiqued`

**任务与保留项**　在示例订单代码中选中多处同词或一列，确认主光标、同步替换、撤销后能继续编辑。保留[双色自绘选区](../../demos/curated/multi-cursor-lab/DESIGN.md)、深色等宽编辑区、触屏工具栏和行列读数。

## P1 · 键盘仍在写，主光标已离开滚动窗口

重置，编辑区居中，↓ 19 次，End，输入 y。第 20 行末已改变，主光标来到第 38 列。390 宽时编辑区右缘 / 下缘为 353 / 612，光标左上约 (404, 663)。320 宽为 283 / 540 对 (404, 591)。内部两轴滚动量均为 0。桌面同路径光标在区内。见 `states/11-mobile-end-edit.png`、`metrics/11-narrow.json` 的 end-edit.cursors。建议光标移动及编辑后只在内部容器滚动，优先保住主光标，避免整页横移。

## P1 · 快捷键说明偏淡

桌面、390 的默认与双选状态，axe 均指出 6 处普通字对比不足。15px 副文和 13px 页脚含快捷键代码，#7a7264 对 #f4f2ec 为 4.24∶1。加深这层说明，保留纸面与代码区反差。见 `axe/11-mobile-pair.json`。编辑器另有未判定项。

| 检查 | 判定与证据 |
| --- | --- |
| 任务清晰度、信息层级、真实内容、AI 味 | 通过。先呈现快捷键及对应操作，虚构样本中的重复词直接支持实验。选区数和已选字符可核实。 |
| 排版、间距 | 通过（抽测）。390 工具按钮高 44，分三行。编辑区宽 316，320 时宽 246，等宽长行留在局部滚动区。 |
| 响应式、键盘与焦点、色彩与对比 | 需改。见两处 P1。Esc 收回后 Tab 到字号，Shift+Tab 回编辑区。开启缩进时 Tab 加两空格，Esc 后仍可退出。 |
| 组件状态 | 需改（P2）。第 3 行 total 上按两次 Ctrl+D，选 2 处共 10 字符。输入 x，459 → 451，退格到 449，实时区仍是“同步输入”。两次撤销恢复 459 和双选。建议删除也播报操作结果。 |
| 减少动效 | 通过。双选时两条 1100ms 闪烁在 reduce 下均消失，三行 Alt 拖选和替换仍可用。 |
| 性能 | 未验证。未测大文档整表重绘。 |

**实施与验收 · 精选单页。** 三种主站嵌入均完成双处替换。复测要覆盖跨短行、末行、横滚、七处全选和撤销，并核对主次光标及播报。参见 `metrics/11-desktop.json` 的 pair、deleted、restored、column-edit。按[实验边界](../../demos/curated/multi-cursor-lab/DESIGN.md)，此处是键盘自绘编辑器。两光标时 Ctrl+V 和直接插入中文均未改变 459 字符，未实现原生组合输入或多选区粘贴，不能据此推断手机软键盘可写。建议在入口说明适用范围。未见 P0。

<a id="10p-round1"></a>

## 10P · 第一轮实施与自测 · `implemented`

2027-01-02 · 主车道 `codex/input-design-audit`，基线 `27475f6b`，本轮未提交。页面 SHA-256 为 `f4cd50f20bb57dfcd92042242c3d8f3bccc60e409233ae646e2f3bba29a8afe3`。精选阶段保持 `draft`。

- **P1 · 编辑区可见性**　`renderEditor` 之后由 `ensureMainCursorVisible` 只调整 `#editorWrap` 的双轴滚动量，方向键、编辑和撤销都沿同一路径保证主光标留在内部视口。`max-width:100%` 与 `overscroll-behavior:contain` 保持横向滚动在编辑区内。
- **P1 · 说明对比**　浅色说明 Token 从 `#7a7264` 加深到 `#6e6659`，相对 `#f4f2ec` 为约 5.06∶1，相对纸面面板为约 5.57∶1，保留代码区深色反差。

**自测结果**　使用单脚本 `http.server` + Playwright Chromium，DPR 1，浅色独立页在 1280 × 900、390 × 844、320 × 740 截图。390 宽从首行按 ↓ 19 次、End、输入 `y` 后，内部 `scrollLeft=61`、`scrollTop=80`，主光标在内部视口 `(305.86,351)` 且完整可见，`documentElement.scrollWidth=390` 与视口宽相等。截图和 `metrics.json` 保存在 `/tmp/ui-vault-stage10p/`，包括 `multi-cursor-desktop.png`、`multi-cursor-390.png`、`multi-cursor-390-end-edit.png`、`multi-cursor-320.png`。`node --test tests/stage10p-input-design-audit.test.mjs` 通过 2/2。随后 `npm run check:fast` 通过，1514 项测试全部通过，设计审计与 ESLint 通过。
