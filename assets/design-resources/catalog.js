// UI Vault 设计资源唯一数据源：可添加资源，不嵌入第三方代码。
// kind: skill | doc | site | tool | book
window.UI_VAULT_DESIGN_RESOURCES = [
  {
    "id": "website-designs-lemke",
    "title": "website_designs · Chris Lemke",
    "kind": "site",
    "topic": "网页设计",
    "source": "Chris Lemke",
    "url": "https://chrislemke.github.io/website_designs/",
    "summary": "300 余种网页设计风格的完整画廊（MIT）：从包豪斯、拟物到 Y2K、合成波，每种风格一个可运行整页示例，源码在 GitHub 仓库 chrislemke/website_designs。",
    "usage": "UI-Vault 只精选收录其中 24 个代表风格为本地资产；找其余风格时直接来原站浏览，需要源码去仓库取。",
    "tags": ["画廊", "风格", "整页示例"],
    "badge": "画廊"
  },
  {
    "id": "landfolio",
    "title": "Landfolio · ctlsim",
    "kind": "site",
    "topic": "网页设计",
    "source": "ctlsim",
    "url": "https://ctlsim.github.io/landfolio/",
    "summary": "80 余种落地页视觉主题画廊（MIT）：按场景与材质组织（学术、极地、烘焙、电路板、水彩等），每种主题一个完整落地页，源码在 GitHub 仓库 ctlsim/landfolio。",
    "usage": "UI-Vault 只精选收录其中 12 个代表主题为本地资产；找其余主题时直接来原站浏览，需要源码去仓库取。",
    "tags": ["画廊", "落地页", "主题"],
    "badge": "画廊"
  },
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
  },
  {
    "id": "refactoring-ui-book",
    "title": "Refactoring UI",
    "kind": "book",
    "topic": "视觉层级",
    "source": "Adam Wathan、Steve Schoger",
    "url": "https://refactoringui.com/",
    "summary": "从开发者角度讲视觉层级、间距、排版与配色，用具体对比解释取舍。",
    "usage": "先用字号、字重和留白把主信息排清楚，再决定哪些地方确实需要颜色或边框。",
    "tags": [
      "书籍",
      "层级",
      "间距",
      "排版"
    ],
    "badge": "作者书页"
  },
  {
    "id": "practical-ui-book",
    "title": "Practical UI",
    "kind": "book",
    "topic": "视觉层级",
    "source": "Adham Dannaway",
    "url": "https://www.practical-ui.com/",
    "summary": "用组件实例讲颜色、排版、间距和易用性，适合逐条复查局部界面。",
    "usage": "拿同一张卡片检查分组、动作强弱、长标题和状态是否仍易读，不套整套样式。",
    "tags": [
      "书籍",
      "视觉",
      "组件",
      "可用性"
    ],
    "badge": "作者书页"
  },
  {
    "id": "designing-interfaces-book",
    "title": "Designing Interfaces · 第 3 版",
    "kind": "book",
    "topic": "组件",
    "source": "Jenifer Tidwell、Charles Brewer、Aynne Valencia",
    "url": "https://www.oreilly.com/library/view/designing-interfaces-3rd/9781492051954/",
    "summary": "面向屏幕产品的交互模式参考书，适合比较组织内容、导航与操作方式。",
    "usage": "先判断列表、卡片还是表格更适合当前任务，再查具体控件的行为规则。",
    "tags": [
      "书籍",
      "交互模式",
      "导航",
      "表格"
    ],
    "badge": "出版社目录"
  },
  {
    "id": "design-of-everyday-things-book",
    "title": "The Design of Everyday Things · 修订扩充版",
    "kind": "book",
    "topic": "产品体验",
    "source": "Don Norman",
    "url": "https://jnd.org/books/the-design-of-everyday-things-revised-and-expanded-edition/",
    "summary": "从日常产品解释用户如何发现操作、形成预期并理解反馈。",
    "usage": "检查复制、删除或保存前是否知道会发生什么，执行后是否能看懂真实结果。",
    "tags": [
      "书籍",
      "设计心理学",
      "反馈",
      "防错"
    ],
    "badge": "作者书页"
  },
  {
    "id": "dont-make-me-think-book",
    "title": "Don’t Make Me Think · 第 4 版",
    "kind": "book",
    "topic": "产品体验",
    "source": "Steve Krug",
    "url": "https://www.stevekrug.com/dont-make-me-think/",
    "summary": "从扫读、导航和可用性测试理解怎么降低陌生界面的理解成本。",
    "usage": "检查新用户能否不看手册找到组件说明，并区分复制提示词和复制源码。",
    "tags": [
      "书籍",
      "可用性",
      "导航",
      "任务测试"
    ],
    "badge": "作者书页"
  },
  {
    "id": "forms-that-work-book",
    "title": "Forms that Work",
    "kind": "book",
    "topic": "组件",
    "source": "Caroline Jarrett、Gerry Gaffney",
    "url": "https://www.oreilly.com/library/view/forms-that-work/9780080948485/",
    "summary": "把表单当作一段与用户的对话，先梳理提问、顺序和理解，再处理界面。",
    "usage": "审查字段为什么必要、用什么词提问、填写失败后能否继续。",
    "tags": [
      "书籍",
      "表单",
      "信息架构",
      "错误恢复"
    ],
    "badge": "书籍目录"
  },
  {
    "id": "nng-complex-ui-heuristics",
    "title": "NN/G · 复杂界面的可用性启发式",
    "kind": "doc",
    "topic": "产品体验",
    "source": "Nielsen Norman Group",
    "url": "https://www.nngroup.com/articles/usability-heuristics-complex-applications/",
    "summary": "用复杂应用中的例子说明状态可见性、效率、识别优先和错误恢复。",
    "usage": "评审高密度工作台时，先看下一步是否清晰，而不是先讨论阴影或圆角。",
    "tags": [
      "启发式",
      "工作台",
      "任务流"
    ],
    "badge": "研究机构文章"
  },
  {
    "id": "carbon-data-table-guide",
    "title": "Carbon · 数据表格设计与批量操作",
    "kind": "doc",
    "topic": "组件",
    "source": "IBM Carbon Design System",
    "url": "https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines",
    "summary": "从行高、工具栏、排序到批量操作模式，讨论高密度数据表格。",
    "usage": "给批量操作写明作用范围；筛选前后核对选中计数和实际影响的对象。",
    "tags": [
      "表格",
      "密度",
      "批量操作",
      "排序"
    ],
    "badge": "官方指南"
  },
  {
    "id": "w3c-apg-table",
    "title": "WAI-ARIA APG · Table",
    "kind": "doc",
    "topic": "组件",
    "source": "W3C / APG",
    "url": "https://www.w3.org/WAI/ARIA/apg/patterns/table/",
    "summary": "区分展示性的表格结构和需要组合键盘导航的交互网格。",
    "usage": "主要任务是阅览、比较及使用少量独立控件时，先评估原生表格。",
    "tags": [
      "语义",
      "表格",
      "键盘"
    ],
    "badge": "官方指南"
  },
  {
    "id": "w3c-apg-grid",
    "title": "WAI-ARIA APG · Grid",
    "kind": "doc",
    "topic": "组件",
    "source": "W3C / APG",
    "url": "https://www.w3.org/WAI/ARIA/apg/patterns/grid/",
    "summary": "定义可按方向键导航的组合式网格，涵盖焦点管理和常见操作。",
    "usage": "确实需要单元格导航或编辑时才选 Grid；不要因为用了 CSS Grid 就添加 ARIA grid。",
    "tags": [
      "Grid",
      "单元格",
      "焦点",
      "键盘"
    ],
    "badge": "官方指南"
  },
  {
    "id": "baymard-inline-validation",
    "title": "Baymard · 行内校验何时出现",
    "kind": "doc",
    "topic": "产品体验",
    "source": "Edward Scott / Baymard Institute",
    "url": "https://baymard.com/research-articles/inline-form-validation",
    "summary": "公开电商可用性研究：避免在用户尚未填完时急着报错，修正后移除过时错误。",
    "usage": "用于提出本项目的校验时机假设；不把电商研究比例套用到工作台。",
    "tags": [
      "表单",
      "行内校验",
      "错误恢复"
    ],
    "badge": "公开研究"
  },
  {
    "id": "govuk-usability-testing",
    "title": "GOV.UK · 主持式可用性测试",
    "kind": "doc",
    "topic": "产品体验",
    "source": "GOV.UK Service Manual",
    "url": "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing",
    "summary": "借助任务和现场观察理解用户在哪里卡住；测试任务不提示操作路径。",
    "usage": "请参与者从空白入口完成任务，记录首次误点、是否提示过、有没有误判为完成。",
    "tags": [
      "用户研究",
      "任务测试",
      "可用性"
    ],
    "badge": "官方手册"
  },
  {
    "id": "hax-efficient-correction",
    "title": "Microsoft HAX · 让用户能纠正 AI",
    "kind": "doc",
    "topic": "AI 工作流",
    "source": "Microsoft Research",
    "url": "https://www.microsoft.com/en-us/haxtoolkit/guideline/support-efficient-correction/",
    "summary": "为使用 AI 的终端用户保留编辑、修正与恢复途径。",
    "usage": "设计 AI 建议或预览时，让用户能先编辑再应用，取消或撤回时保留原状态。",
    "tags": [
      "人机交互",
      "AI",
      "撤销",
      "编辑"
    ],
    "badge": "官方指南"
  },
  {
    "id": "openai-frontend-workflow",
    "title": "OpenAI · 以真实内容和浏览器改进 AI 前端",
    "kind": "doc",
    "topic": "AI 工作流",
    "source": "OpenAI Developers",
    "url": "https://developers.openai.com/blog/designing-delightful-frontends-with-gpt-5-4",
    "summary": "用真实内容、明确视觉参考和渲染结果给 AI 反馈，而不只看初稿。",
    "usage": "把实际数据、现用 Token 和浏览器验收给 AI；不要照搬营销页的布局限制。",
    "tags": [
      "AI",
      "视觉参考",
      "真实内容",
      "浏览器"
    ],
    "badge": "官方文章"
  },
  {
    "id": "magic-ui",
    "title": "Magic UI",
    "kind": "site",
    "topic": "组件",
    "source": "Magic UI",
    "url": "https://magicui.design",
    "summary": "基于 React、Tailwind 与 Motion 的动效组件库：跑马灯、Bento 网格、文字特效、发光按钮等，源码可直接复制进项目。",
    "usage": "给落地页和产品页找现成动效组件时先来这里，复制源码后按自己 Token 调整。",
    "tags": [
      "React",
      "Tailwind",
      "动效",
      "落地页"
    ],
    "badge": "源码"
  },
  {
    "id": "aceternity-ui",
    "title": "Aceternity UI",
    "kind": "site",
    "topic": "组件",
    "source": "Aceternity",
    "url": "https://ui.aceternity.com",
    "summary": "视觉冲击力强的 React 组件库：聚光灯、动态背景、3D 卡片、Hero 大区块，shadcn 风格的复制粘贴模式。",
    "usage": "需要吸睛的首屏和背景效果时来挑，挑完注意控制动效强度，别盖过内容。",
    "tags": [
      "React",
      "Tailwind",
      "Hero",
      "背景"
    ],
    "badge": "源码"
  },
  {
    "id": "react-bits",
    "title": "React Bits",
    "kind": "site",
    "topic": "组件",
    "source": "React Bits",
    "url": "https://reactbits.dev",
    "summary": "创意动效组件集合：动画背景、文字动画和交互小组件，提供 CSS 与 Tailwind 两种版本。",
    "usage": "想给页面加一点不落俗套的动效点缀时来翻，单个组件粒度小、好摘取。",
    "tags": [
      "React",
      "动效",
      "背景",
      "文字动画"
    ],
    "badge": "源码"
  },
  {
    "id": "21st-dev",
    "title": "21st.dev",
    "kind": "site",
    "topic": "组件",
    "source": "21st.dev",
    "url": "https://21st.dev",
    "summary": "社区驱动的 React 组件集市，按组件类型浏览真实作者发布的组件，可预览效果并复制代码。",
    "usage": "官方组件库里没有的长尾组件（特殊卡片、定价表、时间线）来这里淘。",
    "tags": [
      "React",
      "社区",
      "组件市场"
    ],
    "badge": "社区"
  },
  {
    "id": "hyperui",
    "title": "HyperUI",
    "kind": "site",
    "topic": "组件",
    "source": "HyperUI",
    "url": "https://www.hyperui.dev",
    "summary": "免费的 Tailwind 区块库，纯 HTML 即可用：营销区块、表单、导航、弹窗等，无需 React。",
    "usage": "做静态页或非 React 项目时，直接复制 HTML 区块改文案即可。",
    "tags": [
      "Tailwind",
      "HTML",
      "区块",
      "免费"
    ],
    "badge": "源码"
  },
  {
    "id": "origin-ui",
    "title": "Origin UI",
    "kind": "site",
    "topic": "组件",
    "source": "Origin UI",
    "url": "https://originui.com",
    "summary": "打磨精细的 React 表单与输入类组件：各类输入框、选择器、开关和通知，基于 Radix 与 Tailwind。",
    "usage": "表单密集的产品页来这里找输入控件的完成度参考和源码。",
    "tags": [
      "React",
      "表单",
      "输入",
      "Radix"
    ],
    "badge": "源码"
  },
  {
    "id": "uiverse",
    "title": "Uiverse",
    "kind": "site",
    "topic": "组件",
    "source": "Uiverse 社区",
    "url": "https://uiverse.io",
    "summary": "社区共创的小组件库：按钮、加载动画、开关、卡片等，纯 CSS / Tailwind 代码可直接取用。",
    "usage": "找单个小控件的灵感和现成代码时来逛，按热度排序挑完成度高的。",
    "tags": [
      "CSS",
      "社区",
      "小组件",
      "按钮"
    ],
    "badge": "社区"
  },
  {
    "id": "awwwards",
    "title": "Awwwards",
    "kind": "site",
    "topic": "网页设计",
    "source": "Awwwards",
    "url": "https://www.awwwards.com",
    "summary": "全球最知名的网页设计奖项画廊，评审按设计、可用性、创意和内容打分，可按类型、技术和颜色筛选。",
    "usage": "找前沿视觉方向和交互野心时看获奖站；注意其作品偏视觉表现，产品 UX 模式别直接照搬。",
    "tags": [
      "画廊",
      "获奖站",
      "视觉",
      "趋势"
    ],
    "badge": "画廊"
  },
  {
    "id": "collect-ui",
    "title": "Collect UI",
    "kind": "site",
    "topic": "网页设计",
    "source": "Collect UI",
    "url": "https://collectui.com",
    "summary": "按单个组件类型收集的设计画廊：注册表单、定价表、404 页、导航等，每日更新。",
    "usage": "只差某一个组件的设计参考时，按类型直达，不用翻整站案例。",
    "tags": [
      "画廊",
      "组件",
      "灵感"
    ],
    "badge": "画廊"
  },
  {
    "id": "component-gallery",
    "title": "The Component Gallery",
    "kind": "site",
    "topic": "网页设计",
    "source": "The Component Gallery",
    "url": "https://component.gallery",
    "summary": "把各大真实设计系统里的同类组件并排汇总，适合看同一组件在不同系统中的命名与形态。",
    "usage": "定组件清单和命名规范时来对照主流设计系统的做法。",
    "tags": [
      "画廊",
      "设计系统",
      "组件对照"
    ],
    "badge": "画廊"
  },
  {
    "id": "lapa-ninja",
    "title": "Lapa Ninja",
    "kind": "site",
    "topic": "网页设计",
    "source": "Lapa Ninja",
    "url": "https://www.lapa.ninja",
    "summary": "七千多个落地页的全页截图画廊，可按类别、颜色和风格筛选。",
    "usage": "做落地页前先看同品类的结构与排版套路，再定自己的版式。",
    "tags": [
      "画廊",
      "落地页",
      "全页截图"
    ],
    "badge": "画廊"
  },
  {
    "id": "page-flows",
    "title": "Page Flows",
    "kind": "site",
    "topic": "网页设计",
    "source": "Page Flows",
    "url": "https://pageflows.com",
    "summary": "真实产品的用户流程录屏库：注册、结账、引导等完整流程带注释，可对照各家做法。",
    "usage": "设计多步流程时看真实产品怎么串页面，比静态截图更接近实际体验。",
    "tags": [
      "画廊",
      "用户流程",
      "录屏",
      "真实产品"
    ],
    "badge": "画廊"
  },
  {
    "id": "css-design-awards",
    "title": "CSS Design Awards",
    "kind": "site",
    "topic": "网页设计",
    "source": "CSSDA",
    "url": "https://www.cssdesignawards.com",
    "summary": "侧重 CSS 与前端实现质量的网页设计奖项画廊，按 UI、UX 与创新打分。",
    "usage": "想看视觉与前端完成度兼备的站点时来这里，和 Awwwards 互为补充。",
    "tags": [
      "画廊",
      "获奖站",
      "CSS"
    ],
    "badge": "画廊"
  },
  {
    "id": "designs-here",
    "title": "designs.here",
    "kind": "site",
    "topic": "组件",
    "source": "designs.here",
    "url": "https://designs.here/",
    "summary": "理念与 UI Vault 高度一致的设计库：统一视觉风格的组件、整页区块与动态背景逐个展示，每件都提供可复制的代码（React + HTML）、Figma 与一句给 AI 的提示词；另有面向编码 Agent 的 MCP 与设计 Skill，Agent 可按名取用设计。免费层免账号，Pro 为一次性付费。",
    "usage": "想看「展示 + 可复制代码 + AI 提示词」三件套怎么组织时先看它；按场景打包（如 Build a dashboard 一句提示词配 12 件设计）的做法也值得借鉴。",
    "tags": [
      "组件库",
      "区块",
      "AI",
      "可复制"
    ],
    "badge": "源码"
  },
  {
    "id": "w3c-clipboard-write-text",
    "title": "W3C · Clipboard API 写入",
    "kind": "doc",
    "topic": "Web 质量",
    "source": "W3C",
    "url": "https://www.w3.org/TR/clipboard-apis/#dom-clipboard-writetext",
    "summary": "异步剪贴板写入的完成与拒绝条件。",
    "usage": "分别对「复制给 AI」和「复制源码」断言实际写入内容；权限拒绝时给出可手动复制的原文，不显示成功。",
    "tags": [
      "剪贴板",
      "错误恢复",
      "交互验收"
    ],
    "badge": "W3C 规范"
  },
  {
    "id": "wcag-status-messages",
    "title": "W3C · WCAG 状态消息",
    "kind": "doc",
    "topic": "Web 质量",
    "source": "W3C WAI",
    "url": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html",
    "summary": "解释怎样让辅助技术感知状态变化，且不必转移焦点。",
    "usage": "用可播报的状态消息说明复制了哪种内容；正常反馈不抢焦点，键盘仍能从原按钮继续。",
    "tags": [
      "无障碍",
      "状态消息",
      "键盘"
    ],
    "badge": "官方指南"
  },
  {
    "id": "aria-apg-tabs",
    "title": "W3C APG · 标签页交互",
    "kind": "doc",
    "topic": "组件",
    "source": "W3C WAI",
    "url": "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/",
    "summary": "标签页的焦点、选中状态、面板关系和键盘规则；区分自动与手动激活。",
    "usage": "预览或源码面板存在明显加载延迟时优先手动激活；验证快速切换后复制的仍是当前资产的指定内容。",
    "tags": [
      "标签页",
      "键盘",
      "焦点"
    ],
    "badge": "官方指南"
  }
];
