# 在线菜单按钮 · 展开收起、键盘导航与中文前缀定位

链式内嵌第 139 轮手工精选实验，状态 `draft`，待人工评审。本轮轮换回 `component` 类：APG 经典模式里对话框、树、工具栏、标签页、手风琴等都已覆盖，菜单按钮（menu button）尚无 curated——关键不在下拉样式，而在弹出菜单状态机：开合的焦点口径、关闭原因的分开处理、菜单内循环导航与禁用跳过、中文前缀定位（typeahead）的缓冲超时与同字循环。仓库已有的 `context-menu`、`dropdown-menu`、`floating-action-menu` 都是普通资产（成品组件、非 curated），不覆盖这套可断言的状态机。

## 来源与授权

- 规范方向参考 [W3C APG · Menu Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) 与 [Menu and Menubar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)。实施前实际打开两个官方模式页核实以下条目：菜单按钮是打开 menu 的 button，常带向下箭头提示；按钮上 Enter、Space 打开菜单并把焦点放到第一项，↓（可选）打开落第一项、↑（可选）打开落最后一项；开菜单的元素 role=button 并带 aria-haspopup="menu"（或 true），菜单显示时 aria-expanded="true"、隐藏时 "false"，可经 aria-controls 指向菜单；菜单 role=menu，菜单打开时焦点落在第一项；菜单内 Enter 激活并关闭菜单，Space（可选）对普通菜单项同样激活并关闭；↑/↓ 移到上一/下一项（可首尾环绕），Home/End 到第一/最后一项；可打印字符（可选）把焦点移到标签以该字符开头的下一项；Esc 关闭包含焦点的菜单并把焦点归还打开它的元素；Tab/Shift+Tab 把焦点移出并关闭所有菜单、不在项间移动；禁用项以 aria-disabled="true" 呈现，分隔用 role=separator 且不可聚焦；菜单以 aria-labelledby 指向控制它的按钮（或 aria-label）；焦点管理两条路线——菜单容器 aria-activedescendant，或每项 tabindex=-1 由脚本移焦。
- 独立重实现：未复制或移植 APG 示例源码，未引入依赖（原生事件 + 手写状态机）；页面页脚保留显著署名与原链接。上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。菜单项与记录（云岭观测站观测记录操作菜单）均为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 开合单入口：一切开合只经 `setOpen(open, opts)`——按钮点击切换（`toggleOpen` 只是取反包装）、按钮上 Enter/Space（原生 click 汇入同一路径）、↓/↑ 打开、Esc/Tab/点外/激活后的收起都只调它，统一做布尔校验（bad-value）、同态拦截（已开再开、已关再关不重复计数）与开/关计数。打开按 `opts.focus` 落首项或末项可用项；收起把焦点值与定位缓冲一并清空。
- 关闭原因分开：收起时记录 `lastCloseReason`（toggle/escape/tab/outside/activate），读数区单独呈现。焦点口径随原因分开——Esc 与激活收起把焦点归还按钮，Tab 收起不抢焦点（让浏览器自然把焦点移到下一处）、点外收起不强制移焦；这是 APG 口径的直接结果：Esc 条目明文要求归还焦点，Tab 条目只说移出并关闭。
- 激活只记意图：菜单项激活只经 `activateItem(id)`——依次校验 id 类型/存在、菜单是否打开、是否禁用，成功只把意图（序号、项 id、标签）记入 `intents`（保留最近 6 条）并经 `setOpen` 以 activate 原因收起，不真执行查看/导出/删除等任何命令。记录下方直接展示操作意图，并注明未执行。可见反馈和礼貌播报区同步更新，连续操作时保留最新结果。
- 导航跳过禁用：↑/↓ 经 `nextEnabledId` 在完整项环上步进、首尾循环并跳过禁用项，Home/End 到第一个/最后一个可用项，移焦只经 `moveFocus`（禁用目标拦截计数、菜单关闭时返回 closed）。菜单项只构建一次、原位更新（hidden 与 aria-expanded），避免重建 DOM 打断 Tab 收起时的自然焦点流。
- 中文前缀定位：`typeahead(ch, elapsedMs)`——距上次输入达到超时（默认 1000ms，500/1000/2000 三档经 `setTypeaheadMs` 校验取整钳制到 300–2000）先清空缓冲；缓冲为同一字符重复时按单字从当前焦点之后环绕找下一同首项（同字循环，如连按「导」在导出数据/导出报告间轮换），否则按整段缓冲作前缀从当前焦点（含）起环绕查找；命中经同一落焦路径计数，未命中计数并保留焦点与缓冲供继续输入。每次输入都重设计时器，到期同步清空缓冲与读数。DOM 层另用 performance.now() 计算间隔，计时器延迟时也按实际间隔匹配。关闭、换档和重置会撤销未到期的计时。
- 焦点管理路线：取 APG 的 element.focus() 路线（不用 aria-activedescendant）——菜单项 tabindex 恒为 -1，打开与导航都用程序化聚焦，与 tabs-lab / breadcrumb-lab 的先例一致；菜单以 aria-labelledby 反指按钮，按钮 aria-controls 指向菜单，成对关系完整。

