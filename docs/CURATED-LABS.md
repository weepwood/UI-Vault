# 手工精选交互实验：逐个精调

UI-Vault 的**手工精选**与外部项目索引是两种不同资产：

- **外部索引**：仅提供项目入口和源码研究链接。
- **手工精选 Demo**：已经在本仓库存在实际可运行、可手工修改的 HTML/CSS/JavaScript。不会由 GitHub 自动扫描其他仓库或定期覆盖。
- **精调状态**：`draft`（待精调）→ `refining`（精调中）→ `stable`（已定稿），由人工评审明确修改，不能单靠 CI 自动变更状态。

## 练习类案例

舞蹈、瑜伽、钢琴、吉他、书法与绘画的首屏直接展示各自的练习任务。桌面端可在右侧切换素材，窄屏从顶部展开列表，选中后回到练习。预约、价格试算与模拟订单放在下方可展开的区域，收起时保留已选内容。每页的独立交互与使用边界见对应的 `DESIGN.md`。

## 为什么使用独立单文件

新一轮的 3 个实验都把主题 Token、布局、交互脚本放在自己的 `index.html` 中。这样在 GitHub UI 或编辑器里打开一个文件，即可从顶部 `/* TUNING */` 注释开始逐项修改；不需要启动源项目的 Tauri、Vue 或其他框架，也不用改动 UI Vault 主站 CSS。实验通过沙箱 iframe 预览，页面所有状态均为纯本地模拟。

所有实验是根据已经核实的本人公开仓库设计方法**独立重实现**的较小样例，不声称原项目完全迁入，不应当将它们理解为上游完整实现。

## 1. [任务工作台](../demos/curated/gr8r-task-workbench/index.html)

- 来源：[gr8r-studio-ui 的示例交互](https://github.com/weepwood/gr8r-studio-ui/blob/main/demo/demo.js)、[配色 Token](https://github.com/weepwood/gr8r-studio-ui/blob/main/src/tokens.css)
- 文件：`demos/curated/gr8r-task-workbench/index.html`
- 当前能力：新增任务、勾选完成、仅未完成筛选、标题搜索、列表/看板切换、浅/深主题、四种强调色、紧凑/标准密度、圆角调节。
- 优先精调：语义色与对比、看板在狭窄屏幕的阅读顺序、项目真实密度、键盘完成任务后的焦点状态。
- 独立源码、无后端。修改 `--accent`、`--row`、`--radius` 等变量便于快速审查视觉差异。

## 2. [多栏桌面壳](../demos/curated/desktop-shell-lab/index.html)

- 来源：[Tauri-Desktop-Kit 的 DesktopShell.vue](https://github.com/weepwood/Tauri-Desktop-Kit/blob/main/packages/shell/src/DesktopShell.vue)，交互思路参考 [s2u 的命令面板](https://github.com/weepwood/s2u/blob/master/src/components/CommandPalette.vue)
- 文件：`demos/curated/desktop-shell-lab/index.html`
- 当前能力：切换总览/文件/任务/设置页面；可拖动或键盘调整两侧面板；隐藏/显示侧栏和检查器；命令面板支持 Ctrl/⌘+K、↑↓/Enter；深浅主题、密度和圆角变化。
- 优先精调：侧栏/检查器宽度、窗口窄时的浮层行为、命令菜单和快捷键冲突、密度变化后的信息层级。
- 修改入口：`--sidebar-width`、`--inspector-width`、`--bar-height`、`--radius`。列表、指标均为明确标注的演示数据。

## 3. [消息动效实验](../demos/curated/message-motion-lab/index.html)

- 来源：[Motion-Lab 的动效研究](https://github.com/weepwood/Motion-Lab/blob/main/src/motion.ts)
- 文件：`demos/curated/message-motion-lab/index.html`
- 当前能力：消息发送飞入、会话切换、右滑回复、明确的回复按钮、表情反馈、三种曲线、100–650ms 可调时长、手动或系统减少动效。
- 优先精调：FLIP 起终点精度、复杂布局下的动画可中断、拖拽回复阈值、动画期间的可访问性反馈。
- 修改入口：`--duration`、`--ease`、`--radius` 以及滑动阈值 48px。全部使用本地模拟会话，无网络请求。

## 4. [Rare UI 启发交互精选](../demos/curated/rare-interactions/index.html)

- 来源：[Rare UI](https://github.com/swamimalode07/rare-ui) 的 Gooey Nav、Model Picker、Animated Counter、Notification Bell、Task List、Prompt Box、Delete Button 与 Toast 交互方向。
- 文件：`demos/curated/rare-interactions/index.html`，完整的 HTML、CSS 与 JavaScript 均在单文件内，使用本地 SVG 图标，无外部运行依赖。
- 已实现：八组可操作 Demo、模式选择与键盘导航、筛选、主题切换、数字变化、模拟通知、进度任务、输入与停止、危险确认和 Toast。
- 优先精调：导航指示器动态布局、下拉菜单空间、在 390px 以下的卡片排列、减少动效和多次快速交互。
- 授权边界：参考的是交互设计方向，**没有复制、移植或重新分发 Rare UI 组件源码**；页面内保留原项目显著署名。Rare UI 限制组件本身的再分发，参见其 [LICENSE](https://github.com/swamimalode07/rare-ui/blob/main/LICENSE)。
- [32 个组件的学习索引](../demos/curated/rare-interactions/DESIGN.md#rare-ui-组件学习索引)按五组整理了上游链接和交互检查问题。公开预览只运行本站的八组示例，无需启动本地服务。

## 5. [命令面板](../demos/curated/command-palette/index.html)

- 来源：[codedvisuals · Command Palette](https://codedvisuals.com/visuals/search/command-palette) 的视觉结构与交互方式。
- 文件：`demos/curated/command-palette/index.html`，HTML、CSS 与 JavaScript 全在单文件内，图标为内联 Lucide 路径，无外部字体与网络请求。
- 已实现：输入即时过滤（空格分词，中文别名可命中）；前缀 / 词首 / 包含 / 子序列四级评分排序，命中字符逐字高亮；高亮块在行间滑动（160ms）而非逐行淡入；键盘与指针模式分离，避免滚动时误触发悬停；↑↓/PgUp·PgDn/Ctrl+N·P 走位、回车派发 `palette:select`、Esc 先清空再失焦；⌘/Ctrl+K 聚焦、⌘/Ctrl+⇧+字母 直接执行；sessionStorage 记录最近使用；选中回执、空结果占位、深浅主题与减少动效。
- 优先精调：四级评分的排序手感、滑动高亮块与列表滚动的配合、列表 229px 定高在空结果时的留白、336px 面板与三级圆角的比例、深色下键帽与命中高亮的对比度。
- 授权边界：仅复现视觉结构与交互方式，**没有复制或移植原站源码**；原站为构建后的 React 打包产物，未引用其代码或素材。
- 目前仅完成元数据、语法与本地 Chromium 实际渲染检查，不将这些结果称为长期视觉验收。

## 6. [Studio Workspace · 多面板项目工作台](../demos/curated/studio-project-workbench/index.html)

- 来源：[Tauri Desktop Kit · DesktopShell.vue](https://github.com/weepwood/Tauri-Desktop-Kit/blob/main/packages/shell/src/DesktopShell.vue) 与 [TitleBar.vue](https://github.com/weepwood/Tauri-Desktop-Kit/blob/main/packages/shell/src/TitleBar.vue)。
- 文件：demos/curated/studio-project-workbench/index.html，单文件自包含，支持复制给 AI 参考。
- 当前能力：活动轨道、项目侧栏、主内容、上下文检查器、底部输出面板；概览/任务/文件/动态视图；项目切换、任务筛选与状态更新、文件检查器、新建任务、命令面板、主题/密度、面板拖动与键盘尺寸调节。
- 优先精调：工作区面板比例、底部面板信息密度、任务/文件检查器上下文一致性、960px/760px 响应式重构和命令面板焦点恢复。
- 设计依据：[Apple HIG Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views)、[Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)、[Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) 与 [Fluent 2 Layout](https://fluent2.microsoft.design/layout)。
- 边界：项目、任务、文件和终端内容均为本地模拟；没有 Tauri IPC、真实文件系统、终端执行、远程 API 或持久化。只独立重实现布局与交互原则，没有复制上游 Vue 组件源码。

## 7. [惯性抛掷 · 弹性边界与动量](../demos/curated/inertia-throw-lab/index.html)

- 来源：[Motion 官方拖拽指南](https://motion.dev/docs/react-drag) 的 dragMomentum、dragElastic 与 dragConstraints 交互方向；上游 [motiondivision/motion](https://github.com/motiondivision/motion)（Matt Perry / Motion Division）为 MIT 许可证。
- 文件：`demos/curated/inertia-throw-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接。
- 当前能力：三张卡片可拖拽抛掷，松手保留释放速度、指数摩擦滑行、撞墙反弹、越界弹性拉伸与弹簧回位；摩擦/反弹/弹性滑杆、动量与减少动效开关、随机抛掷与全部回位、键盘方向键抛掷与 Home 回位、状态与速度读数。
- 优先精调：释放速度采样窗口与上限的甩动手感、摩擦与反弹的滑行距离、越界弹性与回位弹簧的过冲、窄屏竞技场与卡片比例。
- 授权边界：仅参考交互方向，**没有复制或移植 Motion 源码**，未引入其依赖；物理积分与渲染代码为独立实现。
- 链式内嵌第 1 轮（2026-12-07，主题：动效实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 8. [弹簧光标跟随 · 滞后圆环与悬停吸附](../demos/curated/spring-cursor-lab/index.html)

- 来源：[Motion 官方 useSpring 指南](https://motion.dev/docs/react-use-spring)（含 “Follow pointer with spring” 示例）的弹簧追赶交互方向；上游 [motiondivision/motion](https://github.com/motiondivision/motion)（Matt Perry / Motion Division）为 MIT 许可证，复用已注册参考项目。
- 文件：`demos/curated/spring-cursor-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接。
- 当前能力：圆环以弹簧积分滞后追赶指针，悬停/聚焦目标时放大并吸附、按压收缩；刚度/阻尼/直径滑杆、吸附与隐藏系统光标开关、自动巡游、键盘虚拟指针、滞后与速度读数。与磁吸按钮的区别是移动圆环本身、目标不动。
- 优先精调：刚度/阻尼下的滞后与过冲、放大倍数与吸附强度的贴合感、按压收缩回弹、标签可读性。
- 授权边界：仅参考交互方向，**没有复制或移植 Motion 源码**，未引入其依赖；弹簧积分与渲染代码为独立实现。触摸设备无悬停时圆环仅在按住舞台时出现。
- 链式内嵌第 2 轮（2026-12-07，主题：弹簧光标跟随）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 9. [粘性视觉 · 滚动叙事布局](../demos/curated/sticky-scrollytelling-lab/index.html)

- 来源：[Scrollama](https://github.com/russellsamora/scrollama)（Russell Samora，MIT 许可证）以 IntersectionObserver 判定叙事步骤、CSS `position: sticky` 固定图形的 scrollytelling 交互方向；仓库原在 `russellgoldenberg/scrollama`，实施前已核实现规范地址与许可证。
- 文件：`demos/curated/sticky-scrollytelling-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接。
- 当前能力：左侧粘性视觉面板随右侧五段步骤滚动切换五层场景（全景、峰值、对比、趋势、行动），判定带 `rootMargin` 收窄到视口中部；步骤进度条与百分比、圆点导航、上一步 / 下一步、键盘方向键与 PageUp / PageDown、粘性偏移与步高滑杆、移动端顶部粘性、减少动效直接切换。
- 优先精调：粘性偏移与面板高度比例、步高 82vh 的阅读节奏、判定带切换点、移动端顶部粘性遮挡上限、场景淡入位移。
- 授权边界：仅参考交互方向，**没有复制或移植 Scrollama 源码**，未引入其依赖；判定与渲染代码为独立实现，页面数据为虚构演示数据。与应用壳布局的区别是编辑型内容叙事，而非工作台分栏。
- 链式内嵌第 3 轮（2026-12-07，主题：布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 10. [FLIP 网格重排 · 筛选与打乱时平滑换位](../demos/curated/flip-grid-lab/index.html)

- 来源：[Motion 官方布局动画指南](https://motion.dev/docs/react-layout-animations) 的布局动画交互方向；上游 [motiondivision/motion](https://github.com/motiondivision/motion)（Matt Perry / Motion Division）为 MIT 许可证，复用已注册参考项目。
- 文件：`demos/curated/flip-grid-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接。
- 当前能力：十二张卡片在分类筛选、打乱、按名称/热度排序时用 FLIP（First-Last-Invert-Play）从旧位滑到新位，离场淡出、入场淡入；时长/交错/缓动可调，键盘方向键移动焦点，减少动效直接落位。与共享元素展开、共享背景滑块、拖拽排序的区别是整组卡片的位置连续性。
- 优先精调：时长与交错的跟随感、缓动落点、离场/入场节奏、不同列数下的交叉遮挡、快速连点时的位置跳变。
- 授权边界：仅参考交互方向，**没有复制或移植 Motion 源码**，未引入其依赖；FLIP 量测与渲染代码为独立实现。
- 链式内嵌第 4 轮（2026-12-07，主题：动效/布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 11. [图表框选刷选 · 拖选区间与联动统计](../demos/curated/chart-brush-lab/index.html)

- 来源：[D3 brush 官方文档](https://d3js.org/d3-brush) 的刷选交互方向；上游 [d3/d3-brush](https://github.com/d3/d3-brush)（Mike Bostock / D3）为 ISC 许可证，新注册参考项目 `ref-d3-d3-brush`。
- 文件：`demos/curated/chart-brush-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，数据为虚构演示数据。
- 当前能力：72 小时曲线上拖拽新建选区，选区可整体移动、左右手柄缩放、双击清除，吸附粒度 1/3/6/12 小时可调；均值、峰值、样本数、总量与明细高亮实时联动，键盘方向键移动选区、Shift/Alt 调端点，起止滑杆作非拖拽替代。与活动时间轴（离散日期、释放后提交）、双端时间裁剪（滑杆选范围）的区别是连续样本上可移动/可缩放的选区本体。
- 优先精调：吸附粒度下的端点落点感、手柄宽度与窄选区命中率、选区透明度下曲线可读性、最小跨度与双击清除的误触边界。
- 授权边界：仅参考交互方向，**没有复制或移植 D3 源码**，未引入其依赖；坐标换算、指针状态机与统计代码为独立实现。
- 链式内嵌第 5 轮（2026-12-07，主题：数据可视化交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 12. [内联编辑 · 就地改值与撤销恢复](../demos/curated/inline-edit-lab/index.html)

- 来源：[Carbon Design System 表单模式](https://v10.carbondesignsystem.com/patterns/forms-pattern/) 的就地编辑与失焦内联校验交互方向；上游 [carbon-design-system/carbon](https://github.com/carbon-design-system/carbon)（IBM）为 Apache-2.0 许可证，新注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/inline-edit-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，数据为虚构演示数据。
- 当前能力：五个资料字段（文本/邮箱/数字/单选）查看态与编辑态就地切换，一次只编辑一个；Enter/失焦保存、Esc 取消、单选改完即保存，校验失败保留编辑态并紧贴字段报错，保存延迟与撤销窗口可调，保存后倒计时撤销条可恢复上一值，键盘全流程、焦点回位与 aria-live 播报。与步骤器、整表错误摘要、通知堆叠、滑动删除撤销的区别是字段值本身的就地编辑与撤销。
- 优先精调：失焦保存的误触容忍度、撤销窗口与倒计时压迫感、严格校验报错时机、保存延迟下焦点节奏、双编辑入口可发现性。
- 授权边界：仅参考交互方向，**没有复制或移植 Carbon 源码**，未引入其依赖；状态机、校验与撤销代码为独立实现。
- 链式内嵌第 6 轮（2026-12-07，主题：表单/数据编辑实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 13. [拖放上传 · 拖入高亮、类型校验与队列进度](../demos/curated/drop-upload-lab/index.html)

- 来源：[Carbon Design System · File uploader](https://v10.carbondesignsystem.com/components/file-uploader/usage/) 拖放变体的交互方向；上游 [carbon-design-system/carbon](https://github.com/carbon-design-system/carbon)（IBM）为 Apache-2.0 许可证，复用已注册参考项目。
- 文件：`demos/curated/drop-upload-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，只读文件元数据不真上传。
- 当前能力：拖入高亮与计数、点击选择、粘贴加入与演示文件；类型/大小/重复三关校验，拒绝项留队写清原因；队列按并发模拟进度，逐项暂停/继续/取消/失败重试/移除，总进度与状态计数实时汇总，键盘与 aria-live 完整。与文件选择校验队列（点击预检）的区别是拖放入口与队列进度状态机。
- 优先精调：拖入高亮强度与防闪烁、拒绝文案位置、并发与速度下的推进节奏、失败断点重试连续性、总进度分母口径说明。
- 授权边界：仅参考交互方向，**没有复制或移植 Carbon 源码**，未引入其依赖；拖放计数、校验与队列代码为独立实现。
- 链式内嵌第 7 轮（2026-12-07，主题：文件交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 14. [分步表单 · 逐步校验、回退保留与草稿恢复](../demos/curated/multi-step-form-lab/index.html)

- 来源：[Carbon Design System · Progress indicator](https://v10.carbondesignsystem.com/components/progress-indicator/usage/) 与表单模式的交互方向；上游 [carbon-design-system/carbon](https://github.com/carbon-design-system/carbon)（IBM）为 Apache-2.0 许可证，复用已注册参考项目。
- 文件：`demos/curated/multi-step-form-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，数据为虚构演示数据不真提交。
- 当前能力：资料/偏好/确认三步逐步校验并聚焦首错，进度指示 `aria-current="step"`、已完成步可跳回未达步禁用，回退保留已填、向前跳与提交前逐歩复检，草稿防抖保存到本机并可恢复/丢弃，严格度/保存间隔/切换动效可调，键盘与 aria-live 完整。与自适应步骤器（步骤器动效）、整表错误汇总、内联编辑的区别是跨步表单状态机与草稿持久化。
- 优先精调：严格校验报错时机、草稿恢复横幅文案、跳步复检停点标记、滑动切换与焦点落点、窄屏进度标签方位感。
- 授权边界：仅参考交互方向，**没有复制或移植 Carbon 源码**，未引入其依赖；校验、进度与草稿代码为独立实现。
- 链式内嵌第 8 轮（2026-12-07，主题：表单流程实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 15. [虚拟滚动长列表 · 窗口渲染、键盘定位与滚动锚定](../demos/curated/virtual-scroll-lab/index.html)

- 来源：[TanStack Virtual 官方文档](https://tanstack.com/virtual/latest/docs/api/virtualizer) 的窗口化交互方向；上游 [TanStack/virtual](https://github.com/TanStack/virtual)（TanStack）为 MIT 许可证，新注册参考项目 `ref-tanstack-virtual`。
- 文件：`demos/curated/virtual-scroll-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，日志为虚构演示数据。
- 当前能力：一万条虚构日志只渲染可视窗口，行高 / overscan / 总条数可调并显示 DOM 行数与渲染耗时；键盘方向键、翻页、首尾移动活动行，行号输入居中定位，行带 `aria-setsize` / `aria-posinset`；顶部插入 50 条时滚动锚定首行不跳位，可关开关对照。与批量选择、排序表格、图片墙无限拼贴的区别是固定行高长列表的窗口渲染与锚定。
- 优先精调：overscan 与快速滚动空白闪现、行高切换锚定落点、连续顶部插入的累积偏移、定位平滑滚动方位感、窄屏信息密度。
- 授权边界：仅参考交互方向，**没有复制或移植 TanStack Virtual 源码**，未引入其依赖；窗口计算、定位与锚定代码为独立实现。
- 链式内嵌第 9 轮（2026-12-07，主题：性能/列表实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 16. [模态对话框 · 焦点陷阱、背景隔离与返回焦点](../demos/curated/modal-dialog-lab/index.html)

- 来源：[W3C APG · Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) 的模态焦点生命周期方向；APG 以 W3C Software and Document License 发布（署名复用），新注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/modal-dialog-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，数据为虚构演示数据。自写焦点管理以便看清机制，生产取舍（优先原生 `<dialog>` + `showModal()`）写在同目录 `DESIGN.md`；主站弹窗范围约束针对主站界面，不限制本独立实验。
- 当前能力：多入口打开确认型（初始焦点落破坏性最小的「取消」）、表单型（首个输入框、空值校验保留打开）、长说明（初始焦点落标题）；Tab/Shift+Tab 陷阱循环、Esc 与遮罩只关最上层、背景 `inert` 隔离与滚动锁定、关闭返回触发元素且触发元素被移除时回退备用入口；表单内嵌套 `alertdialog` 焦点栈逐层返回。初始焦点策略、遮罩关闭、严格陷阱、滚动锁定可调，读数区记录栈深度、回绕次数与返回落点，键盘与 aria-live 完整。与命令面板（非模态浮层）、内联编辑、分步表单、形变弹窗的区别是模态层本身的焦点生命周期。
- 优先精调：破坏性确认初始焦点与回车误触、长说明标题焦点环强度、嵌套遮罩分层辨识、触发元素消失回退落点、窄屏按钮堆叠循环顺序。
- 授权边界：仅参考交互方向，**没有复制或移植 APG 示例源码**，未引入依赖；陷阱、隔离与焦点栈代码为独立实现。
- 链式内嵌第 10 轮（2026-12-07，主题：无障碍交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 17. [级联多选树 · 父子勾选、半选态与键盘展开](../demos/curated/cascade-tree-lab/index.html)

- 来源：[W3C APG · Tree View Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) 的多选树方向（焦点与勾选独立、空格切换、方向键导航、`aria-checked` 含 `mixed` 半选态）；APG 以 W3C Software and Document License 发布（署名复用），复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/cascade-tree-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，类目数据为虚构演示数据。
- 当前能力：三层虚构类目树，勾父节点级联全选/全清子孙、子节点变化向上汇总半选态（`aria-checked="mixed"`），展开/折叠与方向键树导航（上下移动、左右展开收起、Home/End、空格勾选、`*` 展开同级、字母首字定位），搜索过滤保留命中祖先链并高亮，已选叶子计数与标签汇总、清空与全选，级联开关对照父子独立勾选，默认展开深度可调，aria-live 播报。与文件树（浏览单选）、表格批量选择（平表）、层级拖拽树（改层级）的区别是父子勾选传播与半选汇总这一选择状态机。
- 优先精调：半选色辨识度、搜索祖先行弱化、级联关闭预期管理、窄屏深层缩进、已选标签过多时汇总区高度。
- 授权边界：仅参考交互方向，**没有复制或移植 APG 示例源码**，未引入依赖；级联、汇总、导航与搜索代码为独立实现。
- 链式内嵌第 11 轮（2026-12-07，主题：选择控件实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 18. [看板拖拽 · 跨列移动、落点指示与键盘搬运](../demos/curated/kanban-drag-lab/index.html)

- 来源：[Atlassian · Pragmatic drag and drop 官方文档](https://atlassian.design/components/pragmatic-drag-and-drop) 的落点指示、自动滚动、条件落点与辅助技术等价操作方向；上游 [atlassian/pragmatic-drag-and-drop](https://github.com/atlassian/pragmatic-drag-and-drop)（Atlassian）为 Apache-2.0 许可证，新注册参考项目 `ref-atlassian-pragmatic-drag-and-drop`。
- 文件：`demos/curated/kanban-drag-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，卡片为虚构演示数据。用 Pointer Events 自写拖拽（原生 HTML5 拖拽预览是浏览器快照、样式不可控），生产取舍写在同目录 `DESIGN.md`。
- 当前能力：三列虚构看板指针跨列/列内拖拽，拖拽影子跟随、原位变虚，落点占位块/指示线两种样式可调；拖到看板左右边缘或列上下边缘自动滚动，Esc 取消回原位；「进行中」列 WIP 容量上限可调，超限落点变红并拒绝、播报原因，列内重排不受限；键盘空格拿起、方向键换列选位、回车放下、Esc 取消，逐歩 aria-live 播报落点。落位统一走 `moveCard`。与单列拖拽排序、任务工作台看板视图、层级拖拽树、惯性抛掷的区别是跨列落点判定与条件落点这一状态机。
- 优先精调：占位块与指示线的跟随感、超限拒绝反馈强度、边缘自动滚动触发带与速度、影子遮挡、键盘播报冗长程度。
- 授权边界：仅参考交互方向，**没有复制或移植 Pragmatic drag and drop 源码**，未引入其依赖；拖拽、落点判定与键盘搬运代码为独立实现。
- 链式内嵌第 12 轮（2026-12-07，主题：拖拽交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 19. [富文本工具栏 · 选区状态同步与快捷键](../demos/curated/rich-text-toolbar-lab/index.html)

- 来源：[W3C APG · Toolbar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) 的工具栏焦点管理方向（单一 Tab 停靠点、方向键 roving tabindex、为编辑器工具栏提供快捷键入口）；APG 以 W3C Software and Document License 发布（署名复用），复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/rich-text-toolbar-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，文档为虚构演示数据。格式化不用已弃用的 `document.execCommand`，行内标记与撤销栈为自写 Range 操作，生产取舍（文档模型编辑器）写在同目录 `DESIGN.md`。
- 当前能力：contenteditable 虚构文档，`selectionchange` 同步按钮 `aria-pressed`（可关掉对照状态过期），加粗/斜体/下划线/行内代码/占位链接与标题/引用/列表切换，折叠选区待输入标记，撤销/重做快照栈恢复选区偏移，Ctrl/⌘+B/I/U/Z 快捷键，Alt+F10 进入工具栏、方向键 roving tabindex、Esc 返回编辑区，字数与栈深度读数，aria-live 播报。与编辑器外壳、选区形变动效、素材浮动工具栏、内联编辑的区别是文本选区格式状态同步这一状态机。
- 优先精调：跨标记边界的按下态判定口径、待输入标记保留时机、打字入栈防抖与撤销粒度、禁用按钮跳过、窄屏折行顺序一致性。
- 授权边界：仅参考交互方向，**没有复制或移植 APG 示例源码**，未引入依赖；选区同步、格式化与撤销栈代码为独立实现。
- 链式内嵌第 13 轮（2026-12-07，主题：编辑器交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 20. [提及补全 · @触发、候选导航与标签芯片](../demos/curated/mention-completion-lab/index.html)

- 来源：[W3C APG · Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) 的可编辑组合框补全方向（建议浮层随输入开闭、焦点留在输入区用 `aria-activedescendant` 导航、Esc 关闭保留已输入内容、Enter 接受建议）；APG 以 W3C Software and Document License 发布（署名复用），复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/mention-completion-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，成员与评论为虚构演示数据，不会真正发送。生产取舍（成员接口防抖竞态、ProseMirror/Tiptap mention 节点模型）写在同目录 `DESIGN.md`。
- 当前能力：contenteditable 评论框输入触发字符后按姓名/拼音首字母过滤虚构成员并高亮命中，候选浮层定位光标附近，↑↓ 循环导航、Enter/Tab 确认、Esc 关闭保留文本且同一触发词不自动重开，输入法组合期间暂停检测；确认插入 `contenteditable=false` 提及芯片、退格/删除整删，已提及汇总去重，模拟发送输出正文与成员 ID；触发字符（@/#）、候选上限、重复提及、首字母匹配可调，aria-expanded/activedescendant/live 完整。与封闭清单组合框、全局命令面板、富文本工具栏的区别是自由文本流中的触发检测与芯片生命周期这一状态机。
- 优先精调：触发前置条件宽严、名称与首字母排序权重、浮层定位夹取、Esc 抑制恢复时机、去重口径。
- 授权边界：仅参考交互方向，**没有复制或移植 APG 示例源码**，未引入依赖；触发检测、过滤排序与芯片代码为独立实现。
- 链式内嵌第 14 轮（2026-12-07，主题：输入交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 21. [双栏差异对比 · 行级 diff、同步滚动与变更导航](../demos/curated/diff-viewer-lab/index.html)

- 来源：[jsdiff（kpdecker/jsdiff）](https://github.com/kpdecker/jsdiff) 的 `diffLines` / `diffWords` 粒度分工与 GitHub diff 视图的双栏/统一切换、折叠未变更区段方向；jsdiff 为 BSD-3-Clause 许可证（作者 Kevin Decker），新注册参考项目 `ref-kpdecker-jsdiff`。
- 文件：`demos/curated/diff-viewer-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，文本为虚构演示数据。LCS 行级对齐与词级高亮为自写，生产取舍（大文件换 Myers 或 jsdiff）写在同目录 `DESIGN.md`。
- 当前能力：两份虚构配置自写 LCS 逐行对齐，增删行高亮、成对行词级高亮，统一/双栏视图切换，未变更区段折叠（上下文行数 0–8 可调、点击展开且状态保留），双栏同步滚动可关对照，n/p 与 Alt+↑/↓ 变更导航并 aria-live 播报，忽略行首尾空白开关让纯缩进变化消失。与图片对比滑杆、虚拟滚动、图表框选的区别是两份文本逐行对齐与变更导航这一状态机。
- 优先精调：词级与行级高亮对比层级、折叠展开后收起入口、上下文为 0 时方位感、触摸惯性同步跟随、窄屏行号列宽度。
- 授权边界：仅参考交互与粒度方向，**没有复制或移植 jsdiff 源码**，未引入其依赖；对齐、折叠、同步与导航代码为独立实现。
- 链式内嵌第 15 轮（2026-12-07，主题：对比交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 22. [周视图日程 · 事件块拖拽改期与重叠排布](../demos/curated/week-schedule-lab/index.html)

- 来源：[FullCalendar 官方 Event Dragging & Resizing 文档](https://fullcalendar.io/docs/event-dragging-resizing) 的 `editable`、`snapDuration`、`eventOverlap` 交互方向；上游 [fullcalendar/fullcalendar](https://github.com/fullcalendar/fullcalendar) 为 MIT 许可证，新注册参考项目 `ref-fullcalendar-fullcalendar`。仓库已有 `ref-yassir-jeraidi-full-calendar` 是另一个 shadcn/ui 日程组件，不是官方 FullCalendar，故不复用，避免来源混淆。
- 文件：`demos/curated/week-schedule-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，日程为虚构演示数据，不会真正保存。分钟数时间模型、重叠分栏与拖拽预览为自写，跨天/重复/时区取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构一周事件按起止分钟定位，小时/半小时网格、午休带与周一当前时刻线；同日重叠事件按时间连通簇自动分栏（周二三方重叠分三栏，簇外不被压窄）；指针拖拽跨天改期、拖底边改时长，默认吸附 15 分钟（可调 30/60），ghost 预览落点且其他事件实时重排，Esc 取消；键盘方向键改期、Shift+↑/↓ 改时长、PgUp/PgDn 移动一小时，提交后焦点回位并 aria-live 播报；同一负责人重叠标红并汇总冲突组数，可开启冲突拒绝落点；显示时段、小时高度、周末显隐可调。与外部索引 `full-calendar-shadcn`、日历选择器、日期范围、热力图、线性时间线的区别是周时间网格内的事件定位、重叠分栏与拖拽改期这一状态机。
- 优先精调：三栏以上重叠标题截断与最小列宽、冲突红描边与分类色层级、ghost 与原位透明度、60 分钟吸附下短事件落点手感、窄屏横滚方位感。
- 授权边界：仅参考交互方向，**没有复制或移植 FullCalendar 源码**，未引入其依赖；排布、拖拽与冲突判定代码为独立实现。
- 链式内嵌第 16 轮（2026-12-07，主题：日程交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 23. [合并冲突解决 · 三方对比、逐块选择与结果预览](../demos/curated/merge-conflict-lab/index.html)

- 来源：[VS Code 官方合并冲突文档](https://code.visualstudio.com/docs/sourcecontrol/merge-conflicts) 的三方合并编辑器方向（Incoming / Current 对比、Result 拼装、逐块接受、未解决计数、手动编辑结果、全部解决后 Complete Merge）；上游 [microsoft/vscode](https://github.com/microsoft/vscode)（Code-OSS）为 MIT 许可证，新注册参考项目 `ref-microsoft-vscode`。微软分发的 VS Code 产品为另一套产品许可，本实验只参考公开文档的交互方向。
- 文件：`demos/curated/merge-conflict-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，文本为虚构演示数据，不会写文件。冲突块模型、逐块决策与结果拼装为自写，diff3 生成块与语义复核取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构配置 4 处冲突（含一侧删除形态）逐块三栏对比共同祖先、当前与传入（祖先可隐藏），接受当前/传入/保留双方（默认顺序可调、选择时快照）/手动编辑（初值拼接双方、实时更新结果），撤销本块、全部接受一侧、重置；未解决计数与进度条，n/p 或 Alt+↑/↓ 只在未解决冲突间导航，聚焦卡后 c/i/b/m/u 单键决策，aria-live 播报剩余数；结果预览带行号与来源色，未解决块以冲突标记占位标红，全部解决前「完成合并」禁用。与两方只读差异对比、内联编辑、富文本工具栏的区别是三方冲突块的逐块决策与结果完整性这一状态机。
- 优先精调：三栏中等宽度折行与行高对齐、未解决标记辨识强度、保留双方来源色分段、批量接受后复核路径、窄屏单列阅读顺序。
- 授权边界：仅参考交互方向，**没有复制或移植 VS Code 源码**，未引入其依赖；冲突模型、决策与拼装代码为独立实现。
- 链式内嵌第 17 轮（2026-12-07，主题：合并交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 24. [权限矩阵 · 角色列批量授权、依赖联动与变更摘要](../demos/curated/permission-matrix-lab/index.html)

- 来源：[W3C APG · Grid Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) 的复合网格键盘方向（整个矩阵只有一个 Tab 停靠点、方向键逐格移动、Home/End 与 Ctrl+Home/Ctrl+End 定位、单元格内单个复选框时焦点落在复选框上）；APG 以 W3C Software and Document License 发布（署名复用），复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/permission-matrix-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，角色与权限为虚构演示数据，保存为本地模拟。依赖传播与变更对比为自写，防锁死与审计取舍写在同目录 `DESIGN.md`。
- 当前能力：分组权限行 × 角色列矩阵，单元格勾选、行首/列首全选与半选态，依赖联动开启时授权自动补齐传递前置、取消级联取消依赖者并逐项播报，管理员列锁定不计入行汇总；与已保存快照对比的变更摘要（新增/移除明细、只看变更行），模拟保存延迟、撤销全部；关掉联动可对照依赖不一致的红框与警告；分组折叠、方向键网格导航、aria-live、响应式横滚与首列粘性。与级联多选树（树形传播）、批量选择表（平表选行）的区别是二维矩阵行列双向汇总、权限依赖图传播与快照变更摘要这一状态机。
- 优先精调：半选态与新增/移除底色叠加辨识度、依赖不一致红框与移除底色区分、管理员锁定列视觉权重、窄屏首列粘性阴影、长变更明细的摘要呈现。
- 授权边界：仅参考交互方向，**没有复制或移植 APG 示例源码**，未引入依赖；矩阵模型、依赖传播与键盘导航代码为独立实现。
- 链式内嵌第 18 轮（2026-12-07，主题：管理后台实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 25. [组合筛选 · 条件芯片、结果计数与撤销恢复](../demos/curated/faceted-filter-lab/index.html)

- 来源：[Carbon Design System · Filtering 模式](https://carbondesignsystem.com/patterns/filtering/) 的多类别即时筛选方向（多类别纵向置于数据集左侧、即时更新每次选择后刷新、已应用筛选须有指示与计数、逐类清除与跨类全部清除）；上游 [carbon-design-system/carbon](https://github.com/carbon-design-system/carbon)（IBM）为 Apache-2.0 许可证，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/faceted-filter-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，资产为虚构演示数据。条件状态机、分面计数、放宽试算与 hash 序列化为自写，服务端筛选取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构 60 条资产四维度组合（分类/标签多选同维度「或」、跨维度「与」，标签可切「且」，热度下限、仅手工精选、关键词防抖），分面计数按「其他维度约束下该值单独命中」预估且可关掉对照，已选条件芯片固定顺序逐个移除、逐维度与全部清除，结果计数 aria-live 播报；零结果时逐条件试算单独移除的恢复条数并给出可执行建议，无单条可恢复时明确说明冲突；撤销/重做栈（Ctrl/⌘+Z、Shift+Z），筛选状态序列化进 URL hash、复制链接打开恢复且非法 hash 静默忽略。与两字段草稿生效分离的筛选芯片、空状态呈现、单选组合框的区别是多维度即时组合与零结果可计算恢复这一状态机。
- 优先精调：分面计数口径可理解性、零计数弱化强度、芯片行多条件换行折叠、零结果建议排序文案、窄屏堆叠首屏结果可见性。
- 授权边界：仅参考交互方向，**没有复制或移植 Carbon 源码**，未引入依赖；状态机、计数与序列化代码为独立实现。
- 链式内嵌第 19 轮（2026-12-07，主题：筛选交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 26. [通知中心 · 未读管理、分组折叠与批量已读](../demos/curated/notification-center-lab/index.html)

- 来源：[Carbon Design System · Notifications 模式](https://www.carbondesignsystem.com/building-blocks/core/patterns/notifications) 的通知中心方向（通知分任务触发与系统触发两类，notification panel 是由用户开闭的通知中心，只发必要的通知并限定在相关界面范围）；上游 [carbon-design-system/carbon](https://github.com/carbon-design-system/carbon)（IBM）为 Apache-2.0 许可证，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/notification-center-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，通知为虚构演示数据，不会真正发送。计数同源与定向撤销为自写，服务端同步与推送取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构通知收件箱按今天/昨天/更早或类型分组折叠，全部/未读/已读页签与类型筛选，单条点击、整组、批量勾选与全部标已读（只记录真正变化的条目）；删除与标已读进撤销栈，撤销按原下标与原已读态恢复，新通知到达不进撤销栈、不会被撤销误删；模拟或自动到达插入顶部只播报与角标脉冲、不抢焦点，被当前筛选隐藏时显式计数提示；未读角标、页签、分组头与标题计数全部由 `unreadCount()` 派生；键盘 ↑↓/Enter/X/Delete 与 Ctrl/⌘+Z。与瞬时通知堆叠、角标动效、对话消息动效的区别是持久收件箱的已读状态机。
- 优先精调：未读底色与选中描边叠加辨识度、操作按钮悬停显现的可发现性、撤销条停留与文案节奏、自动到达播报合并、折叠组未读提醒强度。
- 授权边界：仅参考交互方向，**没有复制或移植 Carbon 源码**，未引入依赖；收件箱状态机、计数与撤销代码为独立实现。
- 链式内嵌第 20 轮（2026-12-07，主题：消息交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 27. [图片裁剪 · 裁剪框拖拽、比例锁定与键盘微调](../demos/curated/image-crop-lab/index.html)

- 来源：[Cropper.js](https://github.com/fengyuanchen/cropperjs)（Chen Fengyuan）的裁剪框模型方向（`aspectRatio` 固定比例、裁剪框不超出画布、拖拽移动与缩放手柄、确认后按矩形输出）；上游为 MIT 许可证，新注册参考项目 `ref-fengyuanchen-cropperjs`。
- 文件：`demos/curated/image-crop-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，图片为内嵌 SVG 虚构场景，不真上传、不保存。几何约束与拖拽为自写，EXIF 与输出取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构原图 1200×800，裁剪框指针拖拽移动与八向手柄缩放（触摸可用），自由/1:1/4:3/16:9/3:4 比例预设锁定且切换时中心锚定，三分网格开关、框外暗化强度可调；几何归一化坐标存储，`clampCrop` 单入口收口最小尺寸、比例锁定与不越界，键盘方向键移动、Shift+方向键缩放、Alt 一像素步长、Home 回默认框，aria-live 播报像素尺寸；确认后按裁剪矩形生成预览与输出尺寸读数。与查看缩放灯箱、前后对比滑杆、上传队列的区别是裁剪框几何约束与输出映射这一状态机。
- 优先精调：小屏手柄热区与框身误触、比例切换主体保留、暗化与网格辨识度、键盘步长默认值、预览尺寸呈现。
- 授权边界：仅参考交互方向，**没有复制或移植 Cropper.js 源码**，未引入依赖；几何模型、拖拽与键盘代码为独立实现。
- 链式内嵌第 21 轮（2026-12-07，主题：图片交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 28. [导入字段映射 · 列对齐、类型校验与错误行预览](../demos/curated/import-mapping-lab/index.html)

- 来源：[beamworks/react-csv-importer](https://github.com/beamworks/react-csv-importer) 的列映射与原始数据预览方向（表头同名自动匹配、手动改映射、确认后才把结果交给业务代码）；上游为 MIT 许可证且仓库已归档，新注册参考项目 `ref-beamworks-react-csv-importer`，只作方向参考不作依赖。
- 文件：`demos/curated/import-mapping-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，员工数据为虚构演示数据，不真导入。自动匹配、校验与导入模拟为自写，解析与服务端复检取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构员工名单 14 行 8 列按列名相似度自动预映射并给出置信度（贪心占用、低于阈值不映射，手动改后显示「手动」），下拉改映射实时重算；重复映射整行标红、必填字段未映射时导入按钮禁用并写明拦截原因；逐行类型校验区分硬错误（必填为空、邮箱/日期/数字格式、工号重复）与软错误（部门不在枚举内），严格/宽松模式切换改变软错误行去向；只看错误行、预览行数、上一处/下一处错误行定位播报；模拟导入进度与成功/警告/失败计数、失败行清单文本预览。与上传队列、权限矩阵、组合筛选的区别是源列到目标字段的对齐、拦截与逐行校验这一状态机。
- 优先精调：置信度阈值与低置信建议呈现、冲突整行标红层级、错误原因可达性、严格/宽松默认与文案、失败清单复核路径。
- 授权边界：仅参考交互方向，**没有复制或移植 react-csv-importer 源码**，未引入其依赖；匹配、校验与模拟代码为独立实现。
- 链式内嵌第 22 轮（2026-12-07，主题：数据导入实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 29. [甘特图 · 任务条拖拽、依赖连线与关键路径](../demos/curated/gantt-lab/index.html)

- 来源：[Frappe Gantt](https://github.com/frappe/gantt)（Frappe）的任务条拖拽、依赖箭头与 `move_dependencies` 自动顺延方向；上游为 MIT 许可证，新注册参考项目 `ref-frappe-gantt`。
- 文件：`demos/curated/gantt-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，任务与日期为虚构演示数据，不真保存。排布、拖拽、冲突判定与关键路径计算为自写，工作日历与多依赖类型取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构两周 9 个任务按天定位，周末底色与今天线，进度填充可关；指针拖拽改期、两端手柄拉伸改工期（按天吸附、Esc 取消恢复快照），SVG 依赖折线随动；自动顺延开启时冲突的后置任务按拓扑序逐级推后（只推后不拉前），关闭后拖动可制造依赖冲突——箭头红虚线、任务条红内描边、汇总写明早于几天——并可一键顺延修复；关键路径按 CPM 总时差为 0 高亮（拖动位置不改变、改工期才变，读数区写明口径）；键盘方向键移动、Shift+方向键改工期、Alt+方向键移开始边、上下键换任务，aria-live 播报，日宽可调、任务列粘性、响应式横滚。与周视图日程（分钟定位与重叠分栏）、看板拖拽（列间流转）的区别是跨天依赖图、冲突传播与关键路径这一状态机。
- 优先精调：自动顺延默认与冲突反馈强度、关键路径描边与分类色层级、日宽默认值、冲突时箭头路由可读性、键盘播报冗长程度。
- 授权边界：仅参考交互方向，**没有复制或移植 Frappe Gantt 源码**，未引入其依赖；排布、拖拽与计算代码为独立实现。
- 链式内嵌第 23 轮（2026-12-07，主题：项目排期实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 30. [数据透视表 · 字段拖拽到行列值区域与聚合重算](../demos/curated/pivot-table-lab/index.html)

- 来源：[PivotTable.js](https://github.com/nicolaskruchten/pivottable)（Nicolas Kruchten）的拖拽分区透视 UI 方向（属性拖进/拖出行列区域、选择聚合与筛选、汇总表随分区即时重算）；上游为 MIT 许可证，新注册参考项目 `ref-nicolaskruchten-pivottable`。
- 文件：`demos/curated/pivot-table-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，销售明细为虚构演示数据，不保存。拖拽、分组与聚合为自写，服务端聚合与高基数取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构销售明细 240 条（固定种子），字段芯片指针拖拽、点选放置、键盘快捷键（R/C/V/F/0 与左右调序）三路搬运到行/列/值/筛选四区，维度与数值分区合法性单入口校验、拖错区域落点变红并播报拒绝原因；交叉表按组合键分组即时重算，行列键按字段取值序稳定排序，求和/计数/平均切换，单元格存原始 {sum,count} 使平均小计加权正确，多度量按列键展开，行列小计与总计、热力底色强度可调，筛选区取值多选过滤，aria-live 播报聚合规模。与区间刷选、组合筛选、权限矩阵的区别是字段分区状态与组合键聚合这一状态机。
- 优先精调：热力强度与可读性、默认分区选择、拒绝反馈强度、多度量列头层级、键盘播报冗长程度。
- 授权边界：仅参考交互方向，**没有复制或移植 PivotTable.js 源码**，未引入其依赖；拖拽、分组与聚合代码为独立实现。
- 链式内嵌第 24 轮（2026-12-07，主题：数据分析实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 31. [流程图节点连线 · 拖拽建边、端口吸附与环路拒绝](../demos/curated/flow-graph-lab/index.html)

- 来源：[React Flow（xyflow）](https://github.com/xyflow/xyflow) 的节点、边与端口交互方向（受控节点/边状态、输入输出端口拖线连接、画布平移缩放）；实施前实际打开官方仓库核实，React Flow / Svelte Flow / Vue Flow 均为 MIT 许可证，新注册参考项目 `ref-xyflow-xyflow`。
- 文件：`demos/curated/flow-graph-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接，审批流程为虚构演示数据，不保存。拖拽、吸附、环路判定、拓扑排序与撤销为自写，多端口与自动布局取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构审批流程 7 节点，指针拖拽排布（网格吸附可关）、从输出端口拉线按屏幕像素半径吸附目标输入端口，吸附非法目标时红框并播报原因；`validateConnection` 单入口拒绝自环、重复边、开始连入、结束连出与成环（可达性判定），键盘点选端口建边与指针拖线共用判定；删节点连带删边、删边、新增、改名、移动全部进撤销/重做快照栈；画布拖空白平移、滚轮以指针为中心缩放、双指捏合、适配视图，侧栏拓扑执行顺序证明图仍为 DAG；节点/端口/连线键盘可达、aria-live 播报。与甘特图依赖箭头、级联树勾选、看板列间流转的区别是自由画布建边状态机。
- 优先精调：吸附半径默认值、非法反馈强度、节点尺寸与标签截断、缩放范围、键盘步长。
- 授权边界：仅参考交互方向，**没有复制或移植 React Flow 源码**，未引入其依赖；图模型、拖拽与判定代码为独立实现。
- 链式内嵌第 25 轮（2026-12-07，主题：编辑器交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 32. [地图标记聚类 · 缩放分级、聚类展开与列表联动](../demos/curated/map-cluster-lab/index.html)

- 来源：[Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) 的标记聚类方向（邻近标记按屏幕像素距离聚合成计数徽标、`maxClusterRadius` 控制半径、点击聚类缩放至成员范围、最高缩放仍重叠时蜘蛛展开、悬停显示覆盖范围）；实施前实际打开官方仓库核实，许可证为 MIT，新注册参考项目 `ref-leaflet-markercluster`。
- 文件：`demos/curated/map-cluster-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；底图为内嵌 SVG 虚构街区，门店为固定种子生成的虚构数据，不引瓦片/CDN、不保存。聚类、视口与列表联动为自写，投影与大点量取舍写在同目录 `DESIGN.md`。
- 当前能力：120 家虚构门店按类别着色，`clusterMarkers` 以屏幕像素半径贪心聚类（半径 24–104px 可调，放大时自然拆分，达到停用层级或关开关后全部单显）；点击聚类 `zoomToBounds` 放大到成员范围，极近成员 `spiderfyCluster` 圆周展开；标记与侧栏列表双向高亮、列表点击 `zoomToShowLayer` 居中定位，类别筛选与关键词搜索同源作用于地图与列表；拖拽平移、滚轮以指针为中心缩放、双指捏合，键盘方向键平移、加减缩放、0 适配、列表上下换项，aria-live 播报可见门店与聚类数，悬停聚类显示覆盖范围。与长列表窗口、区间刷选、流程图建边的区别是空间聚类与缩放分级这一状态机。
- 优先精调：默认半径与拆分节奏、徽标分档颜色、点击放大倍率与留白、蜘蛛展开距离、列表联动高亮强度。
- 授权边界：仅参考交互方向，**没有复制或移植 Leaflet.markercluster 源码**，未引入 Leaflet 或其他依赖；聚类、视口与联动代码为独立实现。
- 链式内嵌第 26 轮（2026-12-07，主题：地图交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 33. [音频波形选区 · 拖选片段、播放头与循环试听](../demos/curated/audio-waveform-lab/index.html)

- 来源：[wavesurfer.js](https://github.com/katspaugh/wavesurfer.js)（katspaugh 与贡献者）的波形渲染与 regions 选区方向（波形上叠加可拖拽、可缩放的选区，选区可单独播放与循环，播放头与进度联动）；实施前核实上游为 BSD-3-Clause 许可证，新注册参考项目 `ref-katspaugh-wavesurfer`。
- 文件：`demos/curated/audio-waveform-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；波形为固定种子合成的虚构峰值，不加载音频文件、不保存，播放为模拟推进，WebAudio 合成提示音明确标注非真实录音。峰值生成、拖选、播放与缩放为自写，真实 PCM 与导出取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构 48 秒波形五段包络，指针拖选新建选区、边缘 10px 热区微调、选区内部整体移动、单击定位播放头、双击全选、Esc 清除，吸附 0.5 秒网格可关；选区、播放头与视图全部以秒存储，`clampSelection` 单入口收口约束，`advancePlayhead` 单入口判定选区循环回跳与到尾停止，倍速与循环计数；Ctrl/⌘+滚轮以指针为锚缩放、Shift+滚轮平移、播放跟随视图，段落芯片一键选中；键盘方向键移播放头、Shift+方向键扩缩选区、`[`/`]` 设界、空格播放、L 循环，aria-live 播报选区范围，响应式、prefers-reduced-motion 下播放头跳步。与双端滑杆裁剪、装饰波峰、数据刷选的区别是媒体选区与播放状态机。
- 优先精调：默认选区与循环节奏、吸附粒度与边缘热区、已播放与选区底色层级、缩放范围与跟随策略、合成提示音映射。
- 授权边界：仅参考交互方向，**没有复制或移植 wavesurfer.js 源码**，未引入其依赖；峰值、拖选与播放代码为独立实现。
- 链式内嵌第 27 轮（2026-12-07，主题：媒体编辑实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 34. [撤销历史面板 · 命令时间线、任意跳转与分支保留](../demos/curated/undo-history-lab/index.html)

- 来源：[CodeMirror 6 history](https://codemirror.net/docs/ref/)（@codemirror/commands）的命令分组与撤销/重做方向（相邻事件按时间窗口合并为一个撤销组、历史保留深度可配、Mod-z / Mod-Shift-z 键位、undoDepth / redoDepth 深度查询）；实施前实际打开官方参考手册核实，CodeMirror 各包为 MIT 许可证，新注册参考项目 `ref-codemirror-commands`。分支保留是本实验对线性历史的延伸，已在页面与 DESIGN.md 写明。
- 文件：`demos/curated/undo-history-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；画布图形与命令为虚构演示数据，不保存。历史树、合并、跳转与截断为自写，快照与逆命令取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构画布添加/移动/改色/删除图形（拖拽释放合并为一条命令），每条命令在右侧时间线生成节点，当前节点高亮、祖先路径正常、旧未来与其它分支虚线变淡；点击任意节点跳转恢复该时刻快照，撤销后执行新命令时旧未来保留为新分支并可点击切换，重做沿偏好子节点路径前进；连续同类命令在可调窗口内合并并显示次数，历史上限可调、超限先删最旧叶子分支再提升根节点且截断数明示；Ctrl/⌘+Z 与 Shift+Ctrl/⌘+Z、时间线上下键选节点回车跳转，aria-live 播报当前位置与可撤销/可重做步数，响应式、prefers-reduced-motion。与流程图/富文本的线性快照栈、通知中心的定向逆操作的区别是历史本身可视化与分支保留这一状态机。
- 优先精调：合并窗口默认值、分支车道缩进与变淡程度、历史上限与截断提示、当前节点高亮、拖拽合并阈值。
- 授权边界：仅参考交互方向，**没有复制或移植 CodeMirror 源码**，未引入其依赖；历史树与画布代码为独立实现。
- 链式内嵌第 28 轮（2026-12-07，主题：编辑器交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 35. [代码编辑多光标 · 多选区同步编辑与列选择](../demos/curated/multi-cursor-lab/index.html)

- 来源：[CodeMirror 6 参考手册](https://codemirror.net/docs/ref/) 的多选区方向（`EditorState.allowMultipleSelections` 允许多个选区范围、原生 DOM 选区无法承载多选区需 `drawSelection` 自绘主/次选区、范围排序且重叠自动合并、一个范围标记为主选区、`replaceSelection` / `changeByRange` 对每个选区同步应用编辑）；实施前实际打开官方参考手册核实，CodeMirror 各包为 MIT 许可证，复用已注册参考项目 `ref-codemirror-commands`。
- 文件：`demos/curated/multi-cursor-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；代码文本为虚构演示数据，不保存。等宽排版、选区模型与编辑逻辑为自写，宽字符与增量渲染取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构代码 21 行，唯一状态为文档字符串 + 选区数组 + 主选区下标，行列与选区矩形全部由偏移派生；点击定位、拖拽选区、Alt+点击添加光标、Ctrl/⌘+Alt+↑/↓ 上下加光标、Alt+拖拽列选择（逐行选区、短行钳制）；双击选词后 Ctrl/⌘+D 逐个选下一个同词（整词匹配可关、绕回开头、选满播报），Ctrl/⌘+Shift+L 全选同词；打字/退格/向前删除/换行在所有选区同步生效（`applyEdit` 偏移累计单入口），重叠或相接选区自动合并且主选区跟随，方向键移动全部光标、Shift 扩选、纵向保留目标列，Esc 收回单光标，快照撤销/重做，aria-live 播报选区数与主选区行列。与富文本工具栏（单选区格式）、提及补全（触发检测）、选区动效的区别是多选区状态机本身。
- 优先精调：主/次选区配色与光标粗细、默认字号与行高、整词匹配默认与选满反馈、列选择短行钳制播报、闪烁节奏与当前行高亮。
- 授权边界：仅参考交互方向，**没有复制或移植 CodeMirror 源码**，未引入其依赖；排版、选区与编辑代码为独立实现。
- 链式内嵌第 29 轮（2026-12-07，主题：编辑器交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 36. [视频时间轴 · 片段拖拽、分割与吸附](../demos/curated/video-timeline-lab/index.html)

- 来源：[OpenCut](https://github.com/OpenCut-app/OpenCut)（开源视频编辑器）的多轨道时间轴方向（片段拖拽移动与跨轨、两端修剪、播放头处分割、边缘吸附与同轨重叠约束）；实施前经公开仓库信息核实，上游为 MIT 许可证，新注册参考项目 `ref-opencut-app-opencut`。
- 文件：`demos/curated/video-timeline-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；素材片段为虚构演示数据，不加载真实视频、不保存，播放为模拟推进。拖拽、吸附与约束为自写，素材解码与导出取舍写在同目录 `DESIGN.md`。
- 当前能力：四条轨道（V2 叠加 / V1 主视频 / T1 字幕 / A1 音频）11 个虚构片段，指针拖拽移动（视频片段可跨 V2/V1、类型不匹配轨道拒绝）、两端手柄修剪并尊重素材入点与源长，`snapTime` 单入口吸附播放头与相邻片段边缘并显示吸附线（可关），`validatePlacement` 单入口判定同轨重叠/越界/类型，非法落点红斜纹、松手恢复并播报原因；S 或按钮在播放头处分割选中片段（后段源入点偏移），删除/添加/重置与撤销重做快照栈，时间轴缩放、标尺定位与逐帧步进、播放循环，键盘移动/修剪/切换选中，aria-live 播报片段位置。与音频波形单轨选区、甘特任务依赖、周网格重叠分栏的区别是多轨道片段剪辑状态机。
- 优先精调：吸附阈值与吸附线醒目程度、默认缩放与轨道密度、非法落点反馈强度、修剪手柄热区、键盘步长与播报粒度。
- 授权边界：仅参考交互方向，**没有复制或移植 OpenCut 源码**，未引入其依赖；时间轴与约束代码为独立实现。
- 链式内嵌第 30 轮（2026-12-07，主题：媒体剪辑实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 37. [表格公式 · 引用高亮、范围拖选与重算](../demos/curated/spreadsheet-formula-lab/index.html)

- 来源：[Univer](https://github.com/dream-num/univer)（DreamNum）的电子表格公式编辑方向（公式栏编辑、引用着色与网格描边对应、依赖链重算）；实施前核实开源核心为 Apache-2.0（商业插件与服务端单独许可，本实验不涉及），新注册参考项目 `ref-dream-num-univer`。
- 文件：`demos/curated/spreadsheet-formula-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；销售表为虚构演示数据，不保存。解析器、求值器与引用高亮为自写，增量重算与函数覆盖取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构销售表 8×12，双击/F2/直接打字进入编辑，Enter 向下、Tab 向右确认，Esc 取消，Delete 清空，Ctrl/⌘+Z 撤销；公式支持 SUM/AVERAGE/COUNT/MAX/MIN 与四则运算，`parseRefs` 单入口解析引用，公式栏着色、网格同色描边、引用图例定位共用；编辑公式时点击或拖选网格在光标处插入单格/范围引用（只替换插入片段），F4 循环相对/绝对引用；`evaluateAll` 单入口 DFS 依赖求值，改任意数值依赖链自动重算，草稿实时预览，循环引用报 #CIRC! 并在错误清单定位，#DIV/0!/#VALUE!/#NAME? 沿依赖链传播；小数位、显示公式、引用高亮可调，函数按钮插入，grid 语义与 aria-live 播报，响应式横滚。与透视分区聚合、授权矩阵、导入列对齐的区别是公式引用编辑状态机。
- 优先精调：引用色板与描边强度、默认小数位、拖选插入焦点保持、错误码文案、键盘播报粒度。
- 授权边界：仅参考交互方向，**没有复制或移植 Univer 源码**，未引入其依赖；解析、求值与交互代码为独立实现。
- 链式内嵌第 31 轮（2026-12-07，主题：表格编辑实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 38. [白板手绘 · 笔触平滑、压感模拟与形状识别](../demos/curated/whiteboard-freehand-lab/index.html)

- 来源：[Excalidraw](https://github.com/excalidraw/excalidraw)（开源虚拟白板）的自由手绘、形状工具、橡皮与导出 SVG 方向；实施前经公开仓库信息核实，上游为 MIT 许可证，新注册参考项目 `ref-excalidraw-excalidraw`。
- 文件：`demos/curated/whiteboard-freehand-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；画布为虚构演示数据，不保存。采样、平滑、压感与识别为自写，笔迹模型与识别阈值取舍写在同目录 `DESIGN.md`。
- 当前能力：逻辑坐标 960×600 点阵白板，指针采样点序列经 `smoothPoints` Chaikin 平滑渲染（强度可调、原始点不变）；`strokeWidthFor` 单入口决定线宽，压感笔真实 pressure 优先、否则按速度模拟慢粗快细，可关对照且读数明示来源；笔/橡皮/直线/矩形/椭圆五工具与色板、笔宽，橡皮按描边距离整笔删除；`recognizeShape` 松手识别吸附直线（弦偏离）/矩形（闭合+拐角数）/椭圆，可关或手动识别上一笔；撤销重做快照栈、清空、示例笔触、导出 SVG 文本与复制，键盘 P/E/L/R/O 切换工具、[ ] 调笔宽，aria-live 播报笔触数与识别结果，响应式、prefers-reduced-motion、触摸与压感笔可用。与流程图节点建边、命令时间线、裁剪几何的区别是自由笔触状态机。
- 优先精调：平滑强度默认与切角比例、速度模拟压感曲线、识别阈值、橡皮命中半径、笔色板与默认笔宽。
- 授权边界：仅参考交互方向，**没有复制或移植 Excalidraw 源码**，未引入其依赖；采样、平滑、识别与导出代码为独立实现。
- 链式内嵌第 32 轮（2026-12-07，主题：白板交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 39. [协作文档光标 · 远端光标、选区同步与在场状态](../demos/curated/collab-cursor-lab/index.html)

- 来源：[Yjs Awareness 协议（y-protocols）](https://github.com/yjs/y-protocols) 的在场状态方向（每位客户端广播光标位置、用户名与颜色等临时状态，心跳超时后自动清理，在场不写入文档）；实施前经公开仓库与包信息核实，上游作者 Kevin Jahns，MIT 许可证，新注册参考项目 `ref-yjs-y-protocols`。
- 文件：`demos/curated/collab-cursor-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文档与三位远端协作者均为虚构演示数据，由本地脚本模拟，无真实网络、不保存。偏移映射、在场派生与延迟队列为自写，CRDT 与相对位置取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构文档六段，唯一状态 `docText` 加本地/远端选区全局偏移，段落与选区底色全部派生渲染；三位模拟协作者按脚本移动光标、选中文字、插入并撤下批注，光标旗标与选区同色、在场头像圆点分在线/空闲/离线并显示所在段落，手动离线或心跳超时自动变灰；远端编辑统一走 `applyRemoteEdit`，`mapOffset` 把本地光标映射让位并计数；跟随模式滚动到被跟随者段落，模拟延迟与抖动走事件队列可观察乱序到达，本地点击定位、方向键与 Shift 扩选、直接打字，aria-live 节流播报，prefers-reduced-motion 下默认暂停模拟。与单人多选区、单选区格式、触发补全的区别是远端在场状态机。
- 优先精调：协作者色板与旗标遮挡、脚本节奏与默认延迟、心跳与空闲阈值、跟随滚动与退出、播报节流。
- 授权边界：仅参考交互方向，**没有复制或移植 y-protocols/Yjs 源码**，未引入其依赖；模拟、映射与渲染代码为独立实现。
- 链式内嵌第 33 轮（2026-12-07，主题：协作交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 40. [邮件线程 · 引用折叠、已读状态与批量归档](../demos/curated/email-thread-lab/index.html)

- 来源：[WAI-ARIA APG Disclosure (Show/Hide) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) 的披露方向（按钮切换内容可见性、`aria-expanded` 同步状态、可选 `aria-controls`、Enter/Space 激活）；实施前实际打开官方模式页核实，APG 以 W3C Software and Document License 发布，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/email-thread-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；邮件为虚构演示数据，不真发送、不保存。引用树、计数派生与撤销快照为自写，服务端引用解析与幂等取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构邮件线程 7 条，最新线程默认展开；每封邮件的多层引用默认折叠为一行摘要（发件人、含嵌套总行数、首行截断），逐层点击展开/收起，展开/收起全部线程与全部引用独立控制；未读计数由 `unreadCount`/`threadUnread` 派生且只统计未归档，线程角标与顶部计数同步；勾选批量归档/标已读、已归档视图批量恢复、单条标已读/未读与归档/恢复共用 `applyChange` 单入口并快照逆操作，撤销条或 Ctrl/⌘+Z 恢复原状态与原位置；收件箱/已归档/全部视图切换，键盘上下移动线程、X 勾选、Enter 展开，aria-expanded/aria-live、响应式、prefers-reduced-motion。与通知中心已读管理、对话动效、文本对比的区别是邮件引用层级折叠与线程级批量归档状态机。
- 优先精调：引用摘要长度与首行暴露、默认展开层级、未读强调口径、批量条与撤销停留、键盘键位。
- 授权边界：仅参考交互方向，**没有复制 APG 示例源码**，未引入其依赖；引用树、计数与撤销代码为独立实现。
- 链式内嵌第 34 轮（2026-12-07，主题：邮件交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 41. [搜索建议 · 命中高亮、最近搜索与键盘循环](../demos/curated/search-suggest-lab/index.html)

- 来源：[WAI-ARIA APG Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) 的可编辑 combobox 方向（任意输入、浮层建议、焦点留在输入框以 `aria-activedescendant` 导航、Esc 关闭不改输入、Enter 接受建议）；实施前实际打开官方模式页核实，APG 以 W3C Software and Document License 发布，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/search-suggest-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；资产名录为虚构演示数据，不联网、不保存。分组派生、高亮区间合并与序号竞态为自写，服务端建议与持久化取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构名录 30 条，多关键词「与」语义即时过滤，`highlightMatches` 合并命中区间后以 `mark` 高亮（文本节点插入、不拼 HTML）；空查询给最近搜索与热门词，输入后给命中的最近与匹配结果；上下键跨组循环、Home/End、Enter 确认写入最近搜索（去重置顶、上限 8）、Esc 关闭保留输入再按清空、最近项 Delete 单删与整组清空；防抖与模拟异步延迟/抖动可调，`runSearch` 序号校验丢弃乱序过期结果并计数，输入法组合期间不搜索不确认，aria-expanded/activedescendant/live、响应式、prefers-reduced-motion。与封闭清单单选、命令浮层、触发补全的区别是分组搜索建议与竞态状态机。
- 优先精调：防抖与延迟默认值、分组顺序与结果上限、高亮强度、最近搜索上限与删除入口、键盘循环与 Esc 行为。
- 授权边界：仅参考交互方向，**没有复制 APG 示例源码**，未引入其依赖；分组、高亮与竞态代码为独立实现。
- 链式内嵌第 35 轮（2026-12-07，主题：搜索交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 42. [日历月视图 · 跨周拖选建日程与事件条排布](../demos/curated/month-calendar-lab/index.html)

- 来源：[FullCalendar 月视图（dayGridMonth）](https://fullcalendar.io/docs/month-view) 与 [selectable 拖选](https://fullcalendar.io/docs/selectable) 方向（月历网格含相邻月填充日、拖拽高亮多日选区、跨天事件条跨格渲染）；实施前实际打开官方文档核实，上游为 MIT 许可证，复用已注册参考项目 `ref-fullcalendar-fullcalendar`。
- 文件：`demos/curated/month-calendar-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；日程为虚构演示数据，不保存。网格生成、周分段与 lane 排布为自写，日期模型与溢出取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构一个月 14 个事件，`monthGrid` 生成 6 周网格含填充日，`layoutWeek` 把跨天事件按周裁剪分段、贪心分 lane，同日堆叠超过上限（2–4 条可调）折叠为「+N 更多」整周展开；指针跨周拖选、键盘方向键移动焦点日与 Shift 扩选共用 `setSelection`，Enter 或按钮在选区创建日程，点事件条看详情可删除，创建/删除可撤销；月份切换、今天定位、周起始周一/周日、填充日显隐，grid 语义、aria-selected/aria-live、响应式、prefers-reduced-motion、触摸可用。与周网格分钟定位、任务依赖排期、日期选择器的区别是月视图事件排布与溢出折叠状态机。
- 优先精调：每格显示上限与溢出展开方式、分类色与续接标记、拖选高亮层级、周起始默认、窄屏标题截断。
- 授权边界：仅参考交互方向，**没有复制或移植 FullCalendar 源码**，未引入其依赖；网格、排布与拖选代码为独立实现。
- 链式内嵌第 36 轮（2026-12-07，主题：日历交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 43. [订单状态时间线 · 物流节点、异常标记与预计到达](../demos/curated/order-timeline-lab/index.html)

- 来源：[Carbon Design System · Status indicators](https://www.carbondesignsystem.com/building-blocks/core/patterns/status-indicators) 的状态指示方向（符号、形状、颜色、文字至少三要素齐备，异常取最高关注色）；实施前实际打开官方模式页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/order-timeline-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；订单为虚构演示数据，不联网、不保存。状态派生与预计到达推导为自写，事件流合并与时效估算取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构订单 7 个物流节点，唯一状态 `state`（当前下标、异常、展开集合），`nodeState` 单入口派生已完成/进行中/待发生/异常，状态同时用 ✓/●/!/○ 符号、文字芯片与颜色表达；`etaTime` 单入口推导预计到达，注入延误或退回顺延 ETA（退回额外加回程时长），延误滑杆 2–48 小时实时调整，恢复正常回到原计划；模拟推进一站、自动推进、异常中禁止推进，节点详情逐个/全部展开收起，进度条与剩余时长同源读数，键盘上下移动节点、Enter 展开、Home/End 跳首尾，aria-current/aria-expanded/aria-live、响应式、prefers-reduced-motion。与通知已读管理、用户分步填写、多任务排期的区别是单订单履约节点状态机与异常顺延。
- 优先精调：异常与完成色对比、延误范围与退回额外时长、详情默认展开策略、自动推进间隔、窄屏时刻列换行。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 37 轮（2026-12-07，主题：订单交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 44. [价格区间双滑杆 · 直方图联动与输入同步](../demos/curated/price-range-lab/index.html)

- 来源：[W3C APG Slider (Multi-Thumb) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/) 的双手柄方向（模式页以商品搜索最低/最高价为例：手柄不可互相越过、依赖的 `aria-valuemin`/`aria-valuemax` 随对方手柄更新、每个手柄独立进入 Tab 序列）；实施前实际打开官方模式页核实，APG 以 W3C Software and Document License 发布，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/price-range-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；商品价格为固定种子虚构数据，不联网、不保存。约束收口、直方图重叠填充与输入同步为自写，刻度与聚合取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构 240 件商品价格分布直方图（分箱 20/40/50 可调），跨界箱按与区间的重叠比例填充；`setRange` 单入口收口吸附（¥1/10/25/50）、钳制与最小间隔（0–200 可调），锚端退让、双手柄不可交叉；指针拖手柄、拖区间带整体移动、点轨道跳最近手柄，键盘方向键步进、Shift 大步、PageUp/PageDown ±100、Home/End 到允许边界；最低/最高价输入框双向同步并校验（非法就地报错不改区间），预设区间与清除，命中计数/占比/中位价与样本清单同步，aria 双 slider 语义、aria-live、响应式、prefers-reduced-motion、触摸可用。与时间裁剪双端滑杆、数据刷选、多维筛选的区别是价格分布直方图与双手柄约束、数值输入同步状态机。
- 优先精调：吸附与最小间隔默认值、分箱数与重叠填充强度、手柄标签显隐取向、预设划分、窄屏输入行换行。
- 授权边界：仅参考交互方向，**没有复制 APG 示例源码**，未引入其依赖；约束、渲染与同步代码为独立实现。
- 链式内嵌第 38 轮（2026-12-07，主题：电商筛选实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 45. [座位图选座 · 分区定价、连座推荐与锁定倒计时](../demos/curated/seat-map-lab/index.html)

- 来源：[W3C APG Grid Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) 的复合控件键盘模型（整个网格只有一个 Tab 停靠点、方向键逐格移动、Home/End 跳行首尾）；实施前实际打开官方模式页核实，APG 以 W3C Software and Document License 发布，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/seat-map-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；座位、价格与他人抢座均为虚构演示数据（固定种子、本地模拟），不联网、不保存、不真下单。连座搜索、锁定生命周期与模拟抢座为自写，库存与推荐取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构影院 8 排 134 座，前排区 ¥42、中央区 ¥68、后排区 ¥48，两条过道分三段、排面弧形；座位可选/已售/他人锁定/已选/我的锁定五态（符号、纹理与文字共同表达），`findBestRun` 按人数找同排同段不跨过道的连座并高亮推荐（偏好中央排与居中），一键选推荐，选座上限拦截并播报；确认后锁定倒计时（30/60/120 秒可调）过期自动释放，模拟支付转已售；模拟他人抢座随机锁定/售出/释放且不碰我的已选与锁定；总价与座位芯片实时汇总，键盘方向键网格漫游、Home/End、Enter/空格选座，grid 语义、aria-pressed/aria-live、响应式横滚、prefers-reduced-motion、触摸可用。与航班座舱选座、授权矩阵、地图聚类的区别是影院分区定价、连座推荐、锁定倒计时与抢座状态机。
- 优先精调：分区与价格、推荐评分权重、选座上限与连座人数默认值、锁定秒数与临期提醒、模拟抢座频率、窄屏座位尺寸。
- 授权边界：仅参考交互方向，**没有复制 APG 示例源码**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 39 轮（2026-12-07，主题：票务交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 46. [优惠券促销试算 · 满减叠加、门槛进度与最优组合](../demos/curated/coupon-promo-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单控件组合与状态反馈方向（模式由多个组件组合解决一个用户需求，不可用状态要给出可感知的原因）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/coupon-promo-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；商品、价格与优惠均为虚构演示数据，不联网、不保存、不真下单。试算、冲突判定与最优求解为自写，金额口径与规则取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构购物车 8 件商品勾选/改数量实时试算，8 张优惠（品类券、折扣券、满减两档、会员日券、免邮券）；门槛按优惠前适用金额判定，未达门槛带进度条、差额与凑单提示（勾选哪件可凑满），勾选后凑满自动生效；同组限一张与跨组互斥由 `togglePromo` 单入口拦截并说明原因、提供一键替换；试算顺序固定为品类/折扣券 → 满减 → 免邮，明细逐项列示，金额全程整数分；一键最优枚举全部合法组合取应付最低并报告再省多少，键盘全用原生复选框与按钮、aria-live 播报应付、响应式、prefers-reduced-motion。与价格筛选、多维筛选、公式求值的区别是促销规则组合状态机。
- 优先精调：满减档位梯度、互斥分组划分、试算顺序口径、凑单推荐策略、窄屏排布。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；试算与渲染代码为独立实现。
- 链式内嵌第 40 轮（2026-12-07，主题：电商试算实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 47. [健身活动环 · 三环进度、周趋势与目标调整](../demos/curated/activity-rings-lab/index.html)

- 来源：[Carbon Design System · Simple charts](https://v10.carbondesignsystem.com/data-visualization/simple-charts/) 的数据可视化方向（柱状图比较离散值与趋势、仪表/计量类图表表达进度）；实施前实际打开官方页面核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/activity-rings-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；一周活动为虚构演示数据，不连接设备、不保存、不作医疗建议。三环几何、趋势与目标试算为自写，健康数据与时区取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构一周活动、锻炼、站立三指标，SVG 三环同屏，`ringSegments` 把完成率拆为第一圈与第二圈亮细线，超 100% 绕圈呈现且百分比不封顶；日期切换同步三环与指标明细，周趋势柱按当前目标缩放并带 100% 目标虚线；三项目标滑杆调整后整周完成率、全达标天数与截至今天连续达标立即重算；模拟今日推进与自动推进、重置，数据表提供非视觉等价读数，键盘方向键切换日期，progressbar 语义、aria-live、响应式、prefers-reduced-motion。与图表刷选、日期热力、订单时间线的区别是活动环目标状态机与超额呈现。
- 优先精调：三环线宽与第二圈辨识度、目标范围与步长、趋势纵轴上限、推进步长与节奏、窄屏排布。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图表库**，未引入其依赖；几何、状态机与渲染代码为独立实现。
- 链式内嵌第 41 轮（2026-12-07，主题：健康数据实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 48. [播客播放队列 · 拖拽排序、倍速与睡眠定时](../demos/curated/podcast-queue-lab/index.html)

- 来源：[Carbon Design System · Status indicators](https://www.carbondesignsystem.com/building-blocks/core/patterns/status-indicators) 的状态指示方向（状态须由符号、形状、颜色、文字中至少三要素共同表达，列表场景用形状指示加文字标签）；实施前实际打开官方模式页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/podcast-queue-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；单集、节目与播放进度均为虚构演示数据，播放为本地模拟推进，不加载音频、不联网、不保存。队列状态机与渲染为自写，时钟与持久化取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构播客队列 7 集，拖拽把手或 Alt+方向键排序，置顶移到当前集之后、稍后播移到队尾、移除可撤销；`advancePlayback` 单入口模拟推进，播完标记已播并自动下一集携带余量，章节点击定位、快退/快进与进度条拖动共用 `seekTo`；倍速四档实时重算剩余聆听时长，睡眠定时按模拟聆听秒数倒计时到时暂停、「本集结束」播完不自动下一集；下载模拟推进，状态芯片符号加文字双表达，键盘空格播放/暂停、[ ] 步进、Delete 移除，aria-live 播报，响应式、prefers-reduced-motion。与波形选区、通知已读、看板列间流转的区别是播放队列状态机与睡眠定时联动。
- 优先精调：拖拽插入指示与把手热区、睡眠定时档位与到时文案、倍速对剩余时长读数的呈现、状态芯片密度、窄屏行操作排布。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 42 轮（2026-12-07，主题：音频队列实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 49. [智能家居场景 · 设备联动、场景触发与能耗汇总](../demos/curated/smart-home-lab/index.html)

- 来源：[Home Assistant 前端](https://github.com/home-assistant/frontend) 的实体状态、场景（scene）与自动化（automation）方向；实施前核实官方贡献者许可页，Home Assistant 代码（含前端）为 Apache-2.0，新注册参考项目 `ref-home-assistant-frontend`。
- 文件：`demos/curated/smart-home-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；三房间十三台设备、场景、规则与能耗均为虚构演示数据，不连接真实家居、不联网、不保存。场景/自动化/能耗状态机为自写，功率模型与离线降级取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构客厅/卧室/书房十三台设备（灯光亮度与色温、空调温度、窗帘开合、智能插座），开关用 `role="switch"`、参数用原生滑杆，状态以开关位置、符号芯片与文字共同表达；回家/观影/睡眠/离家四个场景一键应用（数字键 1–4 亦可），`applyScene` 逐台写入并逐台记日志，卧室窗帘与氛围灯带离线跳过并说明，`sceneMatches` 派生当前生效场景高亮，应用可撤销；五条自动化规则可启停，模拟日落/无人/湿度/高温/回家传感器事件触发，规则停用时只记日志不执行；`devicePower` 按额定功率与状态系数汇总总功率、房间功率与最大耗电设备，今日用电随模拟时钟累计、电价可调，aria-live 播报、响应式、prefers-reduced-motion。与授权矩阵、通知已读、健康目标的区别是设备场景状态机与能耗联动。
- 优先精调：场景目标组合与高亮判定口径、离线跳过提示显著程度、自动化规则集合与模拟入口排布、能耗模型系数、窄屏房间列数。
- 授权边界：仅参考交互方向，**没有复制 Home Assistant 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 43 轮（2026-12-07，主题：智能家居实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 50. [抽奖转盘 · 概率公示、保底计数与结果历史](../demos/curated/prize-wheel-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的状态反馈方向（操作结果须有明确、即时的反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/prize-wheel-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；奖项、权重与次数均为虚构演示数据，无真实奖品、无付费入口、不联网、不保存。抽奖状态机与转盘渲染为自写，结果先定与保底口径写在同目录 `DESIGN.md`。
- 当前能力：虚构 7 个奖项按权重分扇区（权重和 100，公示概率即权重百分比），`drawPrize` 先抽定结果、`targetRotation` 算停靠角，转盘减速动画只是呈现；连续未出史诗及以上达到阈值（5–20 可调）时下一抽保底必出且只在史诗及以上奖池内按权重抽，进度条与注脚明示保底使长期实际概率略高于公示；次数余额、做任务补次数、结果历史（保底触发标注）、公示与实际抽中对照表，动画期间防重复点击，空格抽奖、aria-live 播报，响应式、prefers-reduced-motion 直接出结果。与促销试算、选座锁定、目标进度的区别是概率抽奖与保底状态机。
- 优先精调：权重分布与窄扇区标签、保底阈值与提示文案、旋转时长与减速曲线、结果反馈显著程度、窄屏堆叠顺序。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 44 轮（2026-12-07，主题：抽奖交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 51. [航班值机 · 选座、行李额度与登机牌](../demos/curated/flight-checkin-lab/index.html)

- 来源：[W3C APG Grid Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) 的复合控件键盘模型（整个网格只有一个 Tab 停靠点、方向键逐格移动、Home/End 跳行首尾）；实施前实际打开官方模式页核实，APG 以 W3C Software and Document License 发布，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/flight-checkin-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；航班、乘客、座位占用与费用均为虚构演示数据（固定种子），不真值机、不联网、不保存。流程状态机与座位渲染为自写，库存与签发取舍写在同目录 `DESIGN.md`。
- 当前能力：四步值机流程（确认行程与声明、选座、行李额度、确认与登机牌），`validateStep`/`goStep` 逐步校验、已完成步可点回、未到达步禁用；机舱 14 排 3-3 布局，加大腿部空间/紧急出口/前排优选/标准四分区定价，选座或随机分配二选一，出口排须确认协助条件；行李增购重量与额外件步进试算、单件 50kg 上限拦截；确认后生成登机牌（虚构条码占位、登机口、序号）并锁定选座，可取消值机重办；值机截止倒计时模拟、费用侧栏同源汇总，座位图 grid 语义与方向键漫游跳过已占用，aria-live 播报，响应式、prefers-reduced-motion。与座舱选座组件、影院连座锁定、通用分步表单的区别是值机流程状态机。
- 优先精调：分区排号与选座费、出口排确认显著程度、机舱图窄屏取向、行李档位与单价、登机牌信息层级。
- 授权边界：仅参考交互方向，**没有复制 APG 示例源码**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 45 轮（2026-12-07，主题：航班交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 52. [宠物领养 · 条件筛选、收藏对比与申请进度](../demos/curated/pet-adoption-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选与表单状态反馈方向（模式由多个组件组合解决一个用户需求，筛选增删数据集、状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/pet-adoption-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；宠物、费用与审核均为虚构演示数据，头像为内嵌 SVG 占位，不真申请、不联网、不保存。筛选、对比与申请状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构名录 12 只，物种/年龄组/体型多选芯片、性格单选、只看收藏、适合公寓多维筛选（同维度或、跨维度与），五种排序默认等待最久优先；收藏短名单上限 6 只、对比上限 2 只超限拦截播报，Esc 清空对比；两只并排对比表差异行高亮；领养申请四步（选择宠物、演示档案、居住条件、确认承诺）逐步校验，含模拟档案编号、陪伴时长与需大空间宠物对公寓的匹配拦截，提交全步复检；审核五阶段模拟推进/自动推进/撤回，进度条与节点同源，aria-live 播报、响应式、prefers-reduced-motion。与通用组合筛选、搜索建议、通用分步表单的区别是领养状态机。
- 优先精调：筛选维度组合与默认排序、收藏/对比上限与超限提示、对比表行项与差异高亮、申请校验严格度、审核阶段与推进节奏。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 46 轮（2026-12-07，主题：宠物交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 53. [在线问诊 · 排队候诊、图文问诊与处方单](../demos/curated/telehealth-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单、通知与加载状态反馈方向（模式由多个组件组合解决一个用户需求，等待过程与状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/telehealth-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；科室、医生、药品与费用均为虚构演示数据，医生回复由本地脚本模拟，不作医疗建议、不下诊断，不联网、不保存。队列、脚本问诊与试算状态机为自写，调度与合规取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构四科室八位医生，科室芯片筛选，离线禁用、忙碌人均耗时更长；`startQueue` 入队、`tickQueue` 单入口递减前方人数（自动/手动/速度档），预计等待 = 前方人数 × 人均分钟，归零 `admitPatient` 接诊，前方为 0 直接接诊，Esc 或按钮取消排队；四段脚本图文问诊，快捷回复与固定口令共用 `sendMessage` 推进阶段，可预选取药方式或提前结束；`finishConsult` 生成虚构处方单（只列规格数量金额、无用法用量），`computeBill` 整数分汇总问诊费、药品与取药费，自取/配送/加急切换重算、确认后锁定，aria-live 节流播报、响应式、prefers-reduced-motion。与对话动效、通知已读、履约节点的区别是候诊队列、脚本问诊与处方试算状态机。
- 优先精调：医生卡信息密度与预计等待口径、候诊推进节奏与播报节流、脚本阶段与快捷回复措辞、处方卡片层级与取药排布、窄屏堆叠顺序。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 47 轮（2026-12-07，主题：医疗交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 54. [二手验机 · 验机报告、成色分级与议价出价](../demos/curated/secondhand-inspection-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/secondhand-inspection-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；商品、验机结果与卖家回应均为虚构演示数据，卖家还价由本地脚本模拟，不真交易、不联网、不保存。成色、议价与担保状态机为自写，签发与托管取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构二手手机验机报告 13 项，逐项通过/瑕疵/异常与扣分，瑕疵点位在机身 SVG 示意上编号并与报告行双向定位；`inspectionScore`/`gradeFor` 派生成色分级，`referenceRangeCents` 派生参考价区间；金额全程整数分，`parseOfferCents`/`validateOffer` 出价校验（非法报错、不低于标价警告、低于底价警告）；`sellerRespond` 模拟卖家还价（让步幅度与最多轮次可调，底价之上差距小或最后一轮接受，低于底价最后一轮拒绝关闭），接受还价或出价成交后进入担保交易四步逐步推进，可重新议价，aria-live 播报、响应式、prefers-reduced-motion。与促销试算、价格筛选、履约节点的区别是验机成色派生与双边议价状态机。
- 优先精调：验机项与扣分权重、成色分档阈值、参考价折算口径、底价与让步幅度默认值、点位示意与报告联动。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 48 轮（2026-12-07，主题：二手交易实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 55. [在线课程 · 学习进度、章节解锁与测验反馈](../demos/curated/online-course-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/online-course-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；课程、课时与题目均为虚构演示数据，不真上课、不联网、不保存。解锁、判分与进度状态机为自写，服务端与证书取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构课程四章十二节，演示和图文课含 8 个可拖动的原创 SVG 图解，支持慢放与减少动效步进；`chapterUnlocked` 检查全部前置章节，取消完成会重新锁定但保留记录；测验单选即时判分与解析、答错可重答，`submitQuiz` 记录最高分（只升不降），达到及格线本节完成；`courseProgress` 同源派生进度条、百分比与计数，继续学习定位首个未完成课时，全部完成生成结业卡片含各测验最高分，键盘方向键在已解锁课时间漫游，aria-live 播报、响应式、prefers-reduced-motion。与树形勾选、分步表单、健康目标的区别是课程进度状态机。
- 优先精调：章节与课时构成及跳章规则、测验题量与及格线、即时解析时机、目录信息密度与锁定文案、结业卡片层级。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 49 轮（2026-12-07，主题：教育交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 56. [租房看房 · 房源筛选对比与预约时段](../demos/curated/rental-viewing-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选与表单状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 模式即增删数据集条目的机制）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/rental-viewing-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；房源、租金、经纪人与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真预约、不联网、不保存，户型图为内嵌 SVG 占位。占用判定与预约状态机为自写，服务端库存取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构房源名录 12 套，区域/户型/朝向多选芯片、租金区间单选、只看收藏/只看电梯筛选（同维度或、跨维度与），五种排序；收藏短名单上限 6 套、对比上限 2 套超限拦截播报，两套并排对比 11 行差异高亮含单价与首期付款；看房日期未来五天、每日六个时段，`slotState` 三源合并判定占用（固定种子预置、脚本模拟他人、我的预约），确认前复检、被抢约就地报错，取消预约释放时段；金额全程整数分，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与通用组合筛选、领养筛选对比、月历事件排布的区别是看房预约状态机。
- 优先精调：筛选维度与租金分档、收藏/对比上限与对比行构成、时段粒度与占用密度、预约卡层级与取消文案、户型占位图表达。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 50 轮（2026-12-07，主题：租房交互实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 57. [私教约课 · 教练时段、课包消耗与取消规则](../demos/curated/personal-training-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；不可用状态要给出可感知的原因）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/personal-training-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；教练、排班、课包与他人占用均为虚构演示数据，他人取消由本地脚本模拟并明确标注，不真约课、不联网、不保存。时段、课包与候补状态机为自写，库存与预付资金取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构四位教练未来七天排班（每日六个时段、每周休息一天），`slotState` 单入口判定可约/已满/我的已约/我的候补/休息/已过五态并以文字加纹理双表达；约课扣减课包 1 节、余额为 0 或课包过期拦截并说明，满员加入候补不扣课，`simulateOthersCancel` 模拟他人取消时 `promoteWaitlist` 自动递补并扣课（课包不可用则释放候补）；取消按距开课时长与可调提前时长（4/12/24 小时）判定返还或爽约扣课且在课程卡预先明示；模拟时钟可推进验证已过禁用、晚取消与课包过期，课包到期提醒横幅、续费三档整数分试算与模拟购买顺延有效期，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与健康目标进度、看房时段占用、选座锁定的区别是课包消耗状态机。
- 优先精调：免费取消提前时长默认值与爽约提示、候补递补确认窗口呈现、排班粒度与已满预置密度、到期提醒阈值与续费档位、窄屏排班表横滚。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 51 轮（2026-12-07，主题：健身服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 58. [在线会议 · 入会等候、参会者网格与屏幕共享控制](../demos/curated/online-meeting-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；通知是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/online-meeting-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；会议、参会者与聊天均为虚构演示数据，他人发言、举手、入离会与聊天由本地脚本模拟并明确标注，不真入会、不访问真实摄像头/麦克风、不联网、不保存。阶段机与控制状态机为自写，信令与媒体授权取舍写在同目录 `DESIGN.md`。
- 当前能力：阶段机 `preview → waiting → meeting → left`，入会预览开关麦克风/摄像头并带入会中、名称为空拦截，等候室主持人放行进度模拟可取消；参会者我 + 11 位虚构他人（初始 8 位在场），网格发言描边高亮、举手/静音/共享图标与文字多重表达，每页 4/6/9 人分页且离会后页码钳制；控制条静音/视频/共享/举手/聊天/离开，共享互斥（他人共享时我的共享禁用并说明，共享者离会自动结束），共享时主舞台切虚构幻灯片、网格收为条带；`tickSimulation` 脚本轮换发言、举手、聊天、入离会与主持人共享，自动推进可开关、减少动效默认关；聊天侧栏未读徽标、打开清零，离开二次确认，快捷键 M/V/S/H/C，aria-live 节流播报、响应式。与文档协作在场、对话动效、通知已读的区别是会议控制状态机。
- 优先精调：每页人数与发言者置顶策略、等候放行节奏与被拒绝呈现、共享条带人数与主画面比例、未读播报节流与举手提醒、窄屏控制条与聊天堆叠。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 52 轮（2026-12-07，主题：在线会议实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 59. [家政保洁 · 服务试算、时段预约与阿姨派单](../demos/curated/housekeeping-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/housekeeping-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；服务、阿姨与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真下单、不联网、不保存。时长推导、试算与派单状态机为自写，服务端占用取舍写在同目录 `DESIGN.md`。
- 当前能力：日常/深度/开荒三类服务，面积滑杆与户型推导建议时长（`suggestedHours`，可 ±0.5 小时调整），附加项擦窗/冰箱/油烟机/空调按台/衣柜整理增减实时试算（`computeQuote` 整数分逐项明细）；未来五天每日六个时段，`slotState` 三源合并判定占用（固定种子预置、脚本模拟他人、我的订单）并拦截开始后超过 21:00 的时段，下单确认前复检被抢约报错；派单中推进后按专长、评分与距离匹配阿姨（`assignCleaner`），改期取消按距开始时长判定免费、20% 费用或不可取消，模拟时钟可推进验证，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与看房时段占用、课包消耗、促销试算的区别是服务时长试算与派单状态机。
- 优先精调：建议时长系数与户型修正、附加项构成与空调台数上限、时段粒度与占用密度、派单匹配权重与阿姨卡层级、改期取消费用提示。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 53 轮（2026-12-07，主题：家政服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 60. [汽车保养 · 保养项目试算、门店时段与工单进度](../demos/curated/car-maintenance-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/car-maintenance-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；车型、门店、价格、保养记录与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真下单、不联网、不保存。到期推导、试算与工单状态机为自写，服务端占用取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构三款车型与里程滑杆，十个保养项目按周期与上次记录推导已逾期/即将到期/正常三态（`itemStatus`/`dueItems`）并默认勾选到期项，勾选增减实时试算配件与工时（`computeQuote` 整数分逐项明细，配件乘车型系数、工时按门店费率）；三家门店工时费率与工位容量不同，未来五天每日五个时段，`slotState` 三源合并判定占用（固定种子预置、脚本模拟他人、我的工单）并拦截施工超过 18:00 的时段，下单确认前复检被抢约报错；工单按接车/检测/施工/质检/交车模拟推进（`advanceWorkOrder`），检测增项确认或拒绝并重算总价，接车前免费取消改期、接车后拦截，模拟时钟可推进验证，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与保洁时长试算派单、物流履约节点、验机报告的区别是保养周期推导与工单状态机。
- 优先精调：保养周期与即将到期提醒里程、车型配件系数与门店工时费率、工位容量与占用密度、检测增项构成与确认文案、工单阶段粒度。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 54 轮（2026-12-07，主题：汽车服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 61. [复诊配药 · 续方审核、医保结算与配送跟踪](../demos/curated/prescription-refill-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/prescription-refill-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；处方、药品、医生、药师、医保参数与配送均为虚构演示数据，审核与配送由本地脚本模拟，不作医疗建议、不下诊断、不写用法用量，处方不能凭此购药，不联网、不保存。审核、结算与配送状态机为自写，医疗与医保合规取舍写在同目录 `DESIGN.md`。
- 当前能力：三张虚构历史处方（有效、临近截止、已过期），药品勾选与数量步进受历史上限约束；`submitRefill`/`advanceReview` 模拟药师审核，`reviewOutcome` 对未选药品、处方过期、清单版本不一致与缺少审核附件的情景给出驳回说明，修改可重提，通过后可在结算前撤回；`computeSettlement` 整数分试算甲类全额、乙类先自付 20%、自费不计入的医保基数，依次扣剩余起付线、按职工/居民医保比例报销并受统筹封顶线限制，配送费不计入医保；审核通过后 `confirmOrder` 冻结结算快照，自取、普通与加急配送分别推进阶段，待配药可取消，aria-live 播报、响应式、prefers-reduced-motion。与首诊问诊、促销试算、物流履约的区别是续方审核与医保结算状态机。
- 优先精调：处方有效期与临近截止阈值、药品类别先自付比例与数量上限、医保比例与起付/封顶档位、驳回原因与重新问诊文案、配送阶段与取消窗口。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 55 轮（2026-12-07，主题：医疗结算实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 62. [宠物寄养 · 房型预订、喂养日报与接送安排](../demos/curated/pet-boarding-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；不可用状态要给出可感知的原因）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/pet-boarding-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；宠物、房型、价格与余量均为虚构演示数据，他人预订由本地脚本模拟并明确标注，不真预订、不联网、不保存。适配、余量与订单状态机为自写，库存与准入取舍写在同目录 `DESIGN.md`。
- 当前能力：三只虚构宠物档案（疫苗有效/临近到期/已过期三态），房型按物种与体重上限适配判定（`roomFits`，不适配禁用并说明，切换宠物自动切适配房型）；入住日期与晚数推导离店日，余量按每晚占用三源合并取最小值（`remainingRooms`），满房拦截、模拟他人预订占房；附加服务按晚/整段计价、长住满 7 晚房费 9 折、接送三档与定金 30% 整数分试算（`computeQuote`）；预订后模拟入住、逐日生成喂养日报（`dailyReport`）、期满待接回与结清尾款，取消费用按距入住时长三档判定且订单卡预先明示，模拟时钟可推进验证，aria-live 播报、响应式、prefers-reduced-motion。与领养筛选对比、看房时段占用、保洁时长派单的区别是寄养按晚库存与喂养日报状态机。
- 优先精调：房型容量与体重上限、长住折扣门槛、附加服务构成与计价口径、取消阶梯阈值、日报字段与生成节奏。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 56 轮（2026-12-07，主题：宠物服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 63. [健身直播课 · 课表预约、弹幕互动与跟练进度](../demos/curated/fitness-live-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/fitness-live-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；教练、课程、弹幕与观看人数均为虚构演示数据，他人弹幕由本地脚本模拟并明确标注，不真直播、不采集音视频、不联网、不保存。课表三态、弹幕与跟练状态机为自写，流媒体与审核取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构五节课，`classStatus` 由模拟时钟派生未开播/直播中/回放三态，未开播可 `toggleReserve` 预约提醒，`advanceClock` 推进到开播时播报、直播结束转回放；`tickDanmaku` 按密度档位（稀疏/适中/密集）脚本模拟弹幕滚动，`sendDanmaku` 发送自己的弹幕并经 `containsBlocked` 屏蔽词拦截计数，回放不可发送，弹幕可关闭、自动模拟可开关；跟练动作逐个 `completeMove` 推进，`followProgress` 同源派生进度条，全部完成 `checkIn` 生成打卡卡片；aria-live 节流播报关键事件，响应式、prefers-reduced-motion 时弹幕静止列表呈现。与会议控制、播放队列、私教约课的区别是直播弹幕与跟练状态机。
- 优先精调：课表构成与开播偏移、弹幕密度档位与轨道速度、屏蔽词表与拦截文案、跟练动作构成与打卡条件、静止列表条数。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 57 轮（2026-12-07，主题：直播互动实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 64. [搬家服务 · 物品估价、车辆调度与搬运进度](../demos/curated/moving-service-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/moving-service-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；物品、车型、师傅与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真下单、不联网、不保存。体积估价、试算与调度状态机为自写，服务端库存取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构物品清单十类增减数量，`totalVolume`/`totalWeight` 推导总体积与总重量，`recommendedVehicle` 推荐同时满足容积与载重的最小车型，装载率进度条同源派生，选小车型或超过最大车型时 `orderBlocker` 超载拦截并说明改选或拆分；起终点楼层/电梯与距离附加费、钢琴专项费、附加服务整数分逐项试算（`computeQuote`，定金 20%）；未来五天每日四时段、每时段两支车队，`slotState` 三源合并判定占用（固定种子预置、脚本模拟他人、我的订单）并拦截预计超过 20:00 完工的时段，下单确认前复检被抢约报错；派单按钢琴/打包专长与评分距离匹配车队（`assignCrew`），搬运按打包/装车/运输/卸货/验收五阶段推进（`advanceMove`），改期取消按距开始时长判定免费或 20% 费用、开始打包后拦截，模拟时钟可推进验证，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与保洁时长派单、保养工单、物流履约节点的区别是体积估价与车辆调度状态机。
- 优先精调：物品构成与单件体积重量口径、车型容量与起步价、楼层与超里程费率、时段粒度与车队容量、取消阶梯阈值。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 58 轮（2026-12-07，主题：搬家服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 65. [在线法律咨询 · 律师筛选、咨询时段与文书进度](../demos/curated/legal-consult-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/legal-consult-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；律师、律所、费用与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不构成法律意见，不真咨询、不联网、不保存。筛选、试算与文书状态机为自写，服务端库存与执业合规取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八位律师，`filterLawyers` 按领域与执业年限下限筛选、`sortLawyers` 四种排序，所选律师不在结果中时保留试算并提示；咨询费由基准价、方式系数（图文/电话/视频）与时长折扣（30/60/90 分钟）整数分试算（`computeQuote`），附加文书（合同审查/律师函/起诉状）固定价单列；未来五天每日五时段按律师独立占用，`slotState` 三源合并判定（种子预置、模拟他人、我的预约），下单复检被约走报错；`advanceConsult` 推进咨询三阶段，含文书时材料清单全部勾选后 `advanceDoc` 推进初稿/修订/定稿；改期取消按距开始时长判定免费或咨询费 20%（文书费全额退）、咨询开始后拦截，模拟时钟可推进验证，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与问诊排队处方、领养筛选申请、物流履约节点的区别是律师咨询计费与文书状态机。
- 优先精调：律师构成与基准费率、方式系数与时长折扣、文书类型与材料清单、时段粒度与占用密度、取消阶梯阈值。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 59 轮（2026-12-07，主题：法律服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 66. [婚礼策划 · 预算分配、供应商排期与筹备清单](../demos/curated/wedding-planning-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/wedding-planning-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；供应商、价格与档期均为虚构演示数据，他人预订由本地脚本模拟并明确标注，不真预订、不联网、不保存。预算分配、档期与清单状态机为自写，服务端库存取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构婚期（距婚期 90 天）与总预算滑杆，六个品类占比滑杆分配，`allocTotalPct` 汇总提示超分/未分完，`categoryBudgetCents` 与已订金额对比派生正常/接近上限/超支三态（`budgetStatus`）；十二家供应商按品类筛选，婚期档期 `supplierState` 三源合并判定（种子预置、模拟他人、我的预订），每品类最多订一家，`bookingBlocker` 拦截档期已约、品类已订与报价超品类预算（给出差额）；订金按比例整数分试算（`depositCents`），汇总已订/订金/尾款/剩余；筹备任务十二项按距婚期阶段分组勾选，模拟时钟推进后逾期高亮，aria-live 播报、响应式、prefers-reduced-motion。与促销试算、甘特排期、看板拖拽的区别是预算分配、供应商档期与筹备清单联动状态机。
- 优先精调：品类构成与默认分配占比、供应商报价与订金比例、超支预警阈值、筹备任务与阶段划分、总预算范围。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 60 轮（2026-12-07，主题：婚礼策划实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 67. [在线心理咨询 · 咨询师筛选、时段预约与偏好自评](../demos/curated/counseling-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/counseling-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；咨询师、机构、费用、时段与自评题目均为虚构演示数据，他人预约由本地脚本模拟并明确标注，自评不作诊断、不能替代专业评估，不真咨询、不联网、不保存。筛选、量表与预约状态机为自写，心理内容与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八位咨询师，`filterCounselors` 按擅长领域、流派与价格上限筛选，`sortCounselors` 四种排序；咨询费由基准价、方式系数（文字/语音/视频）与时长系数（30/50/80 分钟）整数分试算（`computeQuote`）；可选 8 题虚构访客的预约偏好自评逐题作答，`assessmentProgress` 派生进度、未答完提交拦截，`assessmentScore`/`assessmentBand` 按偏好分三档展示预约说明，改答案使旧结果失效，附带摘要默认关闭且只带分数与分级；未来五天每日五时段按咨询师独立占用，`slotState` 三源合并判定（种子预置、模拟他人、我的预约），下单复检被约走报错；`advanceSession` 推进咨询三阶段，改期取消按距开始时长判定免费或咨询费 20%、咨询开始后拦截，模拟时钟可推进验证，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与问诊排队处方、律师咨询文书、课程测验判分的区别是偏好自评与咨询预约状态机。
- 优先精调：咨询师构成与基准费率、方式系数与时长档位、预约偏好题目与说明详略、时段粒度与占用密度、取消阶梯与摘要附带同意口径。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 61 轮（2026-12-07，主题：心理服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 68. [装修报价 · 户型面积、材料档次与施工进度](../demos/curated/renovation-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/renovation-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；户型、单价、时段与施工记录均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真下单、不联网、不保存。报价与施工状态机为自写，勘测核价与增项留痕取舍写在同目录 `DESIGN.md`。
- 当前能力：四种户型与面积滑杆（40–180 ㎡）推导工程量，八个空间项目增减，`spaceAmountCents` 按人工 45% / 材料 55% 构成试算，清包只计人工、半包计人工加辅材、全包计全部材料，材料档次只放大材料部分（清包不受档次影响），`computeQuote` 整数分逐项明细加 6% 管理费、订金 30% 与每平米单价；量房时段 `slotState` 三源合并判定占用（种子预置、模拟他人、我的订单），下单冻结报价快照；施工六阶段（拆改/水电/泥木/油漆/安装/竣工验收）推进前须阶段验收，水电与泥木阶段各触发待确认增项，`confirmExtra` 计入总价、`rejectExtra` 不计价且都留痕；改期取消按距量房时长判定免费或订金 20%，施工开始后拦截，模拟时钟可推进验证，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与保洁时长派单、搬家体积估价、婚礼预算分配的区别是装修工程量报价与施工验收状态机。
- 优先精调：户型系数与面积范围、空间单价与占比、人工材料构成与档次倍数、阶段划分与增项触发点、取消阶梯与订金比例。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 62 轮（2026-12-07，主题：装修服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 69. [在线翻译 · 字数试算、译者匹配与译稿进度](../demos/curated/translation-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/translation-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；译者、单价与译文片段均为虚构演示数据，原文只在页面内存计数、不上传不保存。计数、试算、匹配与交付状态机为自写，保密与口径取舍写在同目录 `DESIGN.md`。
- 当前能力：原文输入实时统计计费字数（`countText`：汉字/假名/谚文逐字、英文单词、数字串各计 1，标点空格不计），不足 500 单位按 500 起算；五种语种方向单价、四种领域倍数、三档加急倍率整数分试算（`computeQuote`，含 12% 校对费）与预计交付小时推导（`estimatedHours`）；`matchTranslator` 按方向可用性、领域匹配、评分与产能匹配虚构译者，`simulateBusy` 模拟忙碌变化、无可用译者拦截下单；订单按匹配/接单/翻译/校对/交付推进，原文切最多四段逐段解锁模拟译文预览（`segmentList`/`deliveredSegments`），交付后返修上限 2 次并生成新版本，取消按阶段判定免费/30%/60%、交付后不可取消，aria-live 播报、响应式、prefers-reduced-motion。与字段映射导入、双栏差异对比、律师文书起草的区别是字数计费与译稿交付状态机。
- 优先精调：计费口径与最低起算单位、方向单价与领域倍数、加急倍率与处理速度、译者构成与匹配权重、分段数量与返修上限。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 63 轮（2026-12-07，主题：翻译服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 70. [家电维修 · 故障自检、师傅派单与维修进度](../demos/curated/appliance-repair-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/appliance-repair-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；家电、师傅、价格与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真下单、不联网、不保存。自检推导、试算与派单状态机为自写，安全与运营取舍写在同目录 `DESIGN.md`。
- 当前能力：五类家电各三种故障，每种故障三道自检题逐题作答，`diagnose` 按选项给可能原因计分排序，未答完预估区间取全部原因宽区间、答完收窄到最可能原因区间并标置信度，保修期内预估归零（`estimateRange` 整数分）；未来五天每日五时段，`slotState` 三源合并判定占用（种子预置、脚本模拟他人、我的订单），模拟时钟推进后已过禁用；下单后 `assignTechnician` 按专长、评分与距离派单，`advanceRepair` 推进待派单/已接单/师傅上门/检测确认/维修中/验收完成，检测配件报价（`partQuoteFor`，检测费抵扣口径）须 `confirmPart`/`rejectPart` 后才能推进，确认验收生成 180 天保修卡、拒绝仅收检测费；取消按阶段与距上门时长判定（`cancelFeeCents`），时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。页面显著提示涉及拆机用电请勿自行操作。与汽车保养工单、保洁时长派单、智能家居场景控制的区别是故障自检与维修派单状态机。
- 优先精调：品类故障构成与自检题目权重、原因参考区间与检测费抵扣口径、时段粒度与占用密度、派单匹配权重、取消阶梯与保修天数。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 64 轮（2026-12-07，主题：家电维修实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 71. [在线花店 · 花束定制、配送时段与贺卡留言](../demos/curated/florist-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式，Disabled states 用于完全移除组件的交互功能）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/florist-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；花束、价格、节日、时段与订单均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真下单、不联网、不保存。定制试算与时段容量状态机为自写，生鲜库存与贺卡隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：四种花束款式重置花材配方，按支数和包装绘制原创 SVG 花束并可独立复制，六种花材支数增减（`changeStems`/`totalStems`，成束 5–60 支、单种最多 30 支，进度条同源表达）；包装三档、附加项与同城加急，`computeQuote` 整数分逐项试算，演示节日溢价只放大花材部分（`festivalRate` ×1.5 / ×1.3），满 ¥299 免基础配送费；贺卡留言按码点计数、超过 60 字拦截下单（`validateCard`），用户文本经 `escapeHtml` 输出；未来七天每日四配送时段、每时段容量 3 单，`slotState` 三源合并判定占用（种子预置、脚本模拟他人、我的订单），模拟时钟推进后已过禁用；下单冻结快照后按待接单/制作中/已出库/配送中/已送达推进（`advanceOrder`），取消按阶段判定免费/30%/不可取消（`cancelFeeCents`），待接单可改期，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与促销试算、物流履约节点、保洁派单的区别是花束定制与配送时段容量状态机。
- 优先精调：款式配方与花材单价、成束支数范围与包装档位、节日溢价系数与免配送门槛、时段容量与占用密度、取消阶梯与贺卡字数上限。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 65 轮（2026-12-07，主题：花店零售实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 72. [宠物医疗 · 医院医生筛选、就诊预约与疫苗提醒](../demos/curated/pet-medical-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/pet-medical-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；宠物、医院、医生、价格与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不作诊断与用药建议，不真预约、不联网、不保存。到期推导、筛选与就诊状态机为自写，医疗与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：三只虚构宠物档案，`vaccineStatus` 以疫苗记录与模拟时钟派生已逾期/临近到期（≤30 天）/正常三态，`dueVaccines` 汇总需留意项，提醒开关按宠物独立（`toggleReminder`）并在推进时钟时播报；八位医生 `filterDoctors` 按科室与距离上限筛选、`sortDoctors` 按评分/距离/诊费排序，所选医生不在结果中时保留试算并拦截预约；就诊类型（疫苗按宠物品种计费/体检/门诊）与附加项整数分试算（`computeQuote`）；未来五天每日五时段按医生独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的预约），下单复检；`advanceVisit` 推进待就诊/候诊中/就诊中/已完成，疫苗就诊完成更新最紧迫一项到期记录，改期取消按距就诊时长判定免费或合计 20%、就诊开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与领养筛选申请、寄养房型日报、人类问诊排队处方的区别是宠物就诊预约与疫苗到期状态机。
- 优先精调：宠物构成与疫苗到期分布、临近到期阈值与提醒口径、医生构成与诊费梯度、就诊类型与附加项构成、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 66 轮（2026-12-07，主题：宠物医疗实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 73. [在线配镜 · 验光预约、镜框试戴与度数试算](../demos/curated/eyewear-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/eyewear-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；镜框、门店、价格与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不替代专业验光，不采集面部数据，不真下单、不联网、不保存。度数校验、厚度粗估与加工状态机为自写，验光与加工取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构镜框名录 10 款，`filterFrames` 按框型、材质与价格上限筛选，`sortFrames` 按评分、价格或重量排序，所选镜框不在结果中时保留试戴与试算并拦截下单；`frameSvg` 在抽象面部轮廓上预览四种框型与颜色，`fitAssessment` 以镜框总宽与手动演示脸宽比例派生偏窄、适配或偏宽；左右眼球镜、柱镜、轴位与瞳距可步进或直接录入，`validatePrescription` 校验范围、步进与轴位整数，柱镜为 0 时轴位禁用；`recommendedLens` 按较高眼等效度数推荐折射率，`edgeThicknessMm` 粗估各档最大厚度，`computeQuote` 整数分试算镜框、镜片、加工费、膜层、服务与配送；未来五天每日五时段按门店独立占用，`slotState` 三源合并判定（种子预置、模拟他人、我的订单），下单复检；`advanceOrder` 推进验光确认、镜片加工、装配、质检与已交付，改期取消按阶段与距验光时长判定，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与图片裁剪、二手验机、人类问诊的区别是度数录入校验、镜片厚度推导与配镜加工状态机。
- 优先精调：镜框构成与尺寸梯度、脸宽适配比例阈值、度数范围与步进校验、折射率推荐与厚度公式、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 67 轮（2026-12-07，主题：眼镜零售实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 74. [在线摄影 · 摄影师筛选、约拍档期与选片交付](../demos/curated/photography-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/photography-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；摄影师、套餐、档期与照片均为虚构演示数据，他人预约由本地脚本模拟并明确标注，选片展示九景、四种光线的内嵌 SVG 构图小样，不采集或上传真实照片，不真约拍、不联网、不保存。筛选、试算、档期与选片状态机为自写，合同与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八位摄影师，`filterPhotographers` 按风格与时薪上限筛选，`sortPhotographers` 按评分、时薪或拍摄场次排序，所选摄影师不在结果中时保留试算并拦截下单；三档套餐以时长、底片与精修配额区分，`computeQuote` 整数分试算拍摄费、周末加收 15%、附加服务与订金 30%；未来七天每日四时段按摄影师独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待拍摄/拍摄中/选片中，36 张 SVG 小样支持方向键导航、勾选精修与只看已选（`togglePhoto`/`selectionSummary`），超配额每张加修 ¥40 实时计费，`confirmSelection` 至少选 1 张提交后进入精修中、再推进已交付；改期取消按距拍摄时长判定免费或订单金额 20%、拍摄开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与图片裁剪、婚礼预算供应商档期、花束定制配送时段的区别是约拍档期、选片配额与精修交付状态机。
- 优先精调：摄影师构成与时薪梯度、套餐时长与精修配额、周末加收与加修单价、档期粒度与占用密度、取消阶梯与订金比例。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 68 轮（2026-12-07，主题：摄影服务实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 75. [在线乐器陪练 · 老师筛选、陪练时段与曲目进度](../demos/curated/music-practice-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/music-practice-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；陪练老师、曲目、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不采集真实音频，练习记录与课后反馈为脚本模拟，不真上课、不联网、不保存。筛选、试算、时段与曲目进度状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八位陪练老师，`filterTeachers` 按乐器、适合级别与单节价格上限筛选，`sortTeachers` 按评分、价格或陪练节数排序，所选老师不在结果中时保留试算并拦截预约，切换老师自动切同乐器曲目；单节时长 30/45/60 分钟系数与课时包 1/10/20 节折扣整数分试算（`computeQuote`），附加服务单列；未来五天每日五时段按老师独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的预约），下单复检；`advanceOrder` 推进待上课/陪练中/反馈中/已完成，反馈中生成脚本模拟课后反馈，完成扣减 1 节并显示课时包剩余；曲目小节勾选（`toggleSection`/`proficiency`）同源派生熟练度与进度条，`practiceCheckin` 须先勾选小节才可按 15/30/45 分钟打卡累计；改期取消按距上课时长判定免费或单节价 20%、陪练开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与课程章节测验、私教约课课包、播放队列的区别是陪练时段预约、课时包扣减与曲目小节进度打卡状态机。
- 优先精调：老师构成与单节价格梯度、时长系数与课时包折扣、曲目小节数与熟练度口径、时段粒度与占用密度、取消阶梯与打卡规则。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 69 轮（2026-12-07，主题：乐器陪练实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 76. [在线家教 · 老师筛选、试听预约与课时包](../demos/curated/tutoring-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/tutoring-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；家教老师、价格、时段与作业均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不采集真实学生信息，试听反馈为脚本模拟，不真上课、不联网、不保存。筛选、试算、试听转化与作业进度状态机为自写，库存与未成年人隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八位家教老师，`filterTeachers` 按学科、年级段与单节价格上限筛选，`sortTeachers` 按评分、价格或授课节数排序，所选老师不在结果中时保留试算并拦截预约与购买；免费试听 30 分钟，`bookTrial`/`advanceTrial` 推进待试听、试听中、反馈中（生成脚本模拟反馈）、试听完成，只有同老师试听完成后 `packageUnlocked` 才解锁课时包购买，未解锁只能试算；单节时长 60/90 分钟系数与课时包 10/20/40 节折扣整数分试算（`computeQuote`），附加服务单列，`buyPackage` 冻结金额与节数；未来五天每日五时段按老师独立占用、试听与正式课分开计占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的预约），下单复检；`bookLesson` 须已有同老师课时包，预约占用 1 节，`advanceLesson` 完成扣减 1 节；作业清单 `toggleHomework` 勾选，`homeworkProgress` 同源派生进度；改期取消按距上课时长判定，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与录播课程章节测验、乐器陪练曲目进度、心理咨询量表的区别是试听反馈解锁课时包与作业进度状态机。
- 优先精调：老师构成与单节价格梯度、试听时长与反馈解锁口径、时长系数与课时包折扣、时段粒度与占用密度、取消阶梯与作业清单构成。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 70 轮（2026-12-07，主题：家教服务实验；同轮先将生成目录清单改为紧凑 JSON，`content/assets.json` 由 1,310,533 字节降至 1,111,121 字节，1.25MiB 预算余量恢复至约 199KB，未调高阈值）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 77. [在线宠物美容 · 门店美容师筛选、造型选择与洗护进度](../demos/curated/pet-grooming-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/pet-grooming-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；宠物、门店、美容师、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不作诊断与用药建议，不真预约、不联网、不保存。档案推导、筛选、试算与洗护状态机为自写，健康与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：三只虚构宠物档案，`baseEstimate` 按物种、体重档（`weightBand`）与毛长（`coatBand`）推导基础洗护时长与基础价，`estimatedMinutes` 叠加套餐与附加项时长；八位美容师 `filterGroomers` 按门店、擅长物种与距离上限筛选，`sortGroomers` 按评分、距离、服务费或洗护单数排序，所选不在结果中或擅长物种与宠物不匹配（`specialtyFits`）时拦截预约；造型套餐倍率放大基础价、美容师服务费按套餐价比例计，附加项与接送单列，`computeQuote` 整数分试算合计与订金 30%，精致造型仅适用于犬；未来五天每日五时段按美容师独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待接宠、洗护中、造型中、待接回、已完成，护理备注 `toggleCareNote`/`careProgress` 勾选并冻结到订单；改期取消按距预约时长判定免费或合计 20%、洗护开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与寄养房型日报、就诊疫苗提醒、保洁时长派单的区别是宠物档案推导洗护时长价格、美容师物种匹配与洗护造型状态机。
- 优先精调：宠物构成与体重毛长推导口径、造型套餐倍率与附加项构成、美容师构成与服务费梯度、时段粒度与占用密度、取消阶梯与护理备注构成。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 71 轮（2026-12-07，主题：宠物美容实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 78. [舞蹈跟练 · 八拍分解与镜像](../demos/curated/dance-course-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/dance-course-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；课程、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不采集真实音视频，原创八拍示意使用内嵌 SVG，不真上课、不联网、不保存。筛选、动作分解、试算与跟练状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八门舞蹈课程，`filterCourses` 按舞种、难度与单节时长上限筛选，`sortCourses` 按评分、单节价、时长或学员数排序，所选不在结果中拦截预约；每门课 8–12 个动作小节勾选（`toggleSection`/`proficiency`/`currentSection`）同源派生熟练度与当前小节，通过八拍定格、倍速 0.5/0.75/1/1.25 与镜像开关对照无声动作，`practiceCheckin` 须先勾小节才可打卡累计；课时包节数折扣与附加项整数分试算（`computeQuote`）；未来五天每日五时段按课程独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待上课、跟练中、反馈中、已完成并扣减 1 节，改期取消按距上课时长判定免费或单节价 20%、跟练开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与健身直播弹幕跟练、录播章节测验、乐器陪练曲目进度的区别是舞种难度筛选、动作分解熟练度与倍速镜像跟练状态机。
- 优先精调：课程构成与单节价格梯度、动作小节数与熟练度口径、倍速档位与镜像示意方式、课时包折扣与附加项构成、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 72 轮（2026-12-07，主题：舞蹈课程实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 79. [书法临摹 · 米字格与笔顺](../demos/curated/calligraphy-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/calligraphy-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；字帖、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，临摹格仅使用当前页面内存，换字清空，不上传或持久化笔迹。筛选、单字临摹、试算与点评状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八本字帖，`filterCopybooks` 按书体、难度与字数上限筛选，`sortCopybooks` 按评分、单节价、字数或学员数排序，所选不在结果中拦截提交；每本 12–24 个单字勾选（`toggleChar`/`copyProgress`/`currentChar`）同源派生临摹进度与当前单字，米字格支持格内书写、单笔撤销、换字清空。“永”字有原创五笔示意（`stepStroke`/`showAllStrokes`），其余字用本机字体显示底稿，`practiceCheckin` 须先勾单字才可打卡累计；课时包节数折扣与附加项整数分试算（`computeQuote`），提交点评须至少勾选一个单字；未来五天每日五时段按字帖独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待点评、点评中、已反馈并扣减 1 节，改期取消按距点评时长判定免费或单节价 20%、点评开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与白板手绘、录播章节测验、乐器陪练曲目进度的区别是书体难度筛选、单字临摹进度与米字格笔画步进点评状态机。
- 优先精调：字帖构成与单节点评价格梯度、单字数与临摹进度口径、米字格描红与笔画步进示意方式、课时包折扣与附加项构成、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 73 轮（2026-12-07，主题：书法练习实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 80. [瑜伽序列 · 计时与呼吸](../demos/curated/yoga-course-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/yoga-course-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；课程、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不采集真实音视频，16 个原创 SVG 图标对应体式名称，不作健身或医疗建议，不真上课、不联网、不保存。筛选、体式序列、试算与跟练状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八门瑜伽课程，`filterCourses` 按流派、强度与时长上限筛选，`sortCourses` 按评分、单节价、时长或学员数排序，所选不在结果中拦截预约；每门课 8–12 个体式勾选（`togglePose`/`poseProgress`/`currentPose`）同源派生序列进度与当前体式，单体式保持秒数 `stepHold` 以 5 秒步进钳制 10–90 秒，可暂停或重置倒计时，结束后仍由用户勾选完成。呼吸节奏开关 `toggleBreathing` 切换 SVG 光圈，`practiceCheckin` 须先勾体式才可打卡累计；课时包节数折扣与附加项整数分试算（`computeQuote`）；未来五天每日五时段按课程独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待上课、跟练中、反馈中、已完成并扣减 1 节，改期取消按距上课时长判定免费或单节价 20%、跟练开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与健身直播弹幕跟练、舞蹈动作分解倍速镜像、健康目标进度的区别是流派强度筛选、体式序列保持计时与呼吸节奏跟练状态机。
- 优先精调：课程构成与单节价格梯度、体式数与序列进度口径、保持秒数范围与呼吸示意方式、课时包折扣与附加项构成、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 74 轮（2026-12-07，主题：瑜伽课程实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 81. [在线围棋 · 棋盘对弈、计时与棋谱复盘](../demos/curated/go-game-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/go-game-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；对局虚构，对手（白棋）由本地脚本启发式模拟并明确标注，不联网对弈、不保存棋谱。规则判定、对手应招、计时与复盘状态机为自写，规则简化取舍写在同目录 `DESIGN.md`。
- 当前能力：9 路小棋盘执黑先行，`groupAt` 洪泛填充求棋块与气，`tryMove` 提无气对方棋块、拦截禁着点并以两手前局面哈希判简单劫争，非法落子只播报原因；`chooseOpponentMove` 按提子、救打吃、打吃对方、位置与难度抖动评分应招，无合法点或空点过少时停一手；双方连续停一手后 `scoreBoard` 按子空皆地加贴目 7.5 粗算终局，`estimateScore` 同口径驱动形势条；`advanceClock` 手动推进行棋方用时，基本时耗尽进入读秒、次数用完超时判负；`stepReview`/`jumpToMove`/`exitReview` 步进复盘快照，复盘中禁止落子，棋盘方向键漫游回车落子、最后一手朱红圈标记、aria-live 播报、响应式、prefers-reduced-motion。与看板拖拽、座位图选座锁定、白板手绘的区别是棋盘规则校验、脚本应招、读秒计时与棋谱复盘状态机。
- 优先精调：棋盘路数与贴目口径、对手启发式权重与难度抖动、计时预设与读秒次数、形势估算口径与终局判定、复盘步进与棋谱呈现方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 75 轮（2026-12-07，主题：围棋对弈实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 82. [绘画构图 · 九宫格与明暗](../demos/curated/painting-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/painting-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；范画、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不采集真实绘画图像，提供八幅原创构图小稿及各自的配色、观察提示和灰度对照，不真上课、不上传作品、不联网、不保存。筛选、构图步骤、试算与点评状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八幅范画，`filterPaintings` 按题材、难度与步骤数上限筛选，`sortPaintings` 按评分、单节价、步骤数或学员数排序，所选不在结果中拦截提交；每幅 8–12 个构图步骤勾选（`toggleStep`/`compositionProgress`/`currentStep`）同源派生进度与当前步骤，九宫格与对角线辅助线开关（`toggleGuide`/`clearGuides`/`guideOverlay`）叠加 SVG 示意，`practiceCheckin` 须先勾步骤才可打卡累计；课时包节数折扣与附加项整数分试算（`computeQuote`），提交点评须至少勾选一个步骤；未来五天每日五时段按范画独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待点评、点评中、已反馈并扣减 1 节，改期取消按距点评时长判定免费或单节价 20%、点评开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与白板自由手绘、图片裁剪、字帖单字临摹的区别是题材难度筛选、构图步骤进度与辅助线开关点评状态机。
- 优先精调：范画构成与单节点评价格梯度、构图步骤数与进度口径、辅助线示意方式、课时包折扣与附加项构成、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 76 轮（2026-12-07，主题：绘画临摹实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 83. [在线象棋 · 残局挑战、走子校验与棋谱复盘](../demos/curated/xiangqi-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/xiangqi-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；残局局面虚构，对手（黑方）由本地脚本启发式模拟并明确标注，不联网对弈、不保存棋谱。走法校验、对手应招与复盘状态机为自写，规则简化取舍写在同目录 `DESIGN.md`。
- 当前能力：六个虚构残局按入门/进阶/挑战筛选（`filterPuzzles`/`selectPuzzle`），执红先行；`pseudoMoves` 按棋子规则生成落点（炮架计数、马腿、象眼不过河、仕帅九宫、兵过河横行），`legalMovesFor` 过滤送将与将帅照面，`moveReason` 对非法落点播报具体原因；`chooseOpponentMove` 按子力、吃子、将军与被反吃风险评分应招，强度只改抖动；无合法走法判负（将死与困毙同负），将军脉冲标记与播报；`undoMove` 回退整回合，`stepReview`/`jumpToMove`/`exitReview` 步进复盘快照，复盘中禁止走子，棋盘方向键漫游回车选子落子、合法落点圆点与吃子绿圈双表达、aria-live 播报、响应式、prefers-reduced-motion。与围棋落子提子劫争、座位图选座锁定、看板拖拽的区别是残局筛选、象棋走法校验与棋谱复盘状态机。
- 优先精调：残局关卡构成与难度分级、对手启发式权重与强度抖动、非法走法原因文案粒度、形势估算口径与终局判定、复盘步进与棋谱呈现方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 77 轮（2026-12-07，主题：象棋残局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 84. [钢琴指法 · 虚拟键盘与节拍](../demos/curated/piano-practice-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/piano-practice-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；曲目、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不采集真实音频，琴键为内嵌示意，声音默认关闭、开启后仅由用户弹奏触发且可静音，不真上课、不联网、不保存。筛选、指法序列、节拍器与陪练状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八首练习曲目，`filterPieces` 按调号、难度与小节数上限筛选，`sortPieces` 按评分、单节价、小节数或学员数排序，所选不在结果中拦截预约；两组八度虚拟键盘，`pressKey`/`targetNote` 指法序列目标键朱红标记加指法编号双表达，命中推进、错音计数播报，电脑键盘映射弹奏；`stepBpm`/`setTimeSig`/`toggleMetronome`/`nextBeat` 节拍器 BPM 步进、拍号切换与视觉拍点，减少动效时静态计数手动推进；音阶小节勾选（`toggleSection`/`sectionProgress`/`currentSection`）同源派生进度，`practiceCheckin` 须先勾小节才可打卡累计；课时包节数折扣与附加项整数分试算（`computeQuote`）；未来五天每日五时段按曲目独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待上课、陪练中、反馈中、已完成并扣减 1 节，改期取消按距上课时长判定免费或单节价 20%、陪练开始后拦截，时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与乐器陪练老师筛选、播放队列、健身直播跟练的区别是调号难度筛选、虚拟键盘指法序列与节拍器视觉拍点状态机。
- 优先精调：曲目构成与单节陪练价格梯度、指法序列构成与错音判定口径、节拍器 BPM 范围与拍点示意方式、课时包折扣与附加项构成、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 78 轮（2026-12-07，主题：钢琴练习实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 85. [在线编程 · 题单筛选、代码编辑与判题进度](../demos/curated/coding-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Loading 与 Notifications 覆盖等待与反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/coding-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；题目、通过率与判题结果均为虚构演示数据，不执行用户代码、不联网判题，判题由本地脚本按预置用例与代码关键词命中模拟并明确标注，代码只留在页面内存、不保存。筛选、编辑与判题状态机为自写，沙箱与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八道题，`filterProblems` 按难度、标签与通过率上限筛选，`sortProblems` 按通过率、提交量或用例数排序，所选不在结果中拦截提交（自测不受限）；深色代码编辑区行号同步，`onEditorKeydown` 处理单行与多行缩进，Esc 关闭后可用 Tab 离开编辑区，各题各语言的代码与选区保留在页面内存，恢复模板可撤销；`judgeSignals`/`verdictFor` 按解法关键词命中估算通过用例（代码过短判编译错误），`caseResult` 逐条耗时内存示意；`startJudge` 分样例自测与提交判题，`advanceJudge` 先消化队列再推进排队、编译、运行用例、完成，运行阶段先揭示一半用例；提交全过记入题单进度，`practiceCheckin` 须先通过一题才可打卡，aria-live 播报、响应式、prefers-reduced-motion。与代码编辑多光标、表格公式求值、录播章节测验的区别是题单筛选、代码编辑与模拟判题状态机。
- 优先精调：题目构成与难度标签梯度、模拟判题关键词口径、编辑器缩进与行号同步、判题阶段与用例揭示节奏、队列模拟与打卡门槛。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 79 轮（2026-12-07，主题：编程练习实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 86. [在线国际象棋 · 残局挑战、走子校验与棋谱复盘](../demos/curated/chess-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/chess-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；残局局面虚构，对手（黑方）由本地脚本启发式模拟并明确标注，不联网对弈、不保存棋谱。走子校验、对手应招与复盘状态机为自写，规则简化取舍写在同目录 `DESIGN.md`。
- 当前能力：六个虚构残局按入门/进阶/挑战筛选（`filterPuzzles`/`selectPuzzle`），执白先行；`pseudoMoves` 按棋子规则生成落点（兵直进/首步两格/斜吃/吃过路兵/升变四选、马跳、象车后滑行、王单步与王车易位），`legalMovesFor` 过滤送王与被钉住，`moveReason` 对非法落点播报具体原因；`chooseOpponentMove` 按子力、吃子、将军、将死与升变评分应招，强度只改抖动；无合法走法按被将军与否判将死或逼和，将军脉冲标记与播报，另有认输与提和；`undoMove` 回退整回合，`stepReview`/`jumpToMove`/`exitReview` 步进复盘快照，复盘中禁止走子，棋盘方向键漫游回车选子落子、合法落点圆点与吃子绿圈双表达、aria-live 播报、响应式、prefers-reduced-motion。与围棋落子提子劫争、象棋走法校验、座位图选座锁定的区别是残局筛选、国际象棋走子校验、升变选择与棋谱复盘状态机。
- 优先精调：残局关卡构成与难度分级、对手启发式权重与强度抖动、非法走法原因文案粒度、形势估算口径与终局判定、复盘步进与棋谱呈现方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 80 轮（2026-12-07，主题：国际象棋残局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。


## 87. [吉他指板 · 和弦转换](../demos/curated/guitar-practice-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/guitar-practice-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；和弦、价格与时段均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不采集真实音频，调音偏差为脚本模拟，指板为内嵌示意，声音默认关闭、开启后仅由用户点击触发且可静音，不真上课、不联网、不保存。筛选、指板按压、调音、试算与陪练状态机为自写，库存与隐私取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八个和弦，`filterChords` 按调性、难度与小节数上限筛选，`sortChords` 按评分、单节价、小节数或学员数排序，所选不在结果中拦截预约；六弦五品指板 `pressCell` 点品格设置按压点、`cycleMarker` 循环空弦/不拨/未定，目标按压点朱红描边加手指编号双表达、横按品位浅色列标注，`toggleTargetHint` 可关闭提示盲按，`checkFingering` 逐弦比对、错误播报具体弦号、全部正确按当前调性进行转换到下一个和弦并累计轮次；调音器 `selectString` 选弦、`stepTuning` 以 5 音分步进拧紧放松、`tunerLabel` 按 ±5 音分容差判定准音/偏低/偏高、`simulateDrift` 模拟跑弦；练习小节勾选（`toggleSection`/`sectionProgress`/`currentSection`）同源派生进度，`practiceCheckin` 须先完成转换或勾小节才可打卡累计；课时包节数折扣与附加项整数分试算（`computeQuote`）；未来五天每日五时段按和弦独立占用，`slotState` 三源合并判定（种子预置、脚本模拟他人、我的订单），下单复检；`advanceOrder` 推进待上课、陪练中、反馈中、已完成并扣减 1 节，改期取消按距上课时长判定免费或单节价 20%、陪练开始后拦截，指板与时段方向键漫游、aria-live 播报、响应式、prefers-reduced-motion。与乐器陪练老师筛选、钢琴键盘指法节拍器、播放队列的区别是调性难度筛选、指板按压判定转换与模拟调音器状态机。
- 优先精调：和弦构成与单节陪练价格梯度、指型判定与转换进行构成、调音步进容差与跑弦模拟口径、课时包折扣与附加项构成、时段粒度与取消阶梯。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 81 轮（2026-12-07，主题：吉他练习实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 88. [在线速算 · 题型筛选、限时答题与错题本](../demos/curated/mental-math-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/mental-math-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；题目本地种子生成，答案只在页面内存，不联网、不保存成绩。生成、计时、判分与错题本状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：题型（加减/乘除/混合/估算）与难度（入门/进阶/挑战）筛选，`mulberry32`/`generateQuestion`/`generateSet` 确定性种子生成题目（同种子可复现、题面去重，估算取整百）；题量、每题秒数与种子可调，限时开关，真实倒计时每秒 `tickTimer`，减少动效时静态计数手动推进；数字键盘与电脑键盘输入，`submitAnswer`/`skipQuestion`/超时统一 `gradeAnswer` 即时判分与解析；答对/已答、正确率、当前连对与最高连对同源派生；答错跳过超时自动进错题本（`addWrong` 去重），`retryWrong` 重练答对移出，可手动移出或清空；完成一轮后 `practiceCheckin` 打卡累计，aria-live 播报、响应式、prefers-reduced-motion。与录播章节测验、编程判题、偏好自评的区别是种子生成限时速算与错题本状态机。
- 优先精调：题型构成与难度梯度、种子生成与估算取整口径、每题时限与超时判定、错题本收集与重练规则、连对统计与打卡门槛。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 82 轮（2026-12-07，主题：速算练习实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 89. [在线五子棋 · 棋盘对弈、胜负判定与棋谱复盘](../demos/curated/gomoku-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/gomoku-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；对局虚构，对手（白棋）由本地脚本攻防评分模拟并明确标注，不联网对弈、不保存棋谱。胜负判定、对手应招与复盘状态机为自写，规则取舍写在同目录 `DESIGN.md`。
- 当前能力：15 路棋盘执黑先行，`lineThrough`/`isWinningMove` 四方向五连判定与获胜连线高亮（金色描边加序号），自由规则不设禁手、长连判胜；`scorePoint` 五连窗口攻防评分，`chooseOpponentMove` 按进攻加防守权重应招（成五必下、对方成五点必堵），强度只改抖动；`threatLabel`/`showHint` 形势提示标出攻防要点；`undoMove` 回退整回合，认输与重开，`stepReview`/`jumpToMove`/`exitReview` 棋谱步进复盘、复盘中禁止落子，棋盘方向键漫游回车落子、aria-live 播报、响应式、prefers-reduced-motion。与围棋落子提子劫争、象棋类走子校验、座位图选座锁定的区别是五连判定与攻防窗口评分状态机。
- 优先精调：棋盘路数与禁手规则口径、对手攻防评分权重与难度抖动、形势提示阈值与文案、获胜连线与提示点表达、复盘步进与棋谱呈现方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 83 轮（2026-12-07，主题：五子棋对弈实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 90. [在线单词 · 词表筛选、闪卡复习与艾宾浩斯排期](../demos/curated/vocabulary-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/vocabulary-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；词表为虚构演示选词，进度只在页面内存，不联网、不保存学习记录。排期与拼写状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构词表 24 词按主题（日常/旅行/职场/自然）与难度筛选，`filterWords`/`sortWords`/`dueWords` 到期优先、字母或掌握度排序；闪卡翻面看释义例句，未翻面拦截标记，`gradeWord` 认识/模糊/不认识三档推进 1/2/4/7/15/30 天间隔档位，不认识当天队尾重现；`advanceDay` 模拟推进 1/7 天更新到期队列；拼写模式挖空例句出题，`spellHint` 逐字母提示、`checkSpelling` 大小写不敏感校验；`masteryProgress` 掌握率同源派生，完成 5 次标记后 `practiceCheckin` 打卡，键盘空格翻面、1/2/3 标记，aria-live 播报、响应式、prefers-reduced-motion。与录播章节测验、限时速算错题本、翻译下单译稿的区别是闪卡间隔重复排期状态机。
- 优先精调：词表主题与难度构成、间隔档位与三档标记规则、到期队列排序口径、拼写提示与校验规则、掌握判定与打卡门槛。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 84 轮（2026-12-07，主题：单词背诵实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 91. [在线数独 · 棋盘填数、冲突提示与候选笔记](../demos/curated/sudoku-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/sudoku-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；关卡为虚构演示题目，答案只在页面内存，不联网、不保存成绩。冲突判定、笔记与计时状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：六个关卡按入门/进阶/挑战筛选（`filterPuzzles`/`givenCount`），9×9 棋盘点击/键盘选格填数，`conflictCells` 行列宫重复实时高亮并计数，与答案不符另计错误；候选笔记模式（`toggleNotesMode`）小字标注，正式填数清理同伴候选（`clearPeerNotes`）；`useHint` 揭示并锁定一格，`undoMove` 撤销整步，`eraseCell`/`restartPuzzle` 擦除与重开；计时开始/暂停/手动推进（`tickTimer`/`advanceTimer`/`toggleTimer`，减少动效时静态计数），`filledCount`/`isComplete`/`remainingCounts` 进度与剩余个数同源派生；棋盘方向键漫游、数字键填数、N 笔记、H 提示、U 撤销，aria-live 播报、响应式、prefers-reduced-motion。与座位图选座锁定、权限矩阵网格、五连判定的区别是数独约束冲突与候选笔记状态机。
- 优先精调：关卡构成与难度分级口径、冲突与错误双口径判定、候选笔记标注与同伴清理规则、提示揭示与锁定规则、计时推进方式与完成判定。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 85 轮（2026-12-07，主题：数独填数实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 92. [在线扫雷 · 棋盘揭开、标记旗帜与计时](../demos/curated/minesweeper-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/minesweeper-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；棋盘本地种子生成，状态只在页面内存，不联网、不保存成绩。布雷、揭开、标记与计时状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：难度预设入门 9×9·10 雷、进阶 16×16·40 雷、专家 16×30·99 雷（`setLevel`/`newGame`），种子可输入、换种子与重开（`applySeed`/`nextSeed`/`restartGame`）；`mulberry32` 确定性种子，`plantMines` 首击后布雷且首击格及八邻域为安全区，同种子同首击可复现；`revealCell` 揭开、空白 `floodReveal` 洪泛展开、数字线索 1–8 配色，插旗格拦截揭开；`cycleFlag` 无/旗帜/问号循环标记（右键、F 键或插旗模式 `toggleFlagMode`），`remainingMines` 剩余雷数同源派生；已揭开数字格 `chordReveal` 双击展开（旗数对齐才展开）；揭开全部安全格判胜并自动补旗，踩雷判负揭示全部雷、标错旗帜高亮；计时首击自动开始、可暂停/手动推进（`tickTimer`/`advanceTimer`/`toggleTimer`，减少动效时静态计数），棋盘方向键漫游、回车揭开、F 标记，aria-live 播报、响应式、prefers-reduced-motion。与五连判定、座位图选座锁定、权限矩阵网格的区别是种子布雷、洪泛揭开与标记推理状态机。
- 优先精调：难度尺寸与雷数预设、种子布雷与首击安全区口径、插旗问号循环标记规则、双击展开与洪泛揭开判定、计时推进方式与胜负判定。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 86 轮（2026-12-07，主题：扫雷棋盘实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 93. [在线打字 · 文本筛选、逐字输入与速度统计](../demos/curated/typing-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/typing-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；练习文本虚构，输入只在页面内存，不联网、不保存成绩。筛选、逐字输入与统计状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：虚构八篇文本，`filterTexts` 按语言（中文/英文/混合）、难度与长度分档筛选，`sortTexts` 按长度排序，筛选后所选不在结果中自动切首篇；`processChar` 逐字比对对错高亮与当前字光标，`backspace` 回退修正，练习区键盘与输入框双通道（中文输入法组合确认后逐字送入）；`wordsPerMinute`/`charsPerMinute`/`accuracyRate`/`progressRate` 同源派生 WPM、字/分钟、准确率与进度，里程碑节流播报；全文与限时（30/60/120 秒）两种模式，`tickTimer` 真实计时、到时自动结束，减少动效时静态计数手动推进（`advanceTimer`）；完成成绩小结，`practiceCheckin` 须完成一轮才可打卡累计，aria-live 播报、响应式、prefers-reduced-motion。与代码编辑多光标、提及补全、限时速算错题本的区别是逐字输入与速度统计状态机。
- 优先精调：文本构成与长度分档、限时时长档位与到时判定、WPM 与准确率口径、退格修正与击键计数规则、成绩小结与打卡门槛。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 87 轮（2026-12-07，主题：打字练习实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 94. [在线落块 · 方块下落、消行计分与等级加速](../demos/curated/falling-blocks-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式，Loading 覆盖等待与处理中的反馈）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/falling-blocks-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；棋盘本地种子生成，状态只在页面内存，不联网、不保存成绩。下落、旋转、消行与计分状态机为自写，取舍写在同目录 `DESIGN.md`。Tetris 为注册商标，标题与文案只用通用称呼「落块」，不使用官方素材。
- 当前能力：10×20 棋盘，`mulberry32` 确定性种子与 `createBag` 7-bag 生成七种方块序列，同种子可复现，种子输入/换种子/重开；`collides`/`shapeCells` 移动与旋转判定，`rotatePiece` 简化踢墙（0/−1/+1/−2/+2 偏移）；`stepDown` 重力步进、`softDrop` 软降每格 +1 分、`hardDrop` 按 `ghostY` 幽灵位置硬降每格 +2 分，幽灵块描边预览；`lockPiece` 锁定后 `clearLines` 消行，`scoreForLines` 按 100/300/500/800 × 等级计分、连消另加 50 × combo × 等级，`levelForLines`/`dropInterval` 等级随消行加速下落；`holdPiece` 暂存交换每块限一次，下一块预览；`togglePause` 暂停、生成碰撞判终局；非减少动效时按等级间隔自动下落并在升级时变速，减少动效时不自动下落、改用手动步进；键盘 ← → 移动、↑ 旋转、↓ 软降、空格硬降、C 暂存、P 暂停，另有触屏按钮，aria-live 节流播报（仅消行/升级/终局等关键事件）、响应式、prefers-reduced-motion。与五连判定、种子布雷揭开、座位图选座锁定的区别是方块下落、旋转锁定与消行计分状态机。
- 优先精调：方块形状与 7-bag 序列规则、消行计分与连消奖励、等级阈值与加速曲线、旋转踢墙与锁定规则、暂存交换与终局判定。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 88 轮（2026-12-07，主题：落块益智实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 95. [在线记忆翻牌 · 图案配对、翻牌计时与步数统计](../demos/curated/memory-match-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/memory-match-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；牌阵本地种子生成，状态只在页面内存，不联网、不保存成绩。洗牌、配对、合牌与计时状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：难度网格入门 4×3（6 对）/进阶 4×4（8 对）/挑战 6×5（15 对）（`setLevel`/`totalPairs`），`mulberry32` 确定性种子与 `buildDeck` 成对洗牌布阵，同种子可复现，种子输入/换种子/重开（`applySeed`/`nextSeed`/`restartGame`）；`flipCard` 翻两张配对判定（同符号保留、不同置待合状态），普通模式短暂停留后自动 `resolveMismatch` 合牌，减少动效时不自动合牌、由按钮/下一张/方向键先合牌；步数（每翻两张计一步）、连对与最佳连对、`accuracyRate` 配对率、`progressRate` 进度同源派生；首翻启动计时，`tickTimer`/`advanceTimer`/`toggleTimer` 计时推进、手动推进与暂停，减少动效时静态计数；全部配对生成成绩小结；牌阵方向键漫游、回车/空格翻牌，aria-live 节流播报、响应式、prefers-reduced-motion。与种子布雷揭开、五连判定、闪卡间隔重复的区别是双卡配对与消除状态机。
- 优先精调：难度网格尺寸与图案符号集、种子洗牌与牌阵复现规则、错对停留时长与手动合牌规则、步数与配对率及连对统计口径、计时启动暂停与手动推进方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 89 轮（2026-12-07，主题：记忆翻牌实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 96. [在线贪吃蛇 · 方向控制、食物计分与速度等级](../demos/curated/snake-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/snake-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；食物位置本地种子生成，状态只在页面内存，不联网、不保存成绩。移动、转向、计分与速度状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：20×20 网格，`mulberry32` 确定性种子与 `spawnFood` 从空格抽取食物，同种子食物序列可复现，种子输入/换种子/重开（`applySeed`/`nextSeed`/`restartGame`）；`setDirection` 转向队列以队列末尾方向为参照拦截 180 度掉头与同向重复、最多排队 2 条，`stepGame` 单入口移动（墙体判负、自咬按是否吃食区分尾格让位口径）；吃食长身，`scoreForFood` 基础 10 分 + 连吃窗口 15 步内 +5×combo 奖励，`levelForScore` 每 5 个食物升 1 级（上限 10 级）、`stepInterval` 220→70 毫秒逐级加速，界面层按等级间隔步进、升级即时变速；`togglePause` 暂停、`tickTimer` 用时，本局最高分仅会话内统计；减少动效时不自动移动、方向键转向后步进一步或用「步进一步」逐格推进；键盘方向键/WASD 转向、空格或 P 暂停，另有触屏方向按钮，aria-live 节流播报（进食/升级/终局/暂停）、响应式、prefers-reduced-motion。与方块下落消行、种子布雷揭开、五连判定应招的区别是蛇身移动、生长与速度等级状态机。
- 优先精调：棋盘尺寸与食物种子生成规则、转向队列长度与防掉头口径、连吃窗口步数与奖励分值、等级阈值与步进加速曲线、尾格让位与终局判定规则。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 90 轮（2026-12-07，主题：贪吃蛇实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 97. [在线华容道 · 滑块移动、步数统计与求解提示](../demos/curated/sliding-puzzle-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/sliding-puzzle-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；棋盘由本地种子从目标布局打乱生成，状态只在页面内存，不联网、不保存成绩。滑动、提示路径与计时状态机为自写，取舍写在同目录 `DESIGN.md`。实现采用数字滑块（15-puzzle 式）而非经典华容道多形状布局，文案用传统滑块游戏的通用称呼并在 DESIGN 注明口径。
- 当前能力：难度 3×3/4×4/5×5（打乱 30/80/150 步），`scrambleBoard` 用 `mulberry32` 确定性种子从目标布局随机游走打乱、必然可解，同种子可复现，`isSolvable` 逆序数校验；种子输入/换种子/重打乱（`applySeed`/`nextSeed`/`restartGame`）、`resetPuzzle` 回到初始布局；`slideTile` 单入口滑动，已完成、已暂停、空格本身、不相邻四种非法情形拦截并播报原因；`hintStack` 维护打乱路径的还原栈（滑栈顶弹出、滑其他压栈），`hintMove` 高亮并播报下一步滑块（非最优解），`undoMove` 撤销整步并共用同一栈维护；`correctCount`/`isSolved` 已归位计数、进度与胜利判定同源派生；`tickTimer`/`advanceTimer`/`togglePause` 计时推进、手动推进与暂停，减少动效时静态计数；棋盘方向键漫游焦点、回车/空格滑动，aria-live 节流播报、响应式、prefers-reduced-motion。与数字约束填数、布雷揭开、双卡配对的区别是滑块换位与还原路径状态机。
- 优先精调：难度尺寸与打乱步数、种子打乱与可解性保证方式、提示路径的维护口径、非法滑动的拦截与播报文案、计时启动暂停与手动推进方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 91 轮（2026-12-07，主题：华容道滑块实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 98. [在线打砖块 · 挡板反弹、砖块消除与关卡计分](../demos/curated/breakout-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/breakout-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；砖阵为本地预置关卡，状态只在页面内存，不联网、不保存成绩。反弹、消砖与关卡状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：20×28 离散网格场地，三关预置砖阵（`buildLevel` 按布局字符串生成，关卡一 70 块、关卡二 106 块、关卡三 124 块，字符 1/2/3 即耐久）；`stepBall` 单入口步进（墙体反弹、掉落判 `loseLife`、挡板接球、砖块碰撞），砖块反弹轴由正交邻格判定（`brickIndexAt`），命中停留原格不穿入；挡板接球按落点分区改向（左段向左、右段向右、中段保持横向），未发球时小球吸附挡板中央随 `movePaddle`/`setPaddleCenter` 移动；`damageBrick`/`scoreForHit` 消砖计分（击伤 +10、击碎 +50 并按连击每级 +5，连击由挡板接球或掉球清零），清空一关 `advanceLevel` 奖励 200×关卡分并进入下一关，第三关清空通关，命数 3 条耗尽判负；`stepInterval` 随关卡 150→100 毫秒加速，`togglePause`/`tickTimer` 暂停与计时，减少动效时不自动推进、改用手动步进；键盘 ← → 移动挡板、空格发球/暂停、P 暂停，指针移动控制挡板、点按发球，另有触屏按钮，aria-live 节流播报、响应式、prefers-reduced-motion。与方块下落锁定、蛇身移动生长、落子判定的区别是球体反弹与挡板接球状态机。
- 优先精调：关卡砖阵布局与耐久分布、挡板宽度与接球分区角度、消砖计分与连击奖励口径、关卡步进间隔与加速曲线、砖块碰撞反弹轴判定规则。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 92 轮（2026-12-07，主题：打砖块实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 99. [在线一笔画 · 路径连线、关卡进度与步数统计](../demos/curated/one-stroke-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/one-stroke-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；关卡图为本地预置虚构图，状态只在页面内存，不联网、不保存成绩。走子、提示与死路状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：五关预置图（小屋 6 边/2 奇点、蝴蝶 6 边/0 奇点、信封 8 边/2 奇点、钻石 9 边/2 奇点、五角星 10 边/0 奇点），奇点粉圈标注；`moveToNode`/`canMoveTo` 单入口逐边走子，同一节点、无边跳点、边已走、已暂停、已通关五种情形拦截并播报原因；`isStuck` 死路判定、`isCleared` 通关判定同源派生；`hintMove` 未起笔推荐奇点起点，已起笔用 `eulerTrail`（Hierholzer）对剩余边求欧拉 trail 给出下一边并高亮，剩余图断开时建议撤销；`undoMove` 回退整步，`restartGame`/`selectLevel` 重开换关，`tickTimer`/`advanceTimer`/`togglePause` 计时与暂停；节点原生按钮可达，画布方向键按方向向量选相邻节点走子、U 撤销、H 提示，aria-live 节流播报、响应式、prefers-reduced-motion。与自由手绘、连线编辑器、滑块还原的区别是路径覆盖（欧拉 trail）约束状态机。
- 优先精调：关卡图结构与边数递进、奇点标注与起笔提示口径、提示求解方式（欧拉 trail）、死路判定与撤销规则、方向键选边方向判定。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 93 轮（2026-12-07，主题：一笔画连线实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 100. [在线推箱子 · 推箱移动、死锁提示与步数求解](../demos/curated/sokoban-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/sokoban-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；关卡为本地预置虚构地图，状态只在页面内存，不联网、不保存成绩。推箱、死锁与提示状态机为自写，取舍写在同目录 `DESIGN.md`。推箱子为经典益智玩法机制，地图与文案均为自写。
- 当前能力：五关字符串地图（箱子 1/2/2/3/4 个，最优推箱 1/2/3/5/8 次，`parseLevel` 解析并按关卡缓存）；`movePlayer`/`canMove` 单入口移动，前方墙、箱后墙、箱后箱、已暂停、已通关五种情形拦截并播报原因；步数与推箱数双统计，`boxesOnGoals`/`progressRate`/`isCleared` 同源派生；`deadlockedBoxes` 检测墙角与贴墙死段死锁（不在目标点的箱子），推入时警告并标红，只提示不拦截；`solveHint` 推箱状态 BFS 求解（展开上限 60000），`hintMove` 给出走向站位或推箱方向并高亮，无解时建议撤销或重开；`undoMove` 整步撤销，`restartGame`/`selectLevel` 重开换关，`tickTimer`/`advanceTimer`/`togglePause` 计时与暂停；棋盘方向键/WASD 移动、U 撤销、H 提示、P 暂停，点按相邻格与方向按钮亦可移动，aria-live 节流播报、响应式、prefers-reduced-motion。与滑块换位还原、路径覆盖、布雷揭开的区别是推箱搬运与死锁状态机。
- 优先精调：关卡地图布局与箱数递进、死锁判定口径（墙角与贴墙段）、提示求解方式（BFS 推箱搜索）、步数与推箱数双统计口径、方向键与点按移动方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 94 轮（2026-12-07，主题：推箱子实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 101. [在线打地鼠 · 地洞冒头、反应计时与连击计分](../demos/curated/whack-mole-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/whack-mole-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；冒头序列由本地种子生成，状态只在页面内存，不联网、不保存成绩。冒头、判定、计分与计时状态机为自写，取舍写在同目录 `DESIGN.md`。打地鼠为经典街机玩法机制，目标图案与文案均为自写。
- 当前能力：三档难度（入门 3×3/进阶 4×3/挑战 4×3），`mulberry32` 确定性种子生成冒头序列（`spawnTarget` 避开当前目标与上一洞位、金色目标概率 15%），同种子可复现，种子输入/换种子/重开（`applySeed`/`nextSeed`/`restartGame`）；单局 60 秒、四个 15 秒阶段递进（`phaseForElapsed`，冒头间隔与停留每阶段缩短 8%，阶段 ≥2 并发 +1）；`whackHole` 单入口敲击判定（未开始/已暂停/已结束拦截播报），命中按游戏时钟算反应毫秒，`scoreForHit` 普通 10 分/金色 30 分/连击每满 5 次 +20，敲空与 `expireTargets` 过期都清零连击；`hitRate`/`avgReaction`/`progressRate` 同源派生，`finishGame` 成绩小结（得分、命中率、最高连击、平均反应），本页最高分仅会话内统计；`tickTimer`/`advanceTimer`/`togglePause` 游戏时钟推进、手动步进与暂停，减少动效时不自动推进、冒头静态呈现；地洞原生按钮、方向键漫游焦点、P 暂停，aria-live 节流播报、响应式、prefers-reduced-motion。与反弹物理步进、逐字输入统计、方块下落锁定的区别是随机目标冒头与反应判定状态机。
- 优先精调：难度网格与冒头停留基准、难度阶段递进曲线、金色目标概率与分值、连击奖励口径、反应计时与手动步进口径。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 95 轮（2026-12-07，主题：打地鼠实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 102. [在线节奏敲击 · 音符下落、判定线敲击与连击计分](../demos/curated/rhythm-tap-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/rhythm-tap-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；谱面由本地种子生成（虚构谱面，不使用受版权保护乐曲），状态只在页面内存，不联网、不保存成绩。谱面、判定、计分与计时状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：四条轨道，三档难度（基准间隔 620/480/360 毫秒、下落时长 2600/2100/1600 毫秒、谱面 45/50/55 秒）；`buildChart` 用 `mulberry32` 确定性种子生成谱面（阶段加速每 15 秒 ×0.88、间隔抖动、相邻尽量不同轨），同种子可复现，种子输入/换种子/重开（`applySeed`/`nextSeed`/`restartGame`）；`tapLane` 单入口敲击判定（未开始/已暂停/已结束/轨道无效拦截播报），`judgeDelta` 偏差 ≤60 毫秒完美、≤130 毫秒良好，`scoreForJudge` 完美 300/良好 100、连击每满 10 次 +100，窗口内无音符空敲断连击，`expireNotes` 超窗判错过断连击；`accuracyRate`/`progressRate`/`judgedCount` 同源派生，`finishGame` 成绩小结（判定分布、准确率、最高连击），本页最高分仅会话内统计；`tickTimer`/`advanceTimer`/`togglePause` 游戏时钟推进、手动步进与暂停，减少动效时不自动推进、音符跳格下落；D/F/J/K 敲击、P 暂停，敲击区原生按钮，声音默认关、开启后 WebAudio 合成短音（不加载外部音频），aria-live 节流播报、响应式、prefers-reduced-motion。与指法练习、逐字输入、随机冒头的区别是音符下落与判定线时机判定状态机。
- 优先精调：难度谱面密度与下落时长、判定窗口完美与良好毫秒、计分口径与连击奖励、谱面阶段加速曲线、声音开关与合成音高。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 96 轮（2026-12-07，主题：节奏敲击实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 103. [在线四子棋 · 落子重力、连四判定与棋谱复盘](../demos/curated/connect-four-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/connect-four-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；对局虚构，对手为本地启发式脚本（非真实 AI），状态只在页面内存，不联网对弈、不保存成绩。落子、判定、对手选列与复盘状态机为自写，取舍写在同目录 `DESIGN.md`。标题用通用称呼「四子棋」，不使用 Connect Four 商标与商业游戏素材。
- 当前能力：7 列 × 6 行棋盘，`landingRow` 重力落点（落到该列最低空格），`dropColumn` 单入口落子（已结束/已暂停/复盘中/未轮到/列号无效/列已满六种情形拦截播报），`playTurn` 落子后 `findWinLine` 四方向连四判定与 `winLine` 高亮，手数 42 无连四判平局；`chooseOpponentColumn` 三档难度（入门种子随机不看胜负手、进阶取胜着不堵着、挑战胜着 > 堵着 > `linePotential` 连子潜力启发式），同种子选列可复现；`undoMove` 悔棋整步（连对手应招一并回退），`replayBoard`/`stepReplay`/`exitReplay` 棋谱步进复盘，`tickTimer`/`advanceTimer`/`togglePause` 计时与暂停（落第一子后推进）；棋盘 role=grid 方向键漫游焦点、回车/空格落子，七个按列落子按钮，aria-live 节流播报、响应式、prefers-reduced-motion。与自由落子五连、残局走子校验的区别是按列重力落子与连四状态机。
- 优先精调：对手难度分档与堵着口径、启发式连子潜力权重与种子抖动、落子后对手延迟与动画、获胜连线与最后一手表达、悔棋整步与复盘步进口径。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 97 轮（2026-12-07，主题：四子棋实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 104. [在线弹球接球 · 轨迹预测、接球角度与耐久计分](../demos/curated/paddle-ball-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/paddle-ball-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；状态只在页面内存，不联网、不保存成绩。步进、预测、接球与耐久状态机为自写，取舍写在同目录 `DESIGN.md`。弹球接球为经典街机玩法机制，场地、配色与文案均为自写，不使用商业游戏素材。
- 当前能力：20×24 离散网格场地（无砖块），`predictPath` 发球前按当前速度方向纯模拟（含墙体反弹、上限 300 步）给出轨迹点列、渲染为蓝点，`landingX` 给出预测落点列并以橙环标注，未发球时小球吸附挡板中央、预测随挡板移动更新；`stepBall` 单入口步进，`catchBall` 按落点分区决定反弹横向速度（左 -1/右 +1/中保持），`scoreForCatch` 接球 +10、连击每满 5 次 +20，`speedLevel`/`stepInterval` 每 5 次接球升一级（160→70 毫秒），`missLife` 漏接扣耐久 1 点（共 3 点）并清零连击、耗尽判终局；发球方向由 `mulberry32(种子+发球计数)` 决定可复现，种子输入/换种子/重开，`tickTimer`/`advanceTimer`/`togglePause` 计时与暂停；键盘 ← →/空格/P、指针与触屏按钮控制，场地 role=grid、aria-live 节流播报、响应式、prefers-reduced-motion（手动步进）。与反弹消砖关卡、蛇身移动、随机冒头的区别是无砖块的轨迹预测与接球角度状态机。
- 优先精调：轨迹预测步数上限与落点口径、挡板宽度与接球分区角度、接球计分与连击里程碑、速度等级曲线、发球方向种子分布。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 98 轮（2026-12-07，主题：弹球接球实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 105. [在线数织 · 行列计数、填涂推理与完成判定](../demos/curated/nonogram-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/nonogram-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；状态只在页面内存，不联网、不保存成绩。线索派生、填涂判定与提示状态机为自写，取舍写在同目录 `DESIGN.md`。数织为经典逻辑拼图玩法机制，图案与文案均为自写虚构，不使用商业游戏素材。
- 当前能力：三档预置图案（爱心 5×5/小船 10×10/蘑菇 15×15），`rowClues`/`colClues` 由图案同源派生连续段计数线索；`paintCell` 按填涂/标叉模式切换、`cycleCell` 三态循环（空格）、`markCell` 右键标叉，已暂停/已完成拦截播报；`lineSatisfied` 判断行列填涂段与线索一致后置灰（只表示段长吻合、位置未必唯一，页面已注明），焦点行列高亮与五格分隔线；`checkErrors` 校验只标填错格不代改，`hintMove` 提示直接代填一格，`isSolved` 逐格与图案一致判完成，`correctCount`/`progressRate` 同源派生，`undoMove` 撤销，`tickTimer`/`advanceTimer`/`togglePause` 计时与暂停；棋盘 role=grid、每格原生按钮、方向键漫游焦点、aria-live 节流播报、响应式、prefers-reduced-motion。与数独的数字唯一性约束、扫雷的邻雷线索、绘画练习的自由临摹区别是按计数线索填涂成图的状态机。
- 优先精调：图案尺寸与线索派生口径、模式切换与三态循环按键、线索置灰口径、校验与提示的辅助边界、焦点行列高亮表达。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 99 轮（2026-12-07，主题：数织实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 106. [在线六边扫雷 · 六边格布雷、邻雷计数与展开标记](../demos/curated/hex-minesweeper-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/hex-minesweeper-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；棋盘为本地种子生成的虚构演示，状态只在页面内存，不联网、不保存成绩。布雷、揭开、标记与计时状态机为自写，取舍写在同目录 `DESIGN.md`。扫雷为经典玩法机制，文案自写，不使用商业游戏素材。
- 当前能力：六边形棋盘三档难度（边长 4 · 37 格 · 6 雷 / 边长 5 · 61 格 · 12 雷 / 边长 6 · 91 格 · 20 雷），`buildCells` 以轴向坐标 (q, r) 生成格表、`axialKey` 建索引，`neighborsOf` 按六个轴向方向取 6 邻域；`plantMines` 用 `mulberry32` 确定性种子布雷，首击格及其 6 邻域为安全区，同种子同首击可复现，种子输入/换种子/重开（`applySeed`/`nextSeed`/`restartGame`）；`revealCell` 单入口揭开（插旗拦截、已揭开数字格转 `chordReveal` 双击展开、踩雷判负），`floodReveal` 沿 6 邻域洪泛展开且不揭插旗格，`cycleFlag` 无/旗帜/问号三态循环，`remainingMines`/`isWin` 同源派生，判胜自动补旗；渲染按点顶六边形公式绝对定位、clip-path 裁切，键盘 ← → 横向、↑ ↓ 对角、Q/Z 补齐六方向邻接漫游（`neighborInDir`），回车揭开、F 标记；`tickTimer`/`advanceTimer`/`toggleTimer` 计时与暂停，减少动效时静态计数手动推进，aria-live 节流播报、响应式、prefers-reduced-motion。与方形扫雷的区别是轴向坐标与 6 邻域（对方为行列坐标 8 邻域），邻接、线索上限、洪泛形状与渲染几何都不同，不是换皮。
- 优先精调：难度边长与雷数预设、六边渲染尺寸与描边口径、首击安全区范围、双击展开条件、六方向键盘映射。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 100 轮（2026-12-07，主题：六边扫雷实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 107. [在线数字合并 · 滑动合并、连锁计分与满盘判定](../demos/curated/number-merge-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/number-merge-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；棋盘为本地种子生成的虚构演示，状态只在页面内存，不联网、不保存成绩。滑动、合并、计分与胜负状态机为自写，取舍写在同目录 `DESIGN.md`。数字合并为经典滑动合并玩法机制，标题用通用称呼，配色与文案自写，不使用商业游戏素材。
- 当前能力：4×4 网格整盘滑动，`slideLine` 单行口径（压缩后两两合并、每块一回合只合并一次），`linesFor`/`moveBoard` 四方向逐线套用，棋盘无变化整步不成立、不计步不生成新块并播报原因；`spawnTile` 用 `mulberry32` 确定性种子在空格抽位生成新块（2 占九成、4 占一成），同种子同操作序列可复现；计分同源派生，得分 = 合并值之和 + 单步多合并连锁加成（`comboBonus`，每多一处 +10）；`hasTarget` 达成 2048 判胜只播报一次、可继续挑战，`canMove` 满盘且无相邻同值判终局；`undoMove` 整步撤销并回滚随机源状态（上限 60 步），步数/最大块/本页最高分统计，种子输入/换种子/重开；棋盘聚焦后方向键/WASD 滑动、U 撤销、P 暂停，另有方向按钮；计时首步后推进、暂停冻结，减少动效时静态计数手动推进、棋盘静态呈现，aria-live 节流播报、响应式、prefers-reduced-motion。与 falling-blocks-lab 的区别是整盘滑动合并（对方为重力下落锁定消行），与 sliding-puzzle-lab 的区别是有合并计分与随机新块（对方为单空格换位还原）。
- 优先精调：目标块数值、新块 2/4 概率、连锁加成口径、撤销上限与随机源回滚口径、数字块色阶。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与渲染代码为独立实现。
- 链式内嵌第 101 轮（2026-12-07，主题：数字合并实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 108. [在线连连看 · 图案配对、转弯路径与消除判定](../demos/curated/link-match-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/link-match-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；牌阵为本地种子生成的虚构演示，状态只在页面内存，不联网、不保存成绩。布阵、路径判定、计分与死局状态机为自写，取舍写在同目录 `DESIGN.md`。连连看为经典配对消除玩法机制，图案符号、配色与文案自写，不使用商业游戏素材。
- 当前能力：8×6 牌阵 24 对图案，`buildBoard` 用 `mulberry32` 确定性种子布阵并保证成对、开局至少一对可消除，同种子可复现，种子输入/换种子/重开（`applySeed`/`nextSeed`/`restartGame`）；`findPath` 在扩展网格（棋盘 + 外圈一格绕行带）上按（格，方向）状态搜索转弯数最小的路径，上限 2 次转弯，`canClearPair`/`pathReason` 给出消除判定与三种失败原因（图案不同/转弯超限/路径被挡），失败断连击并改选新牌；`clearPair` 消除计分（`scoreForClear` 基础 10 分、连击每多一对 +5），连线路径以 SVG 高亮；`findAnyPair`/`isDeadlocked` 死局检测，`showHint` 提示一对并高亮路径，`shuffleRemaining` 种子重排剩余牌（图案多重集合不变、重试至出现可消除配对）；`undoMove` 整步撤销并回滚随机源状态（上限 60 步），步数/剩余对数/连击/洗牌次数统计，计时首选后推进、暂停冻结，棋盘方向键漫游焦点、回车/空格选中、H 提示、U 撤销、P 暂停，aria-live 节流播报、响应式、prefers-reduced-motion。与 memory-match-lab 的区别是牌面可见、难点在转弯路径判定（对方为翻面记忆配对、无路径判定），与 nonogram-lab 的区别是有配对消除与路径搜索（对方为线索填涂），与 minesweeper-lab 的区别是两选配对连线（对方为布雷揭开）。
- 优先精调：转弯上限与外圈绕行宽度、棋盘尺寸与图案种数、连击计分步进、失败改选口径、提示是否计成本。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与路径搜索代码为独立实现。
- 链式内嵌第 102 轮（2026-12-07，主题：连连看实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 109. [在线双向一笔画 · 双端接力、边不重复与关卡进度](../demos/curated/two-way-stroke-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/two-way-stroke-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；关卡图为本地预置的虚构演示，状态只在页面内存，不联网、不保存成绩。双头状态机、提示求解与死路判定为自写，取舍写在同目录 `DESIGN.md`。一笔画为经典图论玩法机制，关卡图、配色与文案自写，不使用商业游戏素材。
- 当前能力：五关预置图（4/5/8/9/12 条边，每关连通且恰好 2 个奇点），双笔头固定从两个奇点出发（`startNodes`），`moveHeadTo`/`canMoveTo` 为活动头单入口走子（同一节点/无边跳点/边已走/已暂停/已通关五种情形拦截播报），`switchHead` 切换活动头（按钮/Tab/点选另一笔头，点选不耗边），已走边按笔头分色、步数按 `headMoves` 分头统计；通关只看走完全部边——双头从两奇点出发时走完必然汇合（奇偶性推论，端点互换情形不成立）；`headStuck`/`isStuck` 区分单头无路与双头死路，单头无路时反馈提示切换；`hintMove` 先用 `remainingReachable` 检查剩余边与双头连通性，再用 `eulerTrailBetween`（Hierholzer）求双头间欧拉 trail，甲取首边、乙取末边给出下一步，断开时建议撤销；`undoMove` 整步撤销并切回该步笔头，计时开局推进、暂停冻结，节点原生按钮、画布方向键走子、U 撤销、H 提示，aria-live 节流播报、响应式、prefers-reduced-motion。与 one-stroke-lab 的区别是双当前节点接力状态机（对方为单起点单笔、玩家自选起点、提示为单头欧拉 trail），与 flow-graph-lab 的区别是图固定且只能沿未走边行走（对方为连线编辑器），与 whiteboard-freehand-lab 的区别是有边不重复约束与胜负判定（对方为自由手绘）。
- 优先精调：关卡图结构与边数递进、双头起点口径、活动头切换方式、提示求解方式、单头与双头死路判定口径。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与欧拉路径求解代码为独立实现。
- 链式内嵌第 103 轮（2026-12-07，主题：一笔画双向变体实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 110. [在线数织竞速 · 限时填涂、错误计数与完赛成绩](../demos/curated/nonogram-race-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/nonogram-race-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；图案为本地预置的虚构演示，状态只在页面内存，不联网、不保存成绩。即时判定、罚时与成绩结算状态机为自写，取舍写在同目录 `DESIGN.md`。数织为经典逻辑拼图玩法机制，图案、配色与文案自写，不使用商业游戏素材。
- 当前能力：三档预置图案（爱心 5×5·15 格·限时 120 秒 / 小船 10×10·51 格·300 秒 / 蘑菇 15×15·119 格·600 秒），行列线索由图案同源派生（`cluesForLine`/`rowClues`/`colClues`），`lineSatisfied` 段长吻合后线索置灰；落子单入口 `attemptSet` 即时判定——填对落子、填错或标错走 `registerError` 当场拦下（不落子、错误 +1、扣 10 秒、判错格红框），清空永远允许，盘面恒无错格；错误满 3 次 `finishGame('errors')` 提前结束，罚时扣到 0 或倒计时归零 `finishGame('time')`，全部格子与图案一致 `finishGame('win')` 完赛；成绩同源派生（`currentScore` 填对 ×10 − 提示 ×15 下限 0，`finalScore` 完赛再加剩余秒数 ×2）；`hintMove` 提示限 3 次、每次代填一格并扣分，`undoMove` 竞速禁用并说明理由；`tickTimer` 首次落子后倒计时、暂停冻结，减少动效时 `advanceTimer` 手动推进；棋盘 role=grid、每格原生按钮含行列三态 aria-label、方向键漫游焦点并高亮整行整列、五格分隔线，aria-live 节流播报、响应式、prefers-reduced-motion。与 nonogram-lab 的区别是判定与计时状态机（对方教学口径：事后校验标错、正计时、提示不限量、可撤销；本实验竞速口径：即时判定罚时、倒计时、三错结束、提示限量扣分、禁用撤销），与 sudoku-lab 的区别是约束为行列计数线索且有罚时结算（对方为数字唯一性约束），与 typing-lab 的区别是填涂推理而非逐字输入。
- 优先精调：三档限时标定、罚时秒数与错误上限、提示扣分与次数上限、完赛时间奖励口径、判错格的视觉反馈方式。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；状态机与成绩结算代码为独立实现。
- 链式内嵌第 104 轮（2026-12-07，主题：数织竞速变体实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 111. [在线瀑布流 · 列高均衡、增量追加与断点重排](../demos/curated/masonry-lab/index.html)

- 来源：[Carbon Design System · 2x Grid](https://carbondesignsystem.com/guidelines/2x-grid/overview/) 布局指南的断点与列结构方向（断点内列数固定、流式网格按列分配、动态内容先分清用户目标是看更多条目还是每条看更多）与 [Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的状态反馈方向；实施前实际打开官方 2x Grid 指南与模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/masonry-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；卡片主题与文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。列高分配与增量/重排状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `layout` 类，是链式内嵌第一篇非 component 类 curated 实验。
- 当前能力：确定性种子（`mulberry32`）生成不等高虚构卡片（16 个虚构主题、高度 3–8 单位 ×24px、骨架行数 2–5），初始 12 张、每批追加 6 张且序号不重号；`assignColumns` 最矮列优先贪心全量分配（同高取最左列），`columnHeights`/`heightSpread`/`balanceRate` 同源派生列高、列高差与均衡率；`addBatch` 走 `placeAppend` 只放新卡片、已有卡片一张不动，`removeCard` 删除只留空缺使列高差扩大，`rebalance` 全量重排并用 `countMoved` 统计换列数；列数 1/2/3/4 可手动切换或自动跟随画布容器宽度断点（`columnsForWidth` <560/860/1180px，ResizeObserver 防抖触发）；焦点双模式——Tab 恒为 DOM 按列顺序并以 `orderMismatch` 量化与阅读顺序的错位，方向键在视觉模式按列几何步进、阅读模式沿生成序号步进，Delete 删除聚焦卡片；aria-live 节流播报、响应式、prefers-reduced-motion 静态呈现。与 flip-grid-lab 的区别是关注列高分配而非 FLIP 位移动画，与 virtual-scroll-lab 的区别是全量渲染不等高卡片而非等高行虚拟窗口，与 sticky-scrollytelling-lab 的区别是布局变化来自追加/删除/重排/断点而非滚动驱动。
- 优先精调：断点阈值与列数档位、卡片高度单位范围与列间距、批大小与初始卡片数、增量追加与全量重排的触发策略、焦点双模式步进口径。
- 授权边界：仅参考布局与交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；分配算法与状态机代码为独立实现。
- 链式内嵌第 105 轮（2026-12-07，主题：瀑布流布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 112. [在线分层视差 · 滚动进度、层深系数与位移钳制](../demos/curated/parallax-lab/index.html)

- 来源：[Motion · useScroll](https://motion.dev/docs/react-use-scroll) 文档的滚动关联动画方向（`useScroll` 用于创建进度指示器与视差等滚动关联动画，`scrollYProgress` 为 0–1 进度、可直接驱动进度条 `scaleX` 或经 `useTransform` 映射样式值，`container` 选项可跟踪指定可滚动元素）；实施前实际打开官方 useScroll 文档页核实，上游 motiondivision/motion 为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。
- 文件：`demos/curated/parallax-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景图形为内嵌 SVG 的本地虚构占位，状态只在页面内存，不联网、不保存数据。滚动进度派生、层位移与钳制状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类，是链式内嵌第一篇滚动进度驱动的 curated 实验（此前动效实验均为指针驱动）。
- 当前能力：五层虚构场景（远景天空 0.12 / 远山 0.28 / 中景丘陵 0.50 / 近景树影 0.80 / 前景草叶 −0.45 反向）共用一个进度值：`progressFromScroll` 由滚动轨道位置同源派生 0–1 进度，`rawOffset` 按 (进度−0.5)×2×110×深度×倍率算原始位移，`clampOffset` 钳制到各层防露白余量 ±overscan（20/45/80/120/70px，层高 = 舞台高 + 2×余量）；层深倍率滑杆 0–2 可调，触界先后为近景 ×1.36、前景 ×1.41、中景 ×1.45、远山 ×1.46、天空 ×1.52，读数表逐层标示位移与「已钳制」；滚动驱动与手动步进双模式共用同一状态机（`scrollTopForProgress` 逆运算同步轨道位置），手动滑杆与 ±10% 步进按钮在两种模式下都可用；里程碑 25/50/75/100% 经 aria-live 节流播报，进度条以 scaleX 同步；`prefers-reduced-motion` 时默认手动步进、关停 transition，轨道可聚焦且方向键可达。与 sticky-scrollytelling-lab 的区别是连续进度派生多层位移而非粘性离散步进叙事，与 flip-grid-lab 的区别是无布局变化只有层位移，与 spring-cursor-lab/inertia-throw-lab 的区别是输入源为滚动而非指针。
- 优先精调：五层深度系数与前景反向系数、MAX_SHIFT 位移基准、各层 overscan 余量、倍率上限与触界顺序、里程碑档位与步进步长。
- 授权边界：仅参考交互方向，**没有复制 Motion 源码**，未引入其依赖；进度派生与位移钳制代码为独立实现。
- 链式内嵌第 106 轮（2026-12-07，主题：分层视差实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 113. [在线磁吸悬停 · 指针吸附、位移上限与回弹衰减](../demos/curated/magnetic-hover-lab/index.html)

- 来源：[Motion · Gestures](https://motion.dev/docs/react-gestures) 文档的手势方向（手势包含 hover/tap/pan/drag/focus/inView；hover 以 onHoverStart/onHoverEnd 标记进入与离开、whileHover 给出悬停期间动画目标，focus 按 :focus-visible 同口径判定并以 whileFocus 给出聚焦目标）；实施前实际打开官方手势文档页核实，上游 motiondivision/motion 为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。
- 文件：`demos/curated/magnetic-hover-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；元素文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。吸附、钳制与弹簧回弹状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类，是链式内嵌第一篇元素级指针吸附微交互实验（此前 effect 类多为整场或单体动效）。
- 当前能力：六个尺寸各异的虚构元素（168×52 主按钮 / 220×128 卡片 / 76×76 圆形徽章 / 148×42 标签条 / 128×128 方卡 / 264×84 横幅）各自独立吸附：`radiusFor` 按元素对角线派生半径（对角线/2 + 48px，再乘倍率滑杆 0.6–1.6），`targetOffset` 以权重 (1 − 距离/半径) 实现近强远弱、半径外目标为 0，目标位移逐轴钳制到 `capFor`（宽/高 × 0.35）；`stepFrame` 以欠阻尼弹簧（STIFFNESS 180 / DAMPING 14、半隐式欧拉、逻辑时钟）推进，离开后过冲衰减、位置与速度双阈值静止时结算回弹时长并累计次数；吸附强度滑杆 0–1.5、全部复位；键盘聚焦按固定上浮口径等价触发（`focusTarget` 向上 min(6px, 上限Y) 并描边，注明不模拟指针位置）；`prefers-reduced-motion` 时 `snapToTargets` 直接定位、回弹时长记 0 并注明口径；逐元素位移读数（半径、偏移 x/y、双轴上限、四态）与全局统计同源派生（`itemReadout`/`summary`），aria-live 节流播报。与 spring-cursor-lab 的区别是被移动的是多个目标元素本身（对方是独立跟随体追赶指针、目标不动），与 inertia-throw-lab 的区别是无拖拽只有悬停吸附（对方为动量抛掷），与普通资产 magnetic-button 的区别是多元素对照实验台（对方为单个主按钮的固定口径成品组件）。
- 优先精调：CAP_RATIO 位移上限比例、强度与权重曲线手感、半径尺寸派生公式与倍率范围、弹簧刚度/阻尼与回弹时长、聚焦上浮量。
- 授权边界：仅参考交互方向，**没有复制 Motion 源码**，未引入其依赖；吸附与弹簧状态机代码为独立实现。
- 链式内嵌第 107 轮（2026-12-07，主题：磁吸悬停实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 114. [在线指针光斑 · 光斑跟随、衰减半径与表面高光](../demos/curated/spotlight-lab/index.html)

- 来源：[Motion · Gestures](https://motion.dev/docs/react-gestures) 文档的手势方向（手势包含 hover/tap/pan/drag/focus/inView；hover 以 onHoverStart/onHoverEnd 标记进入与离开、whileHover 给出悬停期间的动画目标，focus 按 :focus-visible 同口径判定并以 whileFocus 给出聚焦目标）；实施前实际打开官方手势文档页核实，上游 motiondivision/motion 为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。
- 文件：`demos/curated/spotlight-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；卡片文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。局部坐标换算、衰减曲线与熄灭结算状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类，是链式内嵌第一篇「光照/高光」类表面效果实验（此前 effect 类均为位移类动效）。
- 当前能力：六张尺寸各异的虚构卡片（288×150 特性卡 / 220×150 数据卡 / 260×120 协作卡 / 180×120 安全卡 / 150×150 方卡 / 320×110 横幅卡）各自独立成光：`localPoint` 把指针换算为卡片局部坐标并钳制在卡面内，`falloffAt` 以 (1 − 距离/半径)^指数 给衰减（三档曲线 linear/smooth/steep 指数 1/2/3），`gradientStops` 按 0/25/50/75/100% 五采样点生成径向渐变停靠点；`stepFrame` 以双时间常数指数趋近推进（位置 POS_TAU=55ms、亮度 LEVEL_TAU=90ms、逻辑时钟累计），指针离开后亮度跌破 FADE_EPS=0.02 结算熄灭时长并累计次数；半径滑杆 80–320px、峰值强度 0–1、衰减曲线三档切换、全部复位；键盘聚焦按中心定位等价口径（光斑移到卡片几何中心、亮度目标 FOCUS_LEVEL=0.85 并描边，注明不模拟指针位置，失焦后按指针是否仍在卡上分流）；`prefers-reduced-motion` 时 `snapToTargets` 直接定位、熄灭时长记 0 并注明口径；逐卡片光斑读数（中心位置百分比、峰值百分比、四态）与全局统计同源派生（`cardReadout`/`summary`），aria-live 节流播报。与普通资产 spotlight-card 的区别是多卡片对照实验台（对方为固定口径成品组件、共享指针追踪写 CSS 变量、无参数对照与读数），与 magnetic-hover-lab 的区别是元素不动只变表面高光层（对方为元素整体位移与弹簧回弹），与 spring-cursor-lab 的区别是光斑长在每张卡自己的表面坐标系里（对方为独立跟随体圆环）。
- 优先精调：衰减曲线三档指数、光斑半径与卡片尺寸覆盖比例、峰值强度与 LEVEL_TAU、POS_TAU 拖尾手感、聚焦 FOCUS_LEVEL。
- 授权边界：仅参考交互方向，**没有复制 Motion 源码**，未引入其依赖；局部坐标、衰减与熄灭状态机代码为独立实现。
- 链式内嵌第 108 轮（2026-12-07，主题：指针光斑实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 115. [在线数独竞速 · 限时填数、错误上限与完赛结算](../demos/curated/sudoku-race-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/sudoku-race-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；题面为本地虚构预置题，解面只在页面内存，不联网、不保存成绩。即时判定、罚时与完赛结算状态机为自写，取舍写在同目录 `DESIGN.md`。
- 当前能力：三档题面与第 85 轮 sudoku-lab 同批（入门「晨光竞速」给定 30 格·限时 300 秒 / 进阶「竹林竞速」给定 32 格·600 秒 / 挑战「云巅竞速」给定 21 格·900 秒），填数单入口 `attemptPlace` 即时与解面比对——填对落子计分，填错走 `registerError` 当场拦下（不落子、错误 +1、扣 10 秒、判错格红框），盘面恒无错格；错误满 3 次 `finishGame('errors')` 提前结束（与罚时归零同发时错误上限优先），倒计时归零 `finishGame('time')`，全部格与解面一致 `finishGame('win')` 完赛；成绩同源派生（`currentScore` 填对 ×10 − 提示 ×15 下限 0，`finalScore` 完赛再加剩余秒数 ×2）；`hintMove` 提示限 3 次、每次填入锁定一格并扣分；候选笔记与撤销竞速禁用（`toggleNotesMode`/`undoMove` 只说明原因并指向教学版）；擦除自填格免费；`tickTimer` 填对第一格后倒计时、暂停冻结，减少动效时 `advanceTimer` 每次手动推进 10 秒；棋盘 role=grid、每格原生按钮含行列状态 aria-label、方向键漫游、同行列宫与同数字高亮、数字键盘剩余个数，aria-live 节流播报、响应式、prefers-reduced-motion。与 sudoku-lab 的区别是判定与计时状态机（对方教学口径：冲突提示与候选笔记、正计时、无即时判定、错填只计数展示；本实验竞速口径：即时判定罚时、倒计时、三错结束、提示限量扣分、笔记与撤销禁用），与 nonogram-race-lab 的区别是约束为数独行列宫唯一性且判错依据解面（对方为行列计数线索填涂），与 typing-lab 的区别是格子约束填数而非逐字输入。
- 优先精调：三档限时与难度分级、罚时秒数与错误上限、提示次数与扣分、完赛时间奖励系数、倒计时推进步长。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；即时判定与结算状态机代码为独立实现。数独为经典逻辑谜题玩法机制，题面与文案均为自写虚构。
- 链式内嵌第 109 轮（2026-12-07，主题：数独竞速变体实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 116. [在线锚点导航 · 粘性定位、滚动监听与阅读进度](../demos/curated/anchor-nav-lab/index.html)

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 中 [Global header](https://www.carbondesignsystem.com/building-blocks/core/patterns/global-header) 导航模式的左侧面板持久导航与位置感方向（UI Shell 左侧面板承载产品内导航且持久在场、导航给用户位置感帮助定向、视觉顺序与 DOM 顺序一致、地标区域分组）与状态反馈方向；实施前实际打开官方模式总览页与 Global header 模式页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 文件：`demos/curated/anchor-nav-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；手册章节与正文为本地虚构占位，状态只在页面内存，不联网、不保存数据。scrollspy 当前章节判定与锚点跳转状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `layout` 类，是链式内嵌第二篇 layout 类 curated 实验。
- 当前能力：虚构《云岭观测站访客手册》六章，章节高度由 `SECTIONS` 数据固定（430/560/390/620/470/530，总高 3000px）且渲染按同一数据定高，阅读区可视高 360px、最大滚动 2640px；左侧导航 `position:sticky` 粘性停靠、进度头在阅读区内 sticky；当前章节单入口 `setScrollTop` 同源派生——判定线 = 滚动位置 + 视口高 × 判定比例（默认 25%，滑杆 0–50% 可调），取判定线越过的最后一个章节顶部，滚到最大滚动强制最后一章（底部规则）；阅读进度 `progressAt` 同步进度条（role=progressbar）、百分比与当前章节标签，里程碑 25/50/75/100% 与章节进入经 aria-live 节流播报；已读口径为「曾成为当前章节」（跳转跳过的中间章节不算），`visitedSummary` 统计已读数与完成率；点锚点 `goToSection` 定位到章节顶部（钳制到最大滚动），滚动驱动与手动步进（位置滑杆、`stepSection` 上一章/下一章、Home/End）共用同一状态机，模式差异只在跳转呈现（平滑滚动 vs 直接跳转），减少动效时默认手动步进；导航列表仅在当前章节/已读签名变化时重建以免滚动高频重建打断焦点，导航项原生按钮全键盘可达、当前项 `aria-current`。与 sticky-scrollytelling-lab 的区别是连续滚动派生当前章节的 scrollspy（对方是粘性舞台离散步进叙事、无锚点与当前项高亮），与 parallax-lab 的区别是滚动位置只派生导航语义（对方驱动图层位移），与 command-palette 的区别是长文档中定位自己而非搜索命令。
- 优先精调：判定线比例与底部规则口径、锚点跳转的平滑滚动与已读污染策略、章节高度与阅读区可视高、已读判定与完成率口径。
- 授权边界：仅参考交互方向，**没有复制 Carbon 源码或图标**，未引入其依赖；scrollspy 与锚点跳转状态机代码为独立实现。手册章节与正文均为自写虚构。
- 链式内嵌第 110 轮（2026-12-07，主题：锚点导航布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 117. [在线指针倾斜 · 透视旋转、角度钳制与分层深度](../demos/curated/tilt-lab/index.html)

- 来源：[Motion · useTransform](https://motion.dev/docs/react-use-transform) 文档的值映射方向（把一个运动值按输入区间映射到输出区间、可同时映射到多个输出运动值、默认 clamp 把输出钳制在区间内）；实施前实际打开官方 useTransform 文档页核实，上游 motiondivision/motion（Motion Division）为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。
- 文件：`demos/curated/tilt-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；卡片文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。归一化坐标到双轴角度的映射、钳制与弹簧回正状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类，是链式内嵌第一篇透视旋转类 curated 实验（此前 effect 类均为平移或表面光照）。
- 当前能力：六张尺寸各异的虚构卡片（300×180 会员卡 / 240×160 产品卡 / 200×200 照片卡 / 280×120 票券卡 / 150×150 徽章卡 / 320×110 横幅卡）；`normalizePoint` 把指针局部坐标换算为 [−1, 1] 归一化坐标（卡面外钳制），`targetAngles` 派生 rotateY = nx × 最大角、rotateX = −ny × 最大角并逐轴钳制（最大角滑杆 0–20°、默认 12°），transform 写 `perspective(900px)`；卡内图层按深度比例 × 深度滑杆（0–60px、默认 30px）经 `depthFor` 做 translateZ 分层浮起；`stepFrame` 以轻欠阻尼弹簧（刚度 170 / 阻尼 16）双轴推进，指针离开后回正、双阈值静止时结算回正时长并累计；键盘聚焦按固定小角度定格等价口径（`focusAngles` 取 min(3°, 最大角) 并描边，注明不模拟指针位置）；`prefers-reduced-motion` 时 `snapToTargets` 直接定位、回正时长记 0 并注明口径；逐卡角度读数（rotateX/rotateY、前层浮起量、四态）与全局统计同源派生（`cardReadout`/`summary`），aria-live 节流播报。与 magnetic-hover-lab 的区别是元素姿态的透视旋转、中心不动（对方为元素整体平移吸附），与 spotlight-lab 的区别是改变卡片本体姿态并带动内层分层（对方只变表面高光），与普通资产 tilt-card 的区别是多卡对照实验台（对方为单张产品卡的固定口径成品组件、无参数对照与逐卡读数）。
- 优先精调：最大倾角与映射手感、分层深度比例与浮起量、弹簧参数与回正时长、透视距离、聚焦定格角度口径。
- 授权边界：仅参考交互方向，**没有复制 Motion 源码或图标**，未引入其依赖；归一化映射与回正状态机代码为独立实现。卡片文案均为自写虚构。
- 链式内嵌第 111 轮（2026-12-07，主题：指针倾斜透视实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 118. [在线冻结窗格 · 粘性表头、冻结列与滚动阴影](../demos/curated/frozen-panes-lab/index.html)

- 来源：[Carbon Design System · Data table](https://carbondesignsystem.com/components/data-table/usage/) 用法文档的密集数据展示方向（数据表用于组织与展示大量结构化数据、列标题应简短、行高五档密度中高密度布局优先小行高、斑马纹帮助横向扫读）；实施前实际打开官方 Data table 用法页核实，上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。冻结窗格以 CSS `position: sticky` 独立实现。
- 文件：`demos/curated/frozen-panes-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；表格数据为本地虚构气象观测占位，状态只在页面内存，不联网、不保存数据。粘性冻结与阴影派生状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `layout` 类，是链式内嵌第三篇 layout 类 curated 实验。
- 当前能力：虚构《云岭气象观测日报》宽表（10 列、列宽由 `COLUMNS` 固定、总宽 1100px；24 行、行高 32px、表头高 40px、总高 808px），可视区 560×352、最大滚动 (540, 456)，渲染按同一几何定尺寸；表头行 `position:sticky` 钉顶，前 0/1/2 列可切换冻结（`applyFrozen` 按列偏移逐格设 `left` 与层级，角部表头双向 sticky 层级最高，冻结宽 0/150/260px）；滚动位置单入口 `setScroll` 同源派生四向阴影 `shadowsAt`（表头阴影 top>0、冻结列阴影需 frozen>0 且 left>0、右/下阴影在未滚到底时出现）、可见行列范围 `visibleRange`（列窗口扣除冻结宽、行窗口扣除表头高，被遮住的不算可见）与双轴百分比 `percentAt`，综合进度跨里程碑经 aria-live 节流播报；冻结切换不改滚动位置以便同位置对照三档；滚动驱动与手动步进（方向按钮、位置滑杆、键盘方向键/Shift 整页/Home/End）共用同一状态机，`prefers-reduced-motion` 时默认手动步进。与 spreadsheet-formula-lab 的区别是只读宽表的冻结布局（对方为公式计算），与 pivot-table-lab 的区别是列结构固定（对方为字段拖拽透视聚合），与 permission-matrix-lab 的区别是无单元格编辑（对方为权限网格编辑），与 anchor-nav-lab 的区别是滚动派生可见行列与阴影而非章节语义。
- 优先精调：冻结列数与冻结宽代价、四向阴影出现条件与浓度、行高密度与可视行数、步进长度、可见范围扣除遮挡口径。
- 授权边界：仅参考数据表展示方向，**没有复制 Carbon 源码或图标**，未引入其依赖；冻结与阴影状态机代码为独立实现。表格数据均为自写虚构。
- 链式内嵌第 112 轮（2026-12-07，主题：粘性表格冻结窗格布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 119. [在线指针涟漪 · 点按扩散、半径衰减与并发上限](../demos/curated/ripple-lab/index.html)

- 来源：[Motion · Gestures](https://motion.dev/docs/react-gestures) 文档的 tap 手势方向（tap 识别主指针在同一组件上按下并抬起、onTapStart 与 whileTap 在第一次按下时即启动使元素立即响应、带 tap 的元素回车键同样可触发）；实施前实际打开官方手势文档页核实，上游 motiondivision/motion（Motion Division）为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。
- 文件：`demos/curated/ripple-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；元素文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。几何半径派生、双段时序与并发回收状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类，是链式内嵌第一篇点按触发的一次性扩散实验（此前 effect 类均为悬停/滚动驱动的持续型动效）。
- 当前能力：六个尺寸各异的虚构元素（168×52 主按钮 / 148×44 次按钮 / 240×140 服务卡 / 320×64 列表项 / 160×160 方形卡 / 300×96 横幅）；点按在 pointerdown 即生成涟漪（与 tap 按下即响应口径一致），`localPoint` 换算元素局部坐标，`targetRadius` 取圆心到四个角距离的最大值——点在中心半径为半对角线（最小）、点在角上为整对角线（最大），扩散圆恰好覆盖整个元素；涟漪双段时序：扩散段（默认 600ms、滑杆 200–1200）内 `radiusAt` 按曲线 `easeValue`（out 立方外缓动 / linear / inout 立方进出三档可调）从 0 长到目标半径、不透明度保持峰值 0.35，淡出段（默认 800ms、滑杆 200–1500）半径停住、不透明度线性衰减，到期自然消散计数；每元素并发上限（滑杆 1–6、默认 3）超限时 `spawnRipple` 回收最旧一圈再生成新的（不拒最新），调低上限立即回收存量；键盘回车/空格的无坐标 click（detail === 0）以元素中心等价生成并标明，指针 click 不重复生成；逐元素读数（累计/活跃/最近半径与圆心）与全局统计（生成/消散/回收/活跃）同源派生（`itemReadout`/`summary`），aria-live 节流播报；`prefers-reduced-motion` 时 `setReduced` 只在点按点定格一圈静态圆环（半径直接取目标半径、描边呈现、每元素一圈替换），不做扩散动画。与 spotlight-lab 的区别是点按一次性扩散、生成后与指针脱钩（对方为悬停持续高光、生命周期与指针绑定），与 magnetic-hover-lab 的区别是元素不动、只在表面生成扩散圆（对方为元素整体位移），与 spring-cursor-lab 的区别是无跟随体（对方圆环持续追赶指针）。
- 优先精调：目标半径几何派生口径、扩散/淡出双段时长与峰值不透明度、曲线三档手感、并发上限与回收口径、减少动效静态圆环口径。
- 授权边界：仅参考点按手势方向，**没有复制 Motion 源码或图标**，未引入其依赖；几何半径、双段时序与并发回收状态机代码为独立实现。元素文案均为自写虚构。
- 链式内嵌第 113 轮（2026-12-07，主题：指针涟漪实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 120. [在线对比分隔 · 双栏拖拽、比例钳制与键盘步进](../demos/curated/split-pane-lab/index.html)

- 来源：[W3C APG · Window Splitter Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/) 的可变分隔条方向（分隔条值表示主栏大小、可在允许范围内任意定位、可访问名与主栏名一致；键盘 ←/→ 移动、Enter 折叠/恢复主栏、Home/End 到最小/最大；role=separator + aria-valuenow/min/max + aria-controls 指向主栏）；实施前实际打开官方模式页核实，上游 W3C / w3c/aria-practices 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。模式页注明其功能示例仍在开发中，本实验按模式页的键盘与 ARIA 规范条目实现，无官方示例可移植。
- 文件：`demos/curated/split-pane-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；双栏文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。比例钳制、吸附与折叠恢复状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `layout` 类，是链式内嵌第四篇 layout 类 curated 实验。
- 当前能力：虚构「雾岛台灯」修订前 / 修订后说明双栏，中隔一条可聚焦分隔条（role=separator、aria-orientation=vertical、aria-controls 指向主栏）；改比例单入口 `setPct`——指针拖拽（setPointerCapture、按舞台 rect 换算占比）、键盘步进、按钮、Home/End、双击复位、Enter 折叠共用同一状态机；`clampPct` 双重钳制：名义比例 15%–85% 与双侧最小像素宽（左 180px / 右 240px）联动，标称宽 960px 时有效范围收窄为 18.9%–74.7%，分隔条 aria-valuemin/max 写当前有效范围而非名义 0/100；吸附刻度 25/50/75%（容差 ±1.5%）**只作用于指针拖拽**，键盘步进不吸附以免在刻度附近被吸回卡死；`toggleCollapse` 按 APG Enter 口径折叠到有效最小值并保存上一比例、再按恢复（本页折叠保留最小可读宽而非完全隐藏，差异与理由写在 DESIGN）；舞台实测宽经 `setWidth` 回填、变窄时立即重钳制，占比与双侧像素读数由 `paneWidths`/`valueText`/`summary` 同源派生，aria-live 只在离散操作时播报、拖拽中只更新 aria-valuetext；`prefers-reduced-motion` 时关停过渡直接落位。与 kanban-drag-lab 的区别是被拖的是分隔条本身而非内容卡片，与 desktop-shell 附带分栏的区别是分栏状态机独立成实验（对方为工作台内部功能），与 diff-viewer-lab 的区别是研究栏宽比例而非行级差异。
- 优先精调：比例与像素双重钳制的接管点、吸附刻度与容差及只拖拽吸附的取舍、键盘步长与边界手感、Enter 折叠保留最小宽的口径、分隔条热区与播报频率。
- 授权边界：仅参考交互方向，**没有复制或移植 W3C APG 示例源码**，未引入其依赖；钳制、吸附与折叠状态机代码为独立实现。双栏文案均为自写虚构。
- 链式内嵌第 114 轮（2026-12-07，主题：双栏对比拖拽分隔布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 121. [在线粒子迸溅 · 点按发射、重力衰减与粒子回收](../demos/curated/particle-burst-lab/index.html)

- 来源：[Motion · Gestures](https://motion.dev/docs/react-gestures) 文档的 tap 手势方向（tap 识别主指针在同一组件上按下并抬起、onTapStart 与 whileTap 在第一次按下时即启动使元素立即响应、带 tap 的元素回车键同样可触发）；实施前实际打开官方手势文档页核实，上游 motiondivision/motion（Motion Division）为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。
- 文件：`demos/curated/particle-burst-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；元素文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。种子派生、物理步进与并发回收状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类，是链式内嵌第一篇离散粒子物理步进实验（此前点按类 effect 只有 ripple-lab 的连续扩散圆）。
- 当前能力：六个尺寸各异的虚构元素（168×52 主按钮 / 148×44 次按钮 / 240×140 服务卡 / 320×64 列表项 / 160×160 方形卡 / 300×96 横幅）；点按在 pointerdown 即发射（与 tap 按下即响应口径一致），每批粒子由 `burstSeedFor`/`burstParams` 以 `mulberry32` 确定性种子派生方向（0–2π）、初速（基准 × 0.35–1.0）、寿命（600–1500ms）、尺寸与色相，同种子同批次可完全复现，`nextSeed` 换基准种子、`resetAll` 重置批次序号后同一点按顺序逐批复现；`stepFrame` 单入口推进——vy 按重力（默认 600px/s²、滑杆 0–1200）加速、双轴速度按指数阻尼（0.6/s）衰减、位置积分，年龄达寿命回收计到期，`particleAlpha`/`particleSize` 由年龄同源派生衰减呈现；每批粒子数（4–40）、初速基准（100–600px/s）滑杆可调；全局并发上限（40–400、默认 200，六元素共享一个池，与 ripple 的每元素上限不同）超限时按粒子序号跨元素回收最旧，调低上限立即回收存量；键盘回车/空格的无坐标 click（detail === 0）以元素中心等价发射并标明，指针 click 不重复发射；逐元素读数（批数/活跃/最近种子）与全局统计（发射/到期/回收/活跃）同源派生（`itemReadout`/`summary`），aria-live 节流播报；`prefers-reduced-motion` 时 `setReduced` 只定格一帧星芒（同一批种子参数积分到 450ms 弹道位置、每元素一批替换），不做运动。与 ripple-lab 的区别是一批离散粒子各自带速度/寿命按物理步进（对方为单个连续扩散圆、无离散个体），与 spring-cursor-lab 的区别是粒子生成后与指针脱钩（对方跟随体持续追赶指针），与普通资产 like-particle-button 的区别是多元素对照实验台、种子/物理/上限可调且可复现（对方为单个点赞按钮的固定口径成品组件、无参数对照与读数）。
- 优先精调：种子派生与可复现口径、重力与阻尼的轨迹手感、粒子数与寿命分布、全局上限与回收口径、减少动效星芒定格口径。
- 授权边界：仅参考点按手势方向，**没有复制 Motion 源码或图标**，未引入其依赖；种子派生、物理步进与并发回收状态机代码为独立实现。元素文案均为自写虚构。
- 链式内嵌第 115 轮（2026-12-07，主题：点按粒子迸溅实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 122. [在线粘性页脚 · 短内容贴底、长内容推离与临界高度派生](../demos/curated/sticky-footer-lab/index.html)

- 来源：[MDN Web Docs · CSS Layout Cookbook — Sticky footers](https://developer.mozilla.org/en-US/docs/Web/CSS/Layout_cookbook/Sticky_footers) 的粘性页脚模式（要求：内容短时页脚贴在视口底部、内容超过视口底部时页脚被推下去始终位于内容之后；grid 做法为 wrapper min-height:100% + 单列三行 auto/1fr/auto、1fr 行吸收剩余空间，flex 做法为纵向 flex + 正文 flex-grow:1）；实施前实际打开官方页面核实，上游 MDN Web Docs（MDN contributors）文档许可为 CC-BY-SA 2.5，本轮新建已注册参考项目 `ref-mdn-web-docs`（源码仓 mdn/content）。本实验采用 grid 口径，flex 口径只对照提及未实现第二套。
- 文件：`demos/curated/sticky-footer-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；页面文案为本地虚构访客须知占位，状态只在页面内存，不联网、不保存数据。临界派生与模式切换状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `layout` 类，是链式内嵌第五篇 layout 类 curated 实验。
- 当前能力：固定视口 420px 内虚构页面骨架（页眉 56px / 正文 / 页脚 48px），段落高度由 `PARA_HEIGHTS` 数据固定（10 段，渲染按同一数据定高）；临界内容高度 `criticalHeight` = 420−56−48 = 316px 由三者同源派生不写死；正文段落增删单入口 `setCount`（钳制 0–10、非法值拦截），五档预设空/短/临界/长/满（正文 0/136/316/536/688px），其中临界档恰好等于临界高度、仍算贴底且空隙为 0，再加一段立即转推离；模式 `modeFor`、空隙 `gapFor`、最大滚动 `maxScrollFor`、页脚位置 `footerTopFor` 全部同源派生——贴底时页脚恒在距视口顶 372px，推离滚到底时收敛到同一 372px，差别只在到达路径；临界线虚线标记在文档坐标 372px（正文临界终点）随文档滚动；滚动单入口 `setScrollTop` 汇入原生滚动、滑杆、步进按钮与键盘（↑/↓、PageUp/PageDown、Home/End、+/− 增删段），模式真正变化时才经 aria-live 播报；`prefers-reduced-motion` 时直接落位。与 anchor-nav-lab 的区别是无章节语义、研究页脚定位模式（对方为章节 scrollspy），与 frozen-panes-lab 的区别是页脚非 sticky 钉住元素、而是被 1fr 行撑开或被内容推离（对方为表格粘性冻结），与 split-pane-lab 的区别是纵向骨架高度分配而非双栏比例。
- 优先精调：临界派生口径与恰等于临界的边界取舍、grid 与 flex 实现选型、档位划分与临界档演示设计、临界线标记位置口径、模式切换播报时机。
- 授权边界：仅参考粘性页脚布局方向，**没有复制 MDN 示例代码**，未引入其依赖；临界派生与模式状态机代码为独立实现。页面文案均为自写虚构。
- 链式内嵌第 116 轮（2026-12-07，主题：粘性页脚布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 123. [在线长按蓄力 · 按住充能、阈值触发与过充回落](../demos/curated/press-charge-lab/index.html)

- 来源：[Motion · Gestures](https://motion.dev/docs/react-gestures) 文档的 press / tap hold 方向（`tap` 的 `hold` 要求按住达到指定时长才触发、提前松手改为取消，`press` 的 `onHold` 给出按住进度，onTapStart 可在按下时启动一条与 hold 等长的填充动画；回车按下/抬起与失焦分别对应开始/触发/取消）；实施前实际打开官方手势文档页核实，上游 motiondivision/motion（Motion Division）为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。
- 文件：`demos/curated/press-charge-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；按钮文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。充能/阈值/过充/回落状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类，是链式内嵌第一篇持续按压时长驱动的充能实验（此前点按类 effect 均为按下即反馈的一次性动效）。
- 当前能力：六个尺寸各异的虚构按钮（168×52 主按钮 / 148×44 次按钮 / 240×140 服务卡 / 320×64 列表项 / 160×160 方形卡 / 300×96 横幅）；`pressStart`/`pressEnd` 起充与释放，`stepFrame` 单入口以逻辑时钟推进（单步 dt 钳制 50ms），按住时 `chargeAdvance` 按充能时长（默认 1500ms、滑杆 600–3000）线性推进充能（距 100 不足 0.01 时吸附充满），里程碑 25/50/75 节流播报；充能达到阈值（默认 80%、滑杆 50–100）即触发一次并计数，一次充能周期只触发一次、充能回落归零后才重置；充满后继续按住进入过充区，`overMs` 达 800ms 由 `autoRelease` 自动释放并计数；松手后按回落速率（默认 150%/s、滑杆 60–300）线性衰减归零，未达阈值不触发；五阶段（待机/充能中/已触发保持/过充/回落）与填充、读数由 `phaseOf`/`chargePct`/`overPct`/`itemReadout`/`summary` 同源派生，参数中途修改统一结算；键盘聚焦后按住空格/回车等价充能（自动重复不重复起充、失焦自动释放），指针捕获保证滑出不中断；`prefers-reduced-motion` 时 `tapCharge` 改为点按步进充能（每次点按 = 按住 250ms、走同一 chargeAdvance，overMs 跨点按累计），回落由「推进 250ms」按钮经 `advanceTime` 手动驱动。与 ripple-lab 的区别是反馈完全由持续按压时长驱动（对方按下瞬间生成扩散圆、与时长无关），与 particle-burst-lab 的区别是按下只开始充能、达不到阈值松手什么都不会发生（对方按下即发射），与普通资产 hold-to-confirm-button 的区别是六场景对照实验台、时长/阈值/回落可调且有过充区与逐按钮读数（对方为单个删除确认按钮的固定口径成品组件）。
- 优先精调：充能时长与阈值口径、触发单次性与归零重置、过充上限与自动释放、回落速率与续充窗口、键盘等价与减少动效步进口径。
- 授权边界：仅参考长按手势方向，**没有复制 Motion 源码或图标**，未引入其依赖；充能状态机代码为独立实现。按钮文案均为自写虚构。
- 链式内嵌第 117 轮（2026-12-07，主题：长按蓄力实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 124. [在线等高行 · 行高取齐、底部对齐与断点重组](../demos/curated/equal-height-lab/index.html)

- 来源：[MDN Web Docs · CSS Layout Cookbook — Card](https://developer.mozilla.org/en-US/docs/Web/CSS/Layout_cookbook/Card) 的等高卡片食谱（要求：同组卡片应当等高、可选页脚应贴在卡片底部、卡片组在横竖两个维度上对齐；外层 grid 使同行卡片同高，卡内以 grid 轨道 max-content/定高/1fr 吸收多余空间让页脚贴底，并注明 flexbox 也可实现卡内分配、跨卡对齐内部组件需 subgrid）；实施前实际打开官方页面核实，上游 MDN Web Docs（MDN contributors）文档许可为 CC-BY-SA 2.5，复用已注册参考项目 `ref-mdn-web-docs`（源码仓 mdn/content）。
- 文件：`demos/curated/equal-height-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；卡片文案为本地虚构商品占位，状态只在页面内存，不联网、不保存数据。行高派生、偏差量化与重组统计状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `layout` 类，是链式内嵌第六篇 layout 类 curated 实验，与 masonry-lab 构成相反策略对照。
- 当前能力：确定性种子（`mulberry32`）整批重演生成内容行数不等的虚构卡片（正文 1–6 行、自然高 = 98 + 行数×20 = 118–218px，几何由数据同源派生、渲染按同一数据定高）；`groupRows` 按行优先分组、`rowHeightOf` 取行内最大值、`layoutFor` 派生逐行行高与总高；等高开启时卡片拉到行高、内部纵向 flex + 页脚 `margin-top:auto` 钉底，`footerDeviation` 恒为 0，代价是 `wastedSpace` 拉伸空白（默认盘面 260px）；关闭时卡片保持自然高，偏差 = 行高 − 自然高逐卡量化（默认盘面最大 60px、6 张未对齐），未对齐卡片页脚以橙色虚线标出；列数随舞台容器断点 1/2/3/4（`columnsForWidth`，ResizeObserver 防抖跟随）或手动锁定，改列数单入口 `setColumns` 切换时统计行数变化、行高变化行数 `changedRows` 与总高差 `heightDelta` 并播报；种子应用/换种子、追加批次（每批 3 张、上限 24）与重置共用同一状态机；DOM 行优先顺序与视觉顺序一致、`orderMismatch` 真实计算恒为 0，方向键步进 `focusNeighbor` 与 Tab 同序（与瀑布流列容器的 Tab 错位形成对照）；aria-live 节流播报、`prefers-reduced-motion` 时关停高度过渡。与 masonry-lab 的区别是按行取齐而非按列贪心塞入（对方故意不齐、无行概念、追加不移动旧卡），与 sticky-footer-lab 的区别是卡片组内页脚对齐而非整页骨架页脚定位模式，与 virtual-scroll-lab 的区别是自然高不等、核心在取齐与偏差量化（对方行高外部给定一致、核心在窗口渲染）。
- 优先精调：行高取最大值的口径与尾行处理、等高开关的偏差/空白量化口径、卡内 flex 与 grid 轨道实现选型、断点阈值与重组统计口径、正文行数分布。
- 授权边界：仅参考等高卡片布局方向，**没有复制 MDN 示例代码**，未引入其依赖；行高派生与重组统计代码为独立实现。卡片文案均为自写虚构。
- 链式内嵌第 118 轮（2026-12-07，主题：等高卡片行布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 125. [在线粘性侧栏 · 停靠三阶段、偏移钳制与到底收尾](../demos/curated/sticky-sidebar-lab/index.html)

- 来源：[MDN Web Docs · CSS position](https://developer.mozilla.org/en-US/docs/Web/CSS/position) 的 sticky 语义（粘性元素先按正常文档流定位，再相对最近滚动祖先与包含块按 inset 偏移；被视为相对定位，直到包含块越过由 inset 给定的阈值，此后视为「粘住」，直到碰到包含块的对边为止；至少一个 inset 需为非 auto 值）；实施前实际打开官方页面核实，上游 MDN Web Docs（MDN contributors）文档许可为 CC-BY-SA 2.5，复用已注册参考项目 `ref-mdn-web-docs`（源码仓 mdn/content）。
- 文件：`demos/curated/sticky-sidebar-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；页面文案为本地虚构占位，状态只在页面内存，不联网、不保存数据。三阶段位置状态机为自写（以逻辑状态机复刻 sticky 语义而非直接套用原生 `position: sticky`，理由与取舍写在同目录 `DESIGN.md`）。本资产登记为 `layout` 类，是链式内嵌第七篇 layout 类 curated 实验。
- 当前能力：480px 视口内虚构长文档（页首 100px + 双列行 900px + 行后页脚 260px，总高 1260、最大滚动 780），主列六段高度由 `MAIN_SECTIONS` 数据固定、侧栏自然位置在文档 140px；三阶段由一条钳制公式 `docTopFor = clamp(desired, 自然顶, 轨道底 − 侧栏高)` 同源派生——随流 flowing（距视口顶随滚动减小）、粘住 stuck（距视口顶恒为偏移量）、收尾 bottomed（侧栏底边与主列底边对齐、被包含块底边推走）；两个临界滚动值 `stickAtFor`/`bottomAtFor` 由几何派生（默认偏移 24 时为 116 / 716），在文档内以虚线标记自然位置与轨道底边、在量规上以刻度呈现，并有「跳到停靠点 / 跳到收尾点」按钮可直接验证；停靠偏移滑杆 0–120px 经 `setOffset` 钳制并同时平移两个临界；短侧栏（260px）顶对齐与高侧栏（640px、高于视口）底对齐两变体可同位置切换对照（底对齐时 desired 改走视口底口径、粘住时底边距视口底恒为偏移量、顶边溢出为预期呈现）；滚动单入口 `setScrollTop` 汇入原生滚动、滑杆、步进按钮与键盘（↑/↓、PageUp/PageDown、Home/End），阶段切换计数按阶段序号差累计（一次跨两段计 2），aria-live 只在阶段真正变化时播报；`prefers-reduced-motion` 时直接落位。特别结论：收尾阶段可达依赖行后页脚的 260px——文档若恰好结束在轨道底，最大滚动到不了收尾临界、侧栏会一直粘到页面末尾。与 anchor-nav-lab 的区别是派生侧栏自身位置阶段而非当前章节（对方为 scrollspy），与 frozen-panes-lab 的区别是整页双列行内一维停靠且多一个收尾阶段（对方为表格容器内二维冻结），与 sticky-footer-lab 的区别是研究 sticky 元素本人（对方页脚非 sticky、研究骨架高度分配）。
- 优先精调：三阶段钳制公式与阶段派生口径、偏移范围与双临界联动、行后页脚对收尾可达性的影响、高侧栏底对齐变体口径、阶段播报时机。
- 授权边界：仅参考粘性定位方向，**没有复制 MDN 示例代码**，未引入其依赖；三阶段状态机代码为独立实现。页面文案均为自写虚构。
- 链式内嵌第 119 轮（2026-12-07，主题：粘性侧栏布局实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 126. [在线轮播 · 自动轮播、暂停口径与指示器导航](../demos/curated/carousel-lab/index.html)

- 来源：[W3C APG · Carousel Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) 的轮播规范（容器 roledescription="carousel"、旋转控制排在轮播内 Tab 顺序第一位且标签随动作变化、键盘聚焦进入即停止且不自动恢复、指针悬停停止、每张幻灯片 roledescription="slide" 并命名、自动轮转时包裹层 aria-live 为 off 而非自动时为 polite、Grouped 指示器当前张 aria-disabled="true"）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/carousel-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；幻灯片文案与图形为本地虚构占位，状态只在页面内存，不联网、不保存数据。自动轮播计时与暂停分层状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构六张幻灯片（云岭观测站四季手记，内嵌 SVG 场景），唯一索引状态单入口 `setIndex`（上一张/下一张、指示器跳转、键盘 ←/→/Home/End 共用，来源分 auto/manual 并分别计数）；自动轮播以逻辑时钟 `stepFrame` 推进（单步钳制 100ms 防切后台跳张），间隔 2000–8000ms 可调；暂停分五层由 `pauseReasons` 同源派生并实时列出——显式暂停、指针悬停（离开恢复）、键盘聚焦（闩锁停止、失焦不恢复、只能显式按开始恢复）、手动切换后暂停（恢复延迟 0–10000ms 可调、到期自动恢复）、循环关闭播完停住（再按开始回第一张）；循环关闭时首/末张禁用对应方向按钮；自动推进不播报、手动切换与播放状态变化才播报；`prefers-reduced-motion` 时不启动时钟、改「推进一拍」经 `advanceTime` 手动步进同一状态机。与 podcast-queue-lab 的区别是同一时刻只显示一张的轮播索引与暂停恢复口径（对方为播放队列顺序消费），与普通资产 cylinder-carousel 的区别是平面轮播的计时/暂停状态机实验台（对方为 3D 圆柱视觉成品组件、无自动轮播暂停口径）。
- 优先精调：暂停分层口径与聚焦闩锁取舍、间隔与单步钳制口径、手动暂停恢复延迟、循环关闭的边界与播完口径、播报口径。
- 授权边界：仅参考轮播规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；计时与暂停状态机代码为独立实现。幻灯片文案均为自写虚构。
- 链式内嵌第 120 轮（2026-12-07，主题：轮播图实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 127. [在线评分 · 星级步进、悬停预览与分布统计](../demos/curated/rating-lab/index.html)

- 来源：[W3C APG · Radio Group Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) 的单选组规范（radiogroup/radio、aria-checked、roving tabindex 使 Tab 只进出组一次、有选中项时焦点落选中项、方向键移动焦点并同时选中新聚焦项、Space 选中聚焦项；该模式页本身给出 Rating Radio Group 五星评分示例）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/rating-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；课程文案与评价计数为本地虚构占位，状态只在页面内存，不联网、不保存数据。双值与聚合派生状态机为自写，语义选型与偏离口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：可评区为 radiogroup 内 10 个半星段 radio（0.5–5.0），已提交值与悬停预览值严格分离——指针按命中段派生预览值（`valueFromSegment` 左半区半星/右半区整星）、移出恢复，预览不写 aria-checked、不计提交，点击经 `commitValue` 单入口提交；再次点击同值按清零开关口径处理（开则清零计 clears、关则无动作），清零按钮与 Delete 键走 `clearRating`；键盘 roving tabindex 锚点由 `anchorValue` 派生，方向键经 `stepFocus` 移动并选中（步长 0.5/1 可调、首尾钳制不循环）、Space 经 `checkFocused` 选中聚焦项、Home/End 到边界；只读聚合区平均分与五档分布由 `aggregate` 从原始计数（虚构 500 条）同源派生不写死，「计入聚合」开启时我的半星按 `bucketFor` 向上归档计入并在读数注明档位，聚合平均按整数档计算的口径写在页内。与普通资产 rating-stars-motion 的区别是 radiogroup 口径的评分状态机实验台（对方为 role=slider 的星形动效成品组件、无参数对照与聚合派生），与 activity-rings-lab 的区别是核心在可评输入的双值与键盘口径（对方为只读进度展示）。
- 优先精调：双值分离口径、同值清零开关与锚点保留、键盘步长与方向键不循环的两处 APG 偏离、半星向上归档的聚合口径、radiogroup 与 slider 的语义选型。
- 授权边界：仅参考单选组规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；双值与聚合状态机代码为独立实现。课程文案与评价计数均为自写虚构。
- 链式内嵌第 121 轮（2026-12-07，主题：评分实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 128. [在线步进器 · 数值步进、边界钳制与长按连发](../demos/curated/stepper-lab/index.html)

- 来源：[W3C APG · Spinbutton Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) 的步进器规范（spinbutton 把值限制在离散集合/区间内，通常由可直接编辑的文本框与加/减按钮组成，文本框通常是唯一可聚焦部件；↑/↓ 小步、PageUp/PageDown 大步（可选）、Home/End 到最小/最大；role=spinbutton 与 aria-valuemin/max/now/valuetext/aria-invalid 条目）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/stepper-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；商品、单价与库存为本地虚构占位，状态只在页面内存，不联网、不保存、不下单。单入口钳制、输入解析与连发加速状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构商品（云岭观测站星空露营双人套票，单价 26800 分）数量步进——按钮步进、键盘（↑/↓ 小步、PageUp/PageDown 大步、Home/End）、直接输入提交与长按连发全部汇入单入口 `setValue`，统一做整数校验、`[1, 有效上限]` 钳制、钳制计数与来源计数；有效上限 `maxFor = min(硬上限 20, 库存)` 与虚构库存联动，库存调低到现值以下时现值立即收紧并呈现原因，上限来源（库存/硬上限）与 aria-valuemax 同源更新；直接输入经 `parseInput`/`commitInput`——只接受整数（全角数字归一化），解析失败（空/小数/混入字符）回退到原值、置 aria-invalid 并播报原因，超界才钳制落位并注明；长按连发由逻辑时钟 `stepFrame` 推进，起步延迟 400ms 后按 `HOLD_STAGES` 三段加速（160→90→45ms），到界空转不计数，松开即停；总价以整数分 `totalCents` 同源派生、`aria-valuetext` 写「N 张，合计 ¥X」完整可读形式；`prefers-reduced-motion` 时长按连发禁用、改点按步进同一状态机。与 rating-lab 的区别是任意整数值输入与解析校验（对方为离散档位单选），与 price-range-lab 的区别是单值数量语义与文本输入通道（对方为双拇指滑杆区间），与普通资产 adaptive-stepper 的区别是数量步进而非步骤向导。
- 优先精调：解析失败回退与超界钳制的分开口径、库存联动收紧与上限来源呈现、连发延迟与三段加速间隔、库存为 0 的生产口径、valuetext 呈现形式。
- 授权边界：仅参考步进器规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；状态机代码为独立实现。商品文案与库存均为自写虚构。
- 链式内嵌第 122 轮（2026-12-07，主题：数量步进器实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 129. [在线分段选择 · 单选分段、指示器几何与激活口径](../demos/curated/segmented-control-lab/index.html)

- 来源：[Carbon Design System · Content Switcher](https://carbondesignsystem.com/components/content-switcher/usage/) 的用法口径（在相似内容的不同视图间切换、同一时刻只能选中一项且恒有一项被选中、各段等宽、二元动作改用 toggle、不同内容区改用 tabs；键盘 Tab 进入后 ←/→ 导航，并明确给出「焦点即自动改变选中」与「手动改变焦点」两种选择），键盘与单选组语义按 [W3C APG · Radio Group Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) 实现；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`（APG 为 W3C Software and Document License，仅作键盘口径参照）。
- 文件：`demos/curated/segmented-control-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；观测读数与段文案为本地虚构占位，状态只在页面内存，不联网、不保存。单入口、双值与几何派生状态机为自写，语义选型与偏离口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构观测粒度分段（日/周/月/季度/年 + 可选「自定义」段）——唯一选中索引单入口 `setSelected` 汇入点选、自动口径的焦点同步、手动口径的 Space/Enter 激活、口径切换同步与移除选中段回退，统一做下标/在场校验、禁用拦截（计数并播报原因）与同值拦截；激活口径可切换对照：auto（选中跟随焦点）下方向键移动即提交，manual 下方向键只移焦点（虚线框呈现）、已提交值不变、Space/Enter 才提交，焦点值与已提交值在读数区双值分离呈现；选中指示器（实心滑块）的 left/width 由 `indicatorFor` 从选中段几何同源派生——段宽写在 `SEGMENTS` 数据里、`geometryFor` 按在场顺序累加偏移，渲染按同一数据定宽，焦点框几何由 `focusGeometry` 同源派生；「季度」为禁用段（aria-disabled），方向键经 `nextEnabled` 跳过、点选被拦截并说明原因；可选段经 `toggleSegment` 增减，移除选中/聚焦段自动回退到第一个可用段；aria 采用 radiogroup/radio + roving tabindex 而非 tablist，选型理由（同一数据的粒度值、单一读数区）与 Carbon React 版用 tablist 的分歧写在 DESIGN；方向键首尾钳制不循环（对 APG 循环原文的偏离，理由同 rating-lab）；`prefers-reduced-motion` 时指示器直接落位。与普通资产 magnetic-view-switcher 的区别是分段选择状态机实验台（对方为磁吸装饰层成品组件、无语义/激活口径对照），与 rating-lab 的区别是双值来自动作口径分离而非悬停预览、且有指示器几何派生，与 carousel-lab 指示器的区别是段本身即为可提交的值而非页码。
- 优先精调：单入口校验与拦截口径、激活口径对照与双值同步时机、指示器几何的数据定宽派生（与生产实测回填的差异）、禁用段 aria-disabled 与键盘跳过的成对口径、radiogroup 与 tablist 的语义选型。
- 授权边界：仅参考 Content Switcher 用法与单选组规范方向，**没有复制 Carbon 组件或 APG 示例源码**，未引入其依赖；状态机代码为独立实现。观测文案与读数均为自写虚构。
- 链式内嵌第 123 轮（2026-12-07，主题：分段选择器实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 130. [在线复选组 · 全选半选、分组联动与批量状态](../demos/curated/checkbox-group-lab/index.html)

- 来源：[W3C APG · Checkbox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/) 的三态复选规范（双态与三态两种复选框；三态框代表并控制一整组选项——全选为 checked、部分为 partially checked、全无为未选，激活三态框可一次改全组；role=checkbox 与 aria-checked 的 true/false/mixed；逻辑分组用 role=group + aria-labelledby 指向可见标签；聚焦时 Space 切换）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/checkbox-group-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；订阅分组与选项为本地虚构占位，状态只在页面内存，不联网、不保存。父子派生与分母口径状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构订阅偏好三组（天气/天文/站务，共 13 个子项，其中 2 个禁用）加总父级——`state` 只保存子项勾选表，组父级与总父级状态由 `groupState`/`overallState` 经 `leafStats` 每次现算（全选/半选/未选），`setChecked` 对父级 id 直接以 not-leaf 拦截，父级在数据层不可写；一切勾选汇入单入口 `setChecked` 统一做布尔校验、id 校验、禁用拦截（计数并播报原因）与同值拦截，子项切换走 `toggleItem`，点组父级走 `toggleGroup`、点总父级走 `toggleAll`，均按「非全选→全选、全选→全清」批量设置可用子项且逐项经单入口、禁用逐项跳过，批量计 batchOps 一次；禁用子项默认不计入分母，口径开关 `setCountDisabled` 可切换为计入分母（禁用项锁定未选），同一盘面下父级随即从全选掉回半选，分母口径的影响以已选/分母读数实时呈现；父级 aria-checked 经 `ariaCheckedFor` 映射、半选为 "mixed"，每组 role=group + aria-labelledby；键盘 Tab 逐项、Space 切换（Enter 不触发），渲染重建后按 kind/id 恢复焦点；APG 提到的「第三击恢复上次半选构成」可选特性未采用（与父级零存储主题冲突），理由写在 DESIGN。与 permission-matrix-lab 的区别是纵向两级分组的父子派生（对方为网格权限编辑与依赖闭包），与 faceted-filter-lab 的区别是勾选本身即被管理状态（对方为筛选条件与结果集），与 cascade-tree-lab 的区别是派生深度固定一层且核心对照在分母口径（对方为任意深度树级联）。
- 优先精调：父级只派生不存储的口径、禁用项分母口径对照、父级批量口径与第三击恢复特性的取舍、单入口校验计数、mixed 呈现与分组语义。
- 授权边界：仅参考三态复选规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；状态机代码为独立实现。订阅文案与选项均为自写虚构。
- 链式内嵌第 124 轮（2026-12-07，主题：复选混合态实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 131. [在线开关组 · 即时生效、从属联动与状态播报](../demos/curated/switch-group-lab/index.html)

- 来源：[W3C APG · Switch Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) 的开关规范（switch 只能取开/关二值、不支持第三种中间态；role=switch，开时 aria-checked="true"、关时为 "false"；开关的标签不得随状态变化而改变；逻辑分组用 role=group + aria-labelledby 指向可见标签；聚焦时 Space 改变状态、Enter 为可选）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。「即时生效」不是 APG 原文条目，而是 switch 区别于 checkbox 的通行产品语义（APG 示例本身即通知偏好与灯光开关），本实验将其显式建模并在 DESIGN 中如实标注来源。
- 文件：`demos/curated/switch-group-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；设备与提醒设置均为本地虚构占位，状态只在页面内存，不联网、不保存、不控制真实设备。单入口、生效日志、从属停用与待生效状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构观测站 8 个开关分两组（设备控制/提醒与自动化）——一切拨动汇入单入口 `setSwitch` 统一做布尔校验、id 校验、停用拦截（计数并播报原因）与同值拦截，普通开关改值成功即同步追加带序号的生效记录（`state.log` 只记真正发生的生效，被拦截、同值与待生效意图不入日志，分别走 blocked/cancels 计数）；从属联动——取暖器/除湿机/夜灯以 `dependsOn` 指向总电源，`isDisabled` 现算停用，停用时 aria-disabled、tabindex=-1、点击拦截说明原因，但值保留不被改写，`onCount` 仍按保留值计数、状态文本作「已停用（保留：开）」与「已关闭」分开呈现，总电源重开后从属开关按原值恢复；延迟生效反例——「自动生成日报」拨动先经 `setSwitch` 创建 `pending`（快照创建时的延迟时长），逻辑时钟 `stepFrame`（单步 dt 钳制 100ms）推进倒计时、归零经 `applyPending` 落值并以 kind="delayed" 记入日志，待生效期间 aria-checked 始终呈现已生效旧值、再拨动按目标区分无动作或取消（计 cancels）；延迟时长经 `setDelayMs` 钳制 1–10 秒并按 500ms 取整，改时长不影响已在途的待生效；role=switch + aria-checked 只认已生效值，可访问名由 aria-labelledby 指向固定标签（符合 APG 标签不随状态变化条目），每组 role=group + aria-labelledby；键盘 Tab 逐个、Space 切换（Enter 按 APG 可选条目有意不绑定，理由写在 DESIGN），渲染重建后恢复焦点；倒计时逐秒变化不进 aria-live、只在生效/拦截/取消时节流播报；`prefers-reduced-motion` 时 rAF 停转，改由「推进 500ms」经 `advanceTime` 手动步进同一 stepFrame。与 checkbox-group-lab 的区别是生效语义正相反（对方勾选是待提交的选择且核心在父子派生，本实验拨动即生效并留痕、无父子派生），与 smart-home-lab 的区别是只研究开关控件语义（对方为家居场景模拟），与 segmented-control-lab 的区别是各开关独立二值（对方组内恒一选）。
- 优先精调：单入口校验与计数口径、生效日志只记真实生效的边界、从属停用保留原值的联动口径、待生效快照时长与取消口径、标签固定与 Enter 不绑定的键盘口径。
- 授权边界：仅参考开关规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；状态机代码为独立实现。设备与提醒设置均为自写虚构。
- 链式内嵌第 125 轮（2026-12-07，主题：开关组实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 132. [在线标签页 · 面板切换、激活口径与键盘导航](../demos/curated/tabs-lab/index.html)

- 来源：[W3C APG · Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) 的标签页规范（标签页是分层内容区、同一时刻只显示一个面板；容器 role=tablist，标签 role=tab、面板 role=tabpanel；tab 以 aria-controls 指向其 tabpanel、激活标签 aria-selected="true"、tabpanel 以 aria-labelledby 反指其 tab；Tab 移入标签列表时焦点落在激活标签上，面板无可聚焦元素时面板本身 tabindex="0"；水平列表 ←/→ 移焦且首尾循环、移焦可同时激活，Space/Enter 激活未被自动激活的标签，Home/End 为可选；模式页同时给出自动激活与手动激活两个示例，并注记面板预加载无延迟时推荐自动激活）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/tabs-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；面板读数均为本地虚构占位，状态只在页面内存，不联网、不保存。单入口、双值分离与口径切换状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构观测站数据面板 5 个标签（总览/气象/天文/设备维护·禁用/历史档案）各带独立面板——唯一激活标签只经单入口 `setActive` 改变（id 校验、禁用拦截计数、同值拦截，内部 `applyActive` 为唯一落值路径），点选、手动口径的 `activateFocused`、口径切回自动时的同步都只调它；焦点值与激活值双值分离：自动口径下 `moveFocus` 移焦即激活，手动口径下只移焦（焦点标签虚线框呈现、面板不切换）、Space/Enter 才激活，读数区把激活标签与焦点标签分开呈现；`setMode` 切换口径并计数，切回自动时立即以焦点标签同步激活、切到手动时激活值保持；roving tabindex 锚点取激活标签（`tabIndexFor` 只给激活标签 0），手动口径下焦点标签靠程序化聚焦到达、Tab 离开再回来仍落在激活标签（APG 口径的直接结果，页内写明）；方向键按 APG 原文首尾循环、经 `nextEnabledId` 跳过禁用标签，Home/End 到首尾可用标签；禁用标签以 aria-disabled 呈现、点选被拦截并说明原因；tab/tabpanel 经 aria-controls 与 aria-labelledby 成对关联，非激活面板 hidden、面板 tabindex="0"；本页无逻辑时钟，`prefers-reduced-motion` 只关停过渡。与 segmented-control-lab 的区别是每个标签带独立 tabpanel、语义为 tablist（对方切换同一数据的粒度值、单一读数区、radiogroup），与 carousel-lab 的区别是无自动推进（对方为轮播计时/暂停状态机），与 anchor-nav-lab 的区别是非激活面板 hidden 的离散切换（对方为滚动派生的长文档 scrollspy）。
- 优先精调：单入口校验与计数口径、激活口径对照与切回自动的同步时机、roving tabindex 锚点取激活标签的口径、方向键循环与禁用跳过的成对口径、aria 成对关联与面板 tabindex 呈现。
- 授权边界：仅参考标签页规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；状态机代码为独立实现。面板文案与读数均为自写虚构。
- 链式内嵌第 126 轮（2026-12-07，主题：标签页实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 133. [在线手风琴 · 展开折叠、单开互斥与键盘导航](../demos/curated/accordion-lab/index.html)

- 来源：[W3C APG · Accordion Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) 的手风琴规范（标题是包在标题元素内的 button 且为其唯一元素、面板可见时 aria-expanded="true"、标题以 aria-controls 指向面板、面板不可收起时标题 aria-disabled="true"、面板可选 role="region" 并以 aria-labelledby 反指标题且同时可展开面板超过约 6 个时应避免 region 泛滥、Enter/Space 切换、Tab 逐个到达所有可聚焦元素；↑/↓/Home/End 标题间移焦为模式页示例的可选键盘支持）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/accordion-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；问答文案均为本地虚构占位，状态只在页面内存，不联网、不保存。单入口、展开集合与锁定口径状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构访客常见问题 6 节（「团体接待」禁用，同时可展开的面板至多 5 个）——一切展开/收起只经单入口 `setExpanded` 改变，统一做 id 与布尔校验、禁用拦截（计数并播报原因）、同值拦截与「收起最后一节」拦截，`toggleSection` 只是取反包装；展开模式两档对照：single 单开互斥（展开一节自动收起其余，自动收起不单独计数、写进同一条播报）与 multi 允许多开（各节独立），切回单开且展开多节时经 `setMode` 保留文档顺序最靠前的一节；「允许全部收起」口径只约束单开模式——不允许时唯一展开的节被 `isCollapseLocked` 锁定、标题按 APG 条目置 aria-disabled 并标「不可收起」，收起被拦截并播报出路，关掉该口径且当前零展开时自动展开第一节可用节以满足「至少一节展开」的不变量；每节标题为原生 button 包在 h3 内，aria-expanded 标记展开态、aria-controls 指向面板，面板 role="region" 以 aria-labelledby 反指标题成对关联；键盘 Enter/Space 由原生 button 的 click 承担（keydown 不重复处理，避免双重切换），↑/↓ 经 `stepFocus`/`nextEnabledId` 在标题间移焦（首尾循环、跳过禁用节），Home/End 经 `goBoundary` 到首尾可用标题；禁用标题取 aria-disabled 保留在 Tab 顺序中、点选拦截并说明原因；展开集合、锁定状态与四项计数经 `summary` 同源派生呈现；本页无逻辑时钟，`prefers-reduced-motion` 只关停过渡。与 email-thread-lab 的区别是通用手风琴控件的展开集合口径（对方是披露模式展开邮件线程、无互斥/全关口径），与 tabs-lab 的区别是集合语义而非单值选中（对方恒一激活、面板互斥呈现，本实验多开可多节并存），与普通资产 bouncy-accordion 的区别是语义与口径实验台（对方为弹性展开动画成品组件、无口径对照）。
- 优先精调：单入口校验与拦截口径、单开互斥的自动收起计数与切回单开的收敛口径、全关口径的锁定条件与不变量处理、标题/面板成对关联与 region 的数量取舍、Enter/Space 不重复处理与禁用标题的成对口径。
- 授权边界：仅参考手风琴规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；状态机代码为独立实现。问答文案均为自写虚构。
- 链式内嵌第 127 轮（2026-12-07，主题：手风琴实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 134. [在线面包屑 · 路径折叠、中间省略与当前页标记](../demos/curated/breadcrumb-lab/index.html)

- 来源：[W3C APG · Breadcrumb Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/) 的面包屑规范（面包屑是按层级顺序指向当前页各级父页的链接列表、整体放在 navigation 地标内并以 aria-label 或 aria-labelledby 命名、当前页链接以 aria-current="page" 标记、当前页元素不是链接时 aria-current 可选、键盘交互不适用）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。
- 文件：`demos/curated/breadcrumb-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；路径文案均为本地虚构占位，状态只在页面内存，不联网、不保存。折叠派生、导航意图与省略菜单状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构资料库深层分类路径三档预设（浅 4 级 / 标准 6 级 / 深 8 级）——折叠判定只由层级数与口径参数同源派生：保留首部 1 级 + 尾部 N 级（N 可调 1–4），被省略级数 = 总级数 − 1 − N，仅当被省略达到 2 级才折叠（只省略 1 级全显），`foldFor` 一次派生各级角色（link / hidden / current），不依赖实测宽度，浅路径 + 尾部 1 恰好越过折叠临界可现场对照；被省略层级收进「…」省略段（button + aria-expanded/aria-controls），开合只经 `setMenu`/`toggleMenu`（无被省略层级时 no-hidden 拦截），Esc 关闭并归还焦点、点外关闭、菜单内 ↑/↓/Home/End 移焦，选中一级经单入口 `navigateTo` 记意图并关闭菜单；点任何一级只记录一条「导航意图」读数并播报，不真的跳转、不截断也不改写路径，当前页（末级）以 current-page 在逻辑层拦截计数；当前页以 aria-current="page" 标记并做成非链接呈现，nav 以 aria-label="面包屑" 命名、ol 承载层级顺序、分隔符以 aria-hidden 的 span 呈现；切换预设清空意图、预设与尾部调整都关闭菜单，尾部调整不清意图；总级数、可见级数（含省略段）、被省略级数、当前页与五项计数经 `summary` 同源派生；本页无逻辑时钟，`prefers-reduced-motion` 只关停过渡。与 anchor-nav-lab 的区别是当前页由路径末级派生而非滚动 scrollspy，与 tabs-lab 的区别是层级包含关系而非面板切换，与普通资产 animated-breadcrumb 的区别是参数驱动折叠 + 只记意图（对方为宽度驱动折叠 + 点级截断路径的动效成品组件）。
- 优先精调：折叠临界与 foldFor 派生口径、navigateTo 意图口径与当前页拦截、省略菜单的开合与焦点归还、APG 呈现规范（地标/ol/aria-current/分隔符 aria-hidden）、预设与尾部切换的连带处理。
- 授权边界：仅参考面包屑规范方向，**没有复制或移植 APG 示例源码**，未引入其依赖；状态机代码为独立实现。路径文案均为自写虚构。
- 链式内嵌第 128 轮（2026-12-07，主题：面包屑实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 135. [在线分页 · 页码窗口、省略折叠与每页条数](../demos/curated/pagination-lab/index.html)

- 来源：[Carbon Design System · Pagination](https://carbondesignsystem.com/components/pagination/usage/) 用法（分页把大量内容分到多页并让用户控制每页看多少；组成部分为每页条数、当前显示范围、当前页与总页数、上一页/下一页按钮；分页导航变体的省略号溢出按钮表示被折叠页码且不应出现在页码序列首尾；到首尾页时 prev/next 的产品口径是禁用或开启循环）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。WAI-ARIA APG 没有分页器专门模式页，当前页的 aria-current="page" 与 nav 地标命名按 APG 通用条目落实，不冒充规范原文。
- 文件：`demos/curated/pagination-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；记录文案均为本地虚构占位（种子确定性生成），状态只在页面内存，不联网、不保存。窗口派生、重锚与跳转解析状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构观测记录 237 条（`mulberry32` 种子整批生成、同种子可复现、换种子整批更换），只渲染当前页切片，总页数由总数与每页条数同源派生——页码窗口由纯函数 `pageWindow` 派生（总页数 ≤ 7 全显；超过时保留首页、末页与当前页 ±1，排序后在不相邻处插入省略段，窗口至多 7 项、随当前页在首/中/尾滑动、省略段永不出现在首尾且以 span + aria-hidden 纯呈现不可点）；一切翻页只经单入口 `setPage`（上一页/下一页经 `stepPage`、页码点选、跳转输入经 `commitJump` 解析后共用一条落值路径，整数校验、超界钳制并计 clamped 且播报文案注明、同值不重复翻页），首尾页时 prev/next 以 at-first/at-last 在逻辑层拦截计数（与 Carbon 到头禁用或循环的产品口径差异写在 DESIGN）；每页条数 10/20/50 切换经 `setPageSize` 按原当前页首条记录的全局下标重锚新页码（floor(firstIndex / 新条数) + 1），保证首条记录仍在本页；跳转输入 `parseJump` 只接受整数（全角数字归一化），解析失败经 `commitJump` 计 jumpErrors、输入框回填当前页并播报回退；当前页按钮以 aria-current="page" 标记、整条分页放在 aria-label 命名的 nav 地标内；焦点在分页按钮上时 ←/→ 逐页翻页，渲染重建后恢复焦点；总数、总页数、当前页、本页范围、窗口构成与六项计数经 `summary` 同源派生；本页无逻辑时钟，`prefers-reduced-motion` 只关停过渡。与 breadcrumb-lab 的区别是同层页码序列的窗口省略（对方是层级路径折叠、当前页不可点、点级只记意图），与 anchor-nav-lab 的区别是当前页为离散状态而非滚动派生，与 virtual-scroll-lab 的区别是按页离散切分而非单页虚拟滚动，与普通资产 animated-pagination 的区别是窗口派生与重锚口径的语义实验台（对方为 8 页胶囊滑动动效成品组件、自述页数超过 10 不适用）。
- 优先精调：pageWindow 的保留集合与全显临界、setPage 的钳制与计数口径、首尾边界拦截与 Carbon 产品口径的差异、每页条数重锚的首条不丢失口径、跳转输入的解析回退。
- 授权边界：仅参考 Carbon Pagination 用法方向，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。记录文案均为自写虚构（种子生成）。
- 链式内嵌第 129 轮（2026-12-07，主题：分页器实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 136. [在线工具提示 · 显隐口径、延迟计时与双通道触发](../demos/curated/tooltip-lab/index.html)

- 来源：[Carbon Design System · Tooltip](https://carbondesignsystem.com/components/tooltip/usage/) 用法（工具提示在悬停或聚焦时提供简短补充信息、不放完成任务所必需的信息、气泡内不放可交互元素——需要交互改用 toggletip；指针停留在触发器或气泡容器上时提示保持、移开消失；Tab 聚焦触发器显示、Esc 关闭、焦点移开消失）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。WAI-ARIA APG 没有 tooltip 独立模式页，`role="tooltip"` 与 `aria-describedby` 按 APG 通用条目落实，不冒充规范原文；Carbon 未规定具体延迟数值，本实验的延迟区间与默认值是自定口径。
- 文件：`demos/curated/tooltip-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；仪表盘与说明文案均为本地虚构占位，状态只在页面内存，不联网、不保存。显隐状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构观测站仪表盘 6 个触发器，同一时刻至多一个提示可见，一切显隐只经单入口 `setTip`（id 校验、同值不重复计数、shows/hides 计数），待显示/待关闭只是带剩余毫秒的计时槽而非可见状态；悬停通道经 `hoverEnter` 登记 pending、逻辑时钟满显示延迟（0–1000ms 可调、默认 300ms）才显示，未达延迟离开取消并计 cancels；聚焦通道经 `focusIn` 立即显示并单独计 focusShows；`pressEscape` 关闭后该触发器记入 dismissed、本次悬停/聚焦内不重显（计 suppressed），只在指针离开或焦点移开时清除；离开经 `startClosing` 走关闭延迟（0–500ms 可调、默认 150ms），气泡可悬停开时移入气泡取消关闭计时、关时按已离开处理；`stepFrame` 单步钳制 100ms，`prefers-reduced-motion` 时改「推进 250ms」经 `advanceTime` 分片手动步进同一状态机；触发器与气泡只构建一次原位更新 hidden，逐触发器五种状态与六项计数经 `summary` 同源派生。与 notification-center-lab 的区别是瞬时不可交互的补充说明（对方是常驻可操作的通知列表），与普通资产 animated-tooltip-people 的区别是显隐状态机实验台（对方为单通道悬停动效成品组件、无延迟口径与读数）。
- 优先精调：setTip 单入口与唯一可见口径、双通道延迟对照与 cancels 计数、Esc 的 dismissed 会话口径与清除时机、气泡可悬停与关闭延迟的配合、逻辑时钟单步钳制。
- 授权边界：仅参考 Carbon Tooltip 用法方向，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。文案均为自写虚构。
- 链式内嵌第 130 轮（2026-12-07，主题：工具提示实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 137. [在线头像组 · 溢出折叠、计数徽章与名单展开](../demos/curated/avatar-group-lab/index.html)

- 来源：Carbon Design System 主站没有头像组专门组件页，可核实的官方口径来自 Carbon 官方 Svelte 组件库的 [UserAvatarGroup](https://svelte.carbondesignsystem.com/components/UserAvatarGroup) 文档（max 限制显示数、其余成员折入「+N」溢出头像、计数超过 99 显示「99+」、max 为 0 时全显、大名单可用 total 给真实总数、悬停溢出头像可见被隐藏者姓名）；实施前实际打开官方文档页核实，上游 Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。排序口径、名单展开与增删联动为 Carbon 未规定的本实验自定口径，徽章展开按 WAI-ARIA APG Disclosure 通用条目落实（button + aria-expanded / aria-controls），APG 无头像组独立模式页，均如实标注、不冒充规范原文。
- 文件：`demos/curated/avatar-group-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；成员姓名、岗位与在线状态均为本地虚构占位（首字加色块、无真实照片），状态只在页面内存，不联网、不保存。折叠派生与增删状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构观测站值班组 12 位成员——成员名单是唯一数据源，头像排、徽章与完整名单全部由纯函数 `visibleMembers` 同源派生（排序后取前 N 显示、其余计入徽章，徽章数 = 总数 − N、无溢出不渲染徽章）；最大显示数 3–8 可调（`setMaxVisible` 整数校验与拦截计数）；排序口径两档对照决定被折叠者（join 加入顺序 / online 在线优先的稳定分区，离线成员先被折叠，默认盘面两档可见集合不同）；「+N」徽章为 button + aria-expanded/aria-controls，开合只经 `setExpanded`（无溢出以 no-overflow 拦截），展开完整名单逐人呈现状态点与「显示中 / 已折叠」标记并可逐人移除，Esc 关闭归还焦点，名单内 ↑/↓/Home/End 在移除按钮间移焦；增删只经 `addMember` / `removeMember` 单入口（候选池 4 人、池空与不在组内等拦截计数），增删后折叠自动重新派生、溢出归零时名单自动收起；徽章计数上限 `badgeLabelFor` 超过 99 显示「99+」（与来源一致，本实验名单至多 16 人不会触发）；总数、显示/折叠数、在线数与逐人标记经 `summary` 同源派生；本页无逻辑时钟，`prefers-reduced-motion` 只关过渡。与普通资产 avatar-group-motion 的区别是折叠口径实验台（对方为悬停整组展开的动效成品组件、固定人数与显示数、无排序口径与读数），与 faceted-filter-lab 的区别是对象为成员名单而非已选筛选条件，与 checkbox-group-lab 的区别是名单无勾选语义。
- 优先精调：visibleMembers 的折叠派生与无溢出不渲染徽章、排序口径对被折叠集合的影响、徽章展开的单入口与溢出归零自动收起、增删单入口的拦截口径、badgeLabelFor 的 99+ 上限。
- 授权边界：仅参考 Carbon 官方 Svelte 组件库的溢出口径方向，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。成员文案均为自写虚构。
- 链式内嵌第 131 轮（2026-12-07，主题：头像组实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 138. [在线标签输入 · 录入解析、去重校验与上限拦截](../demos/curated/tag-input-lab/index.html)

- 来源：[Carbon Design System · Tag](https://carbondesignsystem.com/components/tag/usage/) 用法（四种变体中 dismissible 用于过滤与创建用户生成内容、带关闭图标；标题应简短、尽量在 20 字符内；关闭图标经 Tab 获得焦点、Enter/Space 删除）与 [Text input](https://carbondesignsystem.com/components/text-input/usage/) 用法（自由文本录入、helper text 说明格式并常驻、无效内容进入 error 态并给出错误信息、实时校验保持数据干净、计数到上限后阻止继续录入并提示）；实施前实际打开两个官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。WAI-ARIA APG 没有标签输入独立模式页，删除按钮与键盘漫游按 APG 通用条目落实，不冒充规范原文；分隔符成签、粘贴拆分、四类拦截与上限可调为本实验自定口径。
- 文件：`demos/curated/tag-input-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与标签文案均为本地虚构占位（云岭观测站观测记录关键词），状态只在页面内存，不联网、不保存。录入解析与校验状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：虚构观测记录关键词标签（预置 3 个）——一切成签只经单入口 `addTag`：先 `normalizeTag` 规范化（trim、内部连续空白折叠为单个空格），再依次校验 empty（空）/ too-long（超单签长度）/ duplicate（`keyFor` 小写口径、不区分大小写）/ full（超总数上限），四类拦截分别计数并逐条播报原因，duplicate 排在 full 之前，成签成功才清空输入框、失败保留原文供修改；Enter 与中英文逗号成签（中文输入法组合态期间不触发），粘贴经 `parsePaste` 按中英文逗号、顿号、分号与换行拆分逐段走同一入口、`commitPaste` 汇总成败段数，不含分隔符的粘贴不接管、照常进入输入框；单签长度上限 4–24（默认 12）与总数上限 4–20（默认 10）可调且不追溯存量——调低后超长既有签标出保留、只拦截新录入，总数已满由 `summary` 的 full 派生禁用输入框与添加按钮并给出提示、删到上限以下恢复；删除只经 `removeTag`（点 ×、输入为空时退格经 `backspaceOnEmpty` 删末签、Delete 经 `deleteFocused` 删聚焦签），焦点位置 `focusIndex` 为逻辑状态，←/→ 经 `moveFocus` 在输入框与标签间首尾相接漫游、删除后焦点落到继任标签；标签总数、剩余名额与八项计数经 `summary` 同源派生；本页无逻辑时钟，`prefers-reduced-motion` 只关停过渡。与普通资产 multi-select-tags 的区别是自由录入解析与分级拦截（对方为从既有候选过滤点选成签的成品组件、无自由录入），与 mention-completion-lab 的区别是成签对象为用户原文文本（对方为补全选择既有对象），与 faceted-filter-lab 的区别是标签即录入数据本身（对方 chips 为筛选条件状态）。
- 优先精调：addTag 的四类拦截顺序与计数口径、parsePaste 的分隔符集合与粘贴接管阈值、上限可调的不追溯口径与已满禁用、焦点状态机的首尾相接漫游与删除后继任、输入法组合态不触发成签。
- 授权边界：仅参考 Carbon Tag 与 Text input 用法方向，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。标签文案均为自写虚构。
- 链式内嵌第 132 轮（2026-12-07，主题：标签输入实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 139. [在线数字滚动 · 目标计数、缓动曲线与到达口径](../demos/curated/count-up-lab/index.html)

- 来源：[Motion · animate()](https://motion.dev/docs/animate) 文档（`animate` 可直接对数字补间、`onUpdate` 每帧给出最新值、补间到 motion value 自动写入最新值；tween 类型由 duration 与 ease 决定，ease 命名含 linear / easeOut / easeInOut；动画完成以 Promise 兑现、新动画打断旧动画为常规用法）；实施前实际打开官方文档页核实，上游 motiondivision/motion 为 MIT 许可证，复用已注册参考项目 `ref-motiondivision-motion`。缓动在本实验以三次多项式近似实现（不逐点等同 Motion 的 cubic-bezier），retarget、到达与拦截口径为本实验自定，不冒充文档原文。
- 文件：`demos/curated/count-up-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与数值均为本地虚构占位（云岭观测站数据看板），状态只在页面内存，不联网、不保存。滚动状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：虚构观测站看板四个指标计数器（观测记录/在线设备/今日访客/数据总量，量级与格式各异）——一切滚动只经单入口 `setTarget` 登记目标：bad-id / unknown-id / bad-value 三类拦截分别计数并播报、有限但超界的值钳制到指标上限并注明，通过校验才计设定次数；`stepFrame` 以逻辑时钟统一推进全部进行中计数器（单步 dt 钳制 100ms），显示值由 `progressOf` 与 `easeValue` 纯函数派生、不单独存当前值，缓动三档（linear / easeOut / easeInOut）可切、时长 600–3000ms 可调，改参数按统一结算对进行中的计数器重新派生；滚动中改目标以当前显示值为新起点 retarget（计数、显示不跳变），目标减小同理向下滚，目标等于当前显示值且未在滚动时不起滚；到达时钳制落位、arrivals 只计一次、aria-live 只播报到达与拦截原因、逐帧数字不进 live 区；格式化由 `formatValue` 按指标定义派生（千分位、小数位、前后缀），滚动帧、读数表与到达播报同源；`prefers-reduced-motion` 时设定目标经同一到达路径直接落位。与 press-charge-lab 的区别是输入为目标数值而非按压时长（对方有阈值与过充、本实验无），与 activity-rings-lab 的区别是呈现数值本身的补间而非环形比例，与 avatar-group-lab 的区别是数字有时间维度（对方徽章数为静态派生）。
- 优先精调：setTarget 的三类拦截与钳制口径、retarget 以当前显示值再出发的时长重算、统一结算改参数的跳变取舍、到达单次播报、缓动多项式近似与 bezier 的差异。
- 授权边界：仅参考 Motion animate() 的数值补间方向，**没有复制 Motion 源码**，未引入其依赖；状态机代码为独立实现。指标与数值均为自写虚构。
- 链式内嵌第 133 轮（2026-12-07，主题：数字滚动实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 140. [在线密码输入 · 规则校验、强度派生与可见性切换](../demos/curated/password-input-lab/index.html)

- 来源：[Carbon Design System · Text input](https://carbondesignsystem.com/components/text-input/usage/) 用法中的 Password input 小节（密码输入是文本输入的子变体、默认隐藏字符、用户点击字段右侧的 view 图标切换字符可见性、应提供详细 helper text 列明数据格式要求）与同页实时校验口径（实时校验保持数据干净、无效内容进入 error 态并给出错误信息）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。强度口径另参考 [NIST SP 800-63B](https://pages.nist.gov/800-63-3/sp800-63b.html)（美国政府出版物，公有领域）的长度优先思想：长度是首要杠杆、字符组合规则不被推荐（第 4 版为不得施加）、应允许粘贴与密码管理器、建议提供显示密码选项；本实验的简化偏离如实标注——字符类要求开关是作为实验变量保留的对照组、强度公式为自定简化（NIST 不提供强度评分公式）、长度下限三档（8/12/16）是实验变量而非 NIST 数值，均不冒充规范原文。
- 文件：`demos/curated/password-input-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与示例密码均为本地虚构占位（云岭观测站账号注册），密码只存页面内存、不联网、不保存，页内显著提示勿输入真实密码。规则派生与强度派生为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：一切密码值变更只经单入口 `setPassword`（键入与粘贴都由 input 事件汇入、粘贴不拦截整段同路，非文本 bad-type 拦截、同值不重复计 edits），明文只存在 state 与输入框本身，`summary` 只派生长度、字符类构成、逐条规则结果与强度，绝不回显明文（已用断言验证）；规则集由 `checkRules` 按配置现算——长度下限三档（8/12/16，`setMinLen` 只接受这三档）与四个字符类要求开关（`setRequire` 校验 key 与布尔），改配置只改规则不改密码本身，未启用规则不参与通过判定；`confirmPassword` 在空密码或规则未全过时以 rules-unmet 拦截并逐条列出未通过规则，全过只计次不保存（演示口径）；强度由 `strengthOf` 纯函数独立派生 0–4 分（长度分 ≥8/≥12/≥20 得 1/2/3 + 多样性分 3 类 1 分、4 类 2 分 − 惩罚：`repeatRun` ≥3 扣 1、`sequenceRun` ≥4 扣 1，钳制 0–4），与规则相互独立——预置对照示例 `Password1234` 默认规则全过但强度 2（中等，含 1234 序列惩罚），长口令 `yunling station morning fog` 强度 3（较强）却因缺大写与数字不合规，关掉这两项要求后同一口令立刻合规；强度以 4 段条 + 文字等级 + 得分构成明细同源呈现、不只靠颜色；可见性切换只经 `toggleVisibility` 翻 visible，输入框节点只构建一次、仅改 type 属性，不改值、不重建、焦点与光标保持，按钮 aria-pressed 呈现状态；反馈与 aria-live 只含长度、通过条数与强度等级、不逐字播报且不含明文；本页无逻辑时钟，`prefers-reduced-motion` 只关过渡。与 tag-input-lab 的区别是单值秘密的规则/强度派生（对方为多值录入解析与分级拦截），与 inline-edit-lab 的区别是无编辑态切换、校验实时派生，与 stepper-lab 的区别是对象为文本秘密而非数值解析钳制。
- 优先精调：setPassword 单入口与明文不进读数的边界、checkRules 的配置派生与改配置不改密码、strengthOf 的长度优先与两类惩罚、两个对照示例的独立性演示、可见性切换的单节点改 type 口径。
- 授权边界：仅参考 Carbon Text input（Password input 小节）用法与 NIST SP 800-63B 的长度优先思想，**没有复制 Carbon 组件源码**，未引入其依赖；派生函数为独立实现。场景与示例密码均为自写虚构。
- 链式内嵌第 134 轮（2026-12-07，主题：密码输入实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 141. [在线骨架屏 · 加载时序、闪烁节奏与内容落位](../demos/curated/skeleton-load-lab/index.html)

- 来源：[Carbon Design System · Loading 模式](https://www.carbondesignsystem.com/building-blocks/core/patterns/loading)（骨架态是组件的简化版本、用于初始加载表明信息尚未全部就位、只应出现数秒、真实内容落位即消失；用动效表明页面没有卡死、数据仍在拉取；只画整体架构，适用于容器类与数据类组件及数据型文本，动作类组件一般不需要，通知、溢出菜单、下拉项、弹窗本身与加载器本身绝不能做成骨架态；落位顺序按渐进加载分批规划）；实施前实际打开官方模式页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。Carbon 未规定就绪时刻、总时限、超时与重试口径，本实验的逻辑时钟、四态派生、超时重试与错峰相位均为自定口径，不冒充原文；闪烁由 CSS 动画改为逻辑时钟派生相位以便断言。
- 文件：`demos/curated/skeleton-load-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与数值均为本地虚构占位（云岭观测站看板五块），状态只在页面内存，不联网、不保存。加载状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：五块（指标卡组/气温趋势图/设备状态列表/观测简报/值班公告，各有等待延迟与就绪时刻）由同一逻辑时钟推进——每块只存起始时刻等少量状态，当前状态由 `blockStateAt` 按已用时纯函数派生四态（等待中/骨架闪烁/已落位/已超时）；就绪与超时的先后由 readyAt 与总时限的大小决定：readyAt 大于总时限的块本轮必然超时（默认「值班公告」2700ms > 2500ms 即如此），提高总时限后重试才可落位；闪烁相位 `phaseOf` 由全局时钟与块下标错峰同源派生（错峰 0–400ms 可调、0 为同相位），只驱动高光位置不影响状态；超时块经 `retryBlock` 单独重试（只重置该块起始时刻并跳过等待延迟，其余块时钟不动，bad-id/unknown-id/not-timeout 三类拦截分别计数），`restartLoad` 统一重走时序；总时限 1500–4000ms 可调、改参数经 `scanTransitions` 立即按新口径结算；超时每轮只播报一次、全部落位只播报一次，骨架容器 aria-hidden、块容器 aria-busy、真实内容落位前 hidden 不进无障碍树；`prefers-reduced-motion` 时停闪（相位恒 0）且自动时钟停转，改「推进 250ms」手动步进同一状态机。与 count-up-lab 的区别是离散加载状态派生（对方为数值连续补间），与 press-charge-lab 的区别是多块并行就绪与总时限对照（对方为单值按压充能），与普通资产 skeleton-shimmer 的区别是时序/时限/重试口径可调可读数（对方为固定时序的成品动效组件）。
- 优先精调：blockStateAt 的四态派生与就绪/超时先后判定、retryBlock 只重置单块的口径、phaseOf 错峰派生与状态无关性、scanTransitions 的超时/完成单次播报、改总时限的立即结算。
- 授权边界：仅参考 Carbon Loading 模式的骨架态口径方向，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。看板与数值均为自写虚构。
- 链式内嵌第 135 轮（2026-12-07，主题：骨架屏实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 142. [在线计数徽章 · 聚合口径、溢出封顶与已读清零](../demos/curated/count-badge-lab/index.html)

- 来源：[Carbon Design System · Status indicators 模式](https://www.carbondesignsystem.com/building-blocks/core/patterns/status-indicators) 的 Badge indicator 小节（带数字徽章用于有新条目或更新条目的确切计数、且用户需要知道更新数量时，最常出现在头部通知区、与头像或图标并用，徽章显示在幽灵图标按钮之上、用户确认后清除，带数字徽章计数上限为三位数、最后一位用加号；无数字圆点徽章用于有新通知但确切数量未知或不重要时）与 Carbon 官方 Svelte 组件库的 [BadgeIndicator 文档](https://svelte.carbondesignsystem.com/components/BadgeIndicator)（省略 count 或为 0 时呈现空圆点、数值大于 999 显示「999+」、字符串可覆盖封顶、UI Shell 头部通知为典型位置）；实施前实际打开两个官方页面核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。Carbon 主站没有独立的计数徽章组件页（口径散在模式页与 Svelte 文档中），如实标注；封顶档位 Carbon 口径为三位数上限，本实验为便于小计数对照改作 9+ / 99+ 两档实验变量，多来源聚合、静音不计入总数与封顶变化播报均为自定口径，不冒充原文。
- 文件：`demos/curated/count-badge-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与计数均为本地虚构占位（云岭观测站消息中心：私信 / 提及 / 待办），状态只在页面内存，不联网、不保存。聚合与封顶状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：三个来源的真实计数为唯一数据源，一切徽章由 `badgeFor` 纯函数按封顶档位与呈现模式派生——计数 0 不渲染，数字模式下超过封顶显示「9+ / 99+」，圆点模式只显点但读数表与无障碍名称仍给真实计数；总计数 `totalCount` 只汇总未静音来源，总徽章对总计数走同一次 `badgeFor`，改档位或模式时全部徽章同时重新派生、真实计数不变；一切计数变化只经 `applyEvent`（增减事件、负增量钳制到 0）与 `clearSource`（点开清零）两入口，bad-source / bad-delta / already-zero / bad-value / bad-mode / bad-cap 六类拦截分别计数；静音经 `setMuted` 只改「是否计入总徽章」，来源计数与徽章保留并标静音、取消后立即重新计入；aria-live 只播报清零、封顶进入/离开（由 `cappedIds` 前后对比派生）与拦截原因，普通增减不刷屏；本页无逻辑时钟，`prefers-reduced-motion` 只关徽章缩放过渡。与 notification-center-lab 的区别是只研究计数聚合（对方为通知列表级未读管理），与 avatar-group-lab 的 badgeLabelFor 的区别是事件驱动的多来源聚合（对方为名单折叠的静态计数），与普通资产 notification-badge-pop 的区别是口径可调可读数（对方为单徽章动效成品）。
- 优先精调：badgeFor 的封顶与圆点派生、totalCount 的静音聚合口径、applyEvent 的钳制与封顶变化结算、clearSource 的清零与总徽章重派生、六类拦截的分类。
- 授权边界：仅参考 Carbon Status indicators 模式与 Svelte BadgeIndicator 文档的徽章口径方向，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。消息中心与计数均为自写虚构。
- 链式内嵌第 136 轮（2026-12-07，主题：计数徽章实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 143. [在线日期输入 · 文本解析、格式校验与日历派生](../demos/curated/date-input-lab/index.html)

- 来源：[Carbon Design System · Date picker 用法](https://carbondesignsystem.com/components/date-picker/usage/)（简单日期输入适合用户记得住的日期、只用文本字段不必打开日历；日期格式说明应作为 helper text 出现在字段下方或与标签同行、不能只放在 placeholder 里否则输入后消失；日期格式随地区不同——有的用月/日/年、有的用年-月-日，分隔符有横线也有斜线；无效字段应被清晰标记、且只标记真正触发错误的那个字段；用 min/max 日期约束可选范围以防用户出错；即使配日历也要保留文本录入的简单方式）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。历法规则（闰年、每月天数）与星期派生为公历常识口径、按公历算法独立实现。三种格式族、四类拦截分类、范围三档与固定演示基准日为本实验自定口径，不冒充原文。
- 文件：`demos/curated/date-input-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与日期均为本地虚构占位（云岭观测站观测日志日期录入），状态只在页面内存，不联网、不保存。文本解析与日历派生为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：一切录入只经单入口 `commitDate`——先 `normalizeText`（全角数字与全角分隔符归一、trim），再由 `parseDateText` 按格式族拆分（分隔符族 YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD 同一分隔符、中文族 YYYY年M月D日、紧凑族 YYYYMMDD），拆分后用 `daysInMonth`（含闰年规则）逐项校验，bad-format / bad-month / bad-day / out-of-range 四类拦截按格式→月→日→范围顺序分别计数、同一错误只有一个归因，bad-day 附该月天数，失败保留原文不改当前值；合法日期归一 ISO 并经 `entryReadout` 派生星期、本月天数、闰年、本月第几周与距基准日天数，历史只存归一结果（上限 8 条）；演示基准日固定 2026-12-07（星期一）使读数可复现；范围口径三档（不限 / 不晚于基准日 / 自定义区间，边界任一可空、只经 `setRangeBound` 设置，解析失败或起始晚于结束记 bad-bound 原边界不变，设边界自动切 custom），改口径只重新判定当前日期与历史的 inRange、不改任何已录入值；舞台月历由 `monthGrid` 派生只呈现不点选；aria-live 只播报成功、拦截与口径变更；本页无逻辑时钟，`prefers-reduced-motion` 只关过渡。与 month-calendar-lab 的区别是文本解析而非点选（对方在月视图里选日期、本实验月历不可点选），与 stepper-lab 的区别是日期越界只拦截不钳制（对方数值越界钳制），与 tag-input-lab 的区别是单值日期归一（对方为多值成签集合）。
- 优先精调：parseDateText 的格式族与校验顺序、daysInMonth 的闰年校验与 bad-day 附天数、entryReadout 的日历派生、范围三档改口径只重判不改值、固定基准日的可复现口径。
- 授权边界：仅参考 Carbon Date picker 用法方向，**没有复制 Carbon 组件源码**，未引入其依赖（未用 flatpickr）；解析与派生函数为独立实现。场景与日期均为自写虚构。
- 链式内嵌第 137 轮（2026-12-07，主题：日期输入实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 144. [在线打字机 · 逐字推进、删改节奏与光标闪烁](../demos/curated/typewriter-lab/index.html)

- 来源：[Motion · typewriter()](https://motion.dev/docs/typewriter)（把文本以像人打字的方式逐字呈现，带自然速度方差、退格与闪烁光标；全文始终对屏幕阅读器可用并以 aria-label 呈现全文；返回的 controls 提供播放/暂停，`set()` 退格到与旧文的差异点再打出新内容，退格粒度可逐字/逐词/全部；速度可设 fast/slow 或自定义毫秒间隔，默认逐字有自然方差、标点与长词处变慢）；实施前实际打开官方文档页核实，上游 Motion（motiondivision/motion）为 MIT，复用已注册参考项目 `ref-motiondivision-motion`。须如实标注：typewriter 本身是 Motion+ 付费功能、实现不在 MIT 主库内，本实验只参考其公开文档口径、未使用其代码；自觉差异如实标注——本实验为可断言采用匀速确定性节奏（不做随机方差）、换句整句删尽从边界重打（不做差异点退格），四阶段划分与五参数口径为自定。
- 文件：`demos/curated/typewriter-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与标语均为本地虚构占位（云岭观测站标语轮播四句），状态只在页面内存，不联网、不保存。时间状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：状态只存当前句下标、本句已用时、全局时钟与五个节奏参数，当前阶段与可见字数全部由 `viewOf` 按已用时纯函数派生（打字时长 = 字数 × 打字速度、字数按码点计）——四句依次经历打字/停留/删除/间隔，`stepFrame` 以逻辑时钟推进（单步 dt 钳制 100ms），越过单句周期 `cycleDurOf` 经 `rollCycle` 换句且余数带入、绕回首句计完整轮次；整句落位经 `completeCurrent` 只计一次、只播报全文一次，逐字舞台行 aria-hidden 并另置 sr-only 全文副本；手动换句只经 `goToPhrase`（bad-index / same-phrase 两类拦截分别计数），成功必归零已用时从整句边界重开始；打字/删除/停留/间隔/光标五参数只经 `applyParam` 校验取整钳制（bad-value 拦截），改参数经 `settleCycle` 统一结算当场重新派生；光标由 `cursorOnFor` 同源派生（打字与删除常亮、停留与间隔按全局时钟闪烁），只影响呈现不回写状态；`prefers-reduced-motion` 时整句直接呈现、光标恒亮、自动时钟不推进，改手动换句同一状态机。与 typing-lab 的区别是页面自动打字给人看（对方为用户打字判分），与普通资产 typing-text 的区别是参数/阶段/读数摊开的实验台（对方为常量写死的成品组件、且在标点处加停，与本实验匀速口径相反），与 count-up-lab 的区别是离散字数与阶段推进（对方为数值连续补间）。
- 优先精调：viewOf 的四阶段边界与字数派生、completeCurrent 的落位单次口径、goToPhrase 的整句边界衔接、五参数的统一结算、cursorOnFor 的光标同源派生。
- 授权边界：仅参考 Motion typewriter() 公开文档的行为口径，**没有复制 Motion 或 Motion+ 的源码**，未引入其依赖；状态机代码为独立实现。标语均为自写虚构。
- 链式内嵌第 138 轮（2026-12-07，主题：打字机实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 145. [在线菜单按钮 · 展开收起、键盘导航与首字母定位](../demos/curated/menu-button-lab/index.html)

- 来源：[W3C APG · Menu Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) 与 [Menu and Menubar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)（按钮 Enter/Space 打开落第一项、↓ 打开落首项、↑ 打开落末项，按钮 aria-haspopup/aria-expanded/aria-controls；菜单 role=menu、打开时焦点落第一项，菜单内 Enter 激活并关闭、↑/↓ 可首尾环绕、Home/End 到首尾、可打印字符移到以该字符开头的下一项、Esc 关闭并归还焦点、Tab 移出并关闭，禁用项 aria-disabled、分隔 role=separator、菜单 aria-labelledby 指向按钮，焦点管理可用每项 tabindex=-1 的脚本移焦路线）；实施前实际打开两个官方模式页核实，上游 WAI-ARIA Authoring Practices Guide 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。自觉差异如实标注：禁用项取「导航跳过、点选拦截」口径（模式页注记为可聚焦不可激活）、多字前缀缓冲与超时为示例实现的通行扩展。
- 文件：`demos/curated/menu-button-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与菜单项均为本地虚构占位（云岭观测站观测记录操作菜单 8 项、两组、1 项禁用），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：一切开合只经单入口 `setOpen`（布尔校验、同态拦截、开/关分别计数），打开按方向落首项或末项可用项，收起分开记录五种关闭原因且焦点口径随原因分开（Esc 与激活归还按钮、Tab 与点外不抢焦点）；激活只经 `activateItem` 记意图（序号/标签、保留最近 6 条）不真执行，禁用项点选拦截计数且菜单保持打开；↑/↓ 经 `nextEnabledId` 首尾循环跳过禁用项，Home/End 到首尾可用项；首字母定位 `typeahead` 带缓冲超时（默认 1000ms、500/1000/2000 三档经 `setTypeaheadMs` 校验钳制），同字母连按从当前焦点之后循环同首项、多字按整段前缀从当前焦点起环绕查找，未命中计数并保留缓冲，经过时间由 DOM 层实测传入、逻辑层不读时钟；菜单项只构建一次原位更新，避免重建打断 Tab 收起的自然焦点流；aria-live 只播报开合、激活意图与拦截。与 rich-text-toolbar-lab 的区别是弹出瞬时菜单而非工具栏内漫游，与 breadcrumb-lab 省略菜单的区别是命令激活记意图后收起而非路径点选，与 mention-completion-lab 的区别是不写回任何输入。
- 优先精调：setOpen 的开合与关闭原因口径、activateItem 的意图记录与禁用拦截、nextEnabledId 的循环跳过、typeahead 的缓冲超时与两条查找路径、菜单项原位更新的焦点保持。
- 授权边界：仅参考 APG 菜单按钮与菜单模式的行为口径，**没有复制 APG 示例源码**，未引入其依赖；状态机代码为独立实现。菜单项与记录均为自写虚构。
- 链式内嵌第 139 轮（2026-12-07，主题：菜单按钮实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 146. [在线列表框 · 选项导航、多选口径与滚动跟随](../demos/curated/listbox-lab/index.html)

- 来源：[W3C APG · Listbox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)（容器 role=listbox、选项 role=option、独立列表框以 aria-labelledby 命名、多选 aria-multiselectable="true"、选中状态 aria-selected 与 aria-checked 二选一统一、焦点与选中是不同状态；单选获焦落已选项、多选落第一个已选项；↓/↑ 移焦且单选时选中可跟随焦点属可选，Home/End 长列表强烈建议，首字母定位推荐；多选推荐模型无需修饰键浏览——Space 切换焦点项、Shift+↓/↑ 移焦并切换新焦点项、Shift+Space 选最近选中项到焦点项的连续段、Ctrl+A 全选；aria-activedescendant 为并行焦点路线）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。自觉差异如实标注：Shift+方向取锚点整段置选（原文为逐项切换）、单选不采用选中跟随焦点、禁用项不进焦点序（模式页无 listbox 禁用项条目）、方向键不环绕、Enter 与 Space 同路、Ctrl+Shift+Home/End 未做。
- 文件：`demos/curated/listbox-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与名单均为本地虚构占位（云岭观测站值班人员 15 人、2 人不可选并注明原因），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：焦点值与选中集分开存储——移焦只经 `moveFocus`（`stepFocus`/`goBoundary`/`typeahead` 汇入，跳过禁用、到界不环绕计 boundary），选中只经选择入口（底层 `applySelection` 收口单选互斥）；单选口径选中互斥、切入时选区收敛为名单顺序最靠前一项并修正锚点；多选口径 Space 切换并设锚点、Shift+↑/↓ 锚点整段置选、Shift+Space 选锚点到焦点段、Ctrl+A 全选/全清（只计可用项）；焦点路线 `setRoute` 在 roving tabindex 与 aria-activedescendant 间切换，只改呈现、不改焦点值与选中集；列表定高（项高 36px × 7），`scrollForFocus` 按焦点下标纯函数派生 scrollTop（区内不动、上超对齐顶、下超对齐底、钳制总高），`visibleRangeFor` 反派生可见范围；选项只构建一次原位更新；首字母定位与菜单按钮轮同一缓冲口径（1000ms 超时、同字循环、多字前缀）；aria-live 节流播报。与 mention-completion-lab / search-suggest-lab 的区别是常驻列表框本体而非 combobox 弹出层（对方选中写回输入），与 cascade-tree-lab 的区别是扁平名单无层级派生，与 checkbox-group-lab 的区别是 listbox/option 语义且焦点与选中分离（对方为 checkbox 语义与父级半选派生）。
- 优先精调：moveFocus 与选择入口的分离口径、单选收敛与锚点修正、Shift 范围两条路径的整段置选、setRoute 双路线切换、scrollForFocus 的滚动派生。
- 授权边界：仅参考 APG Listbox 模式的行为口径，**没有复制 APG 示例源码**，未引入其依赖；状态机代码为独立实现。名单均为自写虚构。
- 链式内嵌第 140 轮（2026-12-07，主题：列表框实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 147. [在线时间输入 · 文本解析、校验分级与分钟派生](../demos/curated/time-input-lab/index.html)

- 来源：[Carbon Design System · Date picker 用法](https://carbondesignsystem.com/components/date-picker/usage/) 中的 Time picker 部分（时间选择器由文本字段输入小时与分钟，可另配 AM/PM 与时区选择；时间字段格式应包含小时与分钟、如 11:30，可按地区本地化；12 小时制与 24 小时制均可、12 小时制必须配 AM/PM、缩写大写且不加句点；具体时刻应注明时区；格式说明应作为 helper text 常驻、不能只放在 placeholder 里；无效字段应被清晰标记、且只标记真正触发错误的那个因素）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。日内分钟换算（12 AM = 0、12 PM = 12）与时段划分为公有领域常识口径。自觉差异如实标注：AM/PM 取文本后缀而非 Carbon 的独立 select（为摊开文本解析状态机）、本演示不涉及时区、多格式族与四类拦截、紧凑格式、跨午夜窗与基准时刻均为自定口径。
- 文件：`demos/curated/time-input-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与时间均为本地虚构占位（云岭观测站班次交接时间录入），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：一切录入只经单入口 `commitTime`——先 `normalizeText` 全角归一，再由 `parseTimeText` 剥离子午后缀（AM/PM 或上午/下午）后按冒号/紧凑格式族拆分，按格式→小时→分钟→范围顺序逐项校验，bad-format / bad-hour / bad-minute / out-of-range 四类拦截分别计数、同一错误单一归因（`25:75` 只记 bad-hour，`13:00 PM` 按 12 制上限判 bad-hour）；合法时间归一 HH:MM 并经 `entryReadout` 派生日内分钟数、时段、距整点与距基准时刻 08:00 差值，舞台日内时间轴由分钟数派生（只呈现不点选）；范围三档 `setRangeMode`（不限 / 班次窗 06:00–18:00 / 自定义起止），边界只经 `setRangeBound`（解析失败记 bad-bound、原边界不变，设边界自动切 custom），自定义窗经 `inWindow` 判定、起始晚于结束按跨午夜窗处理（与 date-input-lab 的倒置拦截刻意不同）；改口径只重新判定、不改已录入值；aria-live 只播报结论。与 date-input-lab 的区别是时间文本而非日期文本（12 小时制换算与跨午夜窗是日期没有的语义），与 stepper-lab 的区别是解析文本且越界只拦截不钳制，与 week-schedule-lab 的区别是文本录入而非周视图点选。
- 优先精调：commitTime 的单入口与校验顺序、parseTimeText 的格式族与子午换算、inWindow 的跨午夜判定、setRangeBound 不做倒置拦截的取舍、entryReadout 的分钟派生。
- 授权边界：仅参考 Carbon 时间选择器的行为口径，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。班次与时间均为自写虚构。
- 链式内嵌第 141 轮（2026-12-07，主题：时间输入实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 148. [在线走马灯 · 无缝循环、位移派生与暂停口径](../demos/curated/marquee-lab/index.html)

- 来源：[MDN Web Docs · Using CSS animations](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_animations/Using_CSS_animations)（`animation` 子属性配置时序、@keyframes 以百分比定义过程、animation-play-state 暂停/播放、animation-iteration-count: infinite 无限重复）与 [WCAG 2.2.2 · Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)（自动开始、持续超过 5 秒且与其它内容并置的滚动信息须提供暂停/停止/隐藏机制，充分技术 SCR33 为脚本滚动加暂停机制，失败示例 F16 为无暂停机制的滚动内容，暂停后从原位恢复对非实时信息更优）；实施前实际打开两个官方页面核实，MDN 内容为 CC-BY-SA 2.5，复用已注册参考项目 `ref-mdn-web-docs`。如实标注：MDN 没有走马灯专页，无缝手法（复制一份 + 位移对单份宽度取模）是通行实现而非文档原文，位移派生、三路暂停、改速锚定与增删相位衔接均为本实验自定口径。
- 文件：`demos/curated/marquee-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与公告均为本地虚构占位（云岭观测站公告条，公告池 8 条、初始显示 6 条），状态只在页面内存，不联网、不保存。位移状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：状态只存显示序、每条占用宽、已行距离与速度/方向/三路暂停，单份总宽由各条宽度求和派生、位移由 `offsetAt` 按已行距离对总宽取模纯函数派生，两份内容并排、第二份 aria-hidden；`stepFrame` 逻辑时钟推进（单步钳制 100ms），圈数由 floor(distance/总宽) 变化量累计；速度（20–240px/s）与方向只经 `setSpeed`/`setDirection` 写入且不动已行距离、改动当场不跳变；悬停/聚焦/手动三路暂停经单入口 `setPause` 分开计数，任一生效即停、全部解除才恢复并计 resumes、恢复从原位继续；增删只经 `setItemActive`（unknown-id/already-active/not-active/last-item 四类拦截分别计数），总宽变化时经 `reanchor` 等比缩放已行距离保持相位比例；DOM 实测宽度经 `setItemWidths` 回填逻辑层估算占位并同样走 reanchor；滚动轨道 aria-hidden 并另置 sr-only 静态全文，aria-live 只播报手动暂停/恢复与内容增删；`prefers-reduced-motion` 时静态换行呈现全部公告。与 carousel-lab 的区别是连续位移平移而非索引切换，与 typewriter-lab 的区别是整轨位移而非逐字阶段，与普通资产 marquee-loop 的区别是参数/派生/读数摊开的实验台（对方为 CSS 动画写死时长的成品组件），与 scroll-velocity-marquee 的区别是逻辑时钟驱动而非页面滚动驱动。
- 优先精调：offsetAt 的取模派生、setPause 的三路计数与全解除恢复、setSpeed/setDirection 的零跳变锚定、reanchor 的相位比例衔接、setItemWidths 的实测回填。
- 授权边界：仅参考 MDN CSS 动画文档与 WCAG 2.2.2 的行为口径，**没有复制 MDN 示例代码**，未引入其依赖；状态机代码为独立实现。公告均为自写虚构。
- 链式内嵌第 142 轮（2026-12-07，主题：走马灯实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 149. [在线信息流 · 条目导航、加载追加与阅读位置](../demos/curated/feed-lab/index.html)

- 来源：[W3C APG · Feed Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/feed/)（feed 是随滚动加载新内容的区段、本质是结构而非 widget，读屏在其内用阅读模式；页面负责按含焦点的条目滚动与加载/移除，读屏负责以阅读键移动 DOM 焦点；焦点在流内时 PageDown 下一条、PageUp 上一条、Ctrl+End 到流之后第一个可聚焦元素、Ctrl+Home 到流之前第一个可聚焦元素，该组键无既成惯例、页面应提供易发现的按键说明；容器 role=feed 以 aria-labelledby 命名，条目 role=article 带 aria-labelledby 与强烈建议的 aria-describedby、aria-posinset 与 aria-setsize（已加载总数或总数、未知可为 -1），增删期间容器 aria-busy=true 且完成后必须回 false）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。自觉差异如实标注：追加取显式按钮手动触发而非滚动/焦点触发（为把追加时机做成可断言的单入口）、aria-setsize 取已加载总数口径、首/末按钮为键表之外的补充入口。
- 文件：`demos/curated/feed-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与动态均为本地虚构占位（云岭观测站动态流 18 条、初始加载 12 条、池中 6 条），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：阅读位置只存条目 id、posinset 与阅读下标由 `indexOfId` 对当前条目序现算；一切移动只经单入口 `setReading`（点选、PageDown/PageUp 经 `stepReading`、首/末经 `goBoundary` 汇入），bad-id / at-first / at-last / same-item / pool-empty / bad-target 六类拦截分别计数，落位即记入已读集合、已读数同源派生；追加只经 `appendItems` 从池首按序补入（池空拦截），不改正在读条目身份、只改 setsize；删除只经 `removeItem`——删正在读条目落到下一条、无下一条落上一条、删空进空态，删其之前条目时序号前移而身份不变，下标漂移由逐条读数直接呈现；Ctrl+End / Ctrl+Home 经 `jumpOut` 移出 feed、落点以读数呈现且阅读位置不变；条目集合变化才重建节点（期间 aria-busy），位置变化只原位更新属性；aria-live 只播报追加、删除与跳出结论。与 virtual-scroll-lab 的区别是全量渲染与 id 锚定而非窗口渲染与下标定位，与 email-thread-lab 的区别是无展开态、只有阅读位置与增删，与 notification-center-lab 的区别是不做通知管理、已读只是曾读过的派生记录，与 listbox-lab 的区别是结构而非 widget、没有选中概念，与普通资产 animated-list-feed 的区别是把 feed 语义与增删锚定摊开为实验台（对方为顶部滑入的入场动效成品）。
- 优先精调：setReading 的单入口与拦截顺序、appendItems 的池序补入、removeItem 的删除落点口径、jumpOut 的流外落点、itemReadout 的 posinset/setsize 派生。
- 授权边界：仅参考 APG Feed 模式的行为口径，**没有复制 APG 示例源码**，未引入其依赖；状态机代码为独立实现。动态均为自写虚构。
- 链式内嵌第 143 轮（2026-12-07，主题：信息流实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 150. [在线树形网格 · 行列导航、展开折叠与单元格焦点](../demos/curated/treegrid-lab/index.html)

- 来源：[W3C APG · Treegrid Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/)（treegrid 是可交互的层级数据网格，行与单元格都可聚焦、无功能的表头除外；容器 role=treegrid、行 role=row、单元格取 rowheader/gridcell/columnheader；父行带 aria-expanded、叶子行不得带；→ 在折叠行上展开、展开行或无子行上移到首单元格、最右不动，← 在展开行上收起、首单元格回行焦点，↑/↓ 到界不动，Home/End 行上到首末行、单元格上到本行首末列，Ctrl+Home/End 同列到首末行，PageUp/PageDown 作者定步数，Enter 在仅单元格焦点模型下于带 aria-expanded 的首单元格切换展开）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。自觉差异如实标注：本实验取仅单元格焦点模型，← 在首列按「展开行先收起 → 回父行 → 到界拦截」（模式页无行焦点时 ← 首单元格为不动，回父行系树视图通行口径移植）、→ 在已展开父行首列进第一子行、Space 与 Enter 同路、aria-level/aria-setsize/aria-posinset 按 APG 示例实践落实、不做编辑/排序/选择。
- 文件：`demos/curated/treegrid-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与台账均为本地虚构占位（云岭观测站设备台账三级 23 行：站点 → 设备组 → 设备，四列），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：行只存 id/父 id/四列文本，可见行由 `visibleRows` 按展开集合深度优先纯函数派生，`levelOf`/`siblingsOf` 现算每行 level 与 posinset/setsize；焦点只存行 id + 列下标，一切移动只经单入口 `moveFocus`（键盘与点选描述汇入，bad-id/bad-col/hidden-row 与 at-top/at-bottom/at-left/at-right 分别拦截计数、到界不环绕），→/← 先处理展开折叠再处理列移动或回父行，Home/End 本行首末列、Ctrl+Home/End 首末可见行同列、PageUp/PageDown 跨 5 行；展开只经 `setExpanded`（bad-id/not-expandable/same-state 三类拦截分别计数，toggleExpanded 与全部展开/折叠为其包装），焦点行被祖先折叠隐藏时经 `fixFocusVisibility` 落到最近可见祖先行、只换行不换列并计 fallbacks；单元格 roving tabindex，行集合变化才重建节点；aria-live 只播报展开折叠、落点回退与拦截。与 permission-matrix-lab 的区别是行有层级且单元格只读（对方平面可编辑），与 cascade-tree-lab 的区别是二维单元格焦点且无勾选派生（对方单列树勾选），与 frozen-panes-lab 的区别是不做冻结、处理展开改变行集合后的焦点保持。
- 优先精调：moveFocus 的键位分派顺序、setExpanded 的三类拦截、visibleRows 的深度优先派生、fixFocusVisibility 的回退落点、rowReadout 的层级与同级位派生。
- 授权边界：仅参考 APG Treegrid 模式的行为口径，**没有复制 APG 示例源码**，未引入其依赖；状态机代码为独立实现。台账均为自写虚构。
- 链式内嵌第 144 轮（2026-12-07，主题：树形网格实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 151. [在线警告对话框 · 破坏性确认、焦点落点与撤销口径](../demos/curated/alert-dialog-lab/index.html)

- 来源：[W3C APG · Alert Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/)（警告对话框是打断流程、传达重要信息并取得回应的模态对话框；容器 role=alertdialog、aria-modal="true"、aria-labelledby 指向标题、aria-describedby 指向警告文案；键盘交互引用 Dialog 模式）与 [Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)（Tab 在对话框内成环、Escape 关闭；含不易逆转步骤时焦点宜落在最不具破坏性的动作上、Alert Dialog 正是此类情形；关闭后焦点回触发元素、触发元素已不存在时落到提供逻辑流向的元素；aria-modal 只在代码阻止背景交互且视觉遮暗同时成立时标注）；实施前实际打开两个官方模式页核实，上游 WAI-ARIA Authoring Practices Guide 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。自觉差异如实标注：Esc 两档口径（等同取消 / 拦截须显式选择）与点遮罩共用 dismiss 通道为自定对照变量，删除记录确认后禁用其按钮是为让「触发元素已不存在」在演示里真实成立。
- 文件：`demos/curated/alert-dialog-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与台账均为本地虚构占位（云岭观测站台账维护：删除观测记录 / 清空运行日志 / 重置控制终端），状态只在页面内存，不联网、不保存，确认只把后果记入页面内记录区、不动舞台外数据。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：一切打开/关闭只经单入口 `setDialog`（bad-action / at-open / not-open / done-action 分别拦截计数），打开时焦点落「取消」（最不破坏性），Tab 只在取消与确认两按钮间成环，背景 inert + 遮罩 + 滚动锁；确认只经 `confirmAction` 先记后果（一次性动作打已执行标记）再关闭，取消只经 `cancelDialog` 不产生后果；Esc 与点遮罩只经 `attemptDismiss`，两档口径对照（cancel 等同取消、单独计 dismissCancels；block 记 dismiss-blocked 并保持打开）；关闭落点由 `focusLandingFor` 纯函数派生——取消/dismiss 回触发按钮，确认且目标已随动作删除（removesTrigger）时落到后果记录区标题，其余确认回触发按钮，取消与确认的落点在读数中分开呈现；aria-live 只播报打开结论、关闭结果与拦截。与 modal-dialog-lab 的区别是中性通用模态对破坏性确认（对方处理陷阱与焦点栈，本实验处理后果不对称与口径），与 feed-lab 的区别是删除发生在对话框确认之后且落点按原因派生，与 switch-group-lab 的区别是无待生效状态、确认即记后果。
- 优先精调：setDialog 的单入口与拦截顺序、focusLandingFor 的落点派生、attemptDismiss 的两档口径、confirmAction 的先记后果再关闭、aria-modal 的双前提落实。
- 授权边界：仅参考 APG Alert Dialog 与 Dialog 模式的行为口径，**没有复制 APG 示例源码**，未引入其依赖；状态机代码为独立实现。台账与日志均为自写虚构。
- 链式内嵌第 145 轮（2026-12-07，主题：警告对话框实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 152. [在线滚动显现 · 可见比例阈值、触发口径与错峰延迟](../demos/curated/scroll-reveal-lab/index.html)

- 来源：[MDN Web Docs · Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)（intersectionRatio 为目标元素可见百分比 0.0–1.0；threshold 指定回调触发的可见比例、单值或数组、默认 0、1.0 表示全部像素可见才算通过；root 为滚动祖先；rootMargin 在计算交叠前扩张或收缩 root 边界以提前触发、只接受 px 或 %）；实施前实际打开官方文档页核实，上游 MDN Web Docs 内容为 CC-BY-SA 2.5，复用已注册参考项目 `ref-mdn-web-docs`。自觉差异如实标注：本实验以滚动位置纯函数派生替代 IO 的异步回调（为可断言），threshold 只取单值，margin 只做纵向对称扩张，once/toggle 与错峰落位为自定口径；曾考虑 Motion whileInView 方向，最终取 MDN IO 因其阈值与边距表述更完整。
- 文件：`demos/curated/scroll-reveal-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与简报均为本地虚构占位（云岭观测站月度简报 12 条、定高条目、360px 定高滚动区），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：条目上边缘由高度与间隔累加派生，`visibleRatio` 按条目区间与有效视口区间（scrollTop ± margin）交叠纯函数现算，达标为 ratio ≥ threshold（0.25/0.5/0.75/1.0）；滚动只经单入口 `setScroll`（原生滚动、按钮、键盘汇入，bad-value/at-top/at-bottom 分别拦截计数）；`evaluateTriggers` 统一判定——新达标按文档序组批、批内下标派生 dueAt = 时刻 + 下标 × staggerMs，pending 与 revealed 分开存储，逻辑时钟 `stepFrame`（单步钳制 100ms）推进后 `settlePending` 按时刻序落位、每批只播报一次；once 口径达标锁定（待落位不取消、已落位不收起），toggle 口径随进出增删（取消计 cancels、收起计 unreveals）；改 stagger 只影响后续批次；减少动效时全部条目直接呈现、读数仍随滚动对照。与 sticky-scrollytelling-lab 的区别是无叙事步、逐条独立判定，与 parallax-lab 的区别是显现为离散三态而非连续位移，与 anchor-nav-lab 的区别是区间交叠多值而非判定线单值，与 skeleton-load-lab 的区别是落位由滚动达标与批次延迟共同决定。
- 优先精调：visibleRatio 的交叠派生、evaluateTriggers 的组批与减法口径、settlePending 的落位结算、setScroll 的钳制计数、itemReadout 的逐条读数派生。
- 授权边界：仅参考 MDN Intersection Observer 文档的判定语义，**没有复制 MDN 示例代码**，未引入其依赖；状态机代码为独立实现。简报均为自写虚构。
- 链式内嵌第 146 轮（2026-12-07，主题：滚动显现实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 153. [在线滑杆 · 单值调节、刻度吸附与数值播报](../demos/curated/slider-lab/index.html)

- 来源：[W3C APG · Slider Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)（滑杆是在给定范围内选择一个值的输入、通常有可沿轨道移动的拇指；焦点落在拇指本身；→/↑ 加一步、←/↓ 减一步、Home 到第一个允许值、End 到最后一个允许值、PageUp/PageDown 为可选的更大幅度增减；拇指 role=slider 并带 aria-valuenow / aria-valuemin / aria-valuemax，数值不够友好时以 aria-valuetext 给出可读文本、温度示例以之传达单位，有可见标签时 aria-labelledby 引用，竖直滑杆另有 aria-orientation）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。自觉差异如实标注：吸附两档口径、四类拦截计数与切回吸附时全体重新对齐为自定口径，PageUp/PageDown 大步取 10 步（APG 未给数值），只做水平滑杆未做竖直变体。
- 文件：`demos/curated/slider-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与参数均为本地虚构占位（云岭观测站环境参数三条滑杆：目标温度 −10–40°C 步长 0.5、相对湿度 0–100% 步长 1、曝光补偿 −3–+3 EV 步长 0.5），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：每条滑杆只存一个数值，一切改值只经单入口 `setValue`（指针拖动经轨道实测宽度换算 ratio、方向键与 PageUp/PageDown 经 `stepValue`、Home/End 经 `goBoundary`、点刻度标签直达，统一按查 id → 查数值 → 吸附 → 钳制 → 比较的顺序处理，bad-id / bad-value / at-min / at-max 分别拦截计数，钳制落位计 clamps 并注明）；snap 口径下目标值先经 `snapValue` 以 round 派生到最近刻度，free 口径下只钳制、拖动可停任意位置且方向键保留偏移，`onGrid` 派生是否在刻度上并在读数中标出；切回 snap 经 `setSnapMode` 让全体当前值重新对齐、移动条数计 aligns；刻度表 `ticksFor` 与位置 `percentOf` 同源派生，拇指 aria-valuenow / aria-valuetext（带单位可读文本）原位更新，aria-live 只播报落位结论、拖动松手才播报最终值。与 price-range-lab 的区别是单值对双拇指区间，与 stepper-lab 的区别是 slider 连续轨道对 spinbutton 离散解析，与 rating-lab 的区别是连续量调节对 radiogroup 离散评分，与普通资产 elastic-range-slider 等的区别是把多路径改值的收敛与吸附口径摊开为实验台（对方为写死参数的成品动效组件）。
- 优先精调：setValue 的处理顺序与四类拦截、snapValue 的 round 派生、setSnapMode 的全体重新对齐、valueTextOf 的带单位文本、指针拖动的 quiet 与松手播报口径。
- 授权边界：仅参考 APG Slider 模式的键盘与 aria 口径，**没有复制 APG 示例源码**，未引入其依赖；状态机代码为独立实现。参数均为自写虚构。
- 链式内嵌第 147 轮（2026-12-07，主题：单滑杆实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 154. [在线进度条 · 任务推进、确定性口径与播报节流](../demos/curated/progress-bar-lab/index.html)

- 来源：[Carbon Design System · Progress bar 用法](https://carbondesignsystem.com/components/progress-bar/usage/)（进度条分确定性与不确定性两式：确定性给出确切量化进度、百分比随进度递增；不确定性在进度未知时使用、条段以恒定速度自左向右重复移动且不给百分比，信息足够时可转确定性；标签在加载中不变、辅助文本在确定性时给百分比或分数、失败时必须写明问题；状态分进行中/成功/失败，成功为全宽绿条加完成标记，失败条全宽标红并保留可见）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。命名说明如实标注：规划时称 Progress indicator，核实后确认其为多步流程步骤条，任务进度对应的是 Progress bar 组件，来源据实改用后者。自觉差异如实标注：顺序队列、失败比例点、播报节流间隔与拦截分类为自定口径，不确定性条段相位由逻辑时钟派生而非 CSS 动画。
- 文件：`demos/curated/progress-bar-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与数值均为本地虚构占位（云岭观测站数据处理四条任务顺序执行：巡天影像拼接 6s 确定性成功、光谱定标处理 9s 在 65% 失败、历史数据归档 12s 总量未知、观测简报生成 4s 确定性成功），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：阶段由 `stageOf` 按启动与结算字段派生（排队/进行/完成/失败），同一时刻至多一条进行中、结算时自动启动下一条；进度由 `percentOf` 按已用时与总时长纯函数派生，失败任务在 failAt 比例点结算并冻结已用时；呈现口径经 `setMode` 两档切换、有效口径由 `effectiveMode` 派生——总量未知的任务在两档下都只能不确定性呈现（percent/valuenow 派生为 null、无 aria-valuenow）；成功全宽绿条、失败全宽红条保留且辅助文本写明问题；aria-live 只播报完成/失败/队列结束（各一次）与拦截，进行中播报须同时满足确定性口径、整数百分比变化与节流间隔（2000–10000ms 可调）；暂停时自动时钟停转、「推进 250ms」以 force 手动单步同一 `stepFrame`，减少动效时不确定性条段静止且不自启。与 skeleton-load-lab 的区别是任务量化进度对内容占位状态，与 count-up-lab 的区别是多任务阶段状态机对单值补间，与 order-timeline-lab 的区别是连续比例进度对离散节点时间线。
- 优先精调：stageOf 的阶段派生与顺序结算、effectiveMode 的口径收口、失败冻结口径、scanTransitions 的节流播报三重约束、stepFrame 的暂停与 force 单步。
- 授权边界：仅参考 Carbon Progress bar 的两式与状态口径，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。任务与数值均为自写虚构。
- 链式内嵌第 149 轮（2026-12-07，主题：进度条实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 155. [在线逐词渐显 · 滚动进度映射、分词边界与显现口径](../demos/curated/word-reveal-lab/index.html)

- 来源：[Motion · React scroll animation](https://motion.dev/docs/react-scroll-animations)（滚动动画分 scroll-triggered 与 scroll-linked 两类；useScroll 返回像素位置与 0→1 的 scrollYProgress 进度，默认取整体或元素滚动、以 target 与 offset 指定进度起止；useTransform 把进度按输入/输出区间映射为颜色、位置或任意 CSS 值、默认钳制；阅读进度指示正是把 scrollYProgress 链到 scaleX 的用法）；实施前实际打开官方文档页核实，上游 Motion（motiondivision/motion）为 MIT 许可证，复用已注册参考项目 `ref-motiondivision-motion`。自觉差异如实标注：本实验以滚动位置纯函数派生替代 Motion 的运行时 MotionValue 绑定与 ScrollTimeline，进度分母取定高滚动区的可滚动距离（DOM 实测回填），映射口径两档、分词边界、底显现度与整句播报均为自定口径。
- 文件：`demos/curated/word-reveal-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与文案均为本地虚构占位（云岭观测站十一月夜间观测简报，8 句、168 词，在定高滚动区内随阅读进度逐词由淡到显），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：阅读进度由 `progressOf` 按 scrollTop 与实测回填的 maxScroll 纯函数派生并钳制 [0,1]；每词显现度由 `fadeOf`/`wordOpacity` 按词下标占比映射派生，未达词保留 0.18 底显现度；映射口径两档对照（逐词线性：每词在进度越过其占比后依次走完淡入；逐句分段：同句所有词共享 fade、整句在其进度分段内均匀变亮）；当前词与当前句由同一 fade 派生（第一个未全显词及其所属句），逐句读数派生全显词数与平均显现度；显现是进度的连续函数、滑回随之回退无锁定；aria-live 只在整句首次完整显现时播报一次（`scanSentences` 结算、一次滚动多句完整只报一次），切口径时已完整句只静默标记，舞台逐词文本 aria-hidden 并另置 sr-only 全文；滚动只经单入口 `setScroll`（bad-value/at-top/at-bottom 分别计数）；减少动效时全文直接全显、读数仍按进度派生。与 scroll-reveal-lab 的区别是连续映射对阈值触发，与 parallax-lab 的区别是显现度对层位移，与 sticky-scrollytelling-lab 的区别是原地渐显对分步切换内容，与 typewriter-lab 的区别是滚动驱动对时间逐字阶段。
- 优先精调：progressOf 的进度派生与 maxScroll 实测回填、fadeOf 两档映射的分野、DIM 底显现度口径、scanSentences 的整句单次播报、setScroll 的钳制与拦截分开计数。
- 授权边界：仅参考 Motion 的 useScroll/useTransform 进度与映射口径，**没有复制 Motion 源码**，未引入其依赖；状态机代码为独立实现。简报文案均为自写虚构。
- 链式内嵌第 150 轮（2026-12-07，主题：逐词渐显实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 156. [在线排序表头 · 排序方向、稳定排序与多列口径](../demos/curated/sortable-table-lab/index.html)

- 来源：[Carbon Design System · Data table 用法](https://carbondesignsystem.com/components/data-table/usage/)（列可按升序或降序排序，排序控件位于列头、以箭头图标指示；可排序表格有未排序、升序、降序三态，图标只在排序激活时显示、只有被排序的列显示图标、未排序图标只在悬停时可见）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。aria-sort 落实参考 W3C APG 可排序表格示例（aria-sort 设置在当前被排序列的列头上、列头文本包在 button 中）与 MDN 的 aria-sort 条目（只设置在当前被排序的列或行上、切换排序列时随之移动）。自觉差异如实标注：单列三态第三击「移除排序回到原序」、多列追加的键序列与原地翻方向/移除、切回单列舍弃次键、文本按码点比较（不用 localeCompare 以保派生可复现）、拦截计数均为自定口径。
- 文件：`demos/curated/sortable-table-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与台账均为本地虚构占位（云岭观测站设备台账 14 行 × 5 列：设备名称、所属站点、温度读数、湿度读数、最近校准），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：排序状态只存键序列 `[{key, dir}]`、行数据永不原地排序，行序由 `sortedRows` 按键序列逐级比较纯函数派生（同值落下一键、全键同值以原始下标作最终裁决保稳定，每行呈现原序号徽标可对照）；一切排序只经单入口 `setSort`（表头原生按钮汇入，未知列记 bad-column 拦截）；切换口径两档对照——单列三态（点未排列升序成唯一键、点已升序转降序、点已降序移除排序回到原序）与多列追加（点新列以升序追加为末键、点已排列原地翻方向、点已降序从序列移除、其余键次序不变），切回单列只保留主键、舍弃次键计 truncations，未知口径记 bad-mode；aria-sort 只落在当前主键列的 th 上，次键列不带 aria-sort、只以按钮 aria-label 与键位徽标呈现，未排序列箭头只在悬停/聚焦时淡显；逐列读数（键位/方向/同值组数与涉及行数）由 `columnReadout` / `tieStatsFor` 同源派生，aria-live 只播报排序结论。与 frozen-panes-lab 的区别是行序派生对滚动冻结几何，与 treegrid-lab 的区别是平面多键排序对层级展开，与 pivot-table-lab 的区别是只重排不聚合，与普通资产 data-table-sortable 的区别是把三态/多键/稳定性摊开为实验台（对方为带搜索分页的成品组件）。
- 优先精调：setSort 的键序列推进口径、sortedRows 的逐级比较与下标裁决、aria-sort 单列约束与次键呈现、setMode 切回单列的舍弃口径、tieStatsFor 的同值组派生。
- 授权边界：仅参考 Carbon Data table 的排序与三态口径及 APG/MDN 的 aria-sort 条目，**没有复制 Carbon 组件源码或 APG 示例源码**，未引入其依赖；状态机代码为独立实现。台账均为自写虚构。
- 链式内嵌第 151 轮（2026-12-07，主题：排序表头实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 157. [在线计量表 · 区间分段、阈值着色与数值派生](../demos/curated/meter-lab/index.html)

- 来源：[W3C APG · Meter Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/)（meter 是在确定范围内变化的数值的图形呈现，如电池百分比、油量；没有有意义上限的量不应用 meter；不得表示任务进度、进度用 progressbar；键盘交互不适用；role=meter 带 aria-valuenow（介于 min 与 max 之间）、aria-valuemin、aria-valuemax；辅助技术常把 valuenow 呈现为百分比、仅报百分比不友好时应以 aria-valuetext 给出可理解文本，如「50% (6 hours) remaining」；有可见标签时以 aria-labelledby 引用）；实施前实际打开官方模式页核实，上游 WAI-ARIA Authoring Practices Guide 为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。low / high / optimum 三分段与按 optimum 所在段定优劣的着色语义对照 HTML meter 元素（MDN 文档，CC-BY-SA 2.5）。自觉差异如实标注：读数单入口与三类拦截计数、储水量双口径预设、模拟读数的确定性漂移序列、区间跨越单次播报均为自定口径。
- 文件：`demos/curated/meter-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与数值均为本地虚构占位（云岭观测站资源计量四表：储水量 0–100%、电池电量 0–100%、机柜温度 0–60°C、舱内气压 70–110 kPa），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：每个计量表只存当前值与分段配置，所在段与优劣等级由 `zoneOf` 按 low / high / optimum 纯函数派生——值与 optimum 各自落段，同段为最优，optimum 在中段时两外段均为可接受，optimum 在外段时中段可接受、最远外段警戒，判定方向由 optimum 所在段决定；储水量备两套口径预设（丰水 optimum 85 / 节水 optimum 15，low / high 相同），初始 78% 在丰水口径下为高段·最优、经 `setConfig` 切到节水口径后值不变而结论变为警戒，同一数值结论相反可现场对照；一切读数只经单入口 `applyReading`（步进按钮经 `stepReading`、模拟读数经 `simulateReading` 按确定性漂移序列汇入，bad-id / bad-value 分别拦截，超界钳制计 clamps 并注明，同值不计 changes），口径切换只经 `setConfig`（无预设或未知口径记 bad-config）；role=meter 落 aria-valuemin / max / now 与 aria-valuetext（数值 + 所在段 + 等级结论），逐表读数（值/段/等级/距段界）同源派生，aria-live 只在区间跨越（段或等级变化）时播报一次、同段内变化不播报。与 progress-bar-lab 的区别是静态资源量区间语义对时间推进的任务进度（APG 明确 meter 不得表示进度），与 activity-rings-lab 的区别是三分段优劣判定对目标完成比例，与 slider-lab 的区别是只读呈现对可拖动输入（键盘口径亦不同）。
- 优先精调：zoneOf 的方向判定、setConfig 的同值反结论对照、applyReading 的钳制与拦截顺序、valueTextOf 的带单位结论文本、区间跨越单次播报口径。
- 授权边界：仅参考 APG Meter 模式的 aria 条目与 MDN 的 HTML meter 三分段语义，**没有复制 APG 示例源码**，未引入其依赖；状态机代码为独立实现。数值均为自写虚构。
- 链式内嵌第 152 轮（2026-12-07，主题：计量表实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 158. [在线滚动吸附 · 惯性滑行、吸附落点与静止判定](../demos/curated/scroll-snap-lab/index.html)

- 来源：[MDN Web Docs · Basic concepts of scroll snap](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap/Basic_concepts)（`scroll-snap-type` 在滚动容器上声明吸附轴向与严格程度：mandatory 要求滚动结束时必须吸附到某个吸附点，proximity 只在接近吸附点时才吸附、确切距离由浏览器决定；`scroll-snap-align` 在子元素上声明对齐点，另有 scroll-snap-stop、scroll-margin 与 scroll-padding）；实施前实际打开官方文档页核实，上游 MDN Web Docs 为 CC-BY-SA 2.5，复用已注册参考项目 `ref-mdn-web-docs`。自觉差异如实标注：以逻辑时钟 + 纯函数派生替代浏览器原生吸附行为（为可断言），proximity 距离改为可调数值阈值，惯性衰减、静止判定与落点播报均为自定口径。
- 文件：`demos/curated/scroll-snap-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与图版均为本地虚构占位（云岭观测站图版横滚带 7 张定宽图版，CSS 渐变示意、无真实照片），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：几何全部派生——图版定宽 304px、步距 320px、视口逻辑宽 624px、最大行程 1600px，吸附点由各图版起点钳制到最大行程后去重得到 6 个落点（第 7 张起点被钳到 1600、与第 6 张共用末点），页号由吸附点下标派生；滚动只经单入口 `setScroll`（拖动汇入、bad-value 拦截、定位即取消进行中的滑行/补间），甩动经 `fling` / `releaseScroll` 出手，惯性滑行由逻辑时钟 `stepFrame` 推进、速度按每秒保留率指数衰减，撞界或速度低于静止阈值即进入结算；落点经 `snapTargetFor` 按两档口径裁决（mandatory 必落最近吸附点 / proximity 距最近点超过阈值就地停住计 stays），吸附补间 260ms 落位，`finishSettle` 只在页号变化时播报一次；改口径、衰减与阈值只影响下一次结算。与 marquee-lab 的区别是有限行程加落点裁决对整轨取模循环，与 scroll-reveal-lab 的区别是滚动位置本身是被裁决对象，与 word-reveal-lab 的区别是停下之后还有惯性与吸附两段状态机，与 carousel-lab 的区别是页号只是派生读数、proximity 下可停在非吸附像素。
- 优先精调：snapTargetFor 的两档裁决、stepFrame 的静止判定与相位接力、SNAP_POINTS 的钳制去重派生、setScroll 的定位取消口径、finishSettle 的页号变化单次播报。
- 授权边界：仅参考 MDN Scroll Snap 的两档严格程度与吸附点概念，**没有复制 MDN 示例代码**，未引入其依赖；状态机代码为独立实现。图版均为自写虚构。
- 链式内嵌第 153 轮（2026-12-07，主题：滚动吸附实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 159. [在线吐司通知 · 队列调度、自动消退与悬停暂停](../demos/curated/toast-lab/index.html)

- 来源：[Carbon Design System · Notification 用法](https://carbondesignsystem.com/components/notification/usage/)（吐司是非模态、基于时间的窗口元素，用于显示短消息，通常出现在屏幕顶部、数秒后消失；四种状态为信息、成功、警告、错误，各有固定颜色与图标；正文应简短，错误消息必须给出使用者可执行的处理动作；吐司固定宽度、纵向堆叠且新条目在顶部把旧条目下推；默认常驻，但可编码为停留五秒后自动消退，也可带关闭按钮提前关闭，消退后应能在通知中心找回；键盘为关闭 x 获焦时 Enter / Space 关闭、Esc 亦可关闭）；实施前实际打开官方用法页核实，上游 IBM Carbon Design System 为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。WAI-ARIA APG 无吐司独立模式页，aria-live 按 kind 分流按通用条目落实。自觉差异如实标注：可见上限与等待队列、等待不计时、悬停暂停两档、错误类默认不消退、各 kind 时长常量、补位计数与 FIFO 呈现顺序均为自定口径。
- 文件：`demos/curated/toast-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与文案均为本地虚构占位（云岭观测站事件吐司：巡天计划、校准完成、湿度警告、链路错误等），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：一切入队只经单入口 `pushToast`（未知类型记 bad-kind，文案按 kind 确定性轮转）；可见集与等待队列由到达顺序与可见上限（2–4 可调、默认 3）切片派生，消退计时只从可见开始走、等待条目保持满额，槽位释放后 `settleVisibility` 按序补位并计 promotions，上限调小溢出退回等待且剩余保留；每条剩余时长独立存、由逻辑时钟 `stepFrame` 统一推进（单步钳制 100ms），各 kind 时长常量不同（信息 5000 / 成功 4000 / 警告 8000），错误类默认 remaining 为 null 不自动消退、经 `setErrorAuto` 打开后按 10000 计时；悬停/聚焦经 `setHover` 指向，暂停口径两档对照（single 只冻结被指向条目 / all 冻结全部可见条目），`isPaused` 纯函数派生；关闭只经 `dismissToast`（手动与超时分别计数、未知 id 记 bad-id），关闭后焦点落回舞台标题；aria-live 按 kind 分流（信息/成功/警告走 status、错误走 alert）且只播报入队与关闭结论；减少动效时自动时钟停转、改「推进 1 秒」经 `advanceTime` 走同一状态机。与 notification-center-lab 的区别是短暂队列对常驻列表管理，与 count-badge-lab 的区别是条目生命周期对计数聚合，与 tooltip-lab 的区别是事件驱动可关闭对悬停瞬时说明，与普通资产 toast-stack 的区别是可调口径的状态机对写死时序的堆叠动效成品。
- 优先精调：pushToast 的落点派生、settleVisibility 的补位计数、stepFrame 的可见才计时口径、setHover 与暂停两档的分野、setErrorAuto 的错误口径切换。
- 授权边界：仅参考 Carbon Notification 的类型、消退与键盘口径，**没有复制 Carbon 组件源码**，未引入其依赖；状态机代码为独立实现。事件文案均为自写虚构。
- 链式内嵌第 155 轮（2026-12-07，主题：吐司通知实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 160. [在线弹性回弹 · 过冲衰减、静止判定与参数对照](../demos/curated/spring-bounce-lab/index.html)

- 来源：[Motion · spring()](https://motion.dev/docs/spring)（spring 以 stiffness（刚度）、damping（阻尼）、mass（质量）、velocity（初速度）等物理参数配置，刚度越大运动越骤然、阻尼为 0 时无限振荡；静止判定取 restSpeed 与 restDelta 双阈值——绝对速度低于 restSpeed 且与目标距离小于 restDelta 时结束落位；另有 duration / bounce 时间口径，与物理参数互斥）；实施前实际打开官方文档页核实，上游 Motion（motiondivision/motion）为 MIT 许可，复用已注册参考项目 `ref-motiondivision-motion`。自觉差异如实标注：以手写半隐式欧拉积分（固定 10ms 小步）替代 Motion 运行时弹簧求解，双阈值取值按 0–100 刻度量程自定（不等同 Motion 默认数值），预设数值、过冲计数与拦截计数均为自定口径，未采用 duration / bounce 时间口径。
- 文件：`demos/curated/spring-bounce-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与刻度均为本地虚构占位（云岭观测站指示标标尺 0–100 刻度），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：唯一运动状态是位置 x、速度 v 与目标 target，一切拨动只经单入口 `setTarget`（点标尺、刻度按钮、步进与键盘汇入，非有限值记 bad-value、超界钳制计 clamps，每次拨动开启新的一程并清零过冲统计）；`stepFrame` 逻辑时钟单步钳制 100ms、按 10ms 固定小步分片做半隐式欧拉积分（先由 a=(target−x)×stiffness − v×damping 更新速度、再更新位置，质量取 1 并入参数口径）；刚度 20–300、阻尼 1–40 可调，三档预设经 `setPreset` 汇入（欠阻尼 90/7、临界 100/20、过阻尼 60/26），阻尼比 ζ 与区间由 `zetaOf` / `regimeOf` 纯函数派生，改参数只影响后续积分、不重置当前一程的位置与速度；`scanCrossings` 逐小步比较 x−target 符号计过冲越界、峰值过冲按拨动方向派生；`checkRest` 取双阈值（位移 ≤ 0.05 且速度 ≤ 2 刻度/s）同时满足才钳制落位、计 rests 并只播报一次；轨迹每帧采样封顶 300 帧只驱动绘制。与 spring-cursor-lab 的区别是目标固定后的积分结算对指针持续跟随，与 count-up-lab 的区别是二阶弹簧过冲对 tween 单调插值，与 press-charge-lab 的区别是释放后自由振荡对按压充能阈值，与 inertia-throw-lab 的区别是弹簧回复力决定运动对拖掷动量与边界反弹。
- 优先精调：setTarget 的开程口径、integrate 的小步分片与加速度派生、scanCrossings 的过冲计数、checkRest 的双阈值取值、setPreset 与微调的参数对照。
- 授权边界：仅参考 Motion spring() 的物理参数与静止判定口径，**没有复制 Motion 源码**，未引入其依赖；状态机代码为独立实现。场景均为自写虚构。
- 链式内嵌第 156 轮（2026-12-07，主题：弹性回弹实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 161. [在线颜色选择 · 色值派生、对比度校验与色板口径](../demos/curated/color-picker-lab/index.html)

- 来源：[WCAG 2.x · Contrast (Minimum) 理解文档](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)（对比度 = (L1 + 0.05) / (L2 + 0.05)，相对亮度按 sRGB 线性化——通道 ≤ 0.04045 除以 12.92、否则 ((c + 0.055) / 1.055) ^ 2.4——再以 0.2126 / 0.7152 / 0.0722 加权；AA 正文 4.5:1、大文本 3:1，AAA 正文 7:1、大文本 4.5:1，阈值比较不取整）与 [MDN · \<color\> CSS 类型](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value)（十六进制、rgb()、hsl() 等颜色表达形式）；实施前实际打开两页核实，WCAG 为 W3C 标准，MDN Web Docs 为 CC-BY-SA 2.5，复用已注册参考项目 `ref-mdn-web-docs`。自觉差异如实标注：HSL 单一数据源、三个候选背景、单入口与拦截计数、历史封顶、建议不采用均为自定口径，HEX 只收 3 / 6 位不收带 alpha 写法。
- 文件：`demos/curated/color-picker-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与数值均为本地虚构占位（云岭观测站告警配色台），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：当前色只存 {h, s, l} 一份，RGB / HEX / 相对亮度由 `rgbOf` / `hexOf` / `luminanceOf` 纯函数派生；一切改色只经单入口 `setColor`（色板预设、HSL 步进 / 滑杆、HEX 解析、最近使用全部汇入），校验顺序为通道有限性（bad-channel 拦截）→ 色相回绕 → 饱和度 / 明度钳制计 clamps → 同值短路；HEX 经 `parseHex` 只接受可选 # 加 3 或 6 位十六进制、3 位逐位加倍，其余记 bad-hex 拦截不改色；`contrastOf` 对纸面白 / 墨色 / 品牌蓝三个候选背景逐一派生比值、`verdictOf` 以未取整比值判定 AA / AAA 四格——初始色 #1059C6 在纸面白上 6.43 达 AA、在墨色 2.73 与品牌蓝 1.31 未达，同前景换背景结论翻转；配色建议由 `suggestionsOf` 按色相旋转派生（互补 / 相邻 / 三角色）只呈现不采用；最近使用历史精确去重、最新在前、封顶 8，滑杆拖动中不记、松手经 `commitHistory` 记一次。与 slider-lab 的区别是色值派生与对比度校验对通用滑杆改值收敛，与 meter-lab 的区别是可编辑颜色的 WCAG 判定对只读分段等级，与 eyewear-lab 的区别是完整的颜色状态机对场景附带配色。
- 优先精调：setColor 的校验顺序、luminanceOf 的线性化阈值、verdictOf 的不取整判定、suggestionsOf 的旋转派生、历史去重与滑杆记历史口径。
- 授权边界：仅参考 WCAG 的对比度公式与阈值、MDN 的颜色表达形式，**没有复制 MDN 示例代码**，未引入其依赖；状态机代码为独立实现。场景与色值均为自写虚构。
- 链式内嵌第 157 轮（2026-12-07，主题：颜色选择实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 162. [在线昼夜交替 · 时刻映射、关键帧插值与色温派生](../demos/curated/day-night-lab/index.html)

- 来源：[MDN · \<color-interpolation-method\> CSS 类型](https://developer.mozilla.org/en-US/docs/Web/CSS/color-interpolation-method)（渐变、color-mix 等以该类型指定插值色空间；极坐标色空间可附色相插值方法 shorter / longer / increasing / decreasing hue，缺省为 shorter hue，规范为 CSS Color Module Level 5）；实施前实际打开官方文档页核实，上游 MDN Web Docs 为 CC-BY-SA 2.5，复用已注册参考项目 `ref-mdn-web-docs`。自觉差异如实标注：以手写纯函数在 HSL 空间复现 shorter hue 插值（为可断言），关键帧时刻与色值、日弧公式、色温映射与播放速度均为自定口径，未实现其余三种色相方法。
- 文件：`demos/curated/day-night-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；场景与关键帧均为本地虚构占位（云岭观测站天空面板），状态只在页面内存，不联网、不保存。状态机为自写，取舍写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：时刻只存一份分钟数（浮点，[0, 1440)），六个关键帧（夜半 0:00 / 拂晓 5:30 / 黎明 7:30 / 正午 12:00 / 黄昏 18:30 / 入夜 21:30，各带天空 HSL）由 `segmentOf` 定位当前段，`skyColorOf` 在相邻帧间插值——色相经 `hueDelta` 归一到 (−180, 180°] 走最短弧（如拂晓 265° → 黎明 28° 走 +123°），饱和度与明度线性 lerp，末段跨午夜回绕；太阳与月亮高度角由 `arcAltitude` 正弦日弧派生（太阳 6:00 升、18:00 落、峰值 62°；月亮 19:00 升、次日 7:00 落、峰值 48°），等效色温 `temperatureOf` 由太阳高度角线性映射 1800–6600K，时段名与距下一关键帧分钟数同源派生；一切改时刻只经单入口 `setTimeOfDay`（滑杆、步进、预设、播放汇入，非有限值记 bad-value 拦截，越界回绕不钳制，同值短路），播放经 `stepFrame` 逻辑时钟推进（单步钳制 100ms）、速度四档经 `setSpeed` 切换（未知档记 bad-speed），跨日累计 days，`scanPeriod` 只在时段名变化时计数并播报一次；减少动效时自动时钟停转、改「推进 10 秒」经 `advanceTime` 分片走同一推进路径。与 count-up-lab 的区别是时刻驱动的关键帧插值对单值 tween 到目标，与 parallax-lab 的区别是时刻驱动对滚动驱动位移，与 word-reveal-lab 的区别是带回绕与双向跳变的时刻映射对单调阅读进度，与 spring-bounce-lab 的区别是无速度状态的纯函数决定对弹簧积分结算，与 color-picker-lab 的区别是颜色作派生呈现对颜色作编辑校验对象。
- 优先精调：setTimeOfDay 的回绕与短路口径、KEYFRAMES 的帧位与色值挑选、hueDelta 的最短路径归一、arcAltitude 的升落与峰值常数、播放速度四档与时段单次播报。
- 授权边界：仅参考 MDN 的色相插值方法口径，**没有复制 MDN 示例代码**，未引入其依赖；状态机代码为独立实现。场景与关键帧均为自写虚构。
- 链式内嵌第 158 轮（2026-12-07，主题：昼夜交替实验）。目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`，待人工评审。

## 163. [在线故障文字 · RGB 分离、切片错位与触发口径](../demos/curated/glitch-text-lab/index.html)

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 GlitchText 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 从新登记的设计资源中人工选定，不做批量仓库扫描。
- 文件：`demos/curated/glitch-text-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。状态口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：真实文本只有一份且始终可读，两个 aria-hidden 着色副本层做 RGB 通道分离（screen 混合）与 clip-path 横向切片错位（A/B 取相邻横带）；周期/悬停/手动三种触发分开——周期由逻辑时钟按 intervalMs 触发一轮 burst（420ms 内多次重随机），偏移上限 1–12px、切片 2–12 条、周期 1200–6000ms 可调；burstCount/tickCount/shiftNow/sliceNow 四项读数可核对每轮重随机次数；减少动效时不自动触发，手动只给一帧静态双色偏移。
- 优先精调：切片数随字号的缩放口径、通道色在深底上的混合强度、BURST_MS 与重随机频率的手感、周期模式的注意力边界。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；通道分离、切片派生与触发状态机为独立实现。
- 2026-12-09 新增（主题：文字动效实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 164. [在线台灯光晕 · 锥形光束、辉光与升起入场口径](../demos/curated/lamp-glow-lab/index.html)

- 来源：[Aceternity UI · Lamp Effect](https://ui.aceternity.com/components/lamp-effect) 的视觉形态（站内自定义条款：免费层可用于个人/商用项目，禁止转售或再分发组件本身），本仓已登记 `aceternity-ui` 参考资产；2026-12-09 从新登记的设计资源中人工选定，不做批量仓库扫描。
- 文件：`demos/curated/lamp-glow-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。几何口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：固定灯体发出两束 conic-gradient 锥形光，单束倾角 = 夹角/2、光束不透明度 = 辉光 × 入场缓动、辉光宽与标题位移同源派生；夹角 20–70°、落点宽度 30–90%、辉光 0–100、色相 190–360、升起 12–64px、入场 400–2400ms 可调，几何 setter 只重派生呈现、不重播入场；关灯只切 .off 类保留全部参数；入场由逻辑时钟推进，减少动效时直接落位终态。
- 优先精调：光柱在超宽舞台上的边缘硬度、色相范围与文案配色的配合、标题落点随文案行数的派生、辉光椭圆与光柱下摆的宽度比例。
- 授权边界：仅借鉴视觉形态，**没有复制 Aceternity UI 代码**，未引入其依赖；锥形光束、辉光与入场派生为独立实现。
- 2026-12-09 新增（主题：视觉光效实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 165. [在线链接预览 · 悬停浮层卡、双延时与跟随定位](../demos/curated/link-preview-lab/index.html)

- 来源：[Aceternity UI · Link Preview](https://ui.aceternity.com/components/link-preview) 的形态方向（站内自定义条款，禁止转售或再分发组件本身），延时与触发口径参考 Radix Hover Card 的通行模式；本仓已登记 `aceternity-ui` 参考资产；2026-12-09 从新登记的设计资源中人工选定，不做批量仓库扫描。
- 文件：`demos/curated/link-preview-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；预览「截图」为本地 CSS 绘制示意，文章与链接目标均为本地虚构占位，状态只在页面内存，不联网、不保存。状态机口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：正文四个内联链接悬停/聚焦打开富内容浮层卡，内容由本地 PREVIEWS 表按 key 查表写入；打开/关闭双延时 0–800ms 可调，进入先取消待关闭再排待打开、离开先取消待打开再排待关闭，快速划过不闪卡，读数区可核对「待打开/待关闭」状态；placeCard 纯函数派生定位（跟随指针或链接中心、视口钳制、上方放不下翻下方），量测用 visibility 隐藏帧；Esc 立即关闭且焦点留在链接，触摸第一次点按只打开预览；减少动效时过渡关闭且双延时归零。
- 优先精调：双延时的默认值手感、跟随指针时卡的水平滞后、翻下方阈值与滚动重定位、量测帧在字体晚加载时的尺寸漂移。
- 授权边界：仅参考形态与延时模式，**没有复制 Aceternity UI 或 Radix 源码**，未引入其依赖；定位派生与延时状态机为独立实现。
- 2026-12-09 新增（主题：浮层交互实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 166. [在线连线光束 · 节点间光脉冲、曲线派生与相位口径](../demos/curated/animated-beam-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Animated Beam 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第二批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/animated-beam-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；节点文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：源节点向三个目标节点发出三次贝塞尔连线，路径由 buildPath 从锚点与弯度纯函数派生；渐变亮段沿路径循环行进，位置只由全局相位派生（三线错峰 1/3），pathLength 归一化以 dash 偏移呈现；速度 0.2–3×、弯度 0–160、脉冲 4–30、线宽 1–5 可调且调参不跳位；反向只翻方向符号；舞台聚焦即暂停，读数可核对相位与圈数；减少动效时亮段静态停在相位 0.15。
- 优先精调：锚点与节点百分比位置的人工对齐、preserveAspectRatio 拉伸下的曲线变形、错峰间隔随线数的派生、亮段渐变头尾的硬度。
- 授权边界：仅参考交互方向，**没有复制 Magic UI 源码**，未引入其依赖；路径派生、相位推进与错峰口径为独立实现。
- 2026-12-09 新增（第二批开源丰富，主题：连线动效实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 167. [在线电光边框 · 湍流位移、电弧抖动与强度口径](../demos/curated/electric-border-lab/index.html)

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 Electric Border 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第二批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/electric-border-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：卡片描边由 SVG rect 挂 feTurbulence + feDisplacementMap 扭成电弧；chaos 为唯一强度状态，位移 scale 与辉光 opacity 同源派生，chaos=0 退化为普通圆角描边作对照；换籽只经 tick 单入口（种子递增、基频 ±8% 随机），间隔由速度派生，电弧跳动而非平滑流动；强度 0–60、速度 0.2–3、线宽 1–4、圆角 4–28、色相 160–320 可调；减少动效时电弧定格一帧。
- 优先精调：湍流基频与位移的搭配、换籽间隔的手感、高强度下描边侵入文字区的边界、Safari 滤镜合成差异。
- 授权边界：仅参考实现思路，**没有复制 React Bits 源码**，未引入其依赖；湍流位移、换籽节奏与辉光派生为独立实现。
- 2026-12-09 新增（第二批开源丰富，主题：边框特效实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 168. [在线图标云 · 三维球面投影、惯性旋转与深度派生](../demos/curated/icon-cloud-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Icon Cloud 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第二批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/icon-cloud-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；图标为本地文字字母标，无图片、无网络，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：点位由斐波那契球面分布派生（只随数量重建），每帧双轴旋转后透视投影，尺寸、透明度、z 序与最前方点名都由深度派生；拖拽甩动松手注入角速度、每帧 ×0.95 衰减（惯性可关）；数量 8–40、半径 110–190、速度 0–2.5、图标 24–52px 可调，改数量与半径不清零旋转角；方向键拨动双轴；减少动效时自动旋转停转、拖拽与键盘仍可用。
- 优先精调：FOV 随半径的派生、惯性衰减系数与甩动手感、圆片字母标换真实 SVG 图标的路径、数量上限与帧成本。
- 授权边界：仅参考交互方向，**没有复制 Magic UI 源码**，未引入其依赖；球面分布、透视投影与惯性口径为独立实现。
- 2026-12-09 新增（第二批开源丰富，主题：三维交互实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 169. [在线复古网格 · 透视地平线、无限滚动与偏移派生](../demos/curated/retro-grid-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Retro Grid 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第三批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/retro-grid-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：透视倾倒的网格平面向地平线无限滚动，滚动只改横线组背景偏移、偏移对格距取模无缝（竖线组静止，条纹太阳是远景不吃偏移）；速度 0–240px/s、倾角 52–74°、格距 24–72px、地平线 38–58%、色相 260–340 可调，改格距时偏移按新旧格距等比缩放、相位不跳；方向切换只翻符号；暂停分手动与聚焦两路；读数可核对偏移、格内相位与累计格数；减少动效时静态呈现。
- 优先精调：平面外扩与倾角的匹配、太阳条纹遮罩改像素定义、近地平线处的横线疏密、地平线与舞台文案的层级关系。
- 授权边界：仅参考视觉方向，**没有复制 Magic UI 源码**，未引入其依赖；透视几何、偏移取模与相位衔接为独立实现。
- 2026-12-09 新增（第三批开源丰富，主题：背景几何实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 170. [在线词语轮换 · 定时换词、动画模式与索引口径](../demos/curated/word-rotate-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Word Rotate 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第三批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/word-rotate-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；词表与句子为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：句中词按间隔整词轮换，currentIndex 是唯一位置状态，自动与手动都只经 nextWord 单入口、动画中拒绝重入；上滑/翻转/淡入三种模式共用 260ms 同一时序；间隔 1200–5000ms 由逻辑时钟累计，动画中不累计、悬停/聚焦冻结、手动换词清零；词槽宽度实测、动画期间取两词较宽者，整句不抖；词表可编辑，不足两个词拦截并保留原表；读屏呈现静态整句，换词经 aria-live 播报；减少动效直接落位且间隔下限抬到 3000ms。
- 优先精调：三种模式的 transform 手感、间隔口径与动画时长的配比、字体晚加载后的宽度重测、超长词的溢出处理。
- 授权边界：仅参考交互方向，**没有复制 Magic UI 源码**，未引入其依赖；索引推进、进出时序与宽度实测为独立实现。
- 2026-12-09 新增（第三批开源丰富，主题：文字轮换实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 171. [在线放大镜 · 镜面跟随、倍率派生与取景口径](../demos/curated/lens-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Lens 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第三批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/lens-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；被放大图为本地 SVG 双实例绘制，无图片、无网络请求，图面为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：镜面跟随指针或方向键移动，镜内是同一份 SVG 按倍率缩放的第二实例；取景点是唯一位置状态，placeLens 纯函数派生镜面位置与内容偏移（偏移 = 取景点 ×(1 − 倍率）)，读数可按公式手算核对；倍率 1.5–4、直径 120–320px、圆/方形状可调，改倍率以取景点为锚展开、取景点不漂；指针离开镜面淡出但取景点保留；方向键步进、Shift 加速、Home 回中心。
- 优先精调：边缘取景时镜内空白的钳制策略、触摸取景的手指遮挡偏移、位图场景的高分辨率图源切换、方形镜面的圆角与 clip 衔接。
- 授权边界：仅参考交互方向，**没有复制 Magic UI 源码**，未引入其依赖；取景映射与偏移派生为独立实现。
- 2026-12-09 新增（第三批开源丰富，主题：取景交互实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 172. [在线视频弹窗 · 对话框口径、模拟播放与进度派生](../demos/curated/video-dialog-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Hero Video Dialog 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第四批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/video-dialog-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；无真实视频文件（画面为本地 CSS 场景、时长为模拟值），文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：Hero 缩略图点开原生 dialog，内嵌模拟播放器；打开/关闭只经两个生命周期入口——打开按 autoplay 决定开播、关闭必暂停且保留播放头、重开续播不回零、焦点回触发按钮；播放头是唯一时间状态，进度条、时间码、扫描线与云层全由它派生，seek 钳制写入、播完停末帧；入场有缩放淡入与展开近似两模式；Esc 与背景点击汇入同一关闭路径；减少动效时入场直接落位。
- 优先精调：换真实视频后的 currentTime 口径衔接、FLIP 真展开入场、带声音视频的自动播放策略、移动端全屏播放的取舍。
- 授权边界：仅参考交互方向，**没有复制 Magic UI 源码**，未引入其依赖；对话框生命周期与播放头派生为独立实现。
- 2026-12-09 新增（第四批开源丰富，主题：媒体弹窗实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 173. [在线 Logo 轮播 · 无缝横滚、悬停减速与方向口径](../demos/curated/logo-loop-lab/index.html)

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 LogoLoop 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第四批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/logo-loop-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；品牌为本地虚构字母标，无图片、无网络请求，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：Logo 序列无缝循环，位移对单份总长取模、总长 DOM 实测回填。悬停或聚焦整带时，速度系数从 1 平滑逼近 0.12 减速滑行（系数实时可读），手动暂停为独立硬开关；单项键盘聚焦时居中定格，支持标记和取消，副本不参与 Tab 顺序。四方向复用节点，先切排版方向再测量并按比例保留进度；速度、间距、尺寸可调且改后按相位衔接；减少动效时静态换行呈现。
- 优先精调：逼近速率与减速下限的手感、Logo 较少时按带宽派生份数、真实品牌 SVG 的灰度策略、纵向模式高度由容器决定。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；位移取模、系数逼近减速与双方向映射为独立实现。
- 2026-12-09 新增（第四批开源丰富，主题：品牌轮播实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 174. [在线撒花按钮 · 粒子物理、发射口径与衰减派生](../demos/curated/confetti-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Confetti Button 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第四批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/confetti-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；原组件所用的 canvas-confetti 库未引入，粒子生成、物理积分与回收全部独立实现；文案与配色为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：按钮点按撒花，发射编排与粒子生成分开：全向爆裂、双门礼炮、顶部雨幕三种模式只差生成调用方式；粒子按 16.7ms 分片积分，重力实时生效、阻力固定、透明度由年龄派生后段淡出，超龄或出界回收；粒子数、初速、重力、扇形角度、寿命可调（除重力外只影响下一次发射）；在飞硬顶 900，超限丢弃最旧并计数；自动连发 700ms 一发；减少动效时少量缓落且连发强制关闭。
- 优先精调：全屏场景的坐标系与硬顶缩放、品牌色板收敛（3–4 色）、矩形纸屑的翻转呈现、发射点的按钮动效联动。
- 授权边界：仅参考交互方向，**没有复制 Magic UI 源码、未引入 canvas-confetti 库**；粒子物理为独立实现。
- 2026-12-09 新增（第四批开源丰富，主题：庆祝反馈实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 175. [在线星光边框 · 双边星点、相位派生与行程口径](../demos/curated/star-border-lab/index.html)

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 StarBorder 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第五批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/star-border-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；卡片文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：卡片上下两条边各有一颗宽径向渐变星点，starPhase 是唯一动画状态，下轨由 1 − 相位派生、两星永远对穿，两轨 left 读数可按公式互推；一圈时长、星点长度、星轨粗细、色相可调；静态细边保底，星点只是跑在边上的光，手动暂停、悬停/聚焦暂停或减少动效时边框依然完整；减少动效时相位冻结在四分之一处、星点可见。
- 优先精调：大圆角时星轨内缩与圆角的联动、容器尺寸高频变化时改 ResizeObserver、浅色底场景的星点配色。
- 授权边界：仅参考视觉方向，**没有复制 React Bits 源码**，未引入其依赖；相位派生与双轨对穿为独立实现。
- 2026-12-09 新增（第五批开源丰富，主题：边框光效实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 176. [在线彩虹按钮 · 角度派生、双层流光与状态口径](../demos/curated/rainbow-button-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Rainbow Button 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第五批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/rainbow-button-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；按钮文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：边框是随角度旋转的 conic 彩虹环（mask 挖空只留边框），angleDeg 是唯一动画状态，边框层与模糊光晕层共用同一角度变量；一圈时长、边框宽、顺逆时针、光晕开关可调；悬停流光加速 1.6 倍、点按角度快进 30°；另设同结构禁用态按钮对照（冻结 40°、降饱和、无光晕、不进焦点序、点按拦截并计数）；@property 未注册时退化为静态整圈；减少动效时角度冻结 120°。
- 优先精调：mask 复合挖空的老浏览器降级样式、光晕在低端设备上的成本控制、品牌色板收敛（3–4 色）。
- 授权边界：仅参考视觉方向，**没有复制 Magic UI 源码**，未引入其依赖；角度状态、双层共用与禁用对照为独立实现。
- 2026-12-09 新增（第五批开源丰富，主题：按钮状态实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 177. [在线推文卡 · 数值格式化、主题口径与骨架态](../demos/curated/tweet-card-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Tweet Card 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第五批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/tweet-card-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；不请求任何平台数据，作者、正文与数值均为本地虚构占位、不指向真实账号，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：回复/转发/喜欢三数统一经 formatCount 纯函数派生（千以下原样、千级 x.xk、万级 x.x万），左栏可输入原始数实时核对分界；内容字段单入口写入且长度钳制、截断计数，卡面只读状态；点赞翻转状态并对原始数 ±1、仍走同一管线且输入框同步回写；卡片自带明暗主题不跟随页面；徽章与操作行独立开关（关操作行数值一并隐藏）；骨架态纯呈现替换不动数据。
- 优先精调：接真实平台数据时格式化分界的可配置化、正文链接/提及的分段安全渲染、真实头像的加载失败回退。
- 授权边界：仅参考呈现方向，**没有复制 Magic UI 源码**，未引入其依赖、不请求真实推文数据；格式化与钳制口径为独立实现。
- 2026-12-09 新增（第五批开源丰富，主题：内容卡口径实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 178. [在线闪烁网格 · 概率点亮、格子状态与采样读数](../demos/curated/flickering-grid-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Flickering Grid 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第六批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/flickering-grid-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；标题为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：每格是独立亮度状态格，低概率点亮 + 恒定衰减熄灭，画面疏密由概率与衰减比值涌现；格数由画布与格距派生，格大小、间距、点亮概率、最高不透明度、色相可调，改格距即重建新网格；指针划过点亮附近格子（取大值叠加不过曝）；亮格数与平均亮度为绘制时采样读数；减少动效时停为对角波纹种子图案。
- 优先精调：全屏高分屏的格数成本控制、前景文字对比与最高不透明度的反推、种子随机换装以便可复现验收。
- 授权边界：仅参考视觉方向，**没有复制 Magic UI 源码**，未引入其依赖；概率点亮与衰减口径为独立实现。
- 2026-12-09 新增（第六批开源丰富，主题：概率背景实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 179. [在线焦点框 · 逐词聚焦、框体量测与虚实口径](../demos/curated/true-focus-lab/index.html)

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 True Focus 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第六批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/true-focus-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；句子为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：四角焦点框逐词移动，被框词清晰、其余虚化；focusIndex 是唯一位置状态，自动、点击、方向键与按钮共用 moveFocus 单入口、次数统一累计；框不存位置，每次由当前词 offset 量测矩形加外扩派生，resize 自动重测；间隔、虚化程度、框体色相可调；悬停不抢焦点；减少动效时自动停、框直接落位、虚实保留。
- 优先精调：多行句子的跨行轮播取舍、字体就绪后的重测、动态词表时取模分母随长度走。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；索引单入口与量测派生为独立实现。
- 2026-12-09 新增（第六批开源丰富，主题：注意力引导实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 180. [在线毛边文字 · 切片错位、强度派生与指针响应](../demos/curated/fuzzy-text-lab/index.html)

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 Fuzzy Text 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第六批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/fuzzy-text-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文字为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：文字先画进离屏源图（改字/改字号才重绘），可见画布每帧按 3px 横条切片随机偏移贴回，偏移带行权重呈外扩毛边；当前强度向目标平滑逼近，目标由静息强度加指针距离派生（靠近增强、移开回落）；静息强度、指针最强、抖动帧隔、字号、文字可调；画布 aria-hidden、原文 sr-only 同步存在；减少动效时固定 1px 只绘一帧静态毛边。
- 优先精调：高分屏 dpr 缩放与量测同步、指针作用半径按舞台尺寸派生、多行文本的源图布局。
- 授权边界：仅参考渲染方向，**没有复制 React Bits 源码**，未引入其依赖；切片错位与强度逼近为独立实现。
- 2026-12-09 新增（第六批开源丰富，主题：画布文字实验）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 181. [在线霓虹渐变卡 · 双色角度、双层光晕与圆角派生](../demos/curated/neon-gradient-card-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Neon Gradient Card 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第七批开源丰富人工选定（盘点缺口的最后一个），不做批量仓库扫描。
- 文件：`demos/curated/neon-gradient-card-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；卡片文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：双色 conic 渐变环绕卡片边框（非七色全谱），angleDeg 是唯一动画状态，边框层与近/远两层模糊光晕共用同一角度——因 @property 注册后变量不继承，角度逐层写入每个层元素；光晕强度是状态量、向静息/悬停目标平滑逼近，角度暂停时光晕呼吸不受影响；双色相、边框宽、外层圆角、时长、方向可调；内圆角由外圆角减边框宽派生；减少动效时角度冻结、光晕静态。
- 优先精调：低端设备上双层大模糊的成本降级、双色搭配预设化、内容层对比独立核对。
- 授权边界：仅参考视觉方向，**没有复制 Magic UI 源码**，未引入其依赖；三层共用角度、光晕逼近与圆角派生为独立实现。
- 2026-12-09 新增（第七批开源丰富，主题：边框光晕实验；自此第二轮盘点确认的候选缺口全部补齐）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 182. [在线星光粒子 · 生命周期、闪烁相位与密度口径](../demos/curated/sparkles-lab/index.html)

- 来源：Aceternity UI 的 Sparkles 组件（站内自定义条款：免费层可用于个人/商用项目、禁止转售或再分发组件本身），复用已登记参考资产 `aceternity-ui` 的登记口径（projectId `ui-vault`）；2026-12-09 第八批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/sparkles-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：每颗星光是有出生、闪烁、消亡、重生完整生命周期的状态对象，亮度由包络乘相位派生、平均亮度为绘制采样读数；密度、闪烁速度、大小、色相可调，密度增减只动数组尾部不重建全场；星光原地闪烁不坠落，标题在粒子层之上；减少动效时静态星点一帧。
- 优先精调：低端设备密度与十字微光的帧率降级、暖金色星光的独立氛围口径。
- 授权边界：仅借鉴视觉形态，**没有复制 Aceternity UI 代码**，未引入其依赖；粒子生命周期与密度增删为独立实现。
- 2026-12-09 新增（第八批开源丰富，主题：粒子、环字与速度带）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 183. [在线圆环文字 · 逐字角度派生、字距适配与旋转口径](../demos/curated/circular-text-lab/index.html)

- 来源：[React Bits（DavidHDev/react-bits）](https://github.com/DavidHDev/react-bits) 的 Circular Text 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第八批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/circular-text-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：rotationDeg 是唯一动画状态，逐字位置与切线朝向由同一角度公式派生；环文案可编辑、步进角按字数重派生且旋转不跳位，少于 2 字拒绝并计数；字距补偿为末档微调；环心徽标静态；减少动效时首字置顶静态呈现。
- 优先精调：中英文混排的按字宽加权步进、按字数动态最小半径、环心放可点元素时的暂停口径说明。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；逐字派生与文案校验为独立实现。
- 2026-12-09 新增（第八批开源丰富，主题：粒子、环字与速度带）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 184. [在线速度感应字带 · 滚动速度派生、方向翻转与平滑衰减](../demos/curated/scroll-velocity-lab/index.html)

- 来源：[React Bits（DavidHDev/react-bits）](https://github.com/DavidHDev/react-bits) 的 Scroll Velocity 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第八批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/scroll-velocity-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；长文为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：滚动速度由位移差除时间差采样，合成带速等于基准加速度乘增益，方向由合成速度符号派生、向上猛滚可整体反向；无新滚动时按帧衰减回基准；倾斜呈现由速度派生并钳制；滚动限定在舞台框内不劫持整页；减少动效时速度派生停用。
- 优先精调：按输入设备分别调平滑系数、速度采样上限钳制、整页驱动版本的移动端处理。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；速度采样、衰减与框内滚动为独立实现。
- 2026-12-09 新增（第八批开源丰富，主题：粒子、环字与速度带）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 185. [在线流光按钮 · 扫光相位、带宽派生与触发口径](../demos/curated/shimmer-button-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Shimmer Button 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第九批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/shimmer-button-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：一道线性光带横扫按钮表面，sweepPhase 是唯一动画状态、由逻辑时钟推进，带中心与色标按公式派生；常扫、悬停扫、点击扫三种触发共用同一相位公式；同结构静止对照按钮相位冻结在圈外；减少动效时光带静态停在中央。
- 优先精调：每页至多一个流光按钮的生产规范、浅色底下光带扫过瞬间的文字可读性核对。
- 授权边界：仅参考视觉方向，**没有复制 Magic UI 源码**，未引入其依赖；相位推进与三模式状态机为独立实现。
- 2026-12-09 新增（第九批开源丰富，主题：流光、字符场与互动格阵）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 186. [在线加密卡 · 字符场扰动、指针辉光与解密口径](../demos/curated/evervault-card-lab/index.html)

- 来源：Aceternity UI 的 Evervault Card 组件（站内自定义条款：免费层可用于个人/商用项目、禁止转售或再分发组件本身），复用已登记参考资产 `aceternity-ui` 的登记口径（projectId `ui-vault`）；2026-12-09 第九批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/evervault-card-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案与隐藏短句为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：卡面随机字符场按间隔少量轮换，指针靠近处按距离分级提亮并短暂闪出隐藏短句明文字，明文格数与比例为真实读数；辉光由事件坐标派生、不进时钟，暂停只冻换字；内容层标题始终稳定可读；卡面明确标注视觉隐喻、非安全功能，本卡不实现任何真实加密。
- 优先精调：低端设备字符场全量重绘的降级、明文短句的敏感词审查流程。
- 授权边界：仅借鉴视觉形态，**没有复制 Aceternity UI 代码**，未引入其依赖；字符场扰动与明文分级为独立实现。安全隐喻红线：不得用于真实密钥/支付/身份场景暗示已加密保护。
- 2026-12-09 新增（第九批开源丰富，主题：流光、字符场与互动格阵）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 187. [在线互动网格 · 指针点亮、余辉衰减与格子状态](../demos/curated/interactive-grid-lab/index.html)

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Interactive Grid Pattern 组件（MIT 许可证），复用已注册参考项目 `ref-magicuidesign-magicui`；2026-12-09 第九批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/interactive-grid-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：每格一维亮度状态，指针划过按格距离注入（取 max 不叠加），时钟让余辉按帧衰减；格距、注入半径、衰减系数、色相可调，点击注入定点脉冲并计数，暂停冻结衰减不冻注入；减少动效时注入改为静态留痕。
- 优先精调：触摸设备大面积点亮与滚动的手势冲突处理、余辉时长与品牌节奏的标定、叠字时的对比核对。
- 授权边界：仅参考视觉方向，**没有复制 Magic UI 源码**，未引入其依赖；注入/衰减双路径为独立实现。
- 2026-12-09 新增（第九批开源丰富，主题：流光、字符场与互动格阵）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 188. [在线涡流背景 · 极坐标粒子、角速度派生与拖尾口径](../demos/curated/vortex-lab/index.html)

- 来源：Aceternity UI 的 Vortex 组件（站内自定义条款：免费层可用于个人/商用项目、禁止转售或再分发组件本身），复用已登记参考资产 `aceternity-ui` 的登记口径（projectId `ui-vault`）；2026-12-09 第十批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/vortex-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：粒子只存极坐标，角速度按半径派生（越近涡心越快），半径向心漂移可调、吸入后外缘重生并计数，内圈占比可反证分布；拖尾靠同底色覆层不清屏实现、暂停同步停覆层；粒子数尾部增删；减少动效时静态定格一帧。原组件以噪声场驱动，本实验以极坐标分布近似，差异已写明。
- 优先精调：噪声场湍流形态的独立实现评估、全屏高分屏的渲染降分辨率方案、标题避涡心的版式规范。
- 授权边界：仅借鉴视觉形态，**没有复制 Aceternity UI 代码**，未引入其依赖；极坐标近似与拖尾覆层为独立实现。
- 2026-12-09 新增（第十批开源丰富，主题：涡流、曲线字带与追踪光束）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 189. [在线曲线字带 · 贝塞尔贴字、弧长参数与弯曲口径](../demos/curated/curved-loop-lab/index.html)

- 来源：[React Bits（DavidHDev/react-bits）](https://github.com/DavidHDev/react-bits) 的 Curved Loop 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第十批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/curved-loop-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：曲线按 240 段采样成弧长表，字按弧长等距查表贴字（弯曲不挤、平直不疏），切线角随路转；位移对总长取模、文案整数份铺满无缝循环；弯曲、流速、字号、方向可调，文案可编辑（至少 4 字）；减少动效时静态贴字。原组件以 SVG textPath 实现，本实验以逐字定位加弧长表实现，差异已写明。
- 优先精调：急弯采样的切线平滑、中英文混排的字距自然度、与 textPath 方案的同台对比标本。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；弧长采样与取模循环为独立实现。
- 2026-12-09 新增（第十批开源丰富，主题：涡流、曲线字带与追踪光束）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 190. [在线追踪光束 · 滚动进度派生、光束行程与点亮口径](../demos/curated/tracing-beam-lab/index.html)

- 来源：Aceternity UI 的 Tracing Beam 组件（站内自定义条款：免费层可用于个人/商用项目、禁止转售或再分发组件本身），复用已登记参考资产 `aceternity-ui` 的登记口径（projectId `ui-vault`）；2026-12-09 第十批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/tracing-beam-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；长文为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：光束长度等于滚动进度乘轨长，显示进度平滑逼近、点亮判定只用真实进度，段落越过触发线单向点亮，唯一回退是回到顶部一并复位；束宽、色相、触发线可调；滚动限定框内；减少动效时显示直等真实。与速度感应字带成对（一个吃位置、一个吃速度）。
- 优先精调：整页长文的分章重置轨方案、点亮语义与真实阅读判定的隔离规范、长段落的触发口径。
- 授权边界：仅借鉴视觉形态，**没有复制 Aceternity UI 代码**，未引入其依赖；进度派生与判定分工为独立实现。
- 2026-12-09 新增（第十批开源丰富，主题：涡流、曲线字带与追踪光束）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 191. [在线磁吸按钮 · 吸附位移、弹簧回位与触发区口径](../demos/curated/magnet-button-lab/index.html)

- 来源：[React Bits（DavidHDev/react-bits）](https://github.com/DavidHDev/react-bits) 的 Magnet 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第十一批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/magnet-button-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：指针进触发区按钮被拉向指针，目标位移按 maxPull 钳制模长（追不上指针），呈现位移一阶逼近、离开自动回位；中心按未位移位置计算防自激；触发区虚线可视，内文反向视差；位移/目标/模长/点击为读数；磁吸不改变按钮语义，命中区随按钮本体走；减少动效时磁吸停用。
- 优先精调：触发区与相邻可点元素的间距规范、触摸设备无悬停时的替代反馈、一页一个主按钮的用量规范落地。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；位移钳制与逼近回位为独立实现。
- 2026-12-09 新增（第十一批开源丰富，主题：磁吸、波动与噪点）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 192. [在线波动卡 · 欠阻尼弹簧、过冲回摆与倾斜分工](../demos/curated/wobble-card-lab/index.html)

- 来源：Aceternity UI 的 Wobble Card 组件（站内自定义条款：免费层可用于个人/商用项目、禁止转售或再分发组件本身），复用已登记参考资产 `aceternity-ui` 的登记口径（projectId `ui-vault`）；2026-12-09 第十一批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/wobble-card-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：姿态由手写二阶弹簧积分驱动（固定 1/120 子步进），阻尼比 ζ 派生显示、欠阻尼时过冲回摆，过冲以符号翻转近似计数；倾斜、平移、内容视差三层系数独立；「拨一下」供无指针体验；减少动效时姿态直达目标四成、去摇摆。原组件以弹簧动画库驱动，本实验手写积分，差异已写明。
- 优先精调：低端设备子步进降频方案、摇摆场景红线的选型规范条文、过冲计数的更精确口径。
- 授权边界：仅借鉴视觉形态，**没有复制 Aceternity UI 代码**，未引入其依赖；弹簧积分与阻尼比读数为独立实现。
- 2026-12-09 新增（第十一批开源丰富，主题：磁吸、波动与噪点）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 193. [在线噪点覆层 · 噪声场生成、颗粒尺度与合成口径](../demos/curated/noise-overlay-lab/index.html)

- 来源：噪点/胶片颗粒覆层为跨设计工具与前端社区的通用技法，无单一上游组件；本实验由 UI-Vault 独立实现，登记在 `ui-vault` 项目下；2026-12-09 第十一批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/noise-overlay-lab/index.html`，单文件自包含、无外部运行依赖、无外部图片，页面页脚如实说明技法性质；风景为本地 CSS 绘制，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：噪声场由种子伪随机逐格生成（同 seed 同场、可复现），颗粒尺度、覆层强度、合成模式分开可调，灰度/彩噪可切换；舞台上下同内容对照（上覆噪点、下无噪点）；胶片动效 8fps 逐帧换场、默认关，减少动效强制静止；均值灰度读数可验证随机均匀性。
- 优先精调：正文区与品牌图区的强度分档规范、摄影图底的适用性标本、静态场缓存策略。
- 授权边界：本实验代码原创、无第三方素材；不虚构上游来源，技法性质在页脚与本节写明。
- 2026-12-09 新增（第十一批开源丰富，主题：磁吸、波动与噪点）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 194. [在线文字压力 · 距离映射字重、逐字状态与字体边界](../demos/curated/text-pressure-lab/index.html)

- 来源：[React Bits（DavidHDev/react-bits）](https://github.com/DavidHDev/react-bits) 的 Text Pressure 组件（MIT 许可证），复用已注册参考项目 `ref-davidhdev-react-bits`；2026-12-09 第十二批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/text-pressure-lab/index.html`，单文件自包含、无外部运行依赖，页面页脚保留显著署名与原链接；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：每字持有当前字重，目标由字与指针的距离线性派生、逐帧逼近成波浪；宽度与字重同源（scaleX 派生），无可变字体环境下宽度效果仍成立；字重连续性依赖系统可变字体的边界如实写明；文案可编辑（2–16 字）；逐字元素读屏隐藏、原文另置隐藏段落；减少动效时字重直达目标。
- 优先精调：自备可变字体托管的单文件边界评估、行宽呼吸与布局稳定的取舍标本、小字号下限规范。
- 授权边界：仅参考交互方向，**没有复制 React Bits 源码**，未引入其依赖；原组件纯靠可变字体双轴，本实验宽度以 transform 补足，差异写明。
- 2026-12-09 新增（第十二批开源丰富，主题：文字压力、弹性抽屉与脉冲光环）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 195. [在线弹性抽屉 · 拖拽位移、速度吸附与弹簧落位口径](../demos/curated/spring-drawer-lab/index.html)

- 来源：底部抽屉（bottom sheet）为移动端通用交互模式（Material Design 等设计系统均有规范），无单一上游组件；本实验由 UI-Vault 独立实现，登记在 `ui-vault` 项目下；2026-12-09 第十二批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/spring-drawer-lab/index.html`，单文件自包含、无外部运行依赖、无第三方素材，页面页脚如实说明模式性质；内容为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：拖拽 1:1 跟随、界外橡皮筋压缩；松手决策同时看位置与速度（快甩直达极端档、慢拖就近吸附三档），松手速度为读数；惯性续行 90ms 造甩感、临界逼近落位不过冲；遮罩透明度由开度派生、点击可关；把手方向键切档、Esc 关；减少动效时直达目标档。
- 优先精调：速度采样的滑动窗口平均口径、抽屉内滚动内容的手势仲裁标本、档位与内容层级的对应规范。
- 授权边界：本实验代码原创、无第三方素材；不虚构上游来源，模式性质在页脚与本节写明。
- 2026-12-09 新增（第十二批开源丰富，主题：文字压力、弹性抽屉与脉冲光环）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 196. [在线脉冲光环 · 环龄派生、发射节奏与同心扩散口径](../demos/curated/pulse-rings-lab/index.html)

- 来源：同心脉冲光环为信标、声呐与雷达界面的通用视觉语言，无单一上游组件；本实验由 UI-Vault 独立实现，登记在 `ui-vault` 项目下；2026-12-09 第十二批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/pulse-rings-lab/index.html`，单文件自包含、无外部运行依赖、无第三方素材，页面页脚如实说明技法性质；文案为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：每环只存出生时刻，半径与透明度同为环龄函数（越老越大越淡）；发射器周期生环、硬顶 26、满员跳过并计数；点信标爆环一次三环错开出生；间隔、速度、线宽、色相可调；减少动效时只留一圈静态环。
- 优先精调：状态语义与装饰滥用的规范条文、语义色锁定、全屏大画布的设备分档参数。
- 授权边界：本实验代码原创、无第三方素材；不虚构上游来源，技法性质在页脚与本节写明。
- 2026-12-09 新增（第十二批开源丰富，主题：文字压力、弹性抽屉与脉冲光环）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 197. [在线光标光晕 · 双层跟随、迟滞差与键盘退场口径](../demos/curated/cursor-glow-lab/index.html)

- 来源：光标跟随光晕为前端社区通用氛围技法，无单一上游组件；本实验由 UI-Vault 独立实现，登记在 `ui-vault` 项目下；2026-12-09 第十三批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/cursor-glow-lab/index.html`，单文件自包含、无外部运行依赖、无第三方素材，页面页脚如实说明技法性质；舞台内容为本地虚构占位，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：光晕双层同目标异系数逼近（核心快、外晕慢可调），迟滞距离为读数；screen 混合只提亮不压暗，悬停可点元素收缩提亮；指针离开淡出、键盘操作退场；不替换系统光标；减少动效时双层直达、无迟滞。
- 优先精调：浅色场景的阴影型光晕变体、全页级应用的注意力评估、触摸降级规范。
- 授权边界：本实验代码原创、无第三方素材；不虚构上游来源，技法性质在页脚与本节写明。
- 2026-12-09 新增（第十三批开源丰富，主题：光标光晕、计数翻牌与视差画廊）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 198. [在线计数翻牌 · 逐位翻动、进位传播与两段翻口径](../demos/curated/flip-counter-lab/index.html)

- 来源：翻牌计数（split-flap）为机场、车站信息屏的经典显示形式与前端社区通用技法，无单一上游组件；本实验由 UI-Vault 独立实现，登记在 `ui-vault` 项目下；2026-12-09 第十三批开源丰富人工选定，不做批量仓库扫描。
- 文件：`demos/curated/flip-counter-lab/index.html`，单文件自包含、无外部运行依赖、无第三方素材，页面页脚如实说明形式来源；计数为本地虚构演示，状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `component` 类。
- 当前能力：6 位逐位独立状态，数值变化逐位 diff、只翻变化的位，进位/借位多位从右向左错峰 40ms 齐翻；两段翻（转走/落下），翻动中排队深度 1；步长可调、±步进、跳值、归零、自动走字；越界拒绝不回绕并计数，翻动次数逐位计可手算核对；减少动效时直接换数。
- 优先精调：四层半页结构的大屏版本、高频场景的禁用规范落地、位数版式的登记规范。
- 授权边界：本实验代码原创、无第三方素材；不虚构上游来源，形式性质在页脚与本节写明。
- 2026-12-09 新增（第十三批开源丰富，主题：光标光晕、计数翻牌与视差画廊）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

## 199. [在线视差画廊 · 指针平移全景、三层景深与防露白口径](../demos/curated/parallax-gallery-lab/index.html)

- 来源：指针视差全景为展陈与前端社区通用技法，无单一上游组件；本实验由 UI-Vault 独立实现，登记在 `ui-vault` 项目下；2026-12-09 第十三批开源丰富人工选定，不做批量仓库扫描。立项前已核对既有 `parallax-lab`（纵向滚动进度驱动），本实验与之输入、方向、语境三者皆不同。
- 文件：`demos/curated/parallax-gallery-lab/index.html`，单文件自包含、无外部运行依赖、无外部图片（场景为本地 SVG 绘制），页面页脚如实说明技法性质与分工；状态只在页面内存，不联网、不保存。口径写在同目录 `DESIGN.md`。本资产登记为 `effect` 类。
- 当前能力：三层 SVG 全景按深度系数 0.25/0.55/1 随指针横坐标反向平移，呈现慢速逼近；overscan 配比（8%/16%/26%）与最大位移匹配、永不露白，三层位移读数可按公式核对；无指针时自动巡游、指针进入即接管；键盘左右键步进；减少动效时位移直达、巡游禁用。
- 优先精调：摄影分层素材的真景深变体、触摸拖拽驱动变体、可延展场景的内容规范。
- 授权边界：本实验代码原创、无第三方素材；不虚构上游来源，技法性质与既有资产分工在页脚与本节写明。
- 2026-12-09 新增（第十三批开源丰富，主题：光标光晕、计数翻牌与视差画廊）。已完成元数据与静态检查，并已做无头 Chromium 渲染截图核查（零控制台错误、首屏呈现正常）；`curationStage` 保持 `draft`，待人工评审。

### 200. 在线多步向导（wizard-lab）

- 来源与授权：通用交互模式，无单一上游组件；本实验由 UI-Vault 独立实现，登记在 ui-vault 项目下，代码原创、无第三方素材。立项前已盘点：全库有 stepper（步进器/单步指示）而无 wizard——向导的本质是带校验门的状态机。
- 文件：`demos/curated/wizard-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：单 step 状态 + 纯函数 validate；前进过门、后退自由；步骤条只许 maxReached 内（只增不减），跳步拒绝与校验拒绝分开计数；改已过门步 dirty 其完成标记、须重新过门，可达性不收回；演示关门提交强制全量复检跳回首错步。
- 精调优先点：可达与有效分开；演示开关不污染终局；校验门在离开步时不在提交时。
- 授权边界：表单为本地虚构占位，不收集真实信息，不联网、不保存、不提交到任何地方。
- 日期与批次：2026-12-09 第十四批新增（替换原重复选题）；curationStage 为 draft，待人工评审；已做无头渲染核查（零控制台错误）。

### 201. 在线对比滑杆（compare-slider-lab）

- [对比滑杆演示](../demos/curated/compare-slider-lab/index.html)和[设计指南](../demos/curated/compare-slider-lab/DESIGN.md)保留晴日、雪后和昼夜场景。拖动、方向键和首尾键都控制同一条分割线。切换场景后分割线保留原位置。
- 选择「图片压缩」，把灯塔栏杆放大两倍，在相同位置比较原图和浏览器实际解码的 JPEG 或 WebP。对照同尺寸 PNG 的字节数，输出较大时也显示增幅。
- 旧任务失效的处理参考 [Squoosh](https://github.com/GoogleChromeLabs/squoosh/blob/e8d35e0fb66eb16eff6fe8fc773eabcbb7128de3/src/client/lazy-app/Compress/index.tsx#L658)。快速调节时取消等待中的编码，只允许最新任务显示结果。可继续在[截图美化](../demos/curated/screenshot-beautify-lab/DESIGN.md)中比较文字和界面细节。
- 2026-12-09 第十四批收录，2026-12-30 补充压缩对比。SVG 与灯塔画面均为本仓原创，处理仅在本地进行。维持 `draft`，新增交互待浏览器评审。

### 202. 在线引导巡演（guided-tour-lab）

- 来源与授权：通用交互模式，无单一上游组件；本实验由 UI-Vault 独立实现，登记在 ui-vault 项目下，代码原创、无第三方素材。立项前已盘点 tour/coach 类资产全库为空，是真缺口。
- 文件：`demos/curated/guided-tour-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：tourStep 单状态；box-shadow 巨幕挖洞、洞矩形由目标实测派生（只在步进/resize 重测）；讲解卡下空不足翻上方、水平钳制；跳过与 Esc 分开计数；点透开关默认关；步进后焦点移入讲解卡。
- 精调优先点：量测是状态更新点不是逐帧行为；两种流失信号分开；卡高估算失效风险须知情。
- 授权边界：舞台界面与讲解为本地虚构占位，不联网、不保存。
- 日期与批次：2026-12-09 第十四批新增（替换原重复选题）；curationStage 为 draft，待人工评审；已做无头渲染核查（零控制台错误）。

### 203. 在线进退场状态机（presence-lab）

- 来源与授权：参考 [Ark UI · Presence](https://ark-ui.com/docs/utilities/presence) 的 present / lazyMount / unmountOnExit / skipAnimationOnMount / onEnterComplete / onExitComplete 交互方向；上游 [chakra-ui/ark](https://github.com/chakra-ui/ark)（Chakra Systems Inc.）为 MIT 许可证，登记参考项目 `ref-chakra-ui-ark`。独立重实现，未复制源码、未引入依赖，phase 状态机与打断/完成判定口径为本实验自定。
- 文件：`demos/curated/presence-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：present 唯一输入，phase 五态（unmounted/entering/present/exiting/hidden）派生；lazyMount 与 unmountOnExit 正交开关；animationend 与兜底定时器双路完成判定、generation 代次防旧回调；动画中途反转记 interruptCount 并直接转向、节点不重建；快速连点压力测试；减少动效瞬时结算但回调照常。
- 精调优先点：两开关正交别混用；打断不重建；data-state 只写 open/closed 与动画样式分层。
- 授权边界：面板文案为本地虚构占位，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-10 设计灵感收藏学习批新增（Ark UI）；curationStage 为 draft，待人工评审。

### 204. 在线人物拼搭（character-mix-lab）

- 来源与授权：组织方式参考 [Humaaans](https://www.humaaans.com/)（Pablo Stanley）的人物部件混搭；原库为 CC0 公共领域；原库无 GitHub 仓库，登记在 `ui-vault` 项目下。部件为原创 SVG 绘制，未使用原库素材文件、未复制站点代码；组合计数与导出降级口径为本实验自定。
- 文件：`demos/curated/character-mix-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：发型/上衣/下装/肤色/姿势五槽正交，selection 唯一状态、SVG 全量派生；组合总数连乘读数（432）；随机均匀拼搭；复制自包含 SVG 标记、剪贴板失败降级手动复制；减少动效关过渡。
- 精调优先点：正交性不塌缩；随机不做审美权重；原创部件与 CC0 素材分开标注。
- 授权边界：人物为原创虚构绘制，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-10 设计灵感收藏学习批新增（Humaaans）；curationStage 为 draft，待人工评审。

### 205. 在线配色语境（palette-context-lab）

- 来源与授权：呈现方式参考 [Happy Hues](https://www.happyhues.co/)（Mackenzie Child）的整页语境换肤与角色色值标注；站内色板免费复制使用、无正式许可文本，原站无 GitHub 仓库，登记在 `ui-vault` 项目下。八套色板为原创拟定，未抄录站内数据、未复制站点代码与文案；对比度判定口径为本实验自定。
- 文件：`demos/curated/palette-context-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：paletteIndex 唯一状态，八角色（背景/标题/正文/按钮/按钮文字/卡片/插画主色/插画辅色）映射派生、样机结构恒定；角色点按复制 hex 与降级；三组对比度 WCAG 公式现算、AA 大字与正文分开判定；减少动效关换肤过渡。
- 精调优先点：语境恒定才可比；不过 AA 如实标红；原创色板与站内数据分开标注。
- 授权边界：样机文案为本地虚构占位，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-10 设计灵感收藏学习批新增（Happy Hues）；curationStage 为 draft，待人工评审。

### 206. 在线拆字入场（split-text-lab）

- 来源与授权：灵感来自 [React Bits](https://reactbits.dev/) 的文字动画类组件所代表的 split text reveal 效果方向；上游 [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) 为 MIT + Commons Clause（禁止再分发组件本身），登记复用已有参考项目 `ref-davidhdev-react-bits`。只根据效果概念独立重实现，未打开或复制上游源码，未复制其专有提示词、设计素材、截图与文案；拆分、交错顺序、完成判定与无障碍口径均为本实验自定。
- 文件：`demos/curated/split-text-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：逐字按字素簇、逐词按词粒度拆分（标点并入前词、空格不占序号）；正序、逆序、中心向外三种 rank 顺序；交错延迟、单元时长、起始模糊与位移可调，总时长按公式派生；自定义文案校验与拒绝计数；快速重播以 generation 代次防止旧轮次误报完成；舞台碎片 aria-hidden、原文完整副本供读屏；减少动效直接完整呈现。
- 精调优先点：拆分粒度与标题长度的匹配；交错总时长不要拖住信息读取；模糊成本与字号、单元数的关系；中文分词跨浏览器差异。
- 授权边界：标题文案为本地虚构占位，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-10 链式收录新一轮第 1 轮新增（React Bits 文字动画模式）；curationStage 为 draft，待人工评审。

### 207. 在线粘性堆叠卡片（sticky-card-stack-lab）

- 来源与授权：灵感来自 [Snapblocks](https://www.snapblocks.site/) 一类滚动驱动组件所代表的粘性堆叠效果方向；Snapblocks 为专有付费库，禁止把其源码或提示词发布到公开仓库或组件库，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据效果概念独立重实现，未打开或参考其源码与付费内容，未复制专有提示词、设计素材、截图与文案；卡片文案、布局、几何与状态模型均为本实验原创。
- 文件：`demos/curated/sticky-card-stack-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：五张原创章节卡在滚动区内依次粘住；`scrollTop` 唯一滚动状态，总进度、当前卡、每卡覆盖比例与前卡 scale / brightness / translateY 全部同源派生；覆盖比例按卡高 420px、间隔 190px 的几何公式计算，下一张覆盖过半才切换当前卡；键盘逐卡步进、回到顶部与末卡；减少动效取消缩放变暗上移，只保留粘性堆叠与位置切换。
- 精调优先点：覆盖开始点与完全覆盖点的几何契约；三种退场强度各自的层级贡献；半覆盖切换与播报时机；卡数增加后的长滚动逃生口。
- 授权边界：章节与指标为本地虚构占位，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-10 链式收录第 2 轮新增（Snapblocks 滚动驱动模式）；curationStage 为 draft，待人工评审。

### 208. 在线悬停预览列表（hover-preview-list-lab）

- 来源与授权：灵感来自 [Originkit](https://www.originkit.dev/) 一类 agency 列表所代表的悬停预览模式；Originkit 为专有许可，禁止以组件库、UI kit、片段集合或模板形式再分发，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据效果概念独立重实现，未打开或参考其源码与付费内容，未复制专有提示词、设计素材、截图与文案；项目、场景、布局与状态模型均为本实验原创。
- 文件：`demos/curated/hover-preview-list-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：六行原创虚构项目共享一块浮动视觉面板；`activeIndex` 与 `pointerY` 派生行高亮、序号、箭头与面板目标，`panelY` 按阻尼系数追赶，缩放与旋转由剩余距离派生；`displayedIndex` 经场景停留确认提交，快速划过多行不逐行闪烁；键盘聚焦固定面板，触摸与窄屏行内展开；减少动效取消滞后、缩放、旋转与停留。
- 精调优先点：高亮立即与场景停留分开；阻尼只改追赶速度不改落点；长列表首尾错位；触摸展开的滚动锚点。
- 授权边界：项目与场景为本地虚构原创，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-11 链式收录第 3 轮新增（Originkit agency 列表模式）；curationStage 为 draft，待人工评审。

### 209. 在线钉住横滚（pinned-horizontal-scroll-lab）

- 来源与授权：灵感来自 [GSAP ScrollTrigger](https://gsap.com/scrolltrigger/) 一类钉住滚动模式（pin + scrub）；GSAP 本体为 Webflow 自定义免费许可、非 OSI 开源，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据效果概念独立重实现，未打开或参考 GSAP Showcase 的具体作品，未使用 GSAP 代码，未复制其素材、截图与文案；展品、场景、布局与状态模型均为本实验原创。
- 文件：`demos/curated/pinned-horizontal-scroll-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：纵向 runway 把舞台钉在视口内，`scrollProgress` 是唯一状态源，横向位移、进度条、当前展品、序号与前后按钮状态全部派生；`scrollFactor` 只改变 scrub 速度，步进与停后吸附只移动滚动位置；键盘逐项步进，触摸保留自然纵向滚动；减少动效取消钉住，改为原生横向滚动列表。
- 精调优先点：钉住区间几何与行程倍率的克制；不等宽展品时当前项反查口径；吸附触发阈值与用户滚动的对抗；真实图片预加载对 maxShift 的影响。
- 授权边界：展品与场景为本地虚构原创，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-11 链式收录第 4 轮新增（GSAP ScrollTrigger 钉住滚动模式）；curationStage 为 draft，待人工评审。

### 210. 在线请求旅程（packet-journey-lab）

- 来源与授权：灵感来自 fa 收藏的「一个请求的旅程 · System Design」（[designed-to-scale.vercel.app](https://designed-to-scale.vercel.app/)）一类数据叙事模式；对方许可未核实/未声明，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据「数据包沿路径穿过系统节点、进度驱动阶段说明与累计量」的效果概念独立重实现，未打开或参考对方的具体实现、文本、图解与素材；虚构系统架构、节点、延迟数字、文案与状态模型均为本实验原创。
- 文件：`demos/curated/packet-journey-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：数据包沿 SVG 路径依次穿过六个虚构节点（客户端 → CDN 边缘 → 网关 → 应用服务 → 缓存 → 数据库），`journeyProgress` 是唯一状态源，坐标（`getPointAtLength` 映射）、已走轨迹、节点点亮、当前阶段与累计延迟全部派生；播放/暂停、时间轴拖动、逐站步进与键盘操作齐备，延迟数字虚构并标注；减少动效不自动旅行，改为逐站跳步且时间轴吸附到站点。
- 精调优先点：站点分数采样反查的落点精度；分段延迟线性折算的叙事近似边界；站点增多时路径与标签排布；分支/并行拓扑下单进度模型的失效点。
- 授权边界：系统与数字为本地虚构原创，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-11 链式收录第 5 轮新增（请求旅程数据叙事模式）；curationStage 为 draft，待人工评审。

### 211. 在线姿势参考（pose-reference-lab）

- 来源与授权：灵感来自 fa 收藏的 PoseWear 姿势库（[posewear.pages.dev](https://posewear.pages.dev/#pose)）一类姿势参考模式；对方许可未核实/未声明，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据「姿势卡片库 + 速写计时轮换」的效果概念独立重实现，未使用对方的图片、素材、文案与具体实现；十二个姿势全部由原创关节角度参数现场生成，观察提示与文案均为本实验原创。
- 文件：`demos/curated/pose-reference-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：十二个参数化人偶姿势（站姿/坐姿/动态/伸展 × 入门/进阶/挑战），`jointPoints` 正向运动学由关节角度算出全部关节点，卡片小图与舞台大图共用 `poseSvg`；类别与难度筛选派生卡片库，点开看大图与观察提示；速写会话以 `session`（queue/index/phase/deadline）为唯一状态源，当前姿势、倒计时、进度环与按钮状态全部派生，支持每张秒数、随机顺序、暂停/跳过/上一张与键盘操作；减少动效取消自动轮换，改为手动换张且进度环表示完成比例。
- 精调优先点：折叠姿势（盘腿、侧坐）的角度手感；`SEG` 头身比调整时落脚点整体漂移的复查；阶梯时长模式是否值得加；镜像翻转应作派生变换而非第二份角度表。
- 授权边界：姿势、文案与道具为原创几何与文字，无外部图片，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-11 链式收录第 6 轮新增（PoseWear 姿势参考模式）；curationStage 为 draft，待人工评审。

### 212. 在线截图美化（screenshot-beautify-lab）

- 来源与授权：灵感来自 fa 收藏的 Snow Shot（[snowshot.top](https://snowshot.top)）一类截图美化工具所代表的「预设 + 微调」模式；对方许可未核实/未声明，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据效果概念独立重实现，未打开或参考对方的具体实现、素材、截图与文案；虚构界面线框、预设、渐变与状态模型均为本实验原创。
- 文件：`demos/curated/screenshot-beautify-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 五组内置预设与自存预设共用内边距、圆角、阴影、渐变和比例五个参数。`deriveBeautifyState` 根据当前值计算「已修改」状态和画布尺寸。以 1280 × 800 的虚构界面为基准，加上双侧内边距后只扩不裁。
- 调低 JPEG 质量，查看实际编码字节数和局部原尺寸图，再改变留白与比例。观察文字轮廓与渐变色带的变化。连续修改时旧结果应当失效，处理方式参考 [Squoosh](https://github.com/GoogleChromeLabs/squoosh/blob/e8d35e0fb66eb16eff6fe8fc773eabcbb7128de3/src/client/lazy-app/Compress/index.tsx#L658)。
- 2026-12-11 链式收录第 7 轮新增，2026-12-30 补充本地编码预览。只处理本页原创画面，不读取屏幕、上传或下载文件。维持 `draft`，新增交互待浏览器评审。

### 213. 在线等距图标（isometric-icon-lab）

- 来源与授权：灵感来自 fa 收藏的 Overflow Design（[overflow.design](https://www.overflow.design/isometric/)）一类等距线条图标所代表的「图标墙挑选 + 复制标记」模式；对方许可未核实/未声明，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据效果概念独立重实现，未打开或参考对方的具体图标、素材与文案；十四个图标的几何全部由原创三维坐标参数生成，类别、主题与文案均为本实验原创。
- 文件：`demos/curated/isometric-icon-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：十四个等距图标（基础几何/数据系统/办公文件/生活物件）由三维网格坐标经等距投影公式现场生成——盒体取左/右/顶三面，圆柱与数据库用水平圆投影椭圆，锁梁用半圆弧，定位针为明示的屏幕空间元素；`state`（类别/描边/主题/尺寸/选中）唯一参数源，图标墙、详情大图与可复制的自包含 SVG 标记全部由 `deriveIconState` 派生；四套配色主题只换颜色不换几何；剪贴板失败降级为选中标记文本并如实提示；减少动效关悬停浮起。
- 精调优先点：描边为 viewBox 单位，放大预览时相对线宽变细，是否按尺寸补偿；蓝图/夜色主题三面明暗差偏弱；定位针屏幕圆与等距几何的风格统一性。
- 授权边界：图标几何、文案与主题为原创，无外部图片，状态只在页面内存，不联网、不保存；复制出的单个 SVG 标记为原创几何生成。
- 日期与批次：2026-12-11 链式收录第 8 轮新增（Overflow Design 等距图标模式）；curationStage 为 draft，待人工评审。

### 214. 在线 Logo 墙（logo-wall-lab）

- 来源与授权：灵感来自 fa 收藏的 Logoinspo（[logoinspo.com](https://www.logoinspo.com/)）一类 Logo 灵感墙所代表的「字标墙浏览与筛选」模式；画廊内容版权归各创作者与商标所有者，原站无可登记的 GitHub 仓库，登记在 `ui-vault` 项目下。只根据效果概念独立重实现，未打开或参考对方的具体 Logo、素材与文案，绝不使用任何真实品牌商标；十八个品牌名、字标排版、几何记号与构成说明全部原创虚构。
- 文件：`demos/curated/logo-wall-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：十八个虚构品牌（科技/餐饮/时尚/金融/健康/文创各三）以纯排版字标加十二种几何记号呈现；`state`（category/mode/density/selectedId）唯一参数源，可见字标、分类计数、详情大图与色板读数全部由 `deriveWallState` 派生，筛选滤出选中项时自动落位；单色模式由同一份标记几何派生（主色转墨色、辅色 45% 不透明度），不存第二份标记；舒展/紧凑两档网格密度，方向键墙内移动并同步选中；减少动效关悬停浮起。
- 精调优先点：单色是否加黑白反白底派生；记号复用率与独有记号的取舍；是否加列表视图；系统字体栈跨平台回退差异。
- 授权边界：品牌与文案为原创虚构并明示，无外部图片，状态只在页面内存，不联网、不保存。
- 日期与批次：2026-12-11 链式收录第 9 轮新增（Logoinspo 字标墙模式）；curationStage 为 draft，待人工评审。

### 215. 在线验证码输入（otp-input-lab）

- 来源与授权：灵感来自 Ark UI 的 PinInput 组件（[ark-ui.com](https://ark-ui.com/docs/components/pin-input)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「分段格 + 单字符串状态 + 完成回调」的效果概念独立重实现，未复制其源码；状态模型、完成边沿口径与文案均为本实验原创。
- 文件：`demos/curated/otp-input-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.value` 单字符串唯一事实源，`deriveOtpState` 派生每格字符、完成态与验证按钮可用性，`caret` 钳在末尾之内不留空洞；所有写入走 `setValue` 唯一入口，完成回调按未满→填满边沿只触发一次，删一位或位数变长重新布防；粘贴与整串自动填充同走 `distribute` 分发，非数字过滤计数、溢出截断计数、无数字整串拒绝；逐格覆盖前进、退格三档、方向键移光标，掩码只切 input type，位数 4/6/8 可切；减少动效关完成脉冲与过渡。验证码为本地虚构演示，不联网、不校验真实性并明示。
- 精调优先点：中间格退格「删除左移补位」与留洞口径的取舍；掩码原生圆点与自定义圆点；是否加填满自动验证开关；8 位窄屏换行未做视觉验收。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 10 轮新增（Ark UI PinInput 模式）；curationStage 为 draft，待人工评审。

### 216. 在线数字输入（number-input-lab）

- 来源与授权：灵感来自 Ark UI 的 NumberInput 组件（[ark-ui.com](https://ark-ui.com/docs/components/number-input)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「数值状态 + 步进控件 + 格式化显示」的效果概念独立重实现，未复制其源码；钳制/拒绝与草稿两段口径、文案均为本实验原创。
- 文件：`demos/curated/number-input-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.value` 单数值唯一事实源，`deriveNumberState` 派生千分位/小数位/单位显示文本、有效步长（10^-小数位 × 倍率）与区间位置，格式化字符串不回存；所有写入走 `commitValue` 唯一入口，分直接落点、部分越界钳制计数、已在边界拒绝计数、无变化四档处置，边界按钮变淡不禁用使拒绝可达可数；按钮、键盘、聚焦滚轮、长按加速四路步进共用 `stepBy`；手动输入走草稿两段——聚焦卸格式化进草稿，失焦/回车解析提交，非法回滚计数，Esc 取消不计数；减少动效关拒绝抖动与过渡。订购数量为本地虚构演示，不联网、不保存并明示。
- 精调优先点：边界按钮「可点 + 拒绝计数」与直接禁用的取舍；长按加速档位手感未做真机验证；草稿解析容忍范围（全角数字/百分号）是否扩容；窄屏比例未做视觉验收。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 11 轮新增（Ark UI NumberInput 模式）；curationStage 为 draft，待人工评审。

### 217. 在线签名板（signature-pad-lab）

- 来源与授权：灵感来自 Ark UI 的 SignaturePad 组件（[ark-ui.com](https://ark-ui.com/docs/components/signature-pad)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「笔画采样 + 空/已签状态 + 撤销/清空」的效果概念独立重实现，未复制其源码；笔画模型、处置口径与文案均为本实验原创。
- 文件：`demos/curated/signature-pad-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.strokes` 笔画列表唯一事实源（归一化采样点串含逐点笔宽），`deriveSignatureState` 派生空/已签、笔画数、轨迹长度、撤销/重做/提交可用性与导出预览重绘；pointer events 统一采样，真实压感逐点变宽、压感缺失恒定笔宽降级并明示口径；空签提交拒绝计数，清空两段确认，提交后改动自动撤销提交态，键盘 Ctrl+Z / Ctrl+Shift+Z 撤销重做；减少动效关拒绝抖动。签名为本地虚构演示，不上传、不保存并明示。
- 精调优先点：压感系数与笔宽档位手感未做真机验证；笔画平滑是否引入中点贝塞尔；清空武装是否加超时解除；窄屏比例未做视觉验收。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 12 轮新增（Ark UI SignaturePad 模式）；curationStage 为 draft，待人工评审。

### 218. 在线角度滑杆（angle-slider-lab）

- 来源与授权：灵感来自 Ark UI 的 AngleSlider 组件（[ark-ui.com](https://ark-ui.com/docs/components/angle-slider)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「圆盘拖动选角度」的效果概念独立重实现，未复制其源码；坐标、吸附与跨北计数口径、文案均为本实验原创。
- 文件：`demos/curated/angle-slider-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.angle`（0–359°，正北为 0、顺时针为正）唯一事实源，`deriveAngleState` 派生刻度呈现、指针方向、弧线填充、八方位文案、扇区范围、对向角与读数；指针位置经 `atan2(dx, -dy)` 反查角度，圆心死区不提交并计数；吸附档位 1°/15°/45° 只改指针落点口径，切换不改当前值，键盘方向键精确 ±1°、Shift ±15° 不被吸附吞掉；跨过正北按顺/逆时针分别计数，跨北帧关指针过渡；减少动效关指针过渡。射灯朝向为本地虚构演示，不联网、不保存并明示。
- 精调优先点：键盘非格点状态是否标示；圆心死区半径手感；大跳变跨北按最短方向计数的解释成本；是否加数字输入精确落点。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 13 轮新增（Ark UI AngleSlider 模式）；curationStage 为 draft，待人工评审。

### 219. 在线单选组（radio-group-lab）

- 来源与授权：灵感来自 Ark UI 的 RadioGroup 组件（[ark-ui.com](https://ark-ui.com/docs/components/radio-group)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「单值选中 + 漫游焦点 + 禁用项」的效果概念独立重实现，未复制其源码；焦点/选中分离模型、环绕与跳过计数口径、文案均为本实验原创。
- 文件：`demos/curated/radio-group-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.selectedValue`（null 为未选）唯一事实源，`deriveRadioState` 派生选中态、漫游 tabindex、表单读数与提交可用性；`focusIndex` 与选中值分离，两种键盘口径可切换——方向键即选中与方向键只移动、空格确认（焦点停未选项带待确认标记，Tab 回组落焦点项）；方向键首尾环绕、禁用项自动跳过并分别计数，Home/End 跳首末可用项；禁用项用 `aria-disabled` 保持点击拒绝可达可数但永不进 Tab 序；一切选中走 `commitSelection` 单入口，未选提交拒绝，清空回到未选态。配送方式为本地虚构演示，不联网、不保存并明示。
- 精调优先点：manual 口径下 Tab 回组落焦点项与落选中项的取舍；禁用项可点击拒绝与直接不可达的取舍；中文选项 typeahead 的拼音映射成本；未选态是否允许提交。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 14 轮新增（Ark UI RadioGroup 模式）；curationStage 为 draft，待人工评审。

### 220. 在线剪贴板（clipboard-lab）

- 来源与授权：灵感来自 Ark UI 的 Clipboard 组件（[ark-ui.com](https://ark-ui.com/docs/components/clipboard)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「复制触发器 + 已复制反馈 + 超时复位」的效果概念独立重实现，未复制其源码；状态模型、回退口径与文案均为本实验原创。
- 文件：`demos/curated/clipboard-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.copiedValue` 与 `state.resetAt` 为唯一反馈事实源，`deriveClipboardState` 派生按钮文案与图标、行状态、剩余时间、进度与读数；真实调用 `navigator.clipboard.writeText`，重复复制成功后重置完整计时，复制不同值时旧反馈立即让位，异步旧结果以 `requestToken` 作废并计数；权限拒绝、非安全上下文或 API 不可用时进入手动复制回退，选中文本并明示未自动复制、页面不保存；反馈时长 1.2/2/3.5 秒可切换，减少动效关过渡。邀请码、链接、色值与命令为本地虚构演示，不联网、不保存复制历史并明示。
- 精调优先点：成功反馈停留时间与倒计时呈现；失败回退自动聚焦是否打断键盘流；是否扩展富文本/图片复制；真实权限与 iframe 环境需专项验证。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 15 轮新增（Ark UI Clipboard 模式）；curationStage 为 draft，待人工评审。

### 221. 在线悬停卡片（hover-card-lab）

- 来源与授权：灵感来自 Ark UI 的 HoverCard 组件（[ark-ui.com](https://ark-ui.com/docs/components/hover-card)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「悬停触发 + 意图延迟 + 斜移容错」的效果概念独立重实现，未复制其源码；状态模型、安全三角判定、延迟口径与文案均为本实验原创。
- 文件：`demos/curated/hover-card-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.openValue` 为唯一已打开事实，`pendingOpen` 与 `closeDeadline` 为唯二期限，指针位置与区域参与判定，`deriveHoverCardState` 派生五种阶段、剩余延迟、打开方向、箭头与读数；指针进入触发器先经意图延迟（0/150/300/600 ms）才打开，划过取消并计数，已有卡打开时切换触发器统一走延迟；离开触发器或卡片时以安全三角（离开点为顶点、目标近边为底边）判断是否仍在前往路径上，走廊救回与落空分别计数，离开走廊才进入关闭宽限（0/150/300/600 ms，与走廊分开调参）；安全三角可视化与走廊开关独立；键盘聚焦直接打开，Esc 关闭并恢复焦点，触摸点击切换；打开方向按触发器纵向位置派生，底部触发器向上打开。作者、项目与数字为本地虚构演示，不联网、不保存并明示。
- 精调优先点：意图延迟与关闭宽限默认值需按划过样本分别标定；安全三角底边外扩量与顶点取法；切换是否免延迟；卡内焦点停留细节需专项验证。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 16 轮新增（Ark UI HoverCard 模式）；curationStage 为 draft，待人工评审。

### 222. 在线自定义滚动区域（scroll-area-lab）

- 来源与授权：灵感来自 Ark UI 的 ScrollArea 组件（[ark-ui.com](https://ark-ui.com/docs/components/scroll-area)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「原生滚动容器 + 自绘拇指 + 显隐模式」的效果概念独立重实现，未复制其源码；拇指几何、显隐口径与文案均为本实验原创。
- 文件：`demos/curated/scroll-area-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`viewport.scrollTop` 为唯一滚动事实，`deriveScrollAreaState` 按实测尺寸派生拇指高度（轨道高 × 可视比例，最小高度 24–96px 钳制、生效明示）、拇指位置、滚动百分比与到顶/到底，钳制只改外观比例不改顶底落点；原生容器负责滚轮与触摸，自绘拇指可拖拽（按行程反算）、点击轨道 0.9 屏翻页，键盘方向键与 PageUp/PageDown/Home/End 接管并计数；显隐有常显/悬停显/滚动后隐藏三模式，`hideDeadline` 单独存、单独计数，到期遇悬停/焦点/拖拽延期；内容长度 5/10/18 章切换按进度比例恢复位置；减少动效关显隐过渡与平滑滚动。长文为本地虚构演示，不联网、不保存并明示。
- 精调优先点：最小拇指高度与触摸目标尺寸；隐藏期限默认值与延期口径；悬停显对鼠标点击聚焦的处理；横向/双轴未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 17 轮新增（Ark UI ScrollArea 模式）；curationStage 为 draft，待人工评审。

### 223. 在线浮层面板（popover-lab）

- 来源与授权：灵感来自 Ark UI 的 Popover 组件（[ark-ui.com](https://ark-ui.com/docs/components/popover)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「锚定浮层 + 放置几何」的效果概念独立重实现，未复制其源码；放置算法、降级口径与文案均为本实验原创。
- 文件：`demos/curated/popover-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：12 种 placement（四边 × 起/中/末对齐），`derivePopoverState` 按实测舞台/触发器/面板尺寸同源派生实际 placement、面板坐标、移位量、箭头偏移与残余溢出；空间不足按固定降级顺序处理——首选放得下就用首选、放不下且对侧空间更大则翻转、沿交叉轴移位钳制进 8px 内边距、主轴仍溢出才最后钳制并明示可能盖住触发器，翻转与移位可关、关掉后溢出如实读数；箭头中心对准触发器投影并随移位反向补偿，超界钉边端报脱靶像素；触发器可拖动（>4px 抑制误切换）或方向键移动，预设位置一键送边角；切换/外部/Esc 三类关闭分别计数，Esc 与切换关闭后焦点回触发器，外部点击不抢焦点；减少动效取消浮层过渡。面板内容为本地虚构演示，不联网、不保存并明示。
- 精调优先点：翻转判据「对侧更大」在双侧不足时的取舍；内边距与箭头可达边距默认值；主轴钳制盖住触发器时的策略；滚动容器锚定未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 18 轮新增（Ark UI Popover 模式）；curationStage 为 draft，待人工评审。

### 224. 在线组合框（combobox-lab）

- 来源与授权：灵感来自 Ark UI 的 Combobox 组件（[ark-ui.com](https://ark-ui.com/docs/components/combobox)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「输入过滤 + 候选列表 + 高亮」的概念独立重实现，未复制其源码；竞态裁决口径、状态模型与文案均为本实验原创。
- 文件：`demos/curated/combobox-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：输入即发带单调递增代次的模拟请求（本地延时 0–900ms、不联网，过滤在模拟「服务器」侧按名称/代码/分区子串执行）；响应只认代次不认到达顺序，晚到的旧响应一律作废并计数，发出/应用/作废三元组常驻读数；「乱序响应」让短查询更慢（每少一字多等 260ms）以复现竞态，防抖 150ms 只减少发出数；加载中保留上一批结果降透明度并明示，匹配标记按已应用查询词计算。有效高亮、`aria-activedescendant`、列表状态与「已修改未选定」由 `deriveComboboxState` 同源派生；新结果重置高亮（自动高亮首项可关），方向键循环/钳制可切换，Esc 分档关闭/清空，Tab 只关不选；减少动效取消列表过渡。选项为虚构观测站，不保存并明示。
- 精调优先点：防抖默认值与是否默认开启；保留上一批的过期提示强度；自动高亮首项在触摸场景的误选风险；多选与自由输入落值未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 19 轮新增（Ark UI Combobox 模式）；curationStage 为 draft，待人工评审。

### 225. 在线选择器（select-lab）

- 来源与授权：灵感来自 Ark UI 的 Select 组件（[ark-ui.com](https://ark-ui.com/docs/components/select)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「按钮触发器 + 弹出 listbox 单选」的概念独立重实现，未复制其源码；高亮落点、首字跳转与关闭路径口径、状态模型与文案均为本实验原创。
- 文件：`demos/curated/select-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`selectedId` 为唯一选定事实，触发器显示值、占位、已选勾选标记、有效高亮与 `aria-activedescendant` 由 `deriveSelectState` 同源派生，焦点始终留在触发器。打开时高亮落在当前已选值（无选定下行落首个可用项、上键打开落末项，已选被禁用同无选定处理）；方向键/Home/End/PageUp/PageDown（跳 5 个可用项）移动并跳过禁用项，默认钳制、可切换循环。键入字符首字跳转：缓冲默认 700ms 超时清空（可调 300–1500ms），按名称或拼音首字母前缀环绕匹配并跳过禁用项，同字重复只按单字轮换同首字选项、多字累积从当前高亮起逐步收窄，命中/未命中分开计数；关闭状态键入按原生口径直接选定、单独计数。回车/空格/点选选定回填；Esc、Tab、外部点击、触发器再点四条关闭路径保留原值并分别计数，点禁用项拒绝不关闭；清除按钮回到占位。选项为虚构港口，不联网、不保存并明示。
- 精调优先点：首字缓冲超时默认值与拼音连打节奏的标定；方向键钳制与循环的定版取舍；关闭态首字直选是否保留；分组标题行与多选未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 20 轮新增（Ark UI Select 模式）；curationStage 为 draft，待人工评审。

### 226. 在线表单字段（field-lab）

- 来源与授权：灵感来自 Ark UI 的 Field 组件（[ark-ui.com](https://ark-ui.com/docs/components/field)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「单字段包装器：label / helper / error 三段文本与状态派生」的概念独立重实现，未复制其源码；id 派生、describedby 组合、错误显现时机与播报口径、状态模型与文案均为本实验原创。
- 文件：`demos/curated/field-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state` 只存每字段的 `value`/`touched`/`dirty`/模拟服务端错误与全局 `submitAttempted`、时机模式和开关，`deriveFieldState` 同源派生 id 组合（`field-<key>` 及 `-label`/`-helper`/`-error`）、aria-describedby（helper 在前、error 在后，只引用当前真正显示的文本）、aria-invalid、aria-required 与字段阶段。本地错误先算潜伏再由时机门控显现：未触碰不报，失焦后报/输入即时/仅提交时三模式可切换，提交尝试后全部显现且显现后随输入实时重算，aria-invalid 只跟随已显现错误；服务端错误不受触碰门控、立即显现且优先本地，编辑即清除；禁用跳过校验并抑制显现，必填星号与空值校验同源。错误显现/清除跳变经 aria-live 播报并计数，提交被拒逐字段静默、只播报汇总并聚焦首个错误字段；备注 helper 字数由值派生。报名数据为虚构演示，不联网、不保存并明示。
- 精调优先点：默认显现时机按表单长度标定；错误时保留帮助是否逐字段配置；服务端错误编辑即清除还是复检后清除；字段组与异步校验未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 21 轮新增（Ark UI Field 模式）；curationStage 为 draft，待人工评审。


### 227. 在线导航菜单（navigation-menu-lab）

- 来源与授权：灵感来自 Ark UI 的 NavigationMenu 组件（[ark-ui.com](https://ark-ui.com/docs/components/navigation-menu)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「顶栏多入口 + 共享下拉视口」的概念独立重实现，未复制其源码；状态模型、方向与形变口径、开合计数与文案均为本实验原创。
- 文件：`demos/curated/navigation-menu-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state.openValue` 为唯一打开事实，`pendingOpen` 与 `closeDeadline` 为唯二期限，`deriveNavMenuState` 同源派生阶段（closed / pendingOpen / open / pendingClose）、`aria-expanded`、方向文案与期限剩余。四入口共用一个下拉视口，视口宽高取当前面板实测尺寸过渡形变，左偏移按触发器中心对齐并钳制在舞台内；切换方向由新旧入口下标比较派生，新入口在右则内容从右滑入、反之从左，首次打开无方向只淡入，方向滑动可关。悬停先走意图延迟（0/200/400ms），延迟内离开整组计划过未打开；入口间移动默认即时切换、可改为走打开延迟且旧面板保持可见；离开整组延时关闭（0/300/600ms），宽限内回到入口或视口取消。外部点击、焦点离开、Esc、触发器再点、点选链接五类关闭分别计数；键盘入口间左右移动且打开值跟随焦点，下键进入面板，面板内上下移动、左右换入口，Esc 关闭并回触发器。站点与链接为虚构演示，不跳转、不联网、不保存并明示；减少动效取消形变与滑动过渡。
- 精调优先点：双面板交叉淡化是否值得其焦点/读屏代价；打开延迟与关闭宽限默认值按顶栏密度标定；视口贴边时指示三角缺位；移动端抽屉/手风琴形态未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 22 轮新增（Ark UI NavigationMenu 模式）；curationStage 为 draft，待人工评审。

### 228. 在线计时器（timer-lab）

- 来源与授权：灵感来自 Ark UI 的 Timer 组件（[ark-ui.com](https://ark-ui.com/docs/components/timer)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「倒计时/正计时双模式 + 分段呈现」的概念独立重实现，未复制其源码；锚点模型、取整与播报口径、漂移对照与文案均为本实验原创。
- 文件：`demos/curated/timer-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：倒计时以 `deadlineAt` 截止时刻为唯一事实源、正计时以 `startedAt` 虚拟起点为源，天/时/分/秒分段、进度比例、到时/超时量与按钮可用性由 `deriveTimerState(state, now)` 同源派生，不逐 tick 累加。暂停把剩余/已用冻结进 `frozenMs` 并清锚点，继续按冻结值重算锚点，暂停时长不进入计时；切换模式或时长预设即重置。每 tick 只读时钟与锚点做差，迟到与后台节流只影响刷新不影响数值，切回前台立即校正并计数；影子计数 `naiveMs` 故意逐 tick 累加，与真实已用时的差常驻读数对照漂移，上次/最大 tick 偏差单独呈现。倒计时向上取整到秒使归零与到时同刻、正计时向下取整；到时/达标播报只触发一次并计数，超时继续走字，分段不逐秒播报。展览场景为虚构演示，不联网、不保存并明示；减少动效取消数字跳变与进度过渡。
- 精调优先点：tick 间隔默认值与进度平滑度（是否 rAF 驱动进度）；到时声音/震动提示的权限口径；自定义时长编辑与跨刷新持久化未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 23 轮新增（Ark UI Timer 模式）；curationStage 为 draft，待人工评审。

### 229. 在线浮动面板（floating-panel-lab）

- 来源与授权：灵感来自 Ark UI 的 FloatingPanel 组件（[ark-ui.com](https://ark-ui.com/docs/components/floating-panel)，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。只根据「舞台内可拖拽、可缩放的浮动面板」的概念独立重实现，未复制其源码；矩形与层叠模型、钳制与吸附口径、计数规则与文案均为本实验原创。
- 文件：`demos/curated/floating-panel-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：四个面板各存矩形 `{x,y,w,h}` 与 `z` 序为唯一事实源，显示矩形（舞台钳制后）、最小化显示高度、z 排名与层叠顺序由 `deriveFloatingPanelState(state, stage)` 同源派生，舞台尺寸为实测输入不进状态。标题栏拖动、八向手柄缩放（西/北向保持对边不动、最小尺寸 180×120 钳制时被拖边停住）；点击或键盘聚焦置顶，`z` 取当前最大 +1 不重排、只增不回收，已置顶不重复计数；最小化只翻标记、显示高度派生为标题栏高，原高度保留在状态里。边界钳制双口径可切换：开启整块不出舞台，关闭只保证标题栏可达（横向至少留 56px）；8px 网格与贴边 6px 吸附可开关，贴边判定先于网格取整、只作用于拖动；钳制真正改过数值才计数。键盘方向键移动、Alt 微调、Shift+方向键缩放、M 最小化/还原；置顶与最小化经 aria-live 播报。值班台与数据为虚构演示，不联网、不保存并明示；减少动效取消最小化/还原过渡。
- 精调优先点：面板间边缘吸附未覆盖；钳制关闭时标题栏保留宽度与真实窗口管理器的差异；z 只增不回收的压缩策略；面板关闭/重开与动态增删未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 24 轮新增（Ark UI FloatingPanel 模式）；curationStage 为 draft，待人工评审。


### 230. 在线乱码解码文字（scramble-text-lab）

- 来源与授权：灵感来自 React Bits 的 ScrambledText 一类文字效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「乱码逐字落定为目标文案」的概念独立重实现，未复制其源码、提示词或素材；种子派生、落定顺序口径、字符集与文案均为本实验原创。
- 文件：`demos/curated/scramble-text-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state` 只存目标文案下标、随机种子 `seed`、帧号、落定顺序、字符集与总帧数，每字落定与否、当前乱码字符、已落定计数与阶段由 `deriveScrambleState` 同源派生。未落定字符 = `charset[hashSeed(seed, frame, index) mod 长度]`，确定性哈希使同一颗种子重播轨迹逐帧一致、可复现可断言；换种子只做 `seed + 1`。落定阈值 = `0.12 + 0.83 * rank/(可落定字数-1)`，空格不参与乱码不占 rank；顺序三档（左到右 / 种子洗牌随机序 / 中心扩散）只改 rank 派生，字符集三档（字母数字 / 符号 / 片假名风）只换乱码字池。悬停重播、点击换文案，开始/完整跑完/悬停重播/换文案/换种子/运行中打断分别计数；逐帧乱码 `aria-hidden`、完成经 aria-live 播报一次。文案与机构为虚构演示，不联网、不保存并明示；减少动效直接显示目标文案。
- 精调优先点：阈值头尾留白（0.12/0.95）按文案长度标定；乱码字与目标字宽不一致时的版式抖动；逐字落定音效/触觉的权限口径；长句分行落定未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 25 轮新增（React Bits ScrambledText 模式）；curationStage 为 draft，待人工评审。

### 231. 在线放大坞（dock-magnify-lab）

- 来源与授权：灵感来自 React Bits 的 Dock 一类放大坞模式（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「指针靠近时图标按距离放大、邻居连带隆起」的概念独立重实现，未复制其源码、提示词或素材；衰减口径、状态模型、图标与文案均为本实验原创。
- 文件：`demos/curated/dock-magnify-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：`state` 只存指针横坐标 `pointerX`、键盘焦点下标、衰减曲线、最大倍率与半径，图标中心为实测输入不进状态；每图标距离、衰减值、倍率、上浮补偿、标签显隐与最近图标由 `deriveDockState` 同源派生。放大中心单源：指针优先，键盘焦点图标作虚拟指针中心，都没有则无放大。衰减三曲线可切换：余弦 `0.5*(1+cos(pi*d/radius))` 与线性 `1-d/radius` 在半径处归零，高斯 `sigma=radius/2.5` 不截断、半径处约 0.044 留尾巴；最大倍率与半径可调。槽位固定、缩放只走 transform 且原点在底部中心，图标中心永不漂移、距离派生无反馈环；上浮与标签位置/不透明度由倍率派生。方向键移动焦点即移动放大中心（漫游 tabindex、首尾环绕），进入/离开/键盘移动/激活/切换曲线分别计数，激活经 aria-live 播报。应用与图标为虚构原创，不联网、不保存并明示；减少动效取消过渡、直接呈现目标倍率。
- 精调优先点：推挤布局（邻居让位）与固定槽位重叠的取舍；半径/倍率默认值按图标数与槽距标定；触摸拖动时放大中心跟随口径；标签与相邻放大图标的遮挡顺序。
- 授权边界：代码、图标与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 26 轮新增（React Bits Dock 模式）；curationStage 为 draft，待人工评审。

### 232. 在线像素拖尾（pixel-trail-lab）

- 来源与授权：灵感来自 React Bits 的 PixelTrail 一类像素拖尾效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「指针划过网格点亮沿途单元格、随后逐格熄灭」的概念独立重实现，未复制其源码、提示词或素材；寿命与补格口径、状态模型与文案均为本实验原创。
- 文件：`demos/curated/pixel-trail-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：每格只存点亮时刻 `litAt` 为唯一事实源，亮度、颜色、存活格数、最大亮度与最旧存活格年龄由 `deriveTrailState(state, now)` 按年龄与寿命曲线同源派生，过期格派生亮度为 0 后清理计数。衰减三曲线可切换：线性 `1-t`、归一化指数 `(exp(-3t)-exp(-3))/(1-exp(-3))`（寿命末端恰好归零、不截断尾巴）、阶梯三档（1 / 0.55 / 0.28）；格子 18/24/36px 与寿命 0.6/1.2/2.4s 可调，改格子尺寸换坐标系清空拖尾。快速划动用 Bresenham 线段补齐跳格、中间格单独计数；同格内移动不刷新点亮时刻，静止悬停照常熄灭，离开再进入才重新点亮。方向键移动虚拟指针逐格点亮、Shift 跳 4 格走同一补格路径；直接点亮/补格插值/同格未刷新/重新点亮/自然熄灭分别计数。场景为虚构信号塔试灯墙，不联网、不保存并明示；减少动效不留拖尾、只亮当前格。
- 精调优先点：寿命与格子尺寸默认值按舞台面积标定；触摸拖动时页面滚动与点亮的冲突口径；拖尾颜色随速度或方向派生未覆盖；长拖尾的存活格上限与性能钳制。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 27 轮新增（React Bits PixelTrail 模式）；curationStage 为 draft，待人工评审。

### 233. 在线磁力线阵（magnet-lines-lab）

- 来源与授权：灵感来自 React Bits 的 MagnetLines 一类磁力线阵效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「线段网格朝向随指针重派生」的概念独立重实现，未复制其源码、提示词或素材；朝向与衰减口径、状态模型与文案均为本实验原创。
- 文件：`demos/curated/magnet-lines-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：指针位置为唯一事实源，每根线段的朝向角、长度、粗细、颜色、受影响线数与最近线由 `deriveMagnetState` 同源派生。朝向双口径可切换：指向指针 `atan2(dy,dx)`、切线环绕再加 90°（逐线恰差 90°），线段带朝向端圆点使相差 180° 的两端可分辨。衰减为余弦曲线 `0.5*(1+cos(pi*d/radius))`，半径处归零、端点无折角；半径、最大伸长与线阵间距可调，上限长钳制为间距 1.25 倍。场源优先级为真实指针 > 键盘虚拟指针 > 静息，无场源整阵回落静息朝向 -45°、不保留最后朝向；显示角以最短弧过渡贴合目标角，读数永远报目标角。方向键移动虚拟指针、失焦撤销虚拟场；进入/离开/键盘移动/朝向切换/参数调整分别计数。场景为虚构地磁观测站针阵墙，不联网、不保存并明示；减少动效显示角直达目标角。
- 精调优先点：静息朝向与基准长度按场景标定；朝向过渡速率与指针速度的匹配；线段密度上限与 canvas 性能；触摸拖动时页面滚动与场源跟随的冲突口径。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 28 轮新增（React Bits MagnetLines 模式）；curationStage 为 draft，待人工评审。

### 234. 在线融合球（meta-balls-lab）

- 来源与授权：灵感来自 React Bits 的 MetaBalls 一类融合球效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「多球靠近时边缘融合拉丝」的概念独立重实现，未复制其源码、提示词或素材；标量场与等值线口径、状态模型与文案均为本实验原创。
- 文件：`demos/curated/meta-balls-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：每球只存圆心、半径与漂移速度，任意点场强 `fieldAt = Σ r²/max(d²,4)`（下限只软化球心奇点），采样网格、等值线段、填充多边形、连通域个数与轮廓总长由 `deriveMetaState` 同源派生。孤立轮廓半径为 `r/sqrt(threshold)`，阈值 0.7/1.0/1.4 可调；轮廓用 marching squares 在 12px 网格上逐格提取、边上线性插值，鞍点格以格心场强裁决连通或分离，填充与描边共用同一裁决。连通域为阈值上节点的 4-连通域数，个数变化连续 3 帧一致才记融合/分离事件并播报，改阈值或球数重置基线不把参数跳变记成事件。指针球跟随指针参与场叠加，键盘虚拟指针球方向键移动；采样网格可视化可开关对照提取口径。场景为虚构熔蜡灯阵列，不联网、不保存并明示；暂停或减少动效冻结漂移、只呈现静态场，指针球仍可移动。
- 精调优先点：网格步长与轮廓平滑/性能的取舍；场函数换有限支撑核（紧支集）时融合距离口径；球间软碰撞与速度交换未覆盖；轮廓描边宽度随场强梯度派生。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 29 轮新增（React Bits MetaBalls 模式）；curationStage 为 draft，待人工评审。

### 235. 在线球池（ballpit-lab）

- 来源与授权：灵感来自 React Bits 的 Ballpit 一类球池效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「重力球池 + 指针搅动」的概念独立重实现，未复制其源码、提示词或素材；积分与碰撞口径、睡眠模型、场景与文案均为本实验原创。
- 文件：`demos/curated/ballpit-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：每球只存位置、速度、半径与睡眠标记，动能、势能、机械能、睡眠球数与最大速度由 `deriveBallpitState` 同源派生。固定步长 dt=1/240s 半隐式欧拉积分，rAF 帧间隔只喂累加器决定补步数，同一模拟时长 30/60/120fps 切分终态逐位一致（数值断言覆盖）；单帧最多补 48 步，超出时间丢弃计数。球-球等质量法线冲量 `j=-(1+e)vn/2`、重叠位置分离各推一半，接近速度低于 40px/s 不反弹只消速度；墙面钳制反射同门槛，地面摩擦可关。接触持续低速 0.35s 入睡、睡眠球不可移动，快撞（>90px/s）、搅动或改重力才唤醒，睡眠球不感知支撑消失为已知代价并明示。指针划过在 120px 半径内按距离衰减施加径向搅动加速度，静止悬停不施力；键盘虚拟搅动点方向键移动。球数、重力、恢复系数与摩擦可调，种子布局可复现；场景为虚构波波池，不联网、不保存并明示；暂停或减少动效冻结积分只呈现静态布局，单步推进可逐帧观察。
- 精调优先点：质量按面积加权时冲量分配与堆叠稳定性；睡眠支撑消失检测与唤醒传播；切向摩擦与自转未建模；球数上限与 O(n²) 碰撞的性能拐点（空间哈希未覆盖）。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 30 轮新增（React Bits Ballpit 模式）；curationStage 为 draft，待人工评审。

### 236. 在线挂绳（lanyard-lab）

- 来源与授权：灵感来自 React Bits 的 Lanyard 一类挂绳卡片效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「挂绳吊卡、可拖拽甩动」的概念独立重实现，未复制其源码、提示词或素材；Verlet 积分与约束口径、状态模型、卡片与文案均为本实验原创。
- 文件：`demos/curated/lanyard-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：绳子是一串质点（段数 8/12/18 可调、总静长固定 186px）加距离约束，每点只存位置与上一位置、速度隐含派生；最大约束残差、绳总长、卡片倾角、末端速度与阶段由 `deriveLanyardState` 同源派生。固定步长 dt=1/120s Verlet 积分，rAF 帧间隔只喂累加器，同一模拟时长 30/60/120fps 切分终态逐位一致（数值断言覆盖）；单帧最多补 24 步、超出丢弃计数。每步迭代投影距离约束，钉住端权重为 0，迭代次数 1/4/12/30 可调——数值验证最大残差约 19.0%/4.5%/—/0.5% 段长，残差读数常驻对照求解质量。阻尼保留系数 0.992/0.998/1 作用在隐含速度上。抓取时末端质点钉在拖拽点上，释放时拖拽速度写入上一位置形成甩动（>300px/s 计甩出）；键盘聚焦激活虚拟拖拽点、方向键移动、Enter/Esc/失焦释放。卡片倾角只跟随绳末段方向、不建模转动惯量，为已知简化并明示。场景为虚构雾港设计周参展证，不联网、不保存并明示；暂停或减少动效冻结积分只呈现静态悬挂，冻结时拖拽只摆姿势、释放不甩动。
- 精调优先点：卡片转动惯量与绳-卡双向耦合未建模；绳子自碰撞与卡片-舞台碰撞未覆盖；约束刚度系数与迭代次数的等效对照；段长非均匀时残差分布变化；抓取偏移的力矩口径。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 31 轮新增（React Bits Lanyard 模式）；curationStage 为 draft，待人工评审。

### 237. 在线衰减卡片（decay-card-lab）

- 来源与授权：灵感来自 React Bits 的 Decay Card 一类衰减卡片效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「指针快速划过时卡片边缘扭曲、停下后衰减恢复」的概念独立重实现，未复制其源码、提示词或素材；采样与平滑口径、映射与半衰期模型、卡片与文案均为本实验原创。
- 文件：`demos/curated/decay-card-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：指针速度大小为唯一驱动量、位置不参与派生，目标位移、阶段、恢复进度与滤镜 scale 由 `deriveDecayState` 同源派生。采样带模拟时间戳入队、固定步长 dt=1/120s 处理，同一采样表 30/60/120fps 切分终态逐位一致（数值断言覆盖）；间隔 <4ms 合并、>250ms 视为新一笔不跨笔算速度，原始速度上限 3500px/s，采样保持 80ms 后输入归零。平滑速度按 tau=90ms 一阶低通靠拢；目标位移由 150px/s 死区与 1600px/s 满速钳制线性映射，最大位移 28/56/88px 可调。当前位移上升半衰期固定 40ms、恢复半衰期 0.12/0.3/0.7s 可调地指数靠拢目标；SVG feTurbulence + feDisplacementMap 的 scale 等于当前位移，位移 <0.05px 摘掉滤镜呈现静态卡片。强划动以 70%/30% 迟滞计数，峰值位移与峰值速度常驻读数；键盘虚拟指针方向键移动、按 40ms 采样间隔折算速度，「模拟快划」注入 1800px/s 标准采样对照。场景为虚构雾港唱片行会员卡，不联网、不保存并明示；减少动效位移恒为零、只呈现静态卡片，速度读数照常。
- 精调优先点：映射曲线换幂函数时死区/满速标定；噪点种子随时间漂移的「沸腾」感与速度因果的混杂；按划动方向偏置位移场；高回报率鼠标下 tau 与采样保持的真机手感；关键信息层不扭曲的分离口径。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 32 轮新增（React Bits Decay Card 模式）；curationStage 为 draft，待人工评审。

### 238. 在线图片拖尾（image-trail-lab）

- 来源与授权：灵感来自 React Bits 的 ImageTrail 一类图片拖尾效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「指针移动沿途弹出小卡随后淡出」的概念独立重实现，未复制其源码、提示词或素材；距离触发与池化生命周期口径、图块与文案均为本实验原创。
- 文件：`demos/curated/image-trail-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：弹出由累计路程触发、不由时间触发，存活呈现、池占用、距下次弹出与阶段由 `deriveTrailState` 同源派生。采样带模拟时间戳入队、固定步长 dt=1/120s 处理，同一采样表 30/60/120fps 切分终态逐位一致（数值断言覆盖）；沿相邻采样线段累计路程，每满阈值 60/90/140px 在该路程点插值弹出一张、余数结转，600px 路径慢划（150px/s）与快划（2400px/s）弹出张数与位置完全一致。进入舞台首个采样锚定弹一张，间隔 >250ms 或离开舞台断笔重新锚定、不跨笔累计。每张卡只存出生时刻、位置与种子，旋转与图块变体由种子哈希派生，透明度/缩放/上漂由年龄与生命周期（0.9/1.4/2.2s）曲线派生；池容量 8/12/18，满时淘汰最旧与自然消亡分别计数，调小容量下次弹出时才淘汰到合规。键盘虚拟指针方向键移动同样按路程触发，「模拟划过」注入 600px 标准路径对照。图块为虚构雾港邮票原创色块、不用外部图片，不联网、不保存并明示；减少动效不弹出拖尾、只呈现静态舞台与样本图块，路程照常累计、抑制弹出单独计数。
- 精调优先点：卡片长边沿路径切线对齐与种子随机旋转的取舍；生命周期曲线换缓动函数时的过冲/淡出标定；按透明度最低而非最旧淘汰的观感差异；稀疏采样急转弯切角的路径平滑口径；按速度缩放图块与「只认路程」口径的冲突评审。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 33 轮新增（React Bits ImageTrail 模式）；curationStage 为 draft，待人工评审。

### 239. 在线丝带轨迹（ribbons-lab）

- 来源与授权：灵感来自 React Bits 的 Ribbons 一类丝带轨迹效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「指针划过拖出连续丝带、停下后收细消失」的概念独立重实现，未复制其源码、提示词或素材；路径点寿命与宽度派生口径、场景与文案均为本实验原创。
- 文件：`demos/curated/ribbons-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：路径点只存位置、出生时刻与所属笔号，速度（同笔相邻点距离/时刻差）、半宽、轮廓、总长与阶段由 `deriveRibbonState` 同源派生。半宽 = 最大半宽（10/16/24px）× 速度因子 × 年龄因子 `(1-年龄/寿命)^0.8`；速度因子双口径可切换——快划细 `1-0.65×clamp(速度/1600)` 与快划宽 `0.35+0.65×clamp(速度/1600)` 互为镜像、任意速度下之和恒为 1.35。轮廓由每点沿相邻点法线 ± 半宽偏移按笔分组派生，多笔同队列不跨笔连线（数值断言覆盖）。采样带模拟时间戳入队、固定步长 dt=1/120s 处理，同一采样表 30/60/120fps 切分终态逐位一致；采样距上一插入点 <6px 合并、单段 >28px 插值补点（补点出生时刻按段内比例插值），合并与补点分别计数。间隔 >250ms 或离开舞台断笔重新起笔；尾部点寿命（0.8/1.4/2.4s）到期逐个回收，点数上限 600 丢弃最旧。键盘虚拟指针方向键移动同样拖出丝带，「模拟划过」注入正弦波形路径对照。场景为虚构雾港夜航光带，不联网、不保存并明示；减少动效不生成丝带、只呈现静态样本光带，被抑制的插点单独计数。
- 精调优先点：急转弯法线偏移轮廓自交折叠的斜接钳制；年龄指数与速度满量程的手感标定；按划动方向偏置两侧半宽的翻卷感；中心线 Catmull-Rom 平滑再偏移的成本；多笔旧笔整体淡出与逐点回收的观感差异。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 34 轮新增（React Bits Ribbons 模式）；curationStage 为 draft，待人工评审。

### 240. 在线线浪场（threads-lab）

- 来源与授权：灵感来自 React Bits 的 Threads 一类线浪背景效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「一族水平正弦线随时间起伏、指针靠近时局部调制」的概念独立重实现，未复制其源码、提示词或素材；正弦线族与指针调制派生口径、场景与文案均为本实验原创。
- 文件：`demos/curated/threads-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：每条线不存采样点，行号派生基准纵坐标与基准相位（行号 × 0.42rad），全部采样点、影响强度、最大偏移、受影响采样/线数与阶段由 `deriveThreadsState` 同源派生。基准波形 `phase = 2πx/波长 − 1.6×时间 + 基准相位`，线数 12/18/24、波长 180/260/360px、基础振幅 4/8/14px 可调。指针距离按采样点基准位置计算、不按调制后位置，避免反馈环；影响权重为余弦衰减 `0.5×(1+cos(πd/半径))`，半径 90/150/220px 可调、半径外严格为零。调制口径三档可切换对照：振幅+相位（局部振幅 ×(1+1.8w)、相位 +1.35w）、只振幅、只相位。时间只来自模拟时钟（固定步长 dt=1/120s 累加器，同一总时长 30/60/120fps 切分终态一致，单帧最多补 24 步超出丢弃计数）；暂停不推进、单步固定推进 4 步、重置只归零时钟。指针优先级为真实指针 > 键盘虚拟指针 > 无，方向键移动虚拟指针同样调制、失焦撤销。场景为虚构雾港潮汐图，不联网、不保存并明示；减少动效冻结自动相位只呈现静态相位，指针调制与手动单步仍可对照。
- 精调优先点：相邻行相位差与时间速率的手感标定；指针影响的时间平滑/迟滞未覆盖（当前为位置纯函数）；振幅增益与相位增益的观感权重比例；按局部偏移逐段着色未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 35 轮新增（React Bits Threads 模式）；curationStage 为 draft，待人工评审。

### 241. 在线粘性导航（gooey-nav-lab）

- 来源与授权：灵感来自 React Bits 的 GooeyNav 一类粘性导航效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「选中指示器移动时拉出粘性桥接、落定后收回」的概念独立重实现，未复制其源码、提示词或素材；指示器形变与桥接派生口径、导航文案均为本实验原创。
- 文件：`demos/curated/gooey-nav-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：选中下标与头尾矩形（中心/宽度及速度）为状态源，目标矩形、桥接强度、颈部半高与阶段由 `deriveGooeyState` 同源派生。导航项宽不等（86/118/74/132/96px），头部以弹簧靠拢目标中心与宽度、位置与宽度同步形变，尾部以 0.28 刚度比追随头部；桥接强度 `0.8×clamp(头尾距/300)+0.2×clamp(头速/2200)` 再乘增益（×0.7/×1.0/×1.3），轮廓用双圆融合几何（头部胶囊 + 尾部圆斑 + 二次曲线收腰桥接）绘制。旅程中改向只换目标、头尾连续桥接不断裂（数值断言覆盖改向瞬间强度不变），同项重复点不重启；落定判据满足时吸附三者重合、桥接严格归零、只计一次。固定步长 dt=1/120s 累加器，同一总时长 30/60/120fps 切分终态逐位一致，单帧最多补 24 步超出丢弃计数。键盘方向键移动选中同样驱动桥接，「模拟连点改向」对照改向竞态；场景为虚构雾港夜航导航，不联网、不保存并明示；减少动效选中即吸附到目标、无桥接。
- 精调优先点：尾部改追随目标而非头部时桥接形态对照；解析双圆融合与标量场等值线轮廓的颈部曲率差异；头部过冲时桥接反向拉伸的强度口径；宽度与位置弹簧同刚度的耦合标定；项数变化时满格阈值归一化未覆盖。
- 授权边界：代码与文案原创，无外部图片，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 36 轮新增（React Bits GooeyNav 模式）；curationStage 为 draft，待人工评审。

### 242. 在线点击火花（click-spark-lab）

- 来源与授权：灵感来自 React Bits 的 ClickSpark 一类点击火花效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「点击处放射出一圈短线火花、向外飞散后淡出」的概念独立重实现，未复制其源码、提示词或素材；放射线段寿命与池化派生口径、场景与文案均为本实验原创。
- 文件：`demos/curated/click-spark-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：每簇火花只存出生时刻、原点与种子，线段角度（等分加种子抖动 ±27.5% 等分角）、长度系数（0.72..1.17）、起止半径、长度、粗细、颜色与透明度全部由年龄与确定性哈希派生，同一颗种子逐根可复现（数值断言覆盖）。中心半径随年龄比以 easeOutCubic 从 0.18R 推进到 R，长度先伸长（t<0.25）后收缩，t=1 时长度与透明度同刻归零、与自然消亡同刻；线数 8/12/16、半径 36/56/80px、寿命 0.45/0.75/1.1s 可调，参数是派生参数、存活簇即时重派生。池容量固定 12 簇，满时淘汰最旧与自然消亡分别计数，历史存活峰值常驻读数。固定步长 dt=1/120s 累加器，同一总时长 30/60/120fps 切分终态逐位一致，单帧最多补 24 步超出丢弃计数。键盘虚拟指针方向键移动、空格试闪，「模拟连点」七个位置依次试闪对照多簇并存。场景为虚构雾港信号塔，不联网、不保存并明示；减少动效抑制触发并单独计数，只呈现静态样本。
- 精调优先点：角度抖动与长度系数的手感标定及相邻线段交叉取舍；长度分段线性折角换平滑钟形曲线的对齐口径；池满硬淘汰与加速剩余寿命的观感差异；外端点轨迹单独缓动的标定；原点贴边时线段裁剪与反射口径未覆盖。
- 授权边界：代码与文案原创，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 37 轮新增（React Bits ClickSpark 模式）；curationStage 为 draft，待人工评审。

### 243. 在线辉光便当格（magic-bento-lab）

- 来源与授权：灵感来自 React Bits 的 MagicBento 一类辉光便当格效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「指针靠近时逐卡边框朝向指针一侧亮起辉光」的概念独立重实现，未复制其源码、提示词或素材；逐卡辉光角度与矩形距离衰减派生口径、卡片内容文案均为本实验原创。
- 文件：`demos/curated/magic-bento-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：指针位置为唯一事实源（真实指针 > 键盘虚拟指针 > 无），八张大小不等的卡片逐卡派生辉光角度、矩形距离、强度与内部微光中心，受影响卡数与最强辉光卡由 `deriveBentoState` 同源派生，无逐卡辉光状态、无时钟。角度为卡中心指向指针的 `atan2` 并换算到 conic-gradient 约定，边框峰值半宽角 ±35°/±55°/±80° 可调且不改强度；强度为点到矩形距离（卡内为零，不是点到中心）的余弦衰减，半径 120/180/260px 可调、半径外严格为零，大卡边缘不会先于小卡熄灭（数值断言覆盖）；内部微光聚在指针的矩形最近点。指针离开且无虚拟指针接管时整墙同刻熄灭并计数，无残留状态；键盘方向键移动虚拟指针同样驱动，「模拟巡游」依次跳预设点对照。场景为虚构雾港调度台，不联网、不保存并明示；减少动效辉光恒为零、只呈现静态格墙，位置与距离读数照常。
- 精调优先点：余弦与高斯衰减（半径外留尾巴）的观感取舍；角度按中心、强度按矩形距离的口径不一致与按最近点方向派生角度的对照；conic 三角峰值换余弦峰值的半宽角标定；指针位置纯函数无平滑的跳变与低通迟滞取舍。
- 授权边界：代码与文案原创，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 38 轮新增（React Bits MagicBento 模式）；curationStage 为 draft，待人工评审。

### 244. 在线卡片轮换堆（card-swap-lab）

- 来源与授权：灵感来自 React Bits 的 CardSwap 一类卡片轮换堆效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「叠放卡片依次滑出沉到队尾」的概念独立重实现，未复制其源码、提示词或素材；队列置换、相位与层级翻转派生口径、卡片内容文案均为本实验原创。
- 文件：`demos/curated/card-swap-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：卡片队列次序为唯一事实源，每张卡的偏移、旋转、缩放、透明度与层级由队列下标和换位相位经 `deriveCardSwapState` 同源派生，无逐卡位置状态。换位中次序不变、只推进相位，相位到达 1 才旋转队列；特殊卡（正向队首/反向队尾）走横向弧线滑出或滑入，其余卡在相邻槽位间补位；层级在相位 0.5 翻转，正向队首前半程在最上层、过半沉到最下层，反向队尾相反（数值断言覆盖）。自动间隔 2.4/3.6/5 秒、换位时长 0.45/0.75/1.05 秒可调；悬停只暂停自动倒计时、当前换位照常落定并计数；点击与键盘方向键/空格立即换位，换位中连点不打断、方向排队上限 3 次、超出拒绝分别计数，「模拟连点三次」对照排队口径。固定步长 dt=1/120s 累加器，同一总时长 30/60/120fps 切分终态逐位一致，单帧最多补 24 步超出丢弃计数。场景为虚构雾港明信片，不联网、不保存并明示；减少动效不自动轮换、手动换位直接落定，运行中切入时当前与排队换位依次直接落定。
- 精调优先点：层级翻转点 0.5 与弧线峰值同刻的遮挡观感；弧线横向幅度按舞台宽度缩放未覆盖；排队上限与同方向合并排队的手感取舍；悬停冻结当前换位的口径未覆盖；卡数变化时槽位按下标比例生成未覆盖。
- 授权边界：代码与文案原创，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 39 轮新增（React Bits CardSwap 模式）；curationStage 为 draft，待人工评审。

### 245. 在线流动菜单（flowing-menu-lab）

- 来源与授权：灵感来自 React Bits 的 FlowingMenu 一类流动菜单效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「悬停行按进入方向填充、行内切换跑马灯」的概念独立重实现，未复制其源码、提示词或素材；填充相位、方向判定与跑马灯派生口径、菜单文案均为本实验原创。
- 文件：`demos/curated/flowing-menu-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：每行只存有符号填充相位 `pos`（-1 藏在行上方、0 铺满、+1 滑出行下方）、目标与进入边，覆盖度 `1-|pos|`、填充位移、跑马灯偏移、文字颜色混合与当前行由 `deriveFlowingState` 同源派生。进入/离开只改目标、从不改相位：填充未满从另一侧离开记「未满穿越」、中途退回或滑出中途重新进入记「中途反向」，两者都不跳变（数值断言覆盖）；填充完全不可见时从对侧进入才摆位到进入边。指针行号变化时逐行结算，快速扫过多行中间行依次进入再离开、各行相位独立推进；首次进入与侧面离开按行内最近边缘判定方向。跑马灯偏移由模拟时钟与覆盖度派生、多行同相，填充时长 0.3/0.45/0.6 秒与跑马灯速度 60/90/130 px/s 可调。固定步长 dt=1/120s 累加器，同一事件序列与总时长 30/60/120fps 切分终态逐位一致，单帧最多补 24 步超出丢弃计数。键盘上下方向键移动焦点行同样驱动填充（方向按焦点移动方向派生），「模拟快速扫过」按模拟时钟排队逐行进入/离开对照。场景为虚构雾港夜航菜单，不联网、不保存并明示；减少动效填充直达、跑马灯静止。
- 精调优先点：相位恒定速率与缓动曲线的方向感对照；跑马灯偏移乘覆盖度与只认时钟淡入淡出的口径取舍；横向进入的方向判定口径；按行配色与填充内反色文字层级；触摸点按铺满/收起口径未覆盖。
- 授权边界：代码与文案原创，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 40 轮新增（React Bits FlowingMenu 模式）；curationStage 为 draft，待人工评审。


### 246. 在线超光速光轨（hyperspeed-lab）

- 来源与授权：灵感来自 React Bits 的 Hyperspeed 一类超光速隧道效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「光轨沿透视隧道向观察者飞来」的概念独立重实现，未复制其源码、提示词或素材；深度回卷、透视投影与隧道弯曲派生口径、场景文案均为本实验原创。
- 文件：`demos/curated/hyperspeed-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：84 段光轨每段只存车道角、深度种子与长度，当前深度由累计航程按种子回卷派生（近平面 28、远平面 360），屏幕位置、线宽、透明度、可见数与回卷总数由 `deriveHyperspeedState` 同源派生；投影为 `中心(z) + 车道方向 × 隧道半径 × 焦距/z`，远端点超过远平面钳制，近端淡出后回卷到远端淡入。回卷总数由种子与航程解析计算，不靠逐帧事件累加（数值断言覆盖阈值与三周期总数）。指针横移给出弯曲目标、当前弯曲指数靠拢，中心偏移随深度权重 `((z-近平面)/深度程)^1.35` 增长，远端消失点移动最多形成隧道弯曲；速度 55/95/150 与弯曲增益 70/120/170px 可调。固定步长 dt=1/120s 累加器，同一总时长 30/60/120fps 切分终态逐位一致，单帧最多补 24 步超出丢弃计数。键盘左右方向键移动虚拟中心、Home 回正、空格暂停，「模拟左右弯曲」按模拟步数排队对照。场景为虚构雾港跃迁航道，不联网、不保存并明示；减少动效冻结航程只呈现静态光轨，弯曲可直接设定对照、手动单步仍可推进。
- 精调优先点：深度均匀分布与按屏幕密度补偿分布的观感差异；弯曲权重指数与纵向弯曲未覆盖；近远淡入淡出不对称口径与高速手感标定；按车道角连续色相或按深度渐变未覆盖；画布辉光成本未测。
- 授权边界：代码与文案原创，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 41 轮新增（React Bits Hyperspeed 模式）；curationStage 为 draft，待人工评审。


### 247. 在线流体泼溅（splash-cursor-lab）

- 来源与授权：灵感来自 React Bits 的 SplashCursor 一类流体泼溅光标效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「指针划过注入动量与染料、染料随速度场平流衰减」的概念独立重实现，未复制其源码、提示词或素材；网格场注入、平流、投影与衰减派生口径、场景文案均为本实验原创。
- 文件：`demos/curated/splash-cursor-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：60×36 粗网格每格只存速度与染料量，颜色、染料总量、总动量、峰值速度、活跃格数与质心由 `deriveSplashState` 同源派生。指针采样带模拟时间戳入队、固定步长处理，相邻同笔采样构成注入线段，速度低于 60px/s 视为静止悬停不注入并计数，沿线段余弦泼溅动量与染料、划得越快注入越强、单格染料钳制 1.6。每步推进为半拉格朗日平流（回溯钳制、双线性采样）→ 邻居扩散 → 压力投影（Jacobi 16 迭代使速度场近似无散）→ 指数衰减 → 边界环吸收；注入、衰减移除与边界吸收三笔账分别累计并与当前总量近似对照守恒（数值断言覆盖散度降低、均匀场衰减严格指数、账目偏差约 8%）。注入半径 24/42/60px、衰减率 0.25/0.5/0.9 每秒、平流倍率 ×0.6/×1/×1.6 可调。固定步长 dt=1/120s 累加器，同一采样序列与总时长 30/60/120fps 切分终态逐位一致，单帧最多补 24 步超出丢弃计数。键盘方向键移动虚拟指针同样注入、空格暂停，「模拟划过」正弦路径对照。场景为虚构雾港染料池，不联网、不保存并明示；减少动效冻结场推进只呈现静态染料场，注入采样被抑制并计数，手动单步仍可推进。
- 精调优先点：投影迭代次数与网格分辨率的成本/守恒权衡未系统标定；注入混合系数与染料增量的手感未评审；双染料通道分色未覆盖；涡量约束补回旋涡未覆盖；边界吸收与无滑移反射观感未对照。
- 授权边界：代码与文案原创，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 42 轮新增（React Bits SplashCursor 模式）；curationStage 为 draft，待人工评审。

### 248. 在线无限菜单（infinite-menu-lab）

- 来源与授权：灵感来自 React Bits 的 InfiniteMenu 一类无限拖拽菜单效果（[reactbits.dev](https://reactbits.dev/)，DavidHDev/react-bits，上游为 MIT + Commons Clause，禁止再分发组件本身），登记在已有参考项目 `ref-davidhdev-react-bits` 下。只根据「拖拽惯性滑行、图块边缘环绕」的概念独立重实现，未复制其源码、提示词或素材；取模环绕、速度平滑与摩擦衰减派生口径、图块文案均为本实验原创。
- 文件：`demos/curated/infinite-menu-lab/index.html`，设计说明同目录 `DESIGN.md`。
- 能力：全局偏移与速度为唯一事实源，30 块图块只存基准格坐标（6×5，格距 168×128px），屏幕位置由 `wrapCoord(格坐标×格距 + 偏移 + 格距, 周期) - 格距` 派生，周期 1008×640px 大于舞台加一格，任意偏移下间距恒为格距、边缘不露空；取模对负数取正余数，反向拖拽同口径（数值断言覆盖负偏移与覆盖检查）。中心图块为距舞台中心最近者，与速度、阶段、取模偏移读数由 `deriveInfiniteState` 同源派生。指针事件带模拟时间戳入队、固定步长处理，拖拽偏移跟随指针增量，拖拽速度指数平滑估计（tau 0.04/0.09/0.16s 可调）恒速时收敛到真实速度；松手速度超过 40px/s 进入惯性滑行，摩擦指数衰减（0.8/1.5/2.6 每秒可调），滑行距离约等于 `(初速-静止阈值)/摩擦率` 解析口径，速度低于 10px/s 判定静止只计一次。环绕计数按偏移跨周期整数倍累计、横纵分开；滑行中抓取即停不跳变。固定步长 dt=1/120s 累加器，同一事件序列与总时长 30/60/120fps 切分终态逐位一致，单帧最多补 24 步超出丢弃计数。键盘方向键施加冲量（360/560/840px/s 可调）同样滑行，「模拟甩动」标准拖拽路径对照。场景为虚构雾港图块墙，不联网、不保存并明示；减少动效无惯性、松手抑制计数、键盘步进 84px 直达落定。
- 精调优先点：图块大小不等或错行砖墙式布局的周期覆盖口径未覆盖；松手前停顿的速度估计衰减未做显式清零对照；落定后向最近格吸附未覆盖；线性加指数混合摩擦手感未对照；真实图片图块加载与环绕复用未覆盖。
- 授权边界：代码与文案原创，状态只在页面内存，不保存；单文件可整份复制，保留页脚署名。
- 日期与批次：2026-12-11 链式收录第 43 轮新增（React Bits InfiniteMenu 模式）；curationStage 为 draft，待人工评审。

### 249. 多语言金额变化（amount-transition-lab）

- [设计指南](../demos/curated/amount-transition-lab/DESIGN.md) · [独立演示](../demos/curated/amount-transition-lab/index.html) · [NumberFlow 数字段落](https://github.com/barvian/number-flow/blob/41c1be83b2180b28a4e56c42a8fea37f4cdaad63/packages/number-flow/src/formatter.ts)
- 把报价从 999.99 提到 1,000.00，再切换退款、连续改价和零位小数的日元。地区决定用什么格式读，币种决定显示几位小数，切换币种会切到另一份虚构报价。
- 调整逐位变化的时间，观察数字变长时分组符与货币符号的位置。开启减少动态时检查读数是否仍完整，播放中复制应拿到最终值。
- 适合精确显示已知报价。只需要入场效果时看 animated-counter，需要按连续曲线改目标时看 count-up-lab，保留六位前导零时看 flip-counter-lab。
- 2026-12-30 新增，阶段为 draft。原创单文件，参考 NumberFlow（MIT）的格式化方法，无实时汇率或支付逻辑。

### 250. 素材清单成组排序（batch-reorder-lab）

- [设计指南](../demos/curated/batch-reorder-lab/DESIGN.md) · [独立演示](../demos/curated/batch-reorder-lab/index.html) · [dnd kit 取消复原](https://github.com/clauderic/dnd-kit/blob/5fb553acf8c1b76812db82f595290903ebd56508/apps/docs/docs/react/guides/multiple-sortable-lists.mdx#L133) · [React Aria 键盘拖放](https://react-aria.adobe.com/dnd)
- 初始选中 B 与 D。用把手或移动菜单放到 E 后，最终顺序应为 A C E B D F。选中项的先后取自原始清单，候选落点取自剩余项目。
- 依次尝试键盘预览、Esc 取消、提交和撤销，再筛掉一条已选素材。关注选区提示、焦点和唯一插入线是否仍能解释操作范围。
- 单行移动、看板跨列、树形目录分别见 sortable-drag-list、kanban-drag-lab、hierarchy-resource-tree。
- 2026-12-30 新增，阶段为 draft。六张图和交互为原创，参考 dnd kit（MIT）和 React Aria（Apache-2.0）。顺序仅在当前页面内有效。

### 251. AI 工具调用与确认（agent-approval-lab）

- [设计指南](../demos/curated/agent-approval-lab/DESIGN.md) · [独立演示](../demos/curated/agent-approval-lab/index.html) · [affectUI 工具状态](https://github.com/flohoeller/affectui/blob/a4e167e722a339204e4df293816d6df5c47effdc/components/tool-call-card.tsx) · [BoardUI 日志](https://github.com/BoardUI/boardui/blob/8190cb4318307e7c3ed193e2a6bc6c18fcc73517/components/application/agent-log/agent-log.tsx)
- 先看三张封面的原名、建议名称和影响范围，再确认或拒绝。模拟第二项首次失败，确认重试只处理该项。另开一轮中途停止，已完成的操作留在记录中。
- 展开参数和结果，观察旧日志时暂停跟随。终态允许下载虚构任务摘要。复核表单可看 review-before-submit，常规批量失败恢复可看 job-recovery-panel。
- 2026-12-30 新增，阶段为 draft。封面与流程为原创，参考 affectUI 与 BoardUI（MIT）。只模拟事件，未连接模型、工具或真实文件。预览只额外允许下载。

## 精调顺序

1. 选一个资产，在 UI-Vault 详情直接打开预览。
2. 通过界面内的调节器探索样式变化，记录希望固定的参数。
3. 单独编辑该 Demo 的 HTML；不要直接覆盖其他实验或外部仓库。
4. 在原 Demo 内检查交互、响应式、可访问性、减少动画。
5. 更新 `catalog/assets/<id>.json` 中的 `tuningPoints` 和 `curationStage`。
6. 执行 `npm run catalog:sync`、`npm run check`，查看 GitHub Actions 和 GitHub Pages 实际渲染。
7. 经人工确认后才将状态改成 `stable`。

## 不采用的方式

- 不做批量仓库扫描、全自动抽取、自动合并 Demo。
- 不把所有来源项目合并为同一套 CSS。
- 不把实验成功误认为原生 App 的功能已实现。
- 不公开私有仓库代码、受限字体、云存储凭据或真实业务数据。

下一批候选可考虑 P-001 的编辑器玻璃效果、s2u 的完整命令导航或 NOEMA 的图片展开，但每次先人工定义目标，再单独制作并评审。

## 图标与单独精调

三个精选 Demo（任务工作台 / 桌面 Shell / 消息动效）已各自内嵌 Lucide SVG。图标既是可逐项精调的独立结构，也是本地可复制的 HTML 一部分，不通过主站 SVG sprite 跨 iframe 请求。以后如果改变某个实验的图标、描边或大小，只修改它的 `index.html`；无需同步或重写其他 Demo。图标替换必须保留原有按钮文字、键盘操作与可访问性属性。参见 [统一图标维护规范](ICONOGRAPHY.md)。
