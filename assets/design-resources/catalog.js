// UI Vault 设计资源唯一数据源：可添加资源，不嵌入第三方代码。
// kind: skill | doc | site | tool
window.UI_VAULT_DESIGN_RESOURCES = [
  {
    "id": "aiforui-skills",
    "title": "AI for UI · Skills",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Emil Kowalski",
    "url": "https://aiforui.dev/skills",
    "summary": "按照实际 UI 问题选择动效、原型、审查和极端数据测试等 Skills。",
    "usage": "不知道该选哪个 UI Skill 时先看技能目录。",
    "tags": [
      "AI",
      "Skill",
      "设计工程"
    ],
    "badge": "推荐入口"
  },
  {
    "id": "emil-skills",
    "title": "Emil Kowalski · Skills",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Emil Kowalski",
    "url": "https://github.com/emilkowalski/skills",
    "summary": "面向设计工程师的交互细节、动效与界面质量技能库。",
    "usage": "动效评审、组件微交互、移动端和压力测试。",
    "tags": [
      "动效",
      "交互",
      "工程"
    ],
    "badge": "源码"
  },
  {
    "id": "jakub-skills",
    "title": "Jakub Krehel · Skills",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Jakub Krehel",
    "url": "https://github.com/jakubkrehel/skills",
    "summary": "字体、颜色、版式、文案、无障碍和 UI 精调等专项技能。",
    "usage": "针对页面具体缺陷逐项检查，而非盲目重做。",
    "tags": [
      "排版",
      "配色",
      "无障碍"
    ],
    "badge": "源码"
  },
  {
    "id": "anthropic-frontend",
    "title": "Anthropic · Frontend Design",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Anthropic",
    "url": "https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md",
    "summary": "在编码前明确视觉方向、结构和组件的设计约束。",
    "usage": "从零构思页面、或重新定义已有项目的视觉方向。",
    "tags": [
      "视觉方向",
      "前端",
      "Agent"
    ],
    "badge": "官方源文件"
  },
  {
    "id": "impeccable",
    "title": "Impeccable",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Paul Bakaus",
    "url": "https://github.com/pbakaus/impeccable",
    "summary": "围绕设计语言与质量评审的设计工程工具和工作流。",
    "usage": "对已有页面开展有依据的审查、去模板化和精调。",
    "tags": [
      "审查",
      "设计语言",
      "Agent"
    ],
    "badge": "源码"
  },
  {
    "id": "web-guidelines-skill",
    "title": "Vercel · Web Design Guidelines Skill",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Vercel Labs",
    "url": "https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines",
    "summary": "把 Web 界面规范转化成可重复执行的前端评审任务。",
    "usage": "检查表单、键盘、焦点、响应式、加载和动效。",
    "tags": [
      "Web",
      "验收",
      "无障碍"
    ],
    "badge": "源码"
  },
  {
    "id": "break-ui",
    "title": "Break UI",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Emil Kowalski",
    "url": "https://aiforui.dev/skills/break-ui",
    "summary": "用极端长度、空值、异常内容和高密度数据测试组件。",
    "usage": "做完整交互后，用异常数据验证稳健性。",
    "tags": [
      "边界条件",
      "测试",
      "质量"
    ],
    "badge": "技能说明"
  },
  {
    "id": "remove-animations",
    "title": "Remove Animations",
    "kind": "skill",
    "topic": "动效",
    "source": "Emil Kowalski",
    "url": "https://aiforui.dev/skills/remove-animations",
    "summary": "判断并移除没有帮助的过渡和装饰性动效。",
    "usage": "页面动画太多、操作响应拖沓时。",
    "tags": [
      "减法",
      "性能",
      "动效"
    ],
    "badge": "技能说明"
  },
  {
    "id": "learn-taste",
    "title": "Learn Taste",
    "kind": "skill",
    "topic": "AI 工作流",
    "source": "Emil Kowalski",
    "url": "https://aiforui.dev/skills/learn-taste",
    "summary": "将审美纠正和理由沉淀为项目级设计规则。",
    "usage": "长期维护一套一致的 UI 设计语言。",
    "tags": [
      "DESIGN.md",
      "Agent",
      "规范"
    ],
    "badge": "技能说明"
  },
  {
    "id": "shadcn-skills",
    "title": "shadcn/ui · Agent Skills",
    "kind": "doc",
    "topic": "组件",
    "source": "shadcn/ui",
    "url": "https://ui.shadcn.com/docs/skills",
    "summary": "组件 registry、文档发现和 Agent 的组件检索流程。",
    "usage": "从原有组件系统出发复用，而非重新造控件。",
    "tags": [
      "React",
      "Registry",
      "Agent"
    ],
    "badge": "官方文档"
  },
  {
    "id": "web-interface-guidelines",
    "title": "Vercel · Web Interface Guidelines",
    "kind": "doc",
    "topic": "Web 质量",
    "source": "Vercel",
    "url": "https://vercel.com/design/guidelines",
    "summary": "覆盖交互细节、语义、表单、性能、可访问性和内容规范。",
    "usage": "提交 UI PR 前进行规范审查。",
    "tags": [
      "可访问性",
      "表单",
      "验收"
    ],
    "badge": "官方指南"
  },
  {
    "id": "apple-hig",
    "title": "Apple Human Interface Guidelines",
    "kind": "doc",
    "topic": "设计系统",
    "source": "Apple",
    "url": "https://developer.apple.com/design/human-interface-guidelines/",
    "summary": "Apple 平台的布局、导航、内容和组件交互设计原则。",
    "usage": "macOS、iOS 以及桌面交互原生感研究。",
    "tags": [
      "Apple",
      "平台",
      "导航"
    ],
    "badge": "官方指南"
  },
  {
    "id": "fluent-2",
    "title": "Microsoft Fluent 2",
    "kind": "doc",
    "topic": "设计系统",
    "source": "Microsoft",
    "url": "https://fluent2.microsoft.design/get-started/design",
    "summary": "Fluent 2 的 Token、布局、色彩和组件设计体系。",
    "usage": "Windows 桌面应用、WinUI 与 Web 工作台。",
    "tags": [
      "Windows",
      "Token",
      "组件"
    ],
    "badge": "官方指南"
  },
  {
    "id": "atlassian-design",
    "title": "Atlassian Design System",
    "kind": "doc",
    "topic": "设计系统",
    "source": "Atlassian",
    "url": "https://atlassian.design/design-system",
    "summary": "企业协作应用的组件、设计规范和内容设计体系。",
    "usage": "高信息密度的企业级工作台与表单。",
    "tags": [
      "协作",
      "后台",
      "规范"
    ],
    "badge": "官方指南"
  },
  {
    "id": "mdn-a11y",
    "title": "MDN · Web Accessibility",
    "kind": "doc",
    "topic": "Web 质量",
    "source": "MDN",
    "url": "https://developer.mozilla.org/en-US/docs/Web/Accessibility",
    "summary": "浏览器语义、ARIA、可访问性测试与实现参考。",
    "usage": "排查键盘导航、语义结构和屏幕阅读器问题。",
    "tags": [
      "A11y",
      "WCAG",
      "Web"
    ],
    "badge": "技术文档"
  },
  {
    "id": "radix-primitives",
    "title": "Radix Primitives",
    "kind": "tool",
    "topic": "组件",
    "source": "Radix UI",
    "url": "https://www.radix-ui.com/primitives/docs/overview/introduction",
    "summary": "无样式、可访问的 React UI primitives。",
    "usage": "需要完全自定主题的 React 组件实现。",
    "tags": [
      "React",
      "组件",
      "无障碍"
    ],
    "badge": "官方文档"
  },
  {
    "id": "reka-ui",
    "title": "Reka UI",
    "kind": "tool",
    "topic": "组件",
    "source": "Reka UI",
    "url": "https://reka-ui.com/docs/overview/introduction",
    "summary": "面向 Vue 的无样式 UI 组件原语。",
    "usage": "Vue 3 中复用可靠的交互与无障碍行为。",
    "tags": [
      "Vue",
      "组件",
      "无障碍"
    ],
    "badge": "官方文档"
  },
  {
    "id": "shadcn-ui",
    "title": "shadcn/ui",
    "kind": "tool",
    "topic": "组件",
    "source": "shadcn/ui",
    "url": "https://ui.shadcn.com/docs",
    "summary": "可定制的组件源代码、范例和 registry 工作流。",
    "usage": "React 组件体系搭建与组件样式变体。",
    "tags": [
      "React",
      "组件",
      "代码"
    ],
    "badge": "官方文档"
  },
  {
    "id": "lucide",
    "title": "Lucide",
    "kind": "tool",
    "topic": "图标",
    "source": "Lucide",
    "url": "https://lucide.dev/guide/",
    "summary": "统一的 SVG 图标体系和跨框架实现指南。",
    "usage": "统一项目图标语义、描边和尺寸。",
    "tags": [
      "图标",
      "SVG",
      "多框架"
    ],
    "badge": "官方文档"
  },
  {
    "id": "motion",
    "title": "Motion · Documentation",
    "kind": "tool",
    "topic": "动效",
    "source": "Motion",
    "url": "https://motion.dev/docs/quick-start",
    "summary": "围绕动效、手势和元素过渡的前端 API 文档。",
    "usage": "复杂动画，简单状态变化优先使用 CSS。",
    "tags": [
      "动效",
      "手势",
      "Web"
    ],
    "badge": "官方文档"
  },
  {
    "id": "animations-dev",
    "title": "Animations on the Web",
    "kind": "site",
    "topic": "动效",
    "source": "Emil Kowalski",
    "url": "https://animations.dev/",
    "summary": "动画设计知识、案例和教学资源。",
    "usage": "学习动画为何有效及如何优化节奏。",
    "tags": [
      "动画",
      "教程",
      "灵感"
    ],
    "badge": "设计网站"
  },
  {
    "id": "shadcn-home",
    "title": "shadcn/ui · Gallery",
    "kind": "site",
    "topic": "组件",
    "source": "shadcn/ui",
    "url": "https://ui.shadcn.com/",
    "summary": "浏览可复用的现代 UI 组件与页面示例。",
    "usage": "寻找组件组合方式而非复制默认主题。",
    "tags": [
      "组件",
      "React",
      "灵感"
    ],
    "badge": "组件网站"
  },
  {
    "id": "landdding",
    "title": "Landdding · Landing Page Gallery",
    "kind": "site",
    "topic": "网页设计",
    "source": "Landdding",
    "url": "https://landdding.com/",
    "summary": "分类浏览真实落地页和网站模板的设计画廊。",
    "usage": "研究网站首屏、排版层级、内容模块与转化路径。",
    "tags": [
      "Landing Page",
      "排版",
      "灵感"
    ],
    "badge": "设计网站"
  },
  {
    "id": "recent",
    "title": "Recent · Design Inspiration",
    "kind": "site",
    "topic": "网页设计",
    "source": "Recent",
    "url": "https://recent.design/",
    "summary": "持续整理网站与数字产品的设计案例。",
    "usage": "寻找当前网页的视觉方向，分析布局和结构。",
    "tags": [
      "Web",
      "视觉",
      "灵感"
    ],
    "badge": "设计网站"
  },
  {
    "id": "60fps",
    "title": "60fps · UI Motion Inspiration",
    "kind": "site",
    "topic": "动效",
    "source": "60fps",
    "url": "https://60fps.design/",
    "summary": "移动端与网页交互动画案例索引。",
    "usage": "对照真实交互设计动画轨迹、时长和反馈。",
    "tags": [
      "动画",
      "微交互",
      "灵感"
    ],
    "badge": "设计网站"
  },
  {
    "id": "motionin",
    "title": "Motion in Design",
    "kind": "site",
    "topic": "动效",
    "source": "Motion in Design",
    "url": "https://motionin.design/",
    "summary": "交互式 Web 模块与动画样例展示。",
    "usage": "分析复杂动画结构，复用设计思路而非无授权复制资产。",
    "tags": [
      "动效",
      "交互",
      "Web"
    ],
    "badge": "设计网站"
  },
  {
    "id": "footer-design",
    "title": "Footer Design",
    "kind": "site",
    "topic": "网页设计",
    "source": "Footer Design",
    "url": "https://www.footer.design/",
    "summary": "专门展示网站页脚设计案例的画廊。",
    "usage": "设计网站结尾的导航、联系信息和内容层级。",
    "tags": [
      "Footer",
      "排版",
      "网页"
    ],
    "badge": "设计网站"
  },
  {
    "id": "iconly",
    "title": "Iconly · Icon Inspiration",
    "kind": "site",
    "topic": "图标",
    "source": "Iconly",
    "url": "https://iconly.design/",
    "summary": "整理真实 App、游戏和网站图标的视觉案例。",
    "usage": "研究图标的识别性、比例和视觉风格。",
    "tags": [
      "图标",
      "视觉",
      "App"
    ],
    "badge": "设计网站"
  },
  {
    "id": "on-design",
    "title": "on.design",
    "kind": "site",
    "topic": "网页设计",
    "source": "on.design",
    "url": "https://on.design/?view=feed",
    "summary": "设计师作品、网页及视觉设计社区画廊。",
    "usage": "研究不同类型网站的信息呈现与细节。",
    "tags": [
      "社区",
      "Web",
      "灵感"
    ],
    "badge": "设计网站"
  },
  {
    "id": "mobbin",
    "title": "Mobbin",
    "kind": "site",
    "topic": "产品体验",
    "source": "Mobbin",
    "url": "https://mobbin.com/",
    "summary": "已发布移动端与 Web 产品的界面和流程参考库。",
    "usage": "研究真实产品中的复杂导航、页面状态和用户流程。",
    "tags": [
      "App",
      "UI",
      "流程"
    ],
    "badge": "设计网站"
  },
  {
    "id": "emil-x-design-taste",
    "title": "Emil Kowalski · X 动效设计线索",
    "kind": "doc",
    "topic": "动效",
    "source": "Emil Kowalski / X",
    "url": "https://x.com/emilkowalski/status/2114808624052621391",
    "summary": "社交线索，正文未完整核对；可用方法以作者博客为准。",
    "usage": "找动效案例后，补写触发、锚点、中断和何时不加动画。",
    "tags": [
      "X",
      "交互动效",
      "待核对"
    ],
    "badge": "社交线索"
  },
  {
    "id": "addy-x-ai-workflow",
    "title": "Addy Osmani · X AI 工程线索",
    "kind": "doc",
    "topic": "AI 工作流",
    "source": "Addy Osmani / X",
    "url": "https://x.com/addyosmani/status/2113677798774898773",
    "summary": "社交线索，正文未完整核对；可用方法以作者长文为准。",
    "usage": "要求 AI 交付浏览器操作证据，而不只是说实现已完成。",
    "tags": [
      "X",
      "AI",
      "验收"
    ],
    "badge": "社交线索"
  },
  {
    "id": "emil-agents-with-taste",
    "title": "Agents with Taste",
    "kind": "doc",
    "topic": "AI 工作流",
    "source": "Emil Kowalski",
    "url": "https://emilkowal.ski/ui/agents-with-taste",
    "summary": "借助有场景、有对照的规则，将设计判断传达给 AI。",
    "usage": "把“动效要自然”改成明确的触发频率、方向和不做动效的场景。",
    "tags": [
      "AI",
      "动效",
      "审美"
    ],
    "badge": "作者博客"
  },
  {
    "id": "emil-origin-aware",
    "title": "Origin-aware Animations",
    "kind": "doc",
    "topic": "动效",
    "source": "Emil Kowalski",
    "url": "https://emilkowal.ski/ui/origin-aware-animations",
    "summary": "弹出层缩放的原点随触发控件与实际落位而变化。",
    "usage": "检查菜单在视口边缘翻转后，是否仍从靠近触发器的边角展开。",
    "tags": [
      "Popover",
      "锚点",
      "动效"
    ],
    "badge": "作者博客"
  },
  {
    "id": "addy-ai-coding-workflow",
    "title": "My LLM Coding Workflow",
    "kind": "doc",
    "topic": "AI 工作流",
    "source": "Addy Osmani",
    "url": "https://addyo.substack.com/p/my-llm-coding-workflow-going-into",
    "summary": "用明确范围、可验证的检查点和测试反馈约束 AI 工程迭代。",
    "usage": "为 UI 修改提供前后截图与浏览器测试输出，分别证明视觉和行为。",
    "tags": [
      "AI",
      "验收",
      "浏览器"
    ],
    "badge": "作者博客"
  },
  {
    "id": "brad-frost-component-recipes",
    "title": "Components, Recipes, and Snowflakes",
    "kind": "doc",
    "topic": "设计系统",
    "source": "Brad Frost",
    "url": "https://bradfrost.com/blog/post/design-system-components-recipes-and-snowflakes/",
    "summary": "区分基础组件、可复用组合与一次性页面特例。",
    "usage": "菜单打开确认弹窗适合做组合范例，不必给全局菜单新增业务属性。",
    "tags": [
      "组件组合",
      "Recipe",
      "Token"
    ],
    "badge": "作者博客"
  },
  {
    "id": "sara-focus-indicators",
    "title": "可访问的焦点指示器",
    "kind": "doc",
    "topic": "Web 质量",
    "source": "Sara Soueidan",
    "url": "https://www.sarasoueidan.com/blog/focus-indicators/",
    "summary": "用可见、清晰且不被遮挡的视觉反馈表达键盘焦点。",
    "usage": "按 Tab 检查浅色和深色主题，尤其是滚动、遮挡或裁切处的焦点环。",
    "tags": [
      "focus-visible",
      "无障碍",
      "键盘"
    ],
    "badge": "作者博客"
  },
  {
    "id": "josh-css-transitions",
    "title": "An Interactive Guide to CSS Transitions",
    "kind": "doc",
    "topic": "动效",
    "source": "Josh W. Comeau",
    "url": "https://www.joshwcomeau.com/animation/css-transitions/",
    "summary": "交互示例对比 CSS 过渡的缓动、变换及触发方式。",
    "usage": "用相同终态比较不同缓动；检查 hover 不改变热区、减少动态效果可用。",
    "tags": [
      "CSS",
      "缓动",
      "动效"
    ],
    "badge": "作者博客"
  },
  {
    "id": "radix-menu-dialog-focus",
    "title": "Radix 社区 · 菜单打开 Dialog 的焦点交接",
    "kind": "doc",
    "topic": "组件",
    "source": "Radix GitHub Discussions",
    "url": "https://github.com/radix-ui/primitives/discussions/1830",
    "summary": "社区复现：菜单关闭的焦点恢复可能与弹窗初始聚焦争抢。",
    "usage": "用真实键盘回归测试从菜单到弹窗，再从 Esc 回到仍存在的按钮。",
    "tags": [
      "社区",
      "Radix",
      "焦点"
    ],
    "badge": "社区讨论"
  },
  {
    "id": "mantine-combobox-ime",
    "title": "Mantine 社区 · 输入法选词误提交 Combobox",
    "kind": "doc",
    "topic": "组件",
    "source": "Mantine GitHub Issues",
    "url": "https://github.com/mantinedev/mantine/issues/5934",
    "summary": "可复现报告：输入法用 Enter 确认候选时误提交组件的高亮结果。",
    "usage": "在中文 IME 未完成时禁止提交；自动测试之后再用真实输入法复核。",
    "tags": [
      "社区",
      "Combobox",
      "IME",
      "中文输入法"
    ],
    "badge": "可复现问题"
  },
  {
    "id": "reddit-uxdesign-ai-drift",
    "title": "r/UXDesign · AI 实现与 Figma 不一致",
    "kind": "doc",
    "topic": "AI 工作流",
    "source": "Reddit / r/UXDesign",
    "url": "https://www.reddit.com/r/UXDesign/comments/1ycqbf5/devs_are_using_ai_to_build_interfaces_but_the/",
    "summary": "从业者个案：界面成品会偏离设计，讨论涉及设计系统上下文。",
    "usage": "用于提出对比实验，不把帖子当作某种工具普遍有效或无效的证据。",
    "tags": [
      "社区",
      "Figma",
      "AI"
    ],
    "badge": "社区经验"
  },
  {
    "id": "hn-css-transitions",
    "title": "Hacker News · CSS Transitions 教程讨论",
    "kind": "doc",
    "topic": "动效",
    "source": "Hacker News",
    "url": "https://news.ycombinator.com/item?id=26274516",
    "summary": "教程周边的社群讨论；技术细节应回到作者的可运行示例核对。",
    "usage": "观察其他实践者如何解释缓动和动效取舍。",
    "tags": [
      "社区",
      "CSS",
      "动效"
    ],
    "badge": "社区讨论"
  },
  {
    "id": "w3c-apg-combobox",
    "title": "WAI-ARIA APG · Combobox",
    "kind": "doc",
    "topic": "组件",
    "source": "W3C / APG",
    "url": "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/",
    "summary": "区分可编辑与仅选择变体的角色、键盘和状态，示例不是合规认证。",
    "usage": "约定方向键、Enter、Esc、焦点和选择值如何变化，再进入视觉设计。",
    "tags": [
      "Combobox",
      "键盘",
      "无障碍"
    ],
    "badge": "官方指南"
  },
  {
    "id": "govuk-error-summary",
    "title": "GOV.UK · Error Summary",
    "kind": "doc",
    "topic": "组件",
    "source": "GOV.UK Design System",
    "url": "https://design-system.service.gov.uk/components/error-summary/",
    "summary": "表单错误汇总、字段内提示、锚点定位与焦点流。",
    "usage": "长表单提交失败时保留输入，让用户能直接跳到需要修正的字段。",
    "tags": [
      "表单",
      "错误恢复",
      "无障碍"
    ],
    "badge": "官方范例"
  },
  {
    "id": "carbon-empty-states",
    "title": "Carbon · Empty States",
    "kind": "doc",
    "topic": "设计系统",
    "source": "IBM Carbon Design System",
    "url": "https://www.carbondesignsystem.com/building-blocks/core/patterns/empty-states",
    "summary": "按情境设计空态，而不是用一条默认文案覆盖所有无数据场景。",
    "usage": "把首次无数据、筛选无结果和请求失败分开，给不同的下一步。",
    "tags": [
      "空状态",
      "筛选",
      "表格"
    ],
    "badge": "官方范例"
  },
  {
    "id": "figma-code-connect-mapping",
    "title": "Figma Code Connect · 代码映射",
    "kind": "doc",
    "topic": "AI 工作流",
    "source": "Figma",
    "url": "https://developers.figma.com/docs/code-connect/code-connect-ui-setup/",
    "summary": "将设计组件映射到项目里实际存在的实现，减少设计与源码脱节。",
    "usage": "仅在已有真实组件、变体和明确路径时考虑接入；小项目先直接列路径。",
    "tags": [
      "Figma",
      "设计系统",
      "AI"
    ],
    "badge": "官方文档"
  },
  {
    "id": "storybook-interaction-testing",
    "title": "Storybook · 组件交互测试",
    "kind": "doc",
    "topic": "Web 质量",
    "source": "Storybook",
    "url": "https://storybook.js.org/docs/writing-tests/interaction-testing",
    "summary": "用交互步骤与断言验证组件在具体状态中的行为。",
    "usage": "已有 Storybook 时复用故事；没有时优先复用项目浏览器测试。",
    "tags": [
      "Storybook",
      "状态",
      "验收"
    ],
    "badge": "官方文档"
  },
  {
    "id": "playwright-aria-snapshots",
    "title": "Playwright · ARIA 快照",
    "kind": "doc",
    "topic": "Web 质量",
    "source": "Microsoft Playwright",
    "url": "https://playwright.dev/docs/aria-snapshots",
    "summary": "对页面的可访问树做结构断言；不取代视觉截图或实际读屏。",
    "usage": "确认按钮角色和状态仍可读，再用键盘操作断言焦点及结果。",
    "tags": [
      "Playwright",
      "无障碍",
      "验收"
    ],
    "badge": "官方文档"
  }
];
