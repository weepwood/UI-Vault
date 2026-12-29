# 在线单选组 · 设计说明

## 来源与边界

- 灵感来自 Ark UI 的 RadioGroup 组件方向（chakra-ui/ark，MIT 许可证，Chakra Systems Inc.），登记在已有参考项目 `ref-chakra-ui-ark` 下。
- 只根据「单值选中 + 漫游焦点 + 禁用项」这一通用模式独立重实现，未复制 Ark UI 源码；焦点/选中分离模型、环绕与跳过计数口径、选项文案与视觉均为本实验原创。
- 商品与配送价格均为模拟数据，仅本页预览。`fee` 保存示例运费，`feeLabel` 将零费用显示为免运费。合计始终由商品小计与当前已选运费相加得出，焦点变化不会提前改价。

## 状态模型

- `state.selectedValue` 是唯一选中事实源，`null` 表示未选；选中态圆点、描边、表单读数（`delivery=<value>`）、提交可用性全部由 `deriveRadioState` 派生，不回存。
- `state.focusIndex` 是漫游焦点位置，与选中值刻意分离。焦点项是组内唯一 `tabindex=0` 的落点；焦点与选中分离时 Tab 回到组内仍落在焦点项，而不是选中项——这是本实验选定的口径，读数面板实时标示「合流 / 分离」。
- `state.selectionMode` 是键盘口径（`follow` / `manual`），`state.counters` 只做审计；`submittedValue` 是提交快照，「已确认」呈现由它与当前选中值相等派生，改选后自动失效。

## 输入口径

- 一切选中写入走 `commitSelection` 单入口：未知值拒绝、禁用项拒绝并计数（`disabledRejectedTotal`）、同值不重复计变更（`sameValueTotal`），其余落点并计 `selectionChangeTotal`。
- 方向键走 `moveFocus`：逐格移动，禁用项自动跳过并计 `skippedTotal`，越界首尾环绕并计 `wrapTotal`；Home / End 跳到首/末可用项。四个方向键等价（纵向列表里左右同样移动），与原生单选组行为一致。
- 两种键盘口径：`follow` 方向键移动即选中（原生 radio 与 APG 默认）；`manual` 方向键只挪焦点，焦点项带「待确认」标记，空格 / 回车才经单入口确认。切换口径本身不改选中值与焦点，只改变下一次方向键的语义。
- 禁用项用 `aria-disabled` 而非原生 `disabled`：保持可点击以便拒绝可达可数，但永不进入 Tab 序、方向键永不停留。点击禁用项不移动焦点。
- 清空选择回到 `null` 未选态，提交重新不可用，焦点位置保持不变——未选是合法状态，不是错误。

## 与近邻实验的区别

- `checkbox-group-lab` 是多选集合与父级三态派生；本实验是单值事实源，重点在焦点与选中何时合流。
- `switch-group-lab` 是多个独立开关；本实验选项互斥，选中一个必然取消另一个（由单值模型保证，不逐项清理）。
- `segmented-control-lab` 是分段切换的紧凑呈现；本实验是纵向选项卡 + 禁用跳过 + 双键盘口径对照。

## 可访问性与动效

- 容器 `role="radiogroup"`，选项 `role="radio"` + `aria-checked`，禁用项 `aria-disabled="true"`；漫游 tabindex 保证组内只有一个 Tab 落点。
- 选中变更、禁用拒绝、环绕/跳过、口径切换经 `aria-live` 播报。
- `prefers-reduced-motion` 时关闭描边与圆点过渡；功能不变。
- 窄屏双栏堆叠，选项卡整行可点。

## 精调优先点

- manual 口径下焦点与选中分离时，Tab 回组落焦点项还是选中项——两种口径都有产品采用，本实验选了前者并显式标示。
- 禁用项「可点击 + 拒绝计数」与直接不可达的取舍（与 number-input-lab 边界按钮同一纪律）。
- 是否加首字母 typeahead（中文选项需拼音映射，成本与收益待评审）。
- 未选态是否允许作为提交值（本实验口径：不可提交，确认被拒绝并说明）。
