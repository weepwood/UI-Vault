# 在线工具提示 · 显隐口径、延迟计时与双通道触发

链式内嵌第 130 轮手工精选实验，状态 `draft`，待人工评审。本轮继续补 `component` 类高频基础控件：仓库此前无工具提示（tooltip）curated 实验。工具提示的关键不在气泡样式，而在显隐状态机——悬停延迟、聚焦立即、Esc 关闭后的会话级不重显、气泡可悬停与关闭延迟的配合。

## 来源与授权

- 主来源参考 [Carbon Design System · Tooltip](https://carbondesignsystem.com/components/tooltip/usage/) 用法。实施前实际打开官方用法页核实以下条目：工具提示在用户悬停或聚焦于 UI 元素时提供额外信息，只应提供快速上下文、不堆砌界面；只能放简短的补充信息，**不得放完成任务所必需的信息**（必需信息用常驻的 helper text），**不得在气泡内放可交互元素**（需要交互改用 toggletip / disclosure 模式）；气泡的两个状态为 on（hover and focus）与 closed，指针停留在触发器或气泡容器上时提示保持、移开到其他元素时消失；用户可按 Tab 把焦点移到触发器上显示提示、按 Esc 关闭，焦点移开时容器消失。上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 关于 aria：WAI-ARIA APG **没有 tooltip 独立模式页**，只有 `role="tooltip"` 与 `aria-describedby` 的通用条目——本实验按通用条目落实（气泡 `role="tooltip"`、触发器 `aria-describedby` 指向气泡），并在页脚如实标注，不冒充规范原文。Carbon 用法页同样未规定具体的显示/关闭延迟数值；本实验的延迟区间（显示 0–1000ms、关闭 0–500ms）与默认值（300/150ms）是自定的实验口径，不是 Carbon 或 APG 的数字。
- 独立重实现：未复制 Carbon 组件源码，未引入依赖（原生事件 + 手写逻辑时钟）；页面页脚保留显著署名与原链接。仪表盘与说明文案（云岭观测站仪表盘）均为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 唯一可见、单入口：状态只存一个 `visibleId`，一切显隐只经 `setTip(id|null, source)` 落值——悬停计时到期、聚焦立即显示、Esc、关闭计时到期都只调它。`setTip` 统一做 id 校验（bad-id / unknown-id 拦截）、同值不重复计数，并维护 shows/hides 计数、顺带清掉与新可见提示冲突的计时槽。待显示（pending）与待关闭（closing）只是带剩余毫秒的计时槽，不是可见状态；`statusFor` 据此把每个触发器派生为未显示 / 待显示 / 已显示 / 待关闭 / 已关闭（Esc）五种读数。
- 双通道延迟对照：悬停通道经 `hoverEnter` 先登记 pending、由逻辑时钟推进，满 `showDelayMs`（0–1000ms，步进 50，默认 300）才经 setTip 显示——防指针路过触发器时的闪烁；未达延迟就 `hoverLeave`，pending 被取消并计 cancels。聚焦通道经 `focusIn` 直接 setTip 立即显示（延迟固定 0）：键盘用户是逐个 Tab 停靠的、没有「路过」问题，Carbon 口径也是 Tab 到达即显示；聚焦显示单独计 focusShows，与悬停显示在计数上分开。两通道的差异是本实验的核心对照，读数区并排呈现当前两个延迟值。
- Esc 与会话级不重显：`pressEscape` 在有 pending 时取消待显示（计 cancels 与 esc），在有可见提示时经 setTip 关闭并把该触发器记入 `dismissed`。dismissed 中的触发器在指针仍停在它上面（hoverEnter）或焦点仍在它上面（focusIn）时不再重显，只计 suppressed 并给出说明；dismissed 只在该触发器的 pointerleave / blur 时清除——即「本次停留内不重显、离开再回来恢复」。这是对 Carbon「Esc 可关闭」条目的会话级补强口径，属本实验自定，生产迁移时可按产品决定保留或去掉。
- 气泡可悬停与关闭延迟：离开触发器（且焦点不在其上、指针不在气泡上）不立即隐藏，而是经 `startClosing` 登记 closing、满 `hideDelayMs`（0–500ms，步进 25，默认 150）才隐藏；延迟为 0 时立即隐藏。`hoverable` 开（默认）时，指针在关闭计时内移入气泡（`tipEnter`）即取消关闭——对应 Carbon「指针停留在气泡容器上时提示保持」；关时移入气泡不取消、按已离开处理，气泡照常关闭——两种口径同盘对照。移出气泡（`tipLeave`）后若三处（触发器/气泡/焦点）都不在，重新走关闭延迟。延迟滑杆改值只影响之后登记的计时槽，不追改在途计时（与 switch-group-lab 待生效快照口径一致）。
- 逻辑时钟：`stepFrame(dt)` 单步钳制 100ms（防切后台回来一帧跳完整个延迟），先推进 pending 再推进 closing；closing 到期时只在 visibleId 仍是该触发器时才隐藏（期间可能已被别的通道切换）。触发器与气泡在页面初始化时只构建一次、显隐原位更新 hidden，避免计时推进时重建 DOM 打断指针与焦点。

## 键盘与减少动效口径

- 键盘：触发器是原生 button，Tab 到达即聚焦显示、blur 走关闭延迟；Esc 在 document 级监听，关闭/取消后播报原因；延迟滑杆是原生 range 输入，方向键可调。
- 减少动效：`prefers-reduced-motion` 时自动计时停转，改用「推进 250ms」按钮经 `advanceTime`（内部按 50ms 分片）手动步进同一步进函数——延迟、取消、Esc 与关闭口径完全不变，只关过渡；媒体查询变化时同步切换。

## 近邻区别

- `notification-center-lab`（第 20 轮）：对方是常驻通知列表——信息持久存在、可标记已读、可操作；本实验的提示是瞬时的、不可交互的补充说明，离开即消失、内容不承载任务必需信息，分界正是 Carbon 的 helper text / tooltip / toggletip 三分法。
- 普通资产 `animated-tooltip-people`（人物卡片悬停提示）：动效成品组件（非 curated），只有悬停一通道、无延迟参数、无 Esc 会话口径、无读数；本实验是显隐状态机的语义实验台。
- `rich-text-toolbar-lab`（第 13 轮）：工具栏按钮带可见文字标签、状态靠 aria-pressed，不依赖提示解释；本实验的触发器正是「图标/短标签 + 补充说明」这一类才需要 tooltip 的场景。
- popover / toggletip：可获得焦点、可放按钮链接的浮层是另一类组件；本实验的气泡内刻意不放任何可交互元素，role 也只用 tooltip 而非 dialog/menu。

## 复用边界

- 定位口径：本实验气泡固定在触发器上方居中（CSS 绝对定位），没有做 Carbon 提到的边缘检测与方向自动翻转（top/right/bottom/left）；生产迁移时触发器靠近视口边缘需补碰撞翻转，不要把气泡溢出屏幕当成已处理。
- 延迟数值是产品决定：300/150ms 只是本实验默认；生产应结合触发器密度定值，且同一产品内保持一致，不要逐个触发器各设一套。
- dismissed 会话口径：本实验把 Esc 后的不重显绑定到「指针离开或焦点移开」；生产若有触摸长按等第三通道，需要为每个通道定义各自的清除时机，不能只清指针一路。
- 提示内容若变长或需要多段排版，说明它已超出 tooltip 的适用范围，应改用常驻 helper text 或 toggletip，而不是把气泡做大。

## 2026-12-07 浮层精调

- 仪表盘优先，实验参数折叠；系统暗色主题。
- 气泡根据触发器与视口计算固定定位、边界钳制、上下翻转和箭头偏移。
- 减少动画仅关闭视觉过渡，不冻结悬停延迟；手动计时保留为显式实验开关。
- Esc 清除待显示计时；焦点/悬停同时存在时，离开其中一路不会提前解除本轮 Esc 抑制。
