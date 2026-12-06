# 设计来源索引（Design Sources）

本页是 UI-Vault 的外部设计来源精选索引，整理自 2026-12-06 的 UI/UX 资源调研
（清单、Top 20 与许可证分级）。**星数为 2026 年第三方快照量级，会变动，引用时只作量级参考**；
X（Twitter）账号的代表项目以其本人发布/维护的开源项目为准，**推文原文未能逐条核验**。

使用规则先说清：

- **可直接复制**：MIT / Apache-2.0 的组件可到原站/原仓复制进自己的产品，保留 LICENSE 与版权声明。本仓 catalog 只登记索引，不打包第三方源码；少数已在本仓以**原创实现**收录的同类组件（如第三批动效组件）与原站代码无关。
- **有条件**：满足附加条件才能用，逐条看说明；本仓只借鉴形态、原创实现。
- **只参考不复制**：灵感站、逐作者授权与付费层，只能看形态与思路，禁止复制代码与素材。

其中 18 个来源已登记为 catalog 参考资产（在工作台搜名称即可）：
`uiverse`、`magic-ui`、`react-bits`、`inspira-ui`、`shadcn-ui`、`daisyui`、
`aceternity-ui`、`motion-primitives`、`cult-ui`、`animata`、`hyperui`、
`codrops`、`mobbin`、`component-gallery`、`60fps-design`、`calendarcn`、
`full-calendar-shadcn`、`beui`（第二十七轮补登记：此前各批组件以 sourceUrl 逐件引用 beUI，
本体未建参考登记，本轮补齐）。

## 一、可直接复制（MIT / Apache-2.0）

| 名称 | URL | 一句话 |
| --- | --- | --- |
| Uiverse.io | https://uiverse.io | 社区纯 CSS 小元素 7,000+，与原生栈最贴合（已登记） |
| Magic UI | https://magicui.design | MIT 动效第一选，落地页特效全（已登记） |
| Motion Primitives | https://motion-primitives.com | 克制的产品级微动效，补营销风短板（已登记，Pro 另付费） |
| Cult UI | https://www.cult-ui.com | Dynamic Island 等苹果味/AI 件，MIT（已登记） |
| HyperUI | https://www.hyperui.dev | 零 JS 纯 HTML 复制件，即贴即用（已登记） |
| Inspira UI | https://inspira-ui.com | Vue 版 Aceternity/Magic 移植，MIT（已登记） |
| shadcn/ui | https://ui.shadcn.com | 复制模式源头与注册表标准（已登记） |
| daisyUI | https://daisyui.com | 语义类名 + 主题体系，零 JS（已登记） |
| beUI | https://beui.dev | MIT 动效件，多批动效组件的形态参考（已登记，仓库 starc007/ui-components） |
| Animista / Animate.css | https://animista.net ／ https://animate.style | 纯 CSS 关键帧预设，原生项目直接用 |
| Preline UI | https://preline.co | 300+ 件 + 原生 JS 交互插件，全免费层厚道 |
| Flowbite（核心） | https://flowbite.com | 原生 JS 交互件最全（日期选择器等），Pro 另付费 |
| Fancy Components / SmoothUI | https://www.fancycomponents.dev ／ https://smoothui.dev | 实验交互原语 / 小而干净的营销段动效 |

GitHub 仓库（星数为 2026 年快照量级）：

| 仓库 | URL | 一句话 |
| --- | --- | --- |
| shadcn-ui/ui | https://github.com/shadcn-ui/ui | ~13 万星，复制模式 + 注册表，全生态源头（MIT） |
| ant-design/ant-design | https://github.com/ant-design/ant-design | ~10 万星，企业组件完备度标杆（MIT） |
| mui/material-ui | https://github.com/mui/material-ui | ~10 万星，Material 实现 + Base UI 母体（MIT） |
| saadeghi/daisyui | https://github.com/saadeghi/daisyui | ~4.3 万星，纯 CSS 语义类 + 主题（MIT） |
| chakra-ui/chakra-ui | https://github.com/chakra-ui/chakra-ui | ~4.1 万星，v3 Token 系统（MIT） |
| mantinedev/mantine | https://github.com/mantinedev/mantine | ~3.2 万星，组件 + Hooks 双全（MIT） |
| heroui-inc/heroui | https://github.com/heroui-inc/heroui | ~3.1 万星，开箱颜值最高的完整库（Apache-2.0） |
| magicuidesign/magicui | https://github.com/magicuidesign/magicui | ~2.3 万星，落地页动效标准件（MIT） |
| radix-ui/primitives | https://github.com/radix-ui/primitives | ~2 万星，无障碍原语事实标准（MIT） |
| tusen-ai/naive-ui | https://github.com/tusen-ai/naive-ui | ~1.9 万星，Vue 3 全家桶（MIT） |
| adobe/react-spectrum | https://github.com/adobe/react-spectrum | ~1.6 万星，React Aria，无障碍/国际化最深（Apache-2.0） |
| primefaces/primevue | https://github.com/primefaces/primevue | ~1.4 万星，Vue 企业件（MIT） |
| mui/base-ui | https://github.com/mui/base-ui | ~1.2 万星，新一代无样式原语，上升期（MIT） |
| uiverse-io/galaxy | https://github.com/uiverse-io/galaxy | ~1.1–1.5 万星，Uiverse 站点镜像，以站内为准（MIT） |
| unovue/inspira-ui | https://github.com/unovue/inspira-ui | ~5 千星，Vue 动效移植（MIT） |
| emilkowalski/sonner · /vaul | https://github.com/emilkowalski/sonner | Toast / Drawer 的「手感」参考实现（MIT） |
| pacocoursey/cmdk | https://github.com/pacocoursey/cmdk | ⌘K 命令面板标准实现（MIT） |
| vmnog/calendarcn | https://github.com/vmnog/calendarcn | Notion 风格周视图日历，shadcn/ui 生态（MIT，已登记） |
| yassir-jeraidi/full-calendar | https://github.com/yassir-jeraidi/full-calendar | shadcn/ui 五视图日程组件，拖拽排程（MIT，已登记） |

