# 看板拖拽 · 设计说明

## 来源与授权

- 交互方向参考 Atlassian 的 [Pragmatic drag and drop 官方文档](https://atlassian.design/components/pragmatic-drag-and-drop)：低层拖放行为与视觉输出分离、落点指示（drop indicator）、拖拽中自动滚动、条件落点（conditional dropping），以及为无法使用指针拖拽的辅助技术用户提供等价操作流程。
- 上游 [atlassian/pragmatic-drag-and-drop](https://github.com/atlassian/pragmatic-drag-and-drop)（Atlassian）为 Apache-2.0 许可证；新注册参考项目 `ref-atlassian-pragmatic-drag-and-drop`。
- 本实验为独立重实现，未复制或移植 Pragmatic drag and drop 源码，未引入依赖；用 Pointer Events 自写拖拽状态机，页面页脚保留显著署名与原链接。卡片数据为虚构演示数据。原生 HTML5 drag and drop 的拖拽预览是浏览器快照、样式不可控，因此本实验用指针事件 + 自绘影子摊开机制；生产环境可评估直接采用 Pragmatic drag and drop 或 dnd-kit。

## 状态模型

- 数据是三列虚构看板（待办 / 进行中 / 已完成），`columns` 数组是唯一真相，`render` 全量重绘列与卡片，移动后按卡片 ID 恢复焦点。
- 落位提交统一走 `moveCard`：先从原列摘除，再插入目标列目标索引（索引口径是「摘除自身后的列表」），拖拽、键盘和移动弹窗共用，避免两套落位逻辑不一致。
- WIP 校验在 `isColumnFull`：仅「进行中」列有容量上限（默认 4，可调 2–6），列内重排不受限；超限时落点指示变红并写明原因，松手/回车拒绝落位、卡片回原位并播报。
- 无需长按的移动入口支持点选列和位置，达到上限的列不可选，同列重排不受此限制。切换到其他控件会取消拿起状态，方向键移动时显示当前落点。
- 指针拖拽：`pointerdown` 只记录待定状态，移动超过 `dragThreshold` 才 `startPointerDrag`（避免点击误拖）；影子是卡片克隆、固定定位跟随指针，原卡片变虚线占位；`computeDropTarget` 按列矩形定列、按卡片中线定插入索引；`autoScrollStep` 在 rAF 中处理看板横滚与列内纵滚的边缘自动滚动；Esc / `pointercancel` 取消。
- 键盘搬运：`pickUpCard` 拿起并显示落点指示，`moveCarryTarget` 用方向键换列/选位并逐歩 aria-live 播报落点与超限状态，`dropCarriedCard` 放下，`cancelCarry` 取消；拿起的卡片本身不参与落点索引计数，指示位置与最终落位一致。

## 与近邻资产的区别

- `sortable-drag-list`（单列拖拽排序）：只有一列内的顺序调整，没有跨列落点判定、列容量与横向自动滚动。
- `gr8r-task-workbench`（任务工作台）：看板是任务视图切换，重点是工作台整体，没有跨列拖拽状态机与键盘搬运。
- `hierarchy-resource-tree`（资源树层级拖拽）：树内改层级与循环校验，落点是父子关系而非列内顺序。
- `inertia-throw-lab`（惯性抛掷）：自由物理抛掷，没有落点语义。
- 本实验只精调「跨列落点判定 + 占位指示 + 边缘自动滚动 + WIP 条件落点 + 键盘等价搬运」这一看板拖拽状态机。

## 复用边界

- 单文件自包含：无外部字体、图标包或网络请求，可整份复制，复制时保留页脚署名。
- 真实产品需把虚构数据换成接口数据并在 `moveCard` 后持久化顺序（分数排序键或整列顺序回写）；卡片很多时列内列表需虚拟滚动，此时落点索引要按虚拟窗口换算；触摸长按拿起与页面滚动的手势冲突需按产品再定（本实验用 `touch-action:none` 直接拖）。
- 参数入口：脚本顶部 `PARAMS`（WIP 上限、影子透明度、指示样式、自动滚动速度、拖拽阈值）与 CSS 顶部 TUNING 注释（列宽、超限色）。

## 2026-12-08 精调

看板优先、参数折叠、系统暗色。指针 ID 与主键隔离；脱离看板立即清除旧落点，释放时重算并复核 WIP；自动滚动更新落点，取消/失焦不提交。保留滚动位置，幽灵节点 inert，键盘长按不重复拿起或提交。
