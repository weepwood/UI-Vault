# 在线分段选择 · 单选分段、指示器几何与激活口径

链式内嵌第 123 轮手工精选实验，状态 `draft`，待人工评审。本轮继续补 `component` 类高频控件：仓库此前无分段选择器（segmented control / content switcher）curated 实验。分段选择的关键不在按钮排布，而在语义选型（radiogroup 的「值选择」与 tablist 的「面板切换」是两套 aria 与键盘口径）、选中指示器的几何派生、键盘激活口径（选中跟随焦点 vs 手动激活）的对照，以及禁用段的跳过与拦截口径。

## 来源与授权

- 用法方向参考 [Carbon Design System · Content Switcher](https://carbondesignsystem.com/components/content-switcher/usage/)。实施前实际打开官方用法页核实以下条目：content switcher 用于在相似/相关内容的不同视图之间切换、同一时刻只显示一个内容区；同一时刻只能选中一项且应当恒有一项被选中；各段应等宽（按最长标签定宽）；二元动作（如 yes/no）应改用 toggle；切换不同内容区（子页面）应改用 tabs；键盘上 Tab 进入后用 ←/→ 导航，且官方明确给出两种选择——焦点落到目标段时自动改变选中，或手动改变焦点状态（本实验的「激活口径对照」正源于此条）。
- 语义选型：本实验采用 **radiogroup / radio**（容器 role=radiogroup、每段 role=radio + aria-checked、roving tabindex），键盘口径按 [W3C APG · Radio Group Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) 实现（方向键移焦、Space 选中聚焦项、Tab 只进出组一次）。不采用 tablist 的理由：本控件切换的是同一份观测数据的呈现粒度——被选中的是一个「值」，内容区是单一读数区而非各自独立、可单独寻址的 tabpanel；Carbon 用法页也把「不同内容区（子页面）」划给 tabs、把「同一内容的不同视图」留给 content switcher，与单选组的「一组互斥值」语义更贴合。需要说明的分歧：Carbon React 版 ContentSwitcher 实际以 tablist/tab 角色实现，本实验不跟随其 aria 实现、只取其用法口径，并在本节明确记录——评审若认为应与 Carbon 实现对齐，可整体切换到 tablist 口径，状态机（单入口、双值、几何派生）不受影响，只需改角色与激活属性。
- 独立重实现：未复制 Carbon 组件代码或 APG 示例源码，未引入依赖（原生事件 + 手写状态机）；页面页脚保留显著署名与原链接。上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`；APG 为 W3C Software and Document License（`ref-w3c-apg` 仅作键盘口径参照）。观测读数与段文案均为自写虚构。

## 状态模型

- 双值分离：`state.selected` 是唯一已提交值，`state.focused` 是当前焦点段。手动激活口径下两者可长期不一致（diverged），读数区同时呈现「已提交（选中段）」与「焦点段（未提交）」，内容区只认 selected；指示器（实心滑块）只跟 selected，焦点另以虚线框呈现，两套几何同源派生、互不干扰。自动口径下 moveFocus 内部即经 setSelected 同步提交，双值恒一致。
- 单入口：一切改已提交值都汇入 `setSelected(index, source)`——点选、自动口径的焦点同步、手动口径的 Space/Enter 激活（`activateFocused`）、切回自动口径时的同步（`setActivation`）、移除选中段后的回退（`toggleSegment`）都只调它。setSelected 统一做下标合法性、在场校验、禁用拦截（计 `counts.blocked` 并把禁用原因写进 lastNote）、同值拦截，并累计提交计数（来源 init/fallback 等口径见代码）。
- 指示器几何：段宽固定写在 `SEGMENTS` 数据里（日 88 / 周 96 / 月 88 / 季度 80 / 年 88 / 自定义 96，渲染按同一数据定宽），`geometryFor` 按在场顺序累加 `left = PAD + Σ(前段宽 + GAP)`（PAD=4、GAP=4），`indicatorFor` 取选中段几何、`focusGeometry` 取聚焦段几何。渲染层不另行计算位置——指示器错位只能是数据或派生函数的问题，不会是 DOM 测量误差。用数据定宽而非实测 offsetWidth 是有意取舍：逻辑可脱离 DOM 做断言验证；代价与生产迁移口径见「复用边界」。
- 禁用段：「季度」段 `disabled: true`，用 aria-disabled 而非原生 disabled 属性——原生 disabled 会让元素完全不可聚焦也收不到点击事件，就无法实现「点选拦截并播报原因」。方向键经 `nextEnabled` 自动跳过禁用段；点选禁用段走 setSelected 的禁用分支，计数并播报「数据源维护中」。禁用段不进 roving tabindex（tabindex=-1 且键盘导航跳过）。
- `toggleSegment` 按原有顺序加入「自定义」。移除已选的「自定义」时，`setSelected` 提交第一个可用段并计数。手动模式下，若焦点刚移到「自定义」且尚未提交，移除后保留原选择，组内 Tab 入口也回到该选择。每次增减后重新计算段的位置与宽度。

## 键盘与减少动效口径

- 键盘：roving tabindex 由 focused 派生（tabindex=0 只在聚焦段），Tab 只进出组一次；←/→/↑/↓ 经 `stepFocus` 移焦（跳过禁用段），Home/End 经 `goBoundary` 到首/尾个可用段；Space/Enter 经 `activateFocused` 提交聚焦段（自动口径下聚焦段已然选中、无动作）。两处对 APG 单选组原文的偏离并注明：① 方向键在首尾**钳制不循环**（APG 原文循环回绕）——分段两端是明确的粒度端点（日 ↔ 年），循环会把「想到年视图」误绕回日视图，与 rating-lab 的钳制选择一致；② ↑/↓ 与 ←/→ 等价（APG 单选组同样允许两组方向键，本条不算偏离，仅注明）。
- 点选口径：指针点选永远直接提交（两种激活口径一致）——指针没有键盘那种「先落位再确认」的两段式操作，强制点选也要 Space 确认只会制造困惑；这与 APG Tabs 手动激活口径下「点击即激活」的通行实现一致。
- 激活口径切换：manual → auto 时立即以当前聚焦段同步提交（`setActivation` 内调 setSelected），避免切回自动后双值仍不一致、用户以为已切换却没生效；auto → manual 时不动作，双值从下一次方向键移动开始分离。
- 减少动效：`prefers-reduced-motion` 或页内开关开启时，指示器与焦点框的滑动过渡关停、直接落位；状态机口径完全一致（本实验无自动推进时钟）。

## 近邻区别

- 普通资产 `magnetic-view-switcher`（磁吸切换）：对方是视图切换按钮 + 独立磁吸装饰层的成品组件，卖点是指针跟随的装饰层与稳定命中区，非 curated、无语义选型与激活口径对照、无禁用段与几何读数；本实验是分段选择的状态机实验台（单入口、双值分离、指示器几何派生、两种激活口径可切换对照），与其关系同 magnetic-button 之于 magnetic-hover-lab 的先例。
- `rating-lab`：同为 radiogroup 口径，但对方的值是评分档位（10 个半星段、悬停预览双值），无滑动指示器、无激活口径对照（APG 单选组默认跟随焦点）；本实验的双值来自「焦点 vs 提交」的激活口径分离，场景与状态机不同。
- `carousel-lab`：对方的指示器是轮播页码（指示位置、当前张 aria-disabled），不是值选择控件，无 roving 单选组语义；本实验的段本身就是可提交的值。
- `split-pane-lab`：对方是 role=separator 的比例分隔（aria-valuenow 是连续比例），与离散单选分段无关。

## 复用边界

- 几何用数据定宽：生产实现中段宽由内容（标签文本、图标、字体加载）决定，应改为渲染后实测每段 offsetLeft/offsetWidth 回填几何、窗口缩放时重测；本实验为可断言性固定数据宽度，Carbon「各段等宽、按最长标签定宽」的规范在生产口径下应由 CSS 等宽布局保证，再实测回填。
- 窄屏降级未做：段多或标签长时本实验轨道横向滚动（overflow-x:auto）兜底；生产实现常见降级是改纵向分段、图标段或下拉菜单，属布局策略而非状态机问题，状态机（单入口/双值/几何）可原样迁移，几何派生需按纵向重写。
- 内容区是单一读数区：若产品里每个段对应可独立寻址、需保留各自滚动/表单状态的面板，应改用 tablist 口径与 tabpanel 挂载策略（见「来源与授权」的选型说明），不要把本实验的单区口径硬套到多面板场景。
- 禁用段的拦截播报依赖 aria-disabled + 点击事件：若改用原生 disabled，读屏用户将完全感知不到该段存在；保留 aria-disabled 时需同时确保键盘导航跳过（本实验已做），两条口径要在生产实现里成对出现。

## 2027-01-02 精调（11O P1）

- 分段按钮、选中指示器和手动焦点轮廓保持为稳定节点，渲染只更新属性与几何。边界方向键因此继续留在当前段，普通动效也能在同一指示器节点上触发位置过渡。
- 移除「自定义」后，只横向滚动分段轨道，让实际选中段完整可见。操作焦点保留在「自定义」开关，反馈同时说明移除了哪一段、当前选中哪一段。
- 视口宽度达到 900px 时，参数卡在双栏布局内吸顶。单栏布局按文档顺序滚动，反馈与下方说明互不遮挡。
