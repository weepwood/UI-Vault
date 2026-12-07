# 在线对比分隔 · 双栏拖拽、比例钳制与键盘步进

链式内嵌第 114 轮手工精选实验，状态 `draft`，待人工评审。本轮补 `layout` 类（此前 21 条，为目录次薄弱类别）：已有 layout 实验里 masonry-lab 是列高分配、anchor-nav-lab 是文档 scrollspy、frozen-panes-lab 是表格冻结，尚无「双栏比例分隔」这一编辑器 / 对比页高频布局状态机。本实验是链式内嵌第四篇 layout 类 curated 实验。

## 来源与授权

- 分隔条交互方向参考 [W3C APG · Window Splitter Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/)：可变分隔条（variable splitter）可在允许范围内任意定位，其值表示主栏（primary pane）的大小；分隔条的可访问名与主栏名一致。实施前实际打开官方模式页核实以下口径：键盘 ←/→ 移动垂直分隔条、Enter 在主栏未折叠时折叠它、已折叠时恢复到先前位置、Home（可选）到主栏最小尺寸、End（可选）到主栏最大尺寸；ARIA 侧要求可聚焦分隔条 role=separator、aria-valuenow 表示当前位置、aria-valuemin / aria-valuemax 典型取 0 / 100、aria-controls 指向主栏、主栏有可见标签时由 aria-labelledby 引用（本页主栏标题在栏内，分隔条用 aria-label 取主栏名「修订前文案栏」）。
- 需要说明：APG 模式页注明该模式的功能示例仍在开发中（示例完成前不做最终评审），因此本实验按模式页的键盘与 ARIA 规范条目实现，没有可移植的官方示例代码。独立重实现，未复制或移植 W3C APG 示例源码，未引入依赖；页面页脚保留显著署名与原链接。
- 上游 W3C / w3c/aria-practices，许可证为 W3C Software and Document License；复用已注册参考项目 `ref-w3c-apg`。双栏文案（雾岛台灯修订前 / 后说明）为自写虚构。

## 状态模型

- 唯一状态 `state`：左栏占比 `pct`（一位小数）、吸附开关 `snap`、舞台实测宽 `width`、折叠前比例 `prevPct`、变更计数 `adjustments`。
- 单入口 `setPct(pct, opts)`：所有改比例的路径（指针拖拽、键盘步进、按钮、Home/End、双击复位、Enter 折叠）都汇入这一入口——可选先吸附（仅拖拽）、再 `clampPct` 钳制、无变化返回 false。读数（占比、双侧像素、有效范围、aria-valuenow/valuetext）全部由 `summary` / `paneWidths` / `valueText` 从同一状态同源派生，渲染用 CSS grid 的 fr 比例直接吃 `state.pct`，不存在第二套数字。
- 双重钳制 `clampPct`：名义比例范围 MIN_PCT=15% / MAX_PCT=85%，同时受双侧最小像素宽联动约束——`minPctFor = max(15%, 180px / 可用宽)`、`maxPctFor = min(85%, 100% − 240px / 可用宽)`，可用宽 = 舞台宽 − 分隔条 10px。标称宽 960px 时像素下限接管，有效范围收窄为 18.9%–74.7%（此时左栏恰为 180px、右栏恰为 240px）；容器变宽到 2000px 时像素约束退场、比例上下限原样生效。分隔条的 aria-valuemin / valuemax 写的不是名义 0/100，而是当前有效范围的取整值（ceil / floor），读屏播报的边界与实际可达边界一致；APG 的 0/100 是「典型」取值，本页以真实可达范围为准并在此注明差异。
- 吸附 `snapPct`：刻度 25/50/75%、容差 ±1.5%，取最近刻度。**吸附只作用于指针拖拽**（`setPct(..., {snap:true})` 仅由 pointermove 调用）：键盘步进若也吸附，从 24.6% 按 +1% 会被吸到 25%，下一次 +1% 又被吸回 25%，在刻度附近卡死；因此键盘、按钮、Home/End、复位全部走 `{snap:false}`。这是本实验最重要的一条口径，控制面板与页内说明都写明。
- 折叠 `toggleCollapse`（APG Enter 口径）：当前比例大于最小值时，先把现值存入 `prevPct` 再落到有效最小值；已在最小值时恢复到 `prevPct`（无记录则回 50%）。折叠不是隐藏左栏——左栏仍保留最小 180px 可读宽，与 APG「Home 可能完全折叠主栏」的差异是本页的演示取舍：对比场景里主栏完全消失会让对照失去锚点。
- 宽度回填 `setWidth`：舞台实测宽经 resize（防抖）回填状态，宽度变窄导致当前比例越界时立即重钳制；实测宽小于 MIN_WIDTH=440 时拒绝回填（此时双侧最小像素宽之和已接近可用宽，比例区间过窄无意义），读数保留上一有效宽度并在 DESIGN 注明。

## 驱动与减少动效口径

- 指针拖拽：pointerdown 在分隔条上 setPointerCapture，pointermove 按舞台 rect 换算占比后走吸附路径，pointerup 结算并播报最终值；拖拽中舞台加 `dragging` 类关停过渡。非拖拽的步进（按钮/键盘）在 `prefers-reduced-motion: no-preference` 时有 0.18s 的 grid-template-columns 过渡，`reduce` 时全局关停过渡、直接落位。分隔条全程可聚焦，键盘操作与指针共用同一状态机。
- aria-live 只在离散操作（步进、边界、复位、折叠、拖拽结束）时播报，拖拽过程中不逐帧播报（只更新 aria-valuetext），避免读屏被连续百分比淹没。

## 近邻区别

- `kanban-drag-lab`：卡片在列之间拖拽排序（被拖对象是内容卡片、目标是落点列）；本实验被拖的是分隔条本身，改的是双栏比例，内容不动。
- `desktop-shell-lab` 附带分栏：分栏是工作台内部的面板尺寸功能，未独立成实验、无比例钳制与读数口径；本实验把分隔条状态机单独摊开：双重钳制、吸附、折叠恢复、有效范围读数都可精调。
- `diff-viewer-lab`：双栏内容是行级差异计算与同步滚动；本实验双栏只是虚构文案占位，研究对象是栏宽比例而非内容差异。
- `frozen-panes-lab`：同为 layout 类，但对方是滚动容器内的粘性冻结，本实验无滚动、只有比例分配。

## 复用边界

- 舞台宽度靠实测回填：嵌到更窄的容器（如主站预览栏）时有效范围会进一步收窄，这是联动钳制的预期行为；若产品要求比例范围恒定，应改成只保留比例钳制、把最小像素宽降级为内容自身的 min-width 并接受溢出，本页未做该变体。
- 吸附刻度与容差是演示取值：真实编辑器常只吸附 50% 中线，或吸附到对侧内容的特征宽度；本页三刻度等距吸附便于对照手感，不代表通用最优。
- 本页只做水平双栏：垂直分隔（上下栏）需把键盘换成 ↑/↓、aria-orientation 改 horizontal，状态机可原样复用，未在本页实现。
- 折叠保留最小宽而非完全隐藏，与 APG 示例语义的差异已在状态模型注明；若复用到导航栏场景，应按 APG 原义实现完全折叠 + 焦点迁移。
