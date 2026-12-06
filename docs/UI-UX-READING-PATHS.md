# UI／UX 阅读路线：用书和文章改进一个真实界面

核对日期：2026-12-05。这里记录作者书页、出版目录和公开文章，书籍可能需要购买或订阅。没有收录电子书文件、封面或章节，也没有把作者观点写成项目硬规则。每条路线选择一个代表场景，不需要读完全部材料再开始。

## 01 · 视觉层级与工作台密度

**先读**：[Refactoring UI](https://refactoringui.com/)（层级、间距和排版）。**对照**：[Practical UI](https://www.practical-ui.com/)（通过设计规则复查组件），以及 [NN/G 的复杂界面案例](https://www.nngroup.com/articles/usability-heuristics-complex-applications/)（验证界面是不是更好用，而不只是更整洁）。

- **拿 UI-Vault 的资源卡片练习**：固定内容、字号基准和容器宽度，先只调主标题、来源与主要动作的相对层级；把少用的元数据做弱，不把对比度压到看不清。不先换字体、颜色或全站风格。
- **给设计取舍留证据**：同一条资料用短标题和长标题各对照一次。让评审者先找标题、来源和“访问原站”，看哪项被误读成主要动作。高信息密度不等于小字号，也不等于必须加边框。

## 02 · 复杂组件选型与失败路径

**先读**：[Designing Interfaces，第 3 版](https://www.oreilly.com/library/view/designing-interfaces-3rd/9781492051954/)（按使用情境选模式）、[Forms that Work](https://www.oreilly.com/library/view/forms-that-work/9780080948485/)（为什么问、怎么问）。**再读**：[Carbon 数据表格](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines)、[APG Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/) 和 [APG Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)，以及 [Baymard 行内校验研究](https://baymard.com/research-articles/inline-form-validation)。

| 场景 | 可移用的方法 | 最小验收 |
| --- | --- | --- |
| 资料以浏览与跳转为主 | 独立卡片和常规链接即可，不因 CSS Grid 布局把列表变成 ARIA Grid。 | Tab 顺序和阅读顺序一致，用户不必先掌握方向键模式。 |
| 后台有排序、批选或单元格编辑 | 只是阅读与少量控件，优先原生表格；真的需要单元格级复合导航才评估 ARIA Grid。批量动作要明确是当前页还是跨页。 | 用键盘排序后焦点可预期；筛选隐藏旧选项后，选中数和实际作用范围不冲突。 |
| 表单会失败 | 不在用户尚未有机会填对时就显示错误；更正后去掉过时错误；提交失败时保留输入。具体触发时机按字段语义决定。 | 试填一半、离开、回填、修改后立刻提交；不会显示过期错误或清空已填内容。 |

Baymard 的样本来自电商场景，这里只把校验建议作为待验证假设，不引用其调查比例来预测 UI-Vault 的表现。表格案例是可以迁移到未来资产的研究，不是新增工作台功能的承诺。

## 03 · 从“设计好看”到“任务完成”

**先读**：[The Design of Everyday Things，修订扩充版](https://jnd.org/books/the-design-of-everyday-things-revised-and-expanded-edition/)（发现操作和理解反馈）、[Don’t Make Me Think，第 4 版](https://www.stevekrug.com/dont-make-me-think/)（扫读、导航和可用性）。**再读**：[GOV.UK 主持式可用性测试](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing)。

给参与者一个不带控件名称的任务：「你要把一种搜索选择器的交互规则交给 AI，但不想复制整段源码。请找到合适的参考，并准备好要交给它的内容。」观察第一次选择、是否求助、最后拿到的是提示词还是源码。先记发生的事，再决定是改标签、信息层级，还是根本不该同时露出两个动作。少量观察用于发现问题，不用于推导普遍成功率。

## 04 · 区分 AI 辅助设计与面向用户的 AI 交互

- **AI 帮你建界面**：参考 [OpenAI 的前端设计实践](https://developers.openai.com/blog/designing-delightful-frontends-with-gpt-5-4)，给真实内容、已有组件与对照图，让 AI 在真实渲染页面里验证。落到 UI-Vault 时，只改一个范围，交付同环境截图和真实操作证据，不把文章里的营销页视觉规则抄进工作台。进一步的对照实验仍见 [上一轮研究笔记](UI-UX-AI-RESEARCH.md)。
- **最终用户在用 AI 功能**：参考 [Microsoft HAX 的纠错指南](https://www.microsoft.com/en-us/haxtoolkit/guideline/support-efficient-correction/)，评审建议能否在应用前编辑、应用错误后能否恢复。它不用于证明代码生成工具好不好，也不意味着 UI-Vault 需要新增 AI 操作功能。

**推荐先做的练习**：用同一条长标题资料做两张界面变体，只换信息层级，不换布局和内容。请评审者从陌生状态完成“找到合适资料并区分说明与源码”的任务。只有操作路径更清楚，才把视觉差异保留为设计经验。
