# 交互组件精选：八种独立的状态反馈

## 视觉依据
原始示例使用浅色 #f4f5f3 画布、白色表面、#20282b 正文，暗色通过 data-theme 切换。组件卡片是演示容器而非必须复制的产品结构；从独立交互区提取需要的控件。
- 分段导航使用一个连续移动的选中滑块，尺寸跟随实际按钮；选中状态与视觉指示一致。
- 模型选择器：名称、说明、当前选择分层，支持键盘打开、选项导航和关闭后的焦点恢复。
- 数值、未读角标、进度与 Toast 是状态反馈，不应替代实际数据。任务清单显示已完成数量与进度。
- AI 输入演示包含发送/停止状态；危险删除使用确认流程，不直接执行真实操作。

## 适配与验收
选取需要的单个组件，而不是将八个示例都引入目标项目。保持按下/选中/禁用/焦点语义，测试快速切换、缩放、窄屏、减少动效和外部点击。960px 以下演示展厅单列，560px 以下标题与工具区分层。
所有操作均在本地模拟，不会调用模型 API 或删除真实文件。Rare UI 是设计参考，当前实现为 UI-Vault 独立代码；保留来源及原有许可说明，不将原项目组件的许可解释为额外再分发授权。

## 浮层边界
- 模型选择器按锚点上下可用空间展开，限制高度；菜单自身滚动保留展开，外层滚动、焦点离开、分类切换与窗口变化关闭。Escape 只处理当前菜单，避免同一按键关闭其他面板。
- Toast 最多保留三条，默认 4300ms；悬停或焦点停留时暂停，离开后重新计时。关闭与淘汰使用同一清理路径，主动关闭时恢复可用的触发器焦点；不将临时通知作为唯一错误反馈。

## Rare UI 组件学习索引

[Swami Malode 的 Rare UI](https://rareui.com) 提供了下列交互参考。表中链接指向同一版本的上游源文件，问题供逐项试用时观察。本站八组演示为独立实现，其他条目仅提供外部参考。请保留来源和署名，遵守[上游许可](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/LICENSE)，不再分发原组件。

| 分组 | 上游组件 | 试用时检查什么 |
|---|---|---|
| 导航 | [Bounce Sidebar](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/bounce-sidebar.tsx) | 快速切换时指示器能否停在最后一次选择？ |
| 导航 | [Hook Sidebar](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/hook-sidebar.tsx) | 收起文字后，图标是否仍有可读名称？ |
| 导航 | [Proximity Sidebar](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/proximity-sidebar.tsx) | 没有悬停能力的设备怎样打开同一入口？ |
| 导航 | [Scroll Progress](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/scroll-progress.tsx) | 页面不足一屏或内容高度变化时如何计算进度？ |
| 导航 | [Rail TOC](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/rail-toc.tsx) | 键盘跳到标题后，当前章节与滚动位置是否一致？ |
| 导航 | [Gooey Nav](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/gooey-nav.tsx) | 字体加载和缩放后，滑块能否跟随真实按钮宽度？ |
| 输入 | [Duration Picker](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/duration-picker.tsx) | 跨分钟进位、最小值与手动输入是否一致？ |
| 输入 | [OTP Input](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/otp-input.tsx) | 整串粘贴、退格和读屏如何处理分格输入？ |
| 输入 | [Password Input](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/password-input.tsx) | 切换可见性后，光标位置与按钮名称是否正确？ |
| 输入 | [Theme Selector](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/theme-selector.tsx) | 系统主题变化时是否尊重用户手动选择？ |
| 输入 | [Delete Button](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/delete-button.tsx) | 取消确认和删除失败后，焦点应回到哪里？ |
| 输入 | [Task List](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/task-list.tsx) | 撤销完成后，任务顺序和进度是否一起恢复？ |
| 输入 | [Family Drawer](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/family-drawer.tsx) | 层级切换和逐层退出时，焦点能否返回原入口？ |
| 反馈 | [Toast](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/toast.tsx) | 暂停计时与连续通知是否会抢走输入焦点？ |
| 反馈 | [Emoji Reaction](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/emoji-reaction.tsx) | 快速反选时，计数与选中态是否同步？ |
| 反馈 | [Notification Bell](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/notification-bell.tsx) | 标记已读和清空后，按钮名称能否反映未读数？ |
| 展示 | [Folder Component](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/folder-component.tsx) | 展开与收起时怎样保留当前文件位置？ |
| 展示 | [Code Block](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/code-block.tsx) | 超长代码怎样横向阅读，复制失败怎样恢复？ |
| 展示 | [Gravity Letters](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/gravity-letters.tsx) | 关闭动画后文字是否仍可完整阅读与选取？ |
| 展示 | [GitHub Activity](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/github-activity.tsx) | 怎样区分未加载、无数据和零次活动？ |
| 展示 | [Step Player](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/step-player.tsx) | 暂停、跳步与从头播放能否中断旧计时器？ |
| 展示 | [Animated Counter](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/animated-counter.tsx) | 数值跨位数或变为负数时是否引起布局跳动？ |
| 展示 | [Voice Note](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/voice-note.tsx) | 播放中拖动进度后，时间与播放状态是否同步？ |
| 展示 | [FAQ](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/faq.tsx) | 问题折叠后，正文中的链接是否退出键盘顺序？ |
| AI 交互 | [Fluid Orb](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/fluid-orb.tsx) | 除了形变，还能从什么文字判断处理状态？ |
| AI 交互 | [Grid Reveal](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/grid-reveal.tsx) | 中止生成后，是否仍能读取已经完成的内容？ |
| AI 交互 | [Matrix Orb](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/matrix-orb.tsx) | 离开可见区域后是否停止持续绘制？ |
| AI 交互 | [Web Search](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/web-search.tsx) | 较早请求迟到时，是否覆盖最新查询的来源？ |
| AI 交互 | [Inline AI Status](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/ai-status.tsx) | 状态变化是否有节制地播报，避免逐字打断阅读？ |
| AI 交互 | [AI Prompt Box](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/prompt-box.tsx) | 中文输入法确认候选时是否会误发送？ |
| AI 交互 | [Streaming Response](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/streaming-response.tsx) | 手动向上阅读时，新增内容是否强制滚动到底部？ |
| AI 交互 | [Model Picker](https://github.com/swamimalode07/rare-ui/blob/0e9f0ef86bd690b16175fb81950ce38a5e689cd4/components/ui/model-picker.tsx) | 方向键浏览后按 Escape，是否保留原选择与焦点？ |
