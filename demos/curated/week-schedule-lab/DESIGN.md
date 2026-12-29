# 周视图日程 · 事件块拖拽改期与重叠排布

链式内嵌第 16 轮（2026-12-07，日程交互实验），`curationStage: draft`，待人工评审。

## 来源与授权

- 交互方向参考 [FullCalendar 官方 Event Dragging & Resizing 文档](https://fullcalendar.io/docs/event-dragging-resizing) 的 `editable`、`snapDuration`、`eventOverlap` 与拖拽/缩放回调分工。实施前实际打开官方文档与上游仓库核实：[fullcalendar/fullcalendar](https://github.com/fullcalendar/fullcalendar) 为 **MIT** 许可证。
- 仓库已有 `ref-yassir-jeraidi-full-calendar` 与外部索引资产 `full-calendar-shadcn`，但那是 yassir-jeraidi 的 shadcn/ui 日程组件，**不是官方 FullCalendar**，因此本轮不复用该项目，另注册 `ref-fullcalendar-fullcalendar`，避免来源混淆。
- 本实验为独立重实现：分钟数时间模型、重叠分栏、指针预览、键盘改期与冲突判定均为自写，**未复制或移植 FullCalendar 源码，未引入依赖**；页面页脚保留署名与原链接，日程为虚构演示数据，不会真正保存。

## 状态模型

- 事件只保存 `day`（0–6）、`start`、`end`（当天分钟数）、负责人与地点；渲染时由 `positionStyle` 换算 `top/height`，不把像素写回数据。
- `layoutDayEvents` 先把同日事件按时间连通性切成重叠簇，再在簇内贪心分配列：列的上一事件结束不晚于当前开始即可复用。簇外事件不共享列数，避免上午三方重叠把下午事件也压窄。周二 09:00–11:30 三个不同负责人事件是为验证三栏排布埋的样本。
- `findConflicts` 与 `candidateConflicts` 只把**同一负责人**同日重叠判为冲突；不同负责人重叠是正常并行，只分栏不报警。冲突事件红描边 +「冲突」徽标，工具栏汇总冲突组数。控制栏可开启「阻止时间冲突」，对应官方 `eventOverlap` 的两种口径：默认允许并标红，开启后 `validateCandidate` 拒绝提交。
- 指针拖拽由 `startPointerDrag` 区分移动与底边缩放，`updateDragPreview` 按位移生成 draft：横向位移按每天实际列边界跨天，纵向只对移动量经 `snapMinutes` 吸附（默认 15 分钟）；顶部显示预览时段、时长与冲突，ghost 在目标列预览落点，其他事件按 draft 实时重排分栏，冲突时 ghost 变红。松手才由 `commitEventChange` 提交，Esc/`pointercancel` 取消并恢复。
- 每天按最大并行数分配宽度，窄屏固定时间轴，短时段按最小可操作高度错开。只有完整落入显示时段的事件显示在网格，隐藏计数和「显示全部事件」可以找回时段外与周末的事件，冲突统计始终覆盖全部数据。
- 键盘、点按按钮与指针共用提交路径：聚焦事件后 ↑↓ 按吸附粒度移动、←→ 跨可见日期、Shift+↑↓ 改时长（`resizeEvent`）、PgUp/PgDn 移动一小时；键盘和指针提交后焦点回到同一事件，步进按钮保持焦点，`aria-live` 播报新时间与冲突。
- 当前时刻线为演示固定值（周一 10:42），只画在周一列；午休带、小时/半小时网格线均为背景层，不参与命中。

## 与近邻资产的区别

- `full-calendar-shadcn`：yassir-jeraidi 日程组件的外部索引（五视图、CRUD、多用户筛选），本站不打包其源码；本实验是官方 FullCalendar 方向的本地可运行单文件，只精调周视图排布与改期状态机。
- `calendar-picker` / `date-range-picker`：月视图日期选择与范围选择，没有时间轴事件块。
- `calendar-heatmap`：年度密度网格；`draggable-event-timeline`：横向事件卡轨道聚焦；`linked-activity-timeline` / `timeline-range-selector`：区间刷选与双端裁剪。均不覆盖周网格内的事件定位、重叠分栏与拖拽改期。

## 复用边界

- 本实验只处理单日事件；跨天/全天事件、重复规则、时区与夏令时不在范围内。真实产品应把 `day + 分钟数` 换成带时区的起止时刻，渲染层按本地日期切分跨天段。
- 冲突口径是演示选择（同负责人）；真实排期可能按会议室、设备或参会人集合判定，应把 `candidateConflicts` 的资源键抽成参数，并与服务端校验结果对齐，本地标红不能替代服务端拒绝。
- 拖拽预览只重排当前周可见事件；事件量大时应只重算受影响日期列，并考虑虚拟化。触摸端目前用 `touch-action:none` 保证事件拖拽，代价是手指落在事件上不能滚动日历，生产可加长按激活（官方文档亦有 touch 长按方向）。
- 隐藏周末只是视图过滤，数据仍保留；键盘跨天只在可见日之间移动，隐藏日的事件不可聚焦，汇总区会提示隐藏数量。

## 优先精调

- 三栏以上重叠时标题截断与最小列宽、冲突红描边与分类色的辨识层级、拖拽 ghost 与原位事件的透明度关系、吸附粒度 60 分钟时短事件的落点手感、窄屏横滚时当前时刻线与日期表头的方位感。