## 与 APG 的自觉差异

- 禁用项的焦点口径：Menu 模式页注记 1 说「禁用菜单项可聚焦但不可激活」，本实验取产品通行口径——方向键与中文前缀定位直接跳过禁用项（用户无需在不可用项上停留），点选禁用项经 `activateItem` 拦截、计数并说明原因（同步服务尚未接入），菜单保持打开。两条口径的差别在页内口径说明与本节都写明，生产迁移时按目标平台习惯二选一，不要混用。
- 多字符缓冲：模式页原文只说「移到标签以该可打印字符开头的下一项」（单字口径），本实验的整段前缀缓冲与超时是 APG 示例实现的通行扩展，超时做成可调实验变量，不冒充模式页原文条目。
- Home/End：模式页注记把 Home/End 写在「不支持方向键环绕时」的语境里，本实验环绕与 Home/End 并存（与 APG 示例实现一致），到首尾可用项而非含禁用项的字面首尾。

## 键盘与减少动效口径

- 键盘：按钮上 Enter/Space/点击打开落首项，↓ 打开落首项、↑ 打开落末项；菜单内 ↑/↓ 循环跳过禁用、Home/End 到首尾可用项、按中文名称前缀定位、Enter/Space 激活、Esc 收起归还焦点、Tab 收起离开。菜单打开时点菜单外区域收起（pointerdown 监听，落在按钮上不算点外）。
- 减少动效：前缀计时不控制动效，菜单开合为直接显隐；`prefers-reduced-motion` 时关停全部过渡即可，状态机口径与动效无关。

## 近邻区别

- `rich-text-toolbar-lab`（第 13 轮）：对方是工具栏内的按钮组，焦点在工具栏内以 roving tabindex 漫游、没有弹出层；本实验是按钮弹出的瞬时菜单，打开即移焦入菜单、关闭即退出，语义是 menu/menuitem。
- `breadcrumb-lab`（第 128 轮）：对方的省略段菜单是路径层级点选——选中一级记导航意图并改变路径呈现，菜单从属于面包屑；本实验是命令菜单，激活记意图后收起、按钮与上下文（观测记录）不发生任何变化。
- `mention-completion-lab`（第 14 轮）：对方是输入框的补全 listbox，选中把提及写回编辑器文本；本实验不写回任何输入，意图只进记录列表。
- 普通资产 `dropdown-menu` / `context-menu` / `floating-action-menu`：分别是滑动高亮带子菜单的下拉、光标原点右键菜单、悬浮动作菜单成品组件（非 curated、无单入口状态机与读数），按先例实施本实验并在此写清区别。

## 复用边界

- 子菜单未做：本实验是单层命令菜单；带子菜单时 ↑/↓ 之外要加 ←/→ 的展开/收起与父项 aria-haspopup/aria-expanded，是另一套状态机，应单独成实验。
- 危险项口径：删除项只记意图、不做二次确认建模；生产中危险命令的确认对话框应走 modal-dialog-lab 的焦点陷阱口径，不要在菜单里顺手加确认态。
- 定位字符集：输入中文名称开头的字，按实际字符匹配，不做拼音转换，输入法组合态的按键不进 typeahead（key 长度与组合态由 DOM 层过滤）；生产多语言场景要按 locale 定义匹配与排序口径。
- 浮层边界：固定两组八项，触发器与各项至少 44px 高。优先向下展开，放不下时选择空间更多的一侧。短视口只滚动菜单，打开、导航和调整窗口时保持当前项可见。
