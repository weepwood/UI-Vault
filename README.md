# UI Vault · 个人 UI 设计资产工作台

UI-Vault 仅定位为个人 UI 资产展示与 AI 参考网站：查找、真实预览、复制设计说明/Prompt/获准源码。目标项目负责适配、安装、测试。旧 Registry、Foundation 工程交付与私有研究平台停止扩展。历史资产和安全边界保留。

将喜欢的 UI 风格、组件、动效、布局和可运行 Demo 持续收藏到同一个工作台。

- [GitHub 仓库](https://github.com/weepwood/UI-Vault)
- [资产导航与整理计划](docs/ASSET-MAP.md) · [实时调参与 HTML 导出](docs/COMPONENT-PLAYGROUND.md) · [候选清单](docs/CONTROL-CANDIDATES.md)
- [Project 注册表](docs/PROJECT-REGISTRY.md)
- [预期 GitHub Pages 站点](https://weepwood.github.io/UI-Vault/)（以部署结果为准）
- [新增 Demo](docs/ADDING-DEMO.md) · [框架扩展指南](docs/EXTENDING.md) · [历史多框架资料](docs/MULTI-FRAMEWORK.md) · [架构](docs/ARCHITECTURE.md)
- [设计规范](DESIGN.md) · [改善 AI 生成 UI 的研究与开源项目](docs/AI-DESIGN-RESEARCH.md) · [当前 AI 参考流程](docs/SIMPLIFIED-WORKFLOW.md)
- 许可：原创内容依 [LICENSE](LICENSE)（MIT）；第三方素材与其授权边界见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## TypeScript 与 React 工作台

当前主工作台由 React 19 管理项目目录、分类、搜索、排序、收藏、预览工具栏、设备切换、项目详情 Dialog、设置和真实 iframe。状态和副作用通过 [src/typed/useWorkbench.ts](src/typed/useWorkbench.ts) 统一管理。[src/typed/app.ts](src/typed/app.ts) 生成的 `assets/app.js` 仅做启动与缓存版本保护。

- 真实组件和统一 React Root：`src/typed/react-workbench.tsx`、`src/typed/components/`
- 资源过滤、状态纯函数、收藏和设置存储协议继续复用 `src/typed/core/`
- 主站 CSS、Lucide 与静态构建白名单保留；旧 9 组 Chromium 截图基线仍待按实际产品变更复核
- **各独立 Demo 不迁移**：HTML/Vue/React/网页镜像继续按原路径运行并经 iframe 展示

主站维护源码放在 [src/typed/](src/typed/)，已迁移的脚本在 [scripts/typed/](scripts/typed/)。修改后运行 `npm run types:sync`，更新旧路径下的 JS、JSX、MJS、声明文件和登记 Demo 的内嵌参数协议。再用 `npm run typecheck` 核对类型与生成结果。具体映射见 [当前架构](docs/ARCHITECTURE.md)。

具体约束和后续优化见 [React 工作台架构说明](docs/REACT-MIGRATION.md)。[共享组件 CSS 与视觉回归](docs/CSS-MODULES-VISUAL.md)。

## 背景效果实验室

- [在 UI Vault 中打开](https://weepwood.github.io/UI-Vault/?asset=aurora-field)：升级为 Backdrop Studio，提供 42 种背景、实时渲染、分类搜索、配色调参、场景模板与独立代码导出。
- [设计参考与维护说明](docs/BACKGROUND-LAB.md) · [可独立打开的单文件 Demo](demos/effects/aurora-field/index.html)。
- 缩略图默认静止，悬停或开启缩略图动效时才播放；尊重系统减少动画设置和页面可见性。

## Workbench UI 组件展厅

- [在 UI-Vault 中打开组件展厅](https://weepwood.github.io/UI-Vault/?asset=workbench-components)：直接预览、点击并检查工作台原有组件。
- [组件来源、分级与统一规划](docs/COMPONENT-SYSTEM.md)：Workbench 与 UI Foundation Kit 的所有权边界、组件清单、抽取次序及交互验收标准。
- [演示代码](demos/components/workbench-system/)：六组组件示例，`demo.jsx` 通过 `src/components/` 的兼容产物渲染主站组件，样式来自 `assets/styles.css`。
- 不将多文件组件演示伪装成单文件可复制代码；原有 Foundation 源码作为参考保留，不再扩展为组件分发平台。

## 子项目 · UI Foundation Kit

- [可复用设计工具栈源码](subprojects/ui-foundation-kit/)：设计 Token、CSS 组件、Vue 示例及 React / GPUI 迁移说明。
- [在线演示](https://weepwood.github.io/UI-Vault/?asset=ui-foundation-kit) 可在 UI Vault 三栏工作台中直接预览。
- [独立 HTML](demos/experiments/ui-foundation-kit/index.html)：自包含 Demo，可离线打开。
- 从仓库根目录运行 `node --test tests/ui-foundation-kit.test.mjs` 检查 Token 构建；项目根目录 `npm run check` 也包含此项测试。

## 设计资源栏目

- [设计网站与规范索引](https://weepwood.github.io/UI-Vault/?asset=design-resource-library)：分类、搜索和跳转至原站。
- [AI UI Skills 使用手册](https://weepwood.github.io/UI-Vault/?asset=design-skill-handbook)：Skills 使用场景、官方安装命令和 Prompt 模板。
- [Chrome / Edge Flags 设置指南](https://weepwood.github.io/UI-Vault/?asset=browser-flags-guide)：按浏览器查阅实验开关、正式设置与风险说明，支持搜索、复制内部地址与配置清单。
- [Flags 指南核对记录](docs/BROWSER-FLAGS-AUDIT.md)：整理历史 Flag、有效的正式设置和仍需在实际浏览器确认的入口。
- [栏目维护说明](docs/DESIGN-RESOURCES.md) · [Skills Markdown 手册](docs/UI-SKILLS-HANDBOOK.md)。
- [UI／UX 组件设计与 AI 协作研究](docs/UI-UX-AI-RESEARCH.md)：组件状态、键盘与焦点、AI 提示词与验收。
- [UI／UX 阅读路线](docs/UI-UX-READING-PATHS.md)：把书籍与公开文章用于视觉层级、复杂组件和可用性练习。
- 资源统一维护于 `assets/design-resources/catalog.js`，不复制第三方站点素材。

## 快速开始

需要 Node ≥ 22.12。主站使用 React 19 和 esbuild，先运行 `npm ci`。`npm run dev`、`npm run build` 和 `npm run check` 还需要 Python 生成网页字体子集。CI 使用 Python 3.12，以下命令在 Linux 上可将 `python` 换成 `python3`。

```bash
npm ci
python -m pip install -r scripts/requirements-fonts.txt
npm run dev                  # http://localhost:4173
npm run new:demo -- components magnetic-button 磁吸按钮
npm run new:reference -- ui-demo https://github.com/example/repo 参考设计
npm run catalog:sync
npm run types:sync            # 从 TS 源码生成兼容产物
npm run typecheck             # 严格检查源码、兼容声明和生成结果
npm run check:fast            # 类型检查 + 校验 + 测试 + 设计审计 + lint（本地迭代）
npm run check                 # 完整本地检查，额外含构建与发布目录检查
```

`npm run dev` 只监听本机回环地址，可用 `localhost` 或 `127.0.0.1` 访问。开发时下载独立 Demo ZIP 会按当前资产登记的文件即时打包，不读取旧的 `dist` 目录。

## 架构原则

- `catalog/projects/<id>.json` 和 `catalog/assets/<id>.json` 分别维护来源项目与资产，用 `projectId` 关联
- `content/projects.json`、`content/assets.json`（完整清单）、`content/assets.index.json`（首屏索引）、16 个 `content/assets.detail-NN.json` 详情分片和 `content/search-pinyin.json` 由 `npm run catalog:sync` 同步生成，禁止手动编辑
- `assets/react-workbench.js`、`assets/chunks/*.js`：esbuild 构建的主工作台入口与按需拆分块（构建产物不入库；首屏主包 gzip 预算 ≤ 150 KiB）
- `content/categories.json`：动态注册导航与类别
- `demos/`：独立可运行页面，支持不同 UI 技术栈
- `src/typed/core/`：检索、渲染和收藏模块
- `scripts/`：Demo 生成、结构校验、目录构建
- `tests/`：纯函数与资产契约回归测试

小型原创 Demo 直接保存可运行代码；大型独立项目只保存引用与说明。「复制给 AI」提供当前版本说明与明确获准的参考源码；只有满足独立运行条件的单文件 Demo 才可标记为可独立复制。不能复制第三方代码后冒充原创。

## 检查与构建

| 适用场景 | 执行命令 | 检查范围 |
| --- | --- | --- |
| 日常迭代 | `npm run check:fast` | 类型与生成一致性、资产协议、Node 测试、设计审计和 ESLint |
| 完整本地检查 | `npm run check` | 包含快速检查的全部项目，另执行 `npm run build` 和 `node scripts/check-dist.mjs` |
| 正式发布的浏览器验收 | 构建完成后另跑 `npm run visual:test` 和 `python scripts/release-browser-audit.py` | Chromium 视觉与交互回归、WebKit 冒烟、axe 无障碍检查和报告复核 |
| 本地资产与附加版本巡检 | 构建后运行 `npm run demos:audit` | 离线沙箱检查 320、390、768、1024、1440 宽度的页面溢出、运行异常、减少动效和部分键盘交互 |

可用 `npm run demos:audit -- animated-breadcrumb screenshot-beautify-lab --browser webkit` 单独检查资产，用 `资产 ID/版本 ID` 指定版本。使用 `--standalone` 可检查单独打开页面时的布局，跳过仅适用于嵌入预览的交互。加 `--reveal` 可逐屏滚动网站风格和 Landfolio 示例，检查滚动到底、延迟内容、横向溢出和缺失的页内锚点，并点击可见的导航链接检查标题遮挡。报告中的 `scrolled` 记录滚动检查次数，`anchors` 记录导航点击次数。加 `--axe 1024` 扫描对应宽度并报告问题。嵌入预览可同时加 `--axe-after-actions` 扫描 320px 交互结束时的界面，`actionScanned` 与 `actionAffected` 分别统计扫过及有问题的入口数。加 `--strict-axe` 后，任一阶段的违规均使本次命令失败。报告写入 `visual-output/demo-previews.json`。巡检禁止访问外网，外部字体使用本机回退。自动化的首屏检查不能覆盖每个操作状态，交互用例见报告中的 `interactions`。

聚焦操作路径时可运行 `npm run demos:audit -- --interactions-only --axe 320 --axe-after-actions --strict-axe`，再加 `--browser webkit --scheme dark` 复查另一种浏览器和配色。该模式仅检查 `scripts/preview_checks/` 登记的嵌入入口，默认宽度为 320px。每次操作完成后再次检查布局、运行异常和减少动效，次数单列在 `actionLayouts`，不重复计入初始的 `layouts`。

前两条命令都不运行发布浏览器验收。浏览器环境需安装 [视觉测试依赖](scripts/requirements-visual.txt) 及 Playwright 的 Chromium 和 WebKit，具体步骤见 [发布工作流](.github/workflows/deploy.yml)。不要自动接受新基线。axe 报告中的非阻断项仍需逐项复核。

静态构建先在同一文件系统的临时目录内生成页面与既有独立 Demo 下载包，全部构建步骤成功后才替换 `dist/`。构建步骤报错会保留上一份产物。单独执行 `npm run build` 时，还需运行 `node scripts/check-dist.mjs` 检查产物。发布切换被中断时，先确认没有其他构建在运行，再检查 `dist.publish-lock/` 与 `.ui-vault-build-*/previous/`。若 `dist/` 缺失，先恢复备份再清理遗留锁。

资产与项目元数据报错会标注实际文件及字段路径（例如 `catalog/assets/example.json: Schema /sourceFiles/0/path`）。先修复源文件，再运行 `npm run catalog:sync`；任一源文件校验失败时，不重写现有清单。

新增 Demo、登记参考与清单同步共用写入锁。遇到已有文件不会覆盖；新增失败只清理本次创建的文件。若命令被强制结束而留下 `.catalog-write-lock/`，先确认没有写入命令在运行，并核对现有登记及清单备份，再清理锁并运行校验。

日常 PR 执行快速检查，高风险变更按路径增加构建、Chromium 或完整验收。手动 full、`v*` 标签及 main 版本升级触发完整 Linux 与浏览器验收。普通 main 合并执行必要校验、构建与部署。[Windows 本地环境检查](.github/workflows/windows-dev-check.yml) 仅手动触发，不参与合并或发布门禁。详见 [仓库治理](docs/REPOSITORY-GOVERNANCE.md)。

构建产物为 `dist/`，使用发布白名单，避免公开 `catalog/`、`scripts/`、`tests/` 等内部目录。保持资产 ID、原有 `demos/.../index.html` 路径和浏览器收藏兼容。

首次 Pages 启用如未完成，请在 Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**。

## 设计质量检查（v0.4）

在 Impeccable、Jakub Krehel Skills、Emil Kowalski Skills、Anthropic Frontend Design 和 Vercel Web Interface Guidelines 的原则下，补充了响应式 Demo 预览、收藏交互稳定性及颜色对比度检查。

```bash
npm run design:audit    # 自动检查语义色对比度与基础交互规范
npm run check           # 完整本地检查，浏览器验收另跑
```

新增加的资产详情支持手机 / 平板 / 桌面预览宽度以及直达资源链接。详见 [开源设计工程工作流](docs/OPEN-SOURCE-DESIGN-WORKFLOW.md)。

这些方法已直接落实到仓库代码与审查规范，但没有将第三方 Skills 源码打包进产品。

- **跨仓资源入口**：侧栏新增专属筛选，收录公开 GitHub 仓库的设计案例与运行 Demo。暖色扁平组件体系内嵌 [Gr8r Studio 展示站](https://weepwood.github.io/gr8r-studio-ui/)，并保留其源仓与关键源码链接。

## 手工精选 · 可逐个精调的 UI 实验

侧栏“手工精调”只显示已经在 UI-Vault 本地落地、带有明确调参目标的独立实验；这和批量收录外部仓库链接不同。

首批新增：
- **任务工作台**：从 gr8r-studio-ui 提炼任务列表/看板、密度、主题与状态反馈。
- **桌面 Shell**：参考 Tauri-Desktop-Kit（分栏）和 s2u（键盘命令面板），实现可拖动检查器与工作区。
- **消息动效实验**：参考 Motion-Lab 实现消息飞入、手势回复、表情反馈、时间曲线与减少动画。

均为独立原生 HTML/CSS/JS，可以单独打开和手动修改。每项具有 `curationStage`、`tuningPoints` 和关键源码来源；不会自动扫描仓库、自动同步或覆盖你已经打磨的 UI。

[逐项精调指南](docs/CURATED-LABS.md) · [在仓库中查看实验目录](demos/curated/)

## 图标系统

主站使用 [Lucide](https://lucide.dev/) 本地 SVG sprite，不通过 CDN 加载，也不依赖第三方 npm 包。侧栏、搜索、收藏、详情预览、操作按钮及站点标识使用一致的线性图标；已独立实现的 Demo 保留各自设计风格。参见 [图标规范与许可](docs/ICONOGRAPHY.md)。


**独立 Demo 的 Lucide 图标补充**：任务工作台、Desktop Shell、消息动效、编辑器布局、暖色工作台与旧版玻璃卡片 Demo 使用内嵌官方 Lucide SVG；UI Vault 当前的玻璃材质入口链接至独立维护的 [Glass Lab](https://github.com/weepwood/glass-lab)。Frame Lab 和极光背景保留在本站独立运行；[Emboss Lab](https://github.com/weepwood/Emboss-Lab) 由源仓维护，本站内嵌其 [GitHub Pages 页面](https://weepwood.github.io/Emboss-Lab/)，并保留源代码链接。详见 [图标规范](docs/ICONOGRAPHY.md)。

**侧边栏与全局搜索：** 桌面浏览器鼠标悬停左上角 UI Vault 图标可收缩或展开导航，状态会在本地保存。侧栏在两种状态下都只保留固定尺寸的搜索图标；点击后居中显示 Command Palette，全局快捷键 `Ctrl/⌘ + K` 与 `/` 同样可打开。面板包含搜索结果、分组、键盘导航、最近打开及空态。**输入搜索不会修改第二栏目录的筛选、排序、列表或 iframe**，只有选中结果才打开对应项目。移动端也使用同一中央搜索面板。

## 来源与预览状态

项目来源仅用于资产组织和链接；旧项目状态管理页已退出主站，历史 `?view=operations` 链接回到资产展示。保留离线预览证据与真实加载/失败反馈，不将 HTTP 200、iframe load 或 CI 成功视为完整交互、部署成功的证据。旧运维说明见 [历史运维契约](docs/PROJECT-OPERATIONS.md)，不再要求配置状态采集服务。

来源 Project 与 Asset 保持独立登记，以 `projectId` 分组。实际数量以生成的 `content/assets.json` 为准；原有链接、收藏和独立预览保留。详情可查看来源、设计指南及获准源码，不再查询项目 Actions/部署状态。

## 独立 Demo 与原有下载包

- 外部 React、Vue 等项目继续使用独立 GitHub 仓库与各自 CI，UI-Vault 仅通过受限 iframe 预览。
- 源码弹窗对 GitHub 外部项目提供**完整仓库 ZIP**入口（快照，不包括版本历史；如为子目录资源仍下载整仓）。
- 对人工确认文件完整、许可明确的本地 Demo，使用 `bundleFiles` 生成**可脱离 UI-Vault 的静态 ZIP**。单文件和多文件包的统计见 [组件展示与调参](docs/COMPONENT-PLAYGROUND.md#源码登记与交付标签)。
- `sourceFiles` 是代码浏览清单，`bundleFiles` 是独立交付清单，两者不应混淆；未确认的第三方素材不自动打包。
- 现有 Foundation Token 仅作可选参考；目标项目自行选择既有组件和框架，不要求发布 Registry、统一工程包或宿主认证。

完整原则与示例见 [多框架项目管理规范](docs/MULTI-FRAMEWORK.md)。

## 当前工作台结构

- **三栏**：导航与设置 / 项目目录 / 常驻 iframe 预览；移动端按需展开目录。
- **统一 React 运行态**：`src/typed/useWorkbench.ts` 是 UI 状态协调点，`src/typed/components/` 负责交互组件，`src/typed/core/` 保存纯逻辑。
- **独立 Demo**：HTML、Vue、React 等项目保持自身技术栈；跨仓项目以受限 iframe 预览，失败时保留原站链接。
- **资产协议**：`catalog/assets/*.json` 是唯一事实来源；权限通过 `previewCapabilities` 显式声明，`copyable` 只用于自包含单文件 HTML。
- **验证**按[检查与构建](#检查与构建)分层执行。

## 工程协作与维护

- [当前架构](docs/ARCHITECTURE.md) · [扩展指南](docs/EXTENDING.md) · [添加 Demo](docs/ADDING-DEMO.md)
- [贡献流程](CONTRIBUTING.md) · [安全政策](SECURITY.md) · [第三方来源与授权](THIRD_PARTY_NOTICES.md) · [变更记录](CHANGELOG.md)
- [v0.15.0 发行说明](docs/releases/v0.15.0.md) 列出六个单文件演示、十二项开源参考和主要交互改进。
- [v0.14.1 历史版本补记](docs/releases/v0.14.1.md) 记录 Git 标签与合入提交的差异。正式发布和验收结果尚未核实。
- [工程路线图](docs/ROADMAP.md) · [分支治理与发布设置](docs/REPOSITORY-GOVERNANCE.md)
- `npm run link:check`：在联网环境中核查已登记的外部演示链接，结果写入 `link-report.json` 和 `link-report.md`；定期工作流仅报告，不阻止部署。

根目录没有对所有第三方素材作统一开源授权；不同资产的使用范围应以原始许可与仓库说明为准。
