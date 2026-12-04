# Studio Workspace · 多面板项目工作台

一个完整桌面应用场景的独立静态演示。它把导航、项目选择、主内容、上下文检查器和底部输出组织为一个可操作工作区，重点展示布局之间的状态关系，而不是复刻某个产品的完整功能。

## 视觉与结构依据

- [Tauri Desktop Kit · DesktopShell.vue](https://github.com/weepwood/Tauri-Desktop-Kit/blob/main/packages/shell/src/DesktopShell.vue)：活动轨道、项目侧栏、主工作区、底部面板、检查器及可调分隔条。
- [Tauri Desktop Kit · TitleBar.vue](https://github.com/weepwood/Tauri-Desktop-Kit/blob/main/packages/shell/src/TitleBar.vue)：标题栏中的面板控制与命令入口。
- [Apple HIG · Split Views](https://developer.apple.com/design/human-interface-guidelines/split-views)：多层级内容并排、选择状态持续可见、分隔条和面板显隐。
- [Apple HIG · Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)：侧栏只承载顶层导航和有限层级，空间不足时收起。
- [Apple HIG · Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)：把导航、常用操作和检查器入口分组，避免工具栏堆满控件。
- [Microsoft Fluent 2 · Layout](https://fluent2.microsoft.design/layout)：4px 基础间距、信息邻近关系和窄屏重排。

上游源码只用于理解结构边界。本 Demo 为独立 HTML/CSS/JavaScript 实现，没有复制 Tauri Desktop Kit 的 Vue 源码、运行时或品牌素材。

## 可复用方法

1. **先建立主工作区，再放辅助面板。** 活动轨道只保留高频一级导航；项目侧栏承载项目选择；中心区域始终是当前主要工作；检查器显示当前选中对象的上下文属性。顶部只保留一个底部面板入口，避免与内容工具栏重复。
2. **检查器必须跟随当前对象。** 选择项目、任务或文件时，检查器同步切换为对应属性；任务状态从检查器修改后，列表状态也同步更新。
3. **底部面板是可选工作区，不是第二主内容区。** 输出、问题和终端演示共享同一面板；可以关闭、恢复、拖动高度和使用键盘调节。终端只展示静态提示，不执行系统命令。
4. **面板尺寸必须有边界。** 拖动与键盘调整都受最小/最大值约束；窄窗口不允许把主内容压成不可读的细条。
5. **命令面板作为导航补充。** Ctrl/⌘+K 打开，支持过滤、方向键、Enter 和 Esc；输入法组合期间不执行命令，关闭后恢复触发焦点。
6. **响应式要重构，而不是压缩。** 960px 以下检查器改为临时覆盖面板；760px 以下项目侧栏也变成临时面板，主内容仍保持可读。
7. **状态要明确但不过度装饰。** 任务状态同时用文字和语义底色表示；示例数字和项目数据只用于演示，不代表真实生产指标。

## 交互范围

- 切换三个示例项目；项目任务与文件列表随项目变化。
- 概览、任务、文件、动态四种视图。
- 任务搜索、状态筛选、选择任务、勾选完成、修改状态与优先级。
- 新建任务对话框；新增内容仅保存在当前页面内存中。
- 文件选择后检查器显示类型、大小、路径与更新时间。
- 活动导航、项目侧栏、检查器及底部面板显隐。
- 左右面板和底部面板支持拖动与键盘调整。
- 主题、标准/紧凑密度及命令面板。
- 760px 与 960px 两个响应式断点，窄屏侧面板可通过遮罩、Escape 关闭并恢复触发焦点。

## 边界与限制

- 不连接 Tauri IPC、系统文件、终端、Shell、远程 API 或真实项目服务。
- 不提供真实文件读取/写入、任务同步、账户、通知或持久化。
- 任务和文件是演示数据；刷新页面即恢复初始状态。
- 终端面板仅显示静态说明，任何文字都不会执行。
- 主题和密度不写入 localStorage；仅在当前页面生效。
- 不是 macOS / Windows 原生窗口装饰，也不是上游 Tauri Desktop Kit 的完整移植。

## 验收重点

- 桌面：三栏选择状态、面板显隐、鼠标拖动与键盘边界、底部面板拖动。
- 业务状态：切换项目、筛选任务、选择任务/文件、检查器修改任务状态、创建带特殊字符的任务标题。
- 命令面板：过滤、无结果、方向键、Enter、Esc 焦点恢复及 IME 组合保护。
- 响应式：1440 / 1024 / 820 / 390 / 320px；760px 以下侧栏抽屉，960px 以下检查器抽屉。
- 无障碍：axe、可访问名称、原生表单标签、键盘焦点和减少动效。