## 二、有条件（附加条款，逐条看清）

| 名称 | URL | 条件 |
| --- | --- | --- |
| React Bits | https://reactbits.dev | MIT + Commons Clause：可商用进产品，**禁止出售/再分发/移植分发组件本身**，须保留声明；Pro 另付费（已登记） |
| Vue Bits | https://vue-bits.dev | 同 React Bits 的 MIT + Commons Clause |
| Aceternity UI | https://ui.aceternity.com | 自定义站内条款：免费层可用于个人/商用项目，禁止转售/再分发组件本身；Pro 付费层不可用（已登记） |
| Codrops | https://tympanus.net/codrops/ | 演示代码默认 MIT（个别另注），免费素材可个人/商用但**禁再分发**，文章版权属作者（已登记） |
| Animate UI | https://animate-ui.com | 以 MIT 为主，个别来源称含 Commons Clause，入库前复核 LICENSE |
| GSAP | https://gsap.com | 免费（含原 Club 插件）但为 GreenSock 自有许可，不可改名再分发本体 |
| coss ui（原 Origin UI） | https://coss.com/ui | 来源冲突（MIT 说 vs 仓库主体 AGPL-3.0 说），未逐文件核实前按有条件/只参考处理 |
| Kokonut UI / UI Layouts / Skiper UI | https://kokonutui.com 等 | 免费组件 + 付费区块混合，逐站看条款 |

## 三、只参考不复制（灵感站、逐作者授权、付费层）

| 名称 | URL | 一句话 |
| --- | --- | --- |
| Mobbin | https://mobbin.com | 真实产品屏幕 + 完整流程头号库，付费墙，截图仅参考（已登记） |
| Refero | https://refero.design | Web+移动截图大库，另有可给 AI 读的 Refero Styles |
| The Component Gallery | https://component.gallery | 按组件横向对比各设计系统，定规范用（已登记） |
| 60fps.design | https://60fps.design | 真实产品 60fps 动效录屏，校准时长/曲线用（已登记） |
| Animata | https://animata.design | 站点称免费开源但 LICENSE 未逐一核实，保守按只参考（已登记） |
| Awwwards | https://www.awwwards.com | 获奖站看创意上限，作品版权属作者，勿当可用性范本 |
| Recent（原 Godly） | https://recent.design | 手选现代网站，追趋势最快的一档 |
| Land-book / Lapa Ninja | https://land-book.com ／ https://www.lapa.ninja | 落地页画廊，可看历史版本演变 / 按品类配色筛 |
| Page Flows / SaaSFrame | https://pageflows.com ／ https://saasframe.io | 录屏级用户流程 / SaaS 全旅程参考 |
| Collect UI | https://collectui.com | 按单个组件场景收图，抄形态前找参照 |
| Dribbble / Behance | https://dribbble.com ／ https://www.behance.net | 概念稿看风格走向，落地性打折，版权属作者 |
| CodePen | https://codepen.io | 原生实验矿场；**逐 Pen 看作者**，未标注许可证的只能借鉴思路、重写实现 |
| 21st.dev | https://21st.dev | 社区组件市场；**逐条目看作者授权**，无统一许可证 |
| 各库 Pro / 付费层 | — | Aceternity Pro、Magic UI Pro 模板、React Bits Pro、Tailwind Plus、Flowbite Pro 等，未购授权不得使用，购后也禁止再分发 |

## 四、X 值得关注的账号

> X 原站需登录，推文原文未能逐条核验；下表以公开的设计工程师名录与各账号本人发布/维护的开源项目为准。

| 账号 | 领域 | 代表项目 |
| --- | --- | --- |
| @shadcn | shadcn/ui 作者 | shadcn/ui 本体与官方注册表生态 |
| @emilkowalski | 动效手感（Linear，前 Vercel） | Sonner（Toast）、Vaul（Drawer）、animations.dev 动效课 |
| @pacocoursey | 极简交互细节（Linear） | cmdk（命令面板）、next-themes |
| @raunofreiberg | Vercel 设计工程师 | rauno.me 交互实验集、Geist 风格细节拆解 |
| @jh3yy（Jhey Tompkins） | 纯 CSS 实验 | CodePen 实验群：CSS-only 磁吸 Hover、滚动驱动动画 |
| @argyleink（Adam Argyle） | 现代 CSS 平台特性（Google） | Open Props（CSS 变量设计令牌）、linear() 弹性缓动 |
| @rauchg（Guillermo Rauch） | Vercel CEO，Web 体验/速度 | Next.js、v0 的 UI 生成范式 |
| @joshwcomeau（Josh Comeau） | CSS 心智模型教学 | 阴影系统、玻璃拟态、布局教程 |
| @adamwathan（+ @steveschoger） | Tailwind / Refactoring UI | Tailwind CSS、视觉层级/间距/配色规则 |
| @cassiecodes（Cassie Evans） | SVG / GSAP 动效 | GSAP 教程与 SVG 动画实验 |

## 维护说明

- 新增来源时先判许可证等级，再决定登记为「可复制参考 / 有条件 / 只参考」；免费层与 Pro 层分开登记。
- 星数、价格、组件数都是快照量级，写进 catalog 时注明年份，不当作实时精确数据。
- 社区件（Uiverse、CodePen 类）普遍无障碍薄弱，复用前补语义、焦点与 ARIA。
