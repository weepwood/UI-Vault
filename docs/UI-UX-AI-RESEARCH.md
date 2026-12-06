# UI／UX 组件设计与 AI 协作：研究笔记

核对日期：2026-12-05。本文是 UI-Vault 的学习资料，不是全站设计规范，也不代表已经修改或实测文中案例。可以在「设计资源 → 设计参考与工程资料」中搜索 `IME`、`焦点`、`X`、`前后截图`、`组件组合`。不镜像来源的文字、截图或代码，不安装第三方 Skills。

## 先分清什么可以当依据

| 来源 | 可以学习什么 | 不宜据此断言 |
| --- | --- | --- |
| X： [Emil Kowalski](https://x.com/emilkowalski/status/2114808624052621391)、[Addy Osmani](https://x.com/addyosmani/status/2113677798774898773) | 用于发现作者和实践线索；方法以 [Agents with Taste](https://emilkowal.ski/ui/agents-with-taste) 和 [My LLM Coding Workflow](https://addyo.substack.com/p/my-llm-coding-workflow-going-into) 为依据。 | 两条 X 帖的正文未完整核对，不从帖子提取逐字引述，也不推断作者在该帖的具体主张。 |
| 工程社区：[Radix 讨论](https://github.com/radix-ui/primitives/discussions/1830)、[Mantine IME 复现](https://github.com/mantinedev/mantine/issues/5934) | 从可复现的坏路径反推测试：菜单和弹窗争抢焦点；输入法选词的 Enter 被组件接管。 | 某版本、框架或浏览器的行为不直接外推到 UI-Vault，也不能照搬讨论中的补丁。 |
| 经验社区：[r/UXDesign](https://www.reddit.com/r/UXDesign/comments/1ycqbf5/devs_are_using_ai_to_build_interfaces_but_the/)、[Hacker News](https://news.ycombinator.com/item?id=26274516) | 前者提供 AI 生成界面偏离设计的实践问题；后者是 [Josh Comeau 的 CSS 过渡教程](https://www.joshwcomeau.com/animation/css-transitions/) 的讨论入口。 | 讨论用于发现问题，不用投票和点赞数证明可用性，也不把一次经验当对照实验。 |
| 作者博客与公开指南 | 用 [Brad Frost 的组件与 Recipe 分类](https://bradfrost.com/blog/post/design-system-components-recipes-and-snowflakes/) 判断抽象层级，用 [Sara Soueidan 的焦点指示器指南](https://www.sarasoueidan.com/blog/focus-indicators/) 检查键盘反馈。 | 设计建议需要结合产品和真实浏览器。组件指南不等于可访问性合规证明。 |

## 三个可直接移用的方法

### 1. 用状态表设计组件，而不是只画默认态

以可搜索的单选框为例，先确定它确实是从候选值中选择；如果只负责过滤页面，就用搜索框和结果列表，不硬套 Combobox。参考 [WAI-ARIA APG Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)；以下是给试点的产品约定，其中取消行为需和选用的 APG 变体一起核对。

| 起始状态 | 用户动作 | 可验证结果 |
| --- | --- | --- |
| 已提交旧值 | 打开，输入查询 | 文本查询和已确认值分开，不因输入自动替换旧值。 |
| 候选项已打开 | 按方向键 | 活动候选项可见且可由辅助技术识别，已提交值不变。 |
| 中文输入法组字中，候选项恰好高亮 | 按 Enter 确认输入法候选 | 不提交组件选项，不触发表单，也不关组件；结束组字后再搜索。 |
| 有候选项且不在组字中 | 用 Enter 明确确认 | 写入选定值一次，按照组件设计收起列表。 |
| 搜索无匹配 | 继续编辑或取消 | 保留刚输入的查询供编辑；取消时关闭列表，不改已提交值，焦点保留在输入框或回到实际触发器。 |
| 触发连续的异步查询 | 旧请求最后返回 | 旧结果不能覆盖新的查询；请求错误可重试，不能伪装成无匹配。 |

[Carbon 空状态](https://www.carbondesignsystem.com/building-blocks/core/patterns/empty-states) 的启发是按原因写下一步：首次无数据可以创建，无结果可以调整筛选，请求失败可以重试。对长表单，参考 [GOV.UK Error Summary](https://design-system.service.gov.uk/components/error-summary/)：保留输入，提示具体问题，并允许用户跳到第一个需要修正的字段。

### 2. 复用交互原语，把业务例外留在组合层

- **基础组件**负责可见焦点、语义和基本键盘行为；默认先查现有组件和设计 Token。
- **组合范例**负责跨组件流程，例如“菜单 → 删除确认 → 原处继续操作”。菜单关闭时不要抢回弹窗已经获得的焦点；弹窗关闭后回到原按钮，若删除使其消失，回到下一条可操作项或列表标题。用鼠标、仅键盘和快速反复开关各试一次。
- **页面特例**先留在原处；只有多个场景确实共享规则才抽取。不要为了一个范例给通用菜单加业务专属属性。
- **动效解释位置，不增加等待。** 用 [Emil 的锚点示例](https://emilkowal.ski/ui/origin-aware-animations) 检查菜单与触发器的关系。菜单翻边后原点跟实际边角走；快速反向操作不能锁输入；减少动态效果时不依赖位移传递状态。焦点进出独立于动画时长。

### 3. 给 AI 的输入包括行为，输出包括证据

1. **给真实上下文。** 写明用户任务、可编辑范围、实际组件路径和语义 Token；附一张参考与一张反例，说明分别借用或避开什么。Figma 有设计与代码映射时可查 [Code Connect](https://developers.figma.com/docs/code-connect/code-connect-ui-setup/)，没有映射先列真实路径，不需要为资料项目接新服务。
2. **先交行为契约。** 写出状态、事件、期望结果和禁止退化的点。普通、空、错、长文本、键盘、中文输入法按相关性选；不要求每个组件机械套同一张表。
3. **两类证据分开审。** 同视口、同主题、同数据的前后截图验证视觉；浏览器步骤与断言验证角色、焦点、选择和错误恢复。已有组件故事时可用 [Storybook 交互测试](https://storybook.js.org/docs/writing-tests/interaction-testing)，也可用现有浏览器套件。[Playwright ARIA 快照](https://playwright.dev/docs/aria-snapshots) 可看结构，不证明焦点随着动作正确移动；合成 composition 事件只是回归保护，不能替代真实输入法与读屏实测。
4. **补反例，不堆提示词。** 把这次失误写成一条可复现验收或针对性的说明。对 UI-Vault，先把「何时用／何时不用」「状态与键盘契约」「最小验收步骤」写进既有的设计说明或 AI 参考，不新建组件分发系统。

## 可以直接交给 AI 的任务模板

> 在现有 [页面与文件] 内改进 [组件与用户任务]。保留现有功能、依赖和视觉 Token，先找可复用组件。说明 [参考例] 值得借用的点和 [反例] 要避开的点。先列状态 × 操作 × 期望，重点验证 [Esc 焦点恢复 / 中文输入法确认不误提交 / 空态恢复] 中适用的项。只改这一条任务路径。提交同环境前后截图、实际浏览器操作和断言结果，明确未验证的输入法或读屏环境。不得因截图相似就宣称交互通过。

## 下一次学习怎么验收

先选一个搜索选择器，用同一基线、同一需求及相同工具做两次独立尝试：A 只给截图和基本描述；B 在相同材料上加真实组件路径、Token 和状态表。评审时隐藏方案标签，分别打勾：复用既有组件、未引入新依赖、输入法未误提交、键盘与焦点正确、错误恢复、设计差异可接受。一次试验仅能说明这个组件，不能证明某个 AI 工具普遍更好。

后续收录优先找真实产品案例，按「设计选择 → 可复现路径 → 适用边界」记录。优先顺序：搜索选择器 → 菜单与弹窗的焦点交接 → 表单错误恢复。若新链接只重复已有经验，不新增条目。
