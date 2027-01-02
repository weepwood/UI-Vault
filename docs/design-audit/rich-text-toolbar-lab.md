# 19 · 富文本工具栏

[10C 范围、证据与未测项](input-batch.md#10c) · [独立页](../../demos/curated/rich-text-toolbar-lab/index.html) · `?asset=rich-text-toolbar-lab` · 默认版 · 精选 `draft` · 2027-01-02 UTC · `fb5671d1` · `critiqued`

**任务与保留项**　编辑者选中文字应用格式，撤销或重做后仍能继续编辑同一段。保留[选区同步和单一 Tab 停靠点](../../demos/curated/rich-text-toolbar-lab/DESIGN.md)、冷灰底白纸、蓝色选中线、快捷键提示和按用途换行的三组工具。

## P0 · 给跨段选区加斜体时，正文被拆成两段

四种独立交互环境均复现。重置，Ctrl+Home 后按四次 Shift+→，点「加粗」。再次 Ctrl+Home，Ctrl+Shift+↓ 后再 Shift+→ 三次，选中标题及正文开头「这一季」，按 Ctrl+I。预期只改变选中文字的样式。实测「这一季」独占一个段落，「我们只做了一件事」另起一段，标题前还多了空标题节点。390 编辑区由 580 增至约 638 高，Ctrl+Z 恢复到 580。见 `metrics/19-mobile.json` 的 range、across、restored 和 `states/19-mobile-across.png`。

全选后粘贴两行「甲乙」「丙丁」，再全选加粗，原来两个标题块的前后也各多了一个空标题。应按每个块内的文字范围应用标记，保证行内标记不包住整个段落。验收要比对段落边界与可见换行，单看文字总数或按钮按下状态会漏掉此问题。

## P1 · 待输入的加粗未应用于中文组合结果

在标题起点 Ctrl+B 后直接组词并结束组合，不另按 Enter。「样稿」只出现一次，却没有 strong 标记，按钮 aria-pressed 已变为 false，状态仍承诺后续文字加粗。同位置重置后键入 AB，两字均有标记。见 `metrics/19-mobile-check.json` 的 pending、ime、accepted、letters。该对照还验证了不预先加粗也会复现跨段拆分，撤销可还原原稿。

| 检查 | 判定与证据 |
| --- | --- |
| 任务清晰度、信息层级、AI 味 | 通过。工具紧贴文档，格式、历史、重置彼此分开，练习稿明确虚构。 |
| 排版、组件状态、真实内容 | 需改。见 P0。单段对照「季度复盘」加粗、撤销、重做均保留四字选区，三种嵌入也一致。文末先开加粗再输入 AB，两字均有标记。 |
| 键盘与焦点 | 通过（抽测）。Alt+F10 进入，Home、→、End 到清除，跳过不可用历史按钮，Esc 回编辑区保留选区。Ctrl+B、Ctrl+Z 与 Ctrl+Shift+Z 可用。 |
| 间距、响应式 | 通过（抽测）。390 / 320 工具分三行，加粗约 65 / 52 宽、高 52。编辑区从 y=309 开始，窄屏可滚至底部重置。 |
| 色彩与对比 | 通过（局部）。浅色选中按钮 #103f89 对 #dbeaff 约 8.22∶1，按下语义随撤销变化。 |
| 减少动效 | 通过。加粗按钮的 120 / 160ms 过渡归零，选区和格式仍更新。 |
| 性能 | 未验证。未用长文测历史上限和持续编辑。 |

**实施与验收 · 精选单页。** 先验证跨标题、正文、列表的局部应用、取消、重做。另测中文待输入格式。初测在组合中发 Enter 再送入同文触发了分段，不据此判断系统候选确认会重复上屏。P1 采用未另发 Enter 的定向对照。

## 第一轮实施记录 · 2027-01-02 UTC

- `demos/curated/rich-text-toolbar-lab/index.html`：行内格式改为按全文偏移拆分文本节点，在各自的块级容器内部包裹，避免跨标题、段落或列表项时拆段、创建空标题或把标记提升到段落外；中文组合输入在 `compositionstart` 保存待输入标记，`compositionend` 为已提交结果补齐标记并把光标留在结果末尾。
- `demos/curated/rich-text-toolbar-lab/DESIGN.md`：补充局部 Range 与组合输入的实现边界。
- `tests/rich-text-toolbar-lab.test.mjs`：新增跨标题/段落/列表行内格式和中文组合结果两项回归测试。
- 定向测试：`node --test tests/rich-text-toolbar-lab.test.mjs`，15 项通过。
- Chromium 单脚本服务器 + Playwright：1440×900、390×844、320×844 均通过跨块加粗、块边界保持、撤销/重做和中文组合输入，三个视口均无 `pageerror`；组合结果只出现一次、带 `<strong>` 且光标保持折叠在结果末尾。
- 截图：`/tmp/ui-vault-stage10k/rich-text-toolbar-lab-desktop.png`、`/tmp/ui-vault-stage10k/rich-text-toolbar-lab-390.png`、`/tmp/ui-vault-stage10k/rich-text-toolbar-lab-320.png`。
