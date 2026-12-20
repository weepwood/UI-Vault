# UI-Vault 复用 Registry（第一阶段）

> **状态（2026-12-20）：已冻结，仅作历史记录。** 本文档描述的复用 Registry 的安装与版本交付已随 [ROADMAP](ROADMAP.md) 的 2026-12-04 决定停止推进，不参与主站交互或默认构建。对应实现与证据按原样保留在仓库中（见 [架构说明](ARCHITECTURE.md)“已冻结、仅保留的子系统”），不要据此新增功能，也不要把其中的任务、分支或 CI 状态当作当前指令。

只将 UI Foundation Kit 的 MIT 原创基础文件交付为静态 Registry，不复制第三方仓库，不发布主站业务组件，不建设个人研究或双预览工作台。

## 已发布站点的入口

`registry/index.json` 相对于 UI-Vault 站点根目录。每项的 `path` 相对于该索引目录。构建后可下载：

| ID | 内容 | 依赖 |
| --- | --- | --- |
| foundation-tokens | 原始 JSON、CSS、TypeScript、Rust、生成 JSON 和 LICENSE | 无 |
| foundation-base | base.css | foundation-tokens |
| foundation-components | components.css、INTEGRATION.md | foundation-base |

协议：`ui-vault-foundation-registry`，protocolVersion 1。每个 item 包含 Foundation 版本、显式依赖、许可、文件相对路径、UTF-8 内容和 SHA-256。按依赖顺序取文件，保留原始相对路径及 LICENSE。复制入目标项目后无需在线依赖 UI-Vault。此协议不是 shadcn Registry；目前提供本地安装 CLI 与独立验收的 React/Vue 源码适配器（见下文），不自动安装运行时依赖。

`npm run build` 先执行现有 Foundation Token 生成脚本，再生成 `dist/registry/`，`node scripts/check-dist.mjs` 校验内容与源文件一致。开发时可以直接查看构建目录，普通 dev 服务器不生成 Registry。

项目说明/源码中可导出当前资产的复用清单：明确区分单 HTML、独立 ZIP、源码参考、外部项目。文件列表不等于完整工程；外部仓库快照不代表商业许可。清单使用站点根目录相对路径，不包含未登记的本地文件内容。

后续：提供可交互 Token 浏览及导出，逐项验证独立 Demo 的依赖闭包，最后再考虑经过真正跨项目验收的框架组件安装入口。

## 框架源码快照（第二阶段）

新增 foundation-react-button 与 foundation-vue-button，依赖 foundation-components，登记目标运行时范围及源文件哈希。React 按钮采用原生 button；Vue 复用现有 Vue 3 示例的 UiButton.vue，均使用同一 Foundation CSS，不提供自研复杂交互。目标项目仍负责安装框架、构建、运行验收；不等于 shadcn CLI 安装包。ZIP 的 MANIFEST.json 列出入口、许可说明、实际文件字节数和 SHA-256（不包括清单自身）。

第二轮：`scripts/lib/registry-install.mjs` 提供依赖闭包、循环检查、文件哈希、路径冲突与排他安装；测试复制 React/Vue 文件并独立打包 React 适配器（React 运行时仍由目标项目提供）。Vue 编译及真实交互仍待验证。

独立运行验收入口：`.github/workflows/registry-runtime.yml`。仅相关文件变更触发，使用临时安装目录真实编译 React JSX 和 Vue SFC，随后 Chromium 检查原生按钮行为；不将测试站点发布为正式资产。Vue 直接依赖固定版本，传递依赖锁文件由本次运行产物留存。

#99 独立 React/Vue Button 验收 45406085215 成功；新增 Input/Switch 原生适配器待独立运行检查。复杂 Tabs/Dialog 优先采用 Radix/Reka，尚未引入未锁定依赖。

安装 CLI（在仓库根目录，先完成构建）：`node scripts/install-registry.mjs dist/registry /path/to/project foundation-react-input foundation-react-switch`。源目录必须是用户信任的本地 Registry；哈希检测内容一致性，不证明远端身份。目标目录排他创建，生成 REGISTRY-LOCK.json 固定版本、请求模块与文件哈希。Vue 对应 foundation-vue-input、foundation-vue-switch；框架依赖由目标工程安装，仍需通过独立验收。

复杂原语候选：foundation-react-primitives / foundation-vue-primitives，各包含 Tabs、Dialog、Select、Popover，分别声明 radix-ui@1.4.3 与 reka-ui@2.10.1，保留共享 Token/CSS 与各自许可证。独立 CI 安装固定直接版本并保留传递依赖锁文件；目标工程需自行安装依赖，CLI 不执行 npm install。尚待运行验收。

#105：成功运行 45411525324 的原始 package-lock.json（116 条记录，SHA256 86d9525e740fd2870db9b17c1b992efaad3139fb3040f05a43e39b68ea6dddaf）纳入 tests/registry-runtime/，Git blob 8b66c219a39fe1c0482e74dcda781eb880516912 与实际产物逐字节一致。隔离 npm ci 禁用安装脚本，验证 lock 未被修改；主站运行依赖不变。新增非受控选择与移动边缘碰撞验收，待 CI。

## 可复现安装验收记录

#105 原提交 04cb815a 的 CI 45414603355 实际通过：从仓库完整锁文件复制至隔离目录，执行 npm ci --ignore-scripts，cmp 锁文件无变化；React/Vue 编译、受控与非受控 Select、禁用选项、Dialog/Popover 焦点、390px 边缘碰撞均通过。目标工程依然自行安装依赖；Registry 只交付源文件和许可证，不携带 node_modules。可在本仓库以临时目录复制 tests/registry-runtime/package{,-lock}.json，再 npm ci，运行 node scripts/verify-registry-frameworks.mjs <临时目录> 与 python scripts/verify-registry-runtime.py <临时目录> 复现。主站依赖不变。

下一候选：本地 CLI 新增 `--plan`（用法：`node scripts/install-registry.mjs --plan dist/registry /path/to/project foundation-react-primitives`），仅输出依赖闭包、模块版本、运行时要求、文件哈希与目标路径，不创建目录、不执行 npm install。实际安装的 REGISTRY-LOCK.json 增加 modules/runtime，保留原协议版本和字段；不同模块对同一运行时声明不一致时保守拒绝，不尝试自动解 semver。新增测试待 CI。

## Foundation 源码工程 ZIP（候选）

`downloads/ui-foundation-kit-project.zip` 是与静态 Demo ZIP、Registry 单模块安装、外站整仓快照不同的交付物。固定白名单包含 Foundation 自有 Token 源、生成 CSS/TS/Rust/JSON、构建检查与安装脚本、静态 Demo、React/Vue/GPUI 适配器及原许可。归档带 SHA-256 清单，构建检查在临时目录解包后离线重新生成 Token 并逐字节比对。Vue 示例已随 ZIP 提供完整锁文件并执行严格 npm ci 和独立构建验收；React/GPUI 是适配源码而非完整应用。

Foundation Vue 独立构建候选：固定 Vue/Reka 为已验证版本。独立 workflow 从实际 Foundation ZIP 解包，若仓库缺锁，仅生成候选锁 Artifact；从此锁 npm ci、运行 vue-tsc/Vite 并启动静态产物做真实 Chromium 冒烟。必须将实际生成锁文件审查提交并将其纳入 ZIP 白名单，再执行严格 npm ci；未完成不得声称完整可复现。

正式锁文件候选：从真实 Artifact 14936578027 提取并逐字节核对 SHA-256/Git blob；121 依赖项全部 npm 官方源并含 integrity。ZIP 现在要求 adapters/vue/package-lock.json；独立 workflow 比对仓库与解包锁，严格 npm ci，构建后比对锁未变并运行浏览器。原候选已完成实际 Vite 7.3.8 构建与 Chromium 操作，最终锁定版待 CI。禁止无锁降级。


## 安装后的完整性复验

从可信的本地 Registry 安装后，可用相同模块列表只读核验：

```bash
node scripts/install-registry.mjs --verify dist/registry /path/to/project foundation-react-input foundation-vue-switch
```

输出 JSON 包含 verified、checked、total 和 issues（文件路径与原因：missing、modified、unsafe、unreadable、lock-mismatch）。完整一致退出码为 0，任何差异退出码为 1。以可信 Registry 的实际依赖闭包、版本、运行时要求与字节哈希为基准，而非相信安装目录中可被修改的 REGISTRY-LOCK.json。不会覆盖、修复、删除文件或安装依赖；有意修改源码也会被报告为差异。仅检查已登记交付文件及锁文件，不扫描额外工程文件，也不等于运行时/许可证合规审核。拒绝符号链接、Windows 保留文件名及大小写目录冲突；请在静止的本地目录运行，避免并发改写。当前包含 modules/runtime 的 v1 锁文件结构保持兼容；更早缺少这些字段的锁会被报告为不一致，不会自动迁移。

## 工作台模块浏览入口

打开 UI Foundation Kit → 项目说明 / 源码 → 源代码 → 浏览 Foundation Registry。仅此时读取正式静态索引，按基础 CSS、React、Vue 分类选择模块，查看安装顺序、声明的运行时依赖和模块 JSON。复制预检、安装及复验命令前，将 ./my-project 替换成已存在的目标父目录；在可信仓库根目录先运行 npm run build。浏览器只展示元数据，不运行安装、不验证实际文件哈希；CLI 仍是最终权威。开发源站未生成 Registry 时给出重试与构建提示，其他资产仍保持原有交付方式。

## 组合交付方案

构建生成 registry/profiles.json：css、react、vue 三种组合。每种由原有 planRegistryInstall 解析真实模块及依赖、文件哈希、运行时和预检/安装/复验命令。React 复用已锁定 Radix 原语，Vue 复用已锁定 Reka UI；不增加运行时，不承诺 GPUI 适配器可安装。组合仅安装源码快照，不包含 node_modules 或完整宿主工程；需要完整独立工程请使用 Foundation 源码工程 ZIP。目标父目录必须存在，不覆盖既有 ui-foundation，使用同一 requested 列表复验。

组合方案也可在 Foundation 源码 → 浏览 Registry → 交付组合 中直接选择；浏览器和构建共享固定请求模块列表，依据已读取的 Registry 索引展开去重依赖并生成命令，完整哈希和真实文件仍以 CLI 为准。

独立运行验收脚本按共享 React/Vue 组合分别安装至各自 ui-foundation 目录，再独立编译页面和执行浏览器操作。宿主测试依赖仍来自同一锁定测试环境，并非各框架各自独立的 npm 锁文件；不将这一验证称为完整独立宿主工程交付。

### 固定高度长列表：复用现有虚拟化能力（2026-11-26）

适用：大量固定行高的记录、素材列表和缩略图文字索引。先检查宿主是否已有 [VueUse useVirtualList](https://vueuse.org/core/usevirtuallist/)，优先复用，不重复实现滚动引擎。行高应包含间距；索引使用数据源位置而非可见DOM位置；勾选状态独立于挂载节点。直接定位与滚动窗口同步，迟到的初始化设置不得覆盖用户已作出的选择。

证据：本地Vue应用使用600条合成记录，在Chromium/WebKit检查末项直达、往返定位和跨窗口勾选保持，末项位置渲染行节点少于60。仅证明该固定高度场景，不代表任意动态高度、图片网格或整站性能。网格/多面板另行原型验证。未引入新依赖；此条为通用实践记录，不分发业务源码、不新增Registry模块、不包含业务数据。

### 证据工作台：从概览定位到可操作的明细（2026-11-26）

参考 [Grafana Dashboard links](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/manage-dashboard-links/)，优先将现有专用页面、权限和查询能力连接起来，而非建立重复监控。使用真实容器宽度安排3/2/1列入口；区域跳转移动键盘焦点。来源和事件筛选只统计已加载数据，首次失败、空态、刷新失败保留旧结果应有独立表达。

历史事务的前后值与流程状态必须区分：没有关系证据的流程事件不画成实际状态变化；候选、历史观察和实时状态不能混用。少量固定证据优先语义化对比和成熟时间线；需要编辑节点和边时才评估 Vue Flow，复杂已确认只读关系再评估 ECharts graph。合成浏览器案例已验证规则直达、失败重试、前后值、来源筛选、焦点和专用页导航（Chromium/WebKit）；不分发业务源码或数据，不把页面跳转视作因果分析。

## 公共 Registry 安全升级预检（2026-11-29，研发分支）

复用既有可信 Registry 与锁协议，不新增后台服务。旧、新 Registry 均由用户显式指定且必须可信；同一组 requested ID 在两版分别解析依赖闭包。新增命令：

```sh
node scripts/install-registry.mjs --preflight-update /trusted/old /trusted/new /path/to/host foundation-react-input
node scripts/install-registry.mjs --prepare-update /trusted/old /trusted/new /path/to/host ui-foundation-candidate foundation-react-input
node scripts/install-registry.mjs --host-check /trusted/new /path/to/host foundation-react-input
```

预检输出新增/删除/变化/不变的文件摘要、运行时声明变化、旧锁与文件实际冲突及额外路径；冲突退出 2。候选仅排他创建宿主父目录中的独立新目录，原 ui-foundation 不变，分别复验旧安装和新候选，不自动切换引用、安装依赖、三方合并或写入业务文件。反向指定可信版本可生成回退候选。失败复验保留候选供人工诊断。必须在静止且可信的单用户工作区运行，不声称抵御并发文件替换；同一 requested 集合，不支持自动模块改名或迁移。

宿主检查仅读 package.json 与本地直接 node_modules 包元数据；明确区分 compatible/incompatible/missing/undeclared/unknown。只支持 Foundation 当前使用的精确稳定版本及简单双边范围，不自行实现完整 semver、peer 依赖求解或 workspace 解析，不跟随包目录符号链接。宿主声明值仅供人工复核，实际安装满足要求不代表应用可编译运行。检查不通过退出 2；文件错误退出 1。

本轮真实只读检查 TODO、Book3D-Studio、background-effects 的 foundation-react-primitives，React 实装分别为 19.3.1、19.0.0、19.2.6，均满足要求，但均未安装或声明独立 radix-ui 1.4.3；不能将已有的单独 Radix 包视为聚合包已存在。后续按宿主实际依赖选择适配，而非强行新增一套依赖。三个宿主未改动。

## 核心控件实际宿主与独立材质闭包（2026-11-29）

本轮不新增 Registry 管理模块，也不自动晋升资产。9 个既有私有交付候选（SmartSelect、SearchField、NumberControl、DatePicker、TimeControl、Segmented、MRR 分页/弹窗、FrameSlice 分页）分别使用可信历史预检，全部零冲突；未覆盖旧交付目录。MRR 游标与 FrameSlice 真实总量分页的语义仍严格分离。

### Book3D 实际检查器复用

`scripts/verify-book-inspector-host.mjs` 从固定宿主 Git 提交导出白名单源码，核对 TODO NumberControl 锁和文件摘要，原样复制闭包；保留宿主页数草稿、提交/取消及范围约束，并复用 UI-Vault 原 HexColorInput。首次严格离线 npm ci 因镜像源 tarball 未缓存失败；显式使用现有安装的隔离 APFS 副本，核对宿主锁字节一致及 npm ls --depth=0，再运行真实 TypeScript/Vite 构建，不称为重新恢复完整锁环境。首次颜色控件挂载失败，浏览器明确报告 React is not defined；在原组件显式绑定 React 后，经典和自动 JSX runtime 独立编译/渲染测试通过。修复提交 39c76e6 的实际 Book3D 隔离复验通过：12→13 步进、17 确认、22 取消、999 限制为 40；HEX 非法拒绝、确认 #123456、真实 viewport 背景色同步、取消草稿、画布可见、无 pageerror。采用宿主实际 React 19.0.0、Lucide 与原 Radix Select，不引入聚合 radix-ui。未修改宿主原工作区；单一宿主、未做双主题/全业务认证。新证据保存在私有 reuse-trial/book-inspector-20261129-d，不覆盖旧索引，也不宣称 L4。

### 材质编辑器源码闭包

继续使用 MaterialActions、ShadowLayerEditor、MaterialColorInput 真实实现，不重写 UI；修复前两者经典 JSX 运行所需 React 绑定。`tests/material-editor-closure.test.mjs` 在两种 JSX runtime 独立 bundle 及实际服务端渲染。`scripts/verify-material-editor-runtime.mjs` 复用 WARM_LAYOUT_FIELDS、normalizeParameters、warmLayoutCssValues 及主站样式，在隔离 Chromium 页面验证浅色 1100px / 深色 390px：键盘色标位置、渐变角度、HEX 提交及实际渐变、阴影换序、第二层数值与关闭/恢复、禁用状态，文档横溢 0、无 pageerror。截图及报告留私有目录，未替代主站视觉基线，非两个实际业务宿主、非独立可安装 Registry 模块。后续须分离通用样式与协议契约并取得第二真实宿主证据。

运行脚本所需变量及路径见脚本开头；试验名称必须为新目录，显式指定现有浏览器可执行文件。未执行自动安装、自动升级宿主或私有资产公开分发。最终快速门禁 421/421、11 组语义色、ESLint 及 React 主站构建通过，尚未执行正式完整构建/四浏览器发布验收。

### 未关闭的来源及交付问题

只读核查本地已取得的 MRR origin/integration/v1.2 542b6ebc：筛选栏仍直接使用 useElementSize 的 rootWidth；历史隔离 rAF 修复未成为已验证的新来源版本。继续保持 V0.11 该缺陷与 Firefox 环境门禁，不改动 MRR 或 FrameSlice。日期/时间、弹窗、分页已有交付零冲突不等于本轮新真实宿主验证；继续优先复用现有依赖并独立取证。

## 核心资产工程化第二批（2026-11-29）

### 材质单项交付

Foundation 研发候选版本 `1.2.0-rc.1`（主站仍为 0.10.0，不代表 V0.11 发布）。Registry 由 11 增至 14 项，新增 `foundation-react-hex-color`、`foundation-react-gradient-editor`、`foundation-react-shadow-editor`。渐变从原 MaterialActions 分离并由原入口重导出，复用真实组件；颜色提供 TS 声明，渐变/阴影共享仅 21 个材质字段的受控参数契约（沿用原纯参数模块而非复制校验算法）及 `.ui-material-editor` 作用域样式。三个单项安装均保留 Foundation 与 UI-Vault 原 MIT 许可，不引入 Radix；公共 Registry 只读取明确白名单内的公开源码，拒绝符号链接，完整源码树构建。交付说明：`subprojects/ui-foundation-kit/materials/README.md`。

实际安装命令（从完整源码树构建 Registry，宿主父目录须已存在；已有安装不覆盖）：

```sh
node scripts/install-registry.mjs --plan dist/registry /path/to/host foundation-react-gradient-editor foundation-react-shadow-editor
node scripts/install-registry.mjs --host-check dist/registry /path/to/host foundation-react-gradient-editor foundation-react-shadow-editor
node scripts/install-registry.mjs dist/registry /path/to/host foundation-react-gradient-editor foundation-react-shadow-editor
node scripts/install-registry.mjs --verify dist/registry /path/to/host foundation-react-gradient-editor foundation-react-shadow-editor
```

实际组合安装 16/16 文件摘要一致；从安装目录 bundle、经典 JSX、Chromium 浅色1100px及深色390px色标/角度/颜色、阴影换序/数值/关闭恢复、禁用均通过，0横溢、0 pageerror。单项安装及双 JSX 编译自动化覆盖；历史知识交付夹具补齐公开文件，不放宽原校验。私有运行证据：`reuse-trial/material-registry-20261129-final`。新增 HEX 在真实 background-effects 固定提交 `556221f4065893e186311939e663a380abc0cff8` 隔离副本内使用实际 Registry 安装（12/12 文件）、宿主 React 19.2.6、无额外依赖；锁一致的现有依赖隔离复制、TSC/Vite 构建、Veil Rays 实际编辑器明暗两主题、非法 HEX/提交/取消/原生颜色双向同步/真实画布及无异常均通过，证据 `reuse-trial/effect-hex-registry-20261129-a`。原宿主并行修改不动，未做全部效果 GPU 与发布认证。结合上一批 Book3D 原源码移植，HEX 已有两真实宿主证据，但不是全部资产 L4；渐变/阴影尚缺真实业务宿主及拖拽/全状态验收。

### 私有资产复验与来源缺陷

`recheck-delivery-overlays.mjs` 使用原已封存 bundle、来源锁及实际字节重新核验，不改历史索引。TODO 日期/时间（Radix Popover）及 MRR Dialog（Element Plus）在 390px viewport、240px 容器双主题，窄屏横向定位、Escape 关闭及焦点恢复、实际门户内容背景色分别通过；日期非法拒绝及提交、时间选取及非法值不提交、MRR 游标越界拒绝及可达页跳转通过，8/8、0 pageerror，证据 `reuse-trial/delivery-overlay-20261129-b`。未发现适配日期/时间的另一真实 React 业务场景，不强行增加无关功能；此次为隔离夹具复验，未完成日期/时间真实跨宿主或新增 Reka 验收。FrameSlice 总量分页保留零基页码及真实 total/pages 契约，既有 inftab-mirror 固定宿主证据 12/12/2 与双主题未重新运行，不将 MRR 的 maxReachablePage 当作真实总页数。

MRR 远端 integration/v1.2 实时核对 `542b6ebc4b22102839f95150e845cb8c4666e858`。新隔离夹具复制该提交 FilterBar 的三个真实文件闭包，保留原夹具其它依赖；候选仅将 rootWidth 提交延迟至下一帧并在卸载取消，未修改来源仓库。WebKit 原版1100px三次均出现 ResizeObserver 通知，390px三次无；候选两宽度共6/6零通知，12/12交互及尺寸稳定断言通过。证据 `reuse-trial/mrr-latest-filter-20261129-a`（首次验证脚本的 evaluate 返回值错误保留，修正后 `browser-results-v2.json` 为有效记录），候选 patch 与构建摘要私有留存，不自动登记或发布。仍须 MRR 来源项目正式采纳、集成及复验；grid 测量等其它路径未认证，原 V0.11 阻塞不关闭。

最终 `npm run check:fast` 424/424、11 语义色、ESLint 及 `npm run react:build` 通过。新增 Registry 源码/交付样式变更纳入构建风险，渐变文件纳入视觉风险。未运行完整静态站点构建/check-dist 或四浏览器正式门禁；不推送、合并、发布。所有新私有证据仅本地，既有索引/历史锁不变。

## 核心资产工程化第三批（2026-11-29）

基线 cebdea0。Foundation 研发候选 1.2.0-rc.2，公共 Registry 15 项，主站 0.10.0 与 V0.11 冻结不变。材质新增可选纯 reducer 历史、最多50项、begin/patch/end/cancel/undo/redo、21 字段 TS 契约、各组件声明；宿主拥有状态与事务边界，原色标 pointercancel 按最后应用位置结束，显式 cancel 才回到初始值。独立连续开合 React 模块 `foundation-react-continuous-disclosure` 使用 Designed to Scale 研究的独立 Grid 配方（340ms/220ms/300ms），保持 DOM、inert 和 aria-hidden、焦点保护及减少动态效果，不声称物理速度继承。仅 React/Token，未新增动画依赖；弹簧、手势、动态页签与拖拽重排未正式交付。

现有 Registry 浏览器直接增加四类源码交互预览（HEX、渐变、阴影、连续开合），模块切换重置预览、局部主题、参数/撤销重做/禁用/内容数量，保留依赖链、复制命令、组合计划。预览执行内置源码而非下载 JSON；局部主题按现有 Foundation 语义色映射，不改变全站。其他模块仍显示交付信息，不冒充通用属性编辑器。

实际证据均在私有 reuse-trial，不覆盖历史：
- registry-third-20261129-c：安装25/25，从实际文件构建，1100浅/390深，色标50→65拖拽合并一次撤销/重做、阴影撤销、模块切换、原生 Grid 中途反向、关闭 inert/aria-hidden 且无法聚焦、减少动画、内容自然尺寸及0横溢。rc.1→rc.2 使用真实历史 Registry 安装及隔离更新候选，原安装保留；同 requested 集合。初试可访问性断言失败后加入 aria-hidden；主站减少动画规则为0.01ms，按实际有效时长核查，不要求覆盖全局安全规则。
- registry-third-site-20261129-a：实际完整 dist UI-Vault 打开 Foundation 源码/Registry；1440浅、390深局部预览，真实参数、撤销、剪贴板命令、切换及0 Registry 横溢，截图和摘要保留。未替代正式视觉基线。
- effect-material-registry-20261129-a：真实 background-effects 固定 556221f，锁字节一致的现有依赖隔离副本，21/21 安装，真实 TS/Vite，Veil Rays 预览框 CSS 材质（不是 shader、源码导出或全站主题）。明暗两主题下拖拽50→65、撤销/重做、方向键66且不会切换宿主效果、真实阴影换序/撤销、画布挂载无异常。宿主未修改，未测全部 GPU 效果及正式发布。
- registry-third-frameworks-20261129：固定锁 npm ci --offline 115 包，React/Radix 和 Vue/Reka 分别16/16实际安装构建。Chromium 1100浅/390深四场景：输入与开关、键盘页签、Dialog/Popover Escape 焦点恢复、禁用项/受控选择、边缘定位及真实背景色。初次即时定位读数失败，等待正常定位后实际边界通过；未保证首帧无偏移。Element Plus 沿用上批原私有夹具证据，本轮未再运行 MRR；没有声称统一了三个库的所有 API 或实际业务宿主。

使用现有版本指纹、构建和验证机制；新 CSS 纳入缓存检查、新预览/历史/开合纳入视觉风险。完整字体构建使用隔离 Python venv、锁定 fontTools 4.60.2 和缓存上游字体，不降低 TLS；完整静态构建、check-dist 实际通过，1128 个知识发布文件、531 公共资产、9份字体2.25MiB。未执行正式四浏览器发布门禁；Firefox 和 MRR 来源阻塞不关闭。所有新增试验仅本地，不推送、不合并、不发布。

## TypeScript 渐进式工程化第一批（2026-11-29）

基线 `17524a7`，Foundation 研发候选 `1.2.0-rc.3`，主站仍为 0.10.0。公共 Registry 16 项、协议 v1 不变。固定 TypeScript 5.9.3、React 19 类型、Node 22 类型、Vue 3.5.24（类型检查开发依赖），复用现有 esbuild 和 Node CLI。根 tsconfig strict/noUnusedLocals/noUnusedParameters、skipLibCheck=false；只纳入 `src/typed`、`scripts/typed`、`tests/types`，已有 JS 可被导入但 checkJs=false，不声称全库类型安全。ESLint 仍检查既有 JS/JSX 与生成兼容实现，不新增 TypeScript ESLint 解析器。旧 esbuild 构建显式隔离 tsconfig 选项，防止独立 Ant/Material Web 图鉴的既有编译产物改变；实际两图鉴 Git 字节无变化。

开发规则：只修改 `src/typed` 下 HEX/渐变/阴影/Grid 开合/材质参数/历史状态/弹簧及 `scripts/typed` 下 Registry 构建、安装、协议实现；使用 `npm run types:sync` 生成旧路径兼容 JS/JSX/MJS 及声明，27 个文件由固定 tsc 同源生成并提交。`npm run typecheck` 在临时目录严格编译、逐字节检查，拒绝过期产物，不写工作树；快速/完整检查与 deploy、Registry CI 均执行。Registry 不强制宿主安装 TS，原安装路径、ID、JSON 结构、锁、哈希/路径/冲突/运行时校验不变；仍以运行时验证为信任边界。材质表与 TS 的21字段/类型对照检查，旧参数校验器保持单一来源。

React / Vue：共享 Option、TabItem、ValueState、OpenState、PortalHost、按钮/字段语义。React 交付原语、Button/Input/Switch 的生成声明；Vue 原语生成声明，原 SFC 已用 TypeScript。各自保留 value/onValueChange、modelValue/update:modelValue 及 open 事件，不重写 Radix/Reka 或统一其完整 API。Root 正反类型用例及实际 Registry 安装后的消费端 strict tsc 证明错误选择值、非法材质属性、协议版本、preflight 写入标志被拒绝；`registry-ts-frameworks-20261129-a` 初始锁 npm ci --offline 115包，另仅在新试验目录安装两份固定 React 类型包，React 21/21、Vue 18/18 文件安装、独立构建、消费者类型检查及四主题/宽度场景 Chromium 浮层定位、焦点、表单和主题通过。Element Plus 使用既有验收，本轮未重新运行 MRR。

新增 `foundation-react-spring-disclosure`：复用原独立临界阻尼研究，解析步进 ω=21、idle/springing/dragging 判别联合、目标反向位置与速度继承、跟手与释放速度投影、pointercancel 回归受控目标、自然高度 ResizeObserver、减少动态效果与收敛/卸载停止 RAF。原 Grid 模块保持独立，不称物理弹簧。新模块仅 React/Token，无额外运行时依赖；单项安装、双 JSX 编译和精确步进/速度/范围/异常数值单测通过。Registry 实际预览加入弹簧。仅一维高度/指针手势，不是通用 FLIP、复杂多指或重排引擎。真实业务宿主手势与硬件触控尚未认证。

证据（全部私有新目录、不覆盖历史）：`registry-ts-20261129-final` 实际29/29 安装、1100浅/390深、原 Grid/材质、弹簧中间帧反向、取消、拖拽释放、自然高度调整、减少动画、键盘、0横溢及页面异常；`effect-material-ts-20261129-a` 真实 background-effects 固定556221f 的隔离依赖副本、21/21 安装、实际 strict 宿主 TSC/Vite 和双主题材质交互通过。上述运行证据取得后仅追加材质/动效交付说明，最终安装复验另记。旧 rc.1→rc.3 实际隔离候选通过；`registry-ts-rc2-upgrade-20261129` 从固定 `17524a7` 重建 rc.2 并隔离安装后生成 rc.3 候选，15个文件变化，原安装保留；上一批私有 rc.2 运行目录仅24/25匹配固定提交，原因是当时运行证据生成后补写 materials/README.md，锁摘要随之不同。此处不将原目录冒充最终提交快照、不修改其历史锁或 README。正式发布门禁及 Firefox/MRR 来源阻塞保持不变。

最终封存：`registry-ts-20261129-sealed`、`effect-material-ts-20261129-sealed` 重跑全部对应浏览器操作及实际宿主 TSC/Vite；与最终 dist/registry 逐文件及版本锁复验分别29/29、21/21。真实 dist `registry-ts-site-20261129-final` 1440浅/390深 Registry 切换、复制、材质撤销及弹簧减少动画通过，无横溢。最终完整 npm run check：432/432、27生成文件一致性、11语义色、ESLint、字体/React/静态构建/check-dist 全通过；1128发布知识文件，531资产，字体2.25MiB。首次失败的3个测试（2个共享声明夹具、1个TS路径CI规则）、1处未用导入已修复并复验；esbuild旧图鉴产物字节不变。未执行完整正式四浏览器或远程CI。

## 工程架构与研发效率治理（2026-11-29）

基线 `0917b5b`；主站 0.10.0、Foundation 研发候选 `1.2.0-rc.4`。16 个模块、50 个去重交付文件，v1 协议、旧 ID 和依赖锁不变。新增 CLI `--fingerprint` 对完整已读取的快照计算 SHA-256（不是签名）；本轮指纹 `e6f54bc38cef0931587ce12c2f2ba5253f468aae1758d42e0e1c4fd4391f3e52`。拒绝模块/依赖异常与索引、文件中间路径符号链接。由固定基线重建 rc.3 并与原封存安装逐文件校验 29/29，独立 rc.4 候选 29/29、仅 3 个源码变化、无运行依赖变化、旧安装完整，见私有 engineering-rc3-upgrade-rc4。未切换真实宿主。

严格索引检查与 TS ESLint 已启用；核心 workbench-state 迁移、纯 reducer 与 Hook 副作用分离；29 个兼容产物一致性。内部 workbench-state.d.ts 精确排除静态发布并断言不存在，保留原版本化相对导入。资产与项目结构使用已有 JSON Schema 2020-12 + Ajv（conditional required 的 authoring lint 例外不影响实例校验），原业务及许可规则保留；531 资产、37 项目结构通过。复制交付需显式 copyable:true，原目录数据不改。模块图静态相对运行时导入 128 节点、206 边、无环（不含动态导入及包内部依赖）。生成映射暂仍显式。审查其余大型组件后不机械拆分。

CI 未知核心运行源码保守触发 build/visual；普通独立 Demo 和文档维持原路径，正式门禁不减。Token 每文件原子写入且相同内容不改 mtime，四并发构建/重复构建测试通过；不是整个文件集事务。定向复验使用 Node 原生测试入口，尚未合并全部重复夹具。AGENTS 与 ROADMAP 历史原文独立归档，保留未关闭事项。

验收：最终完整 npm run check 440/440、29 生成产物、11 语义色、ESLint、真实字体/React/静态构建/check-dist 全通过，1128 知识文件、531 资产、字体 2.25 MiB；静态入口及独立图鉴不额外改动。私有 registry-engineering-site-rc4：1440 浅/390 深真实 dist 交互与复制，无横溢；registry-engineering-runtime-rc4：安装 29/29、1100 浅/390 深独立组件拖拽/撤销、连续及弹簧动画、中断、取消、减少动画、自然高度、键盘通过。未执行正式四浏览器或远程 CI；既有 Firefox/MRR 阻塞保留。

性能证据：engineering-baseline-0917b5b.json 与 engineering-candidate-rc4.json 使用同一 Mac Chromium 159.0.8154.6、阻断外网、531 真实资产。六查询各 2 次预热及 10 次采样，结果 ID 摘要全部相同，查询中位数范围 0.66–2.01 → 0.65–2.03ms；主站就绪 295→310ms，Registry 打开 164→156ms；12 轮材质/弹簧切换约 50ms/轮，GC 后堆增量 400696→361544 字节，Documents 4→4；节点增量 61、监听器增量 7 两轮一致。单次诊断未证明速度改善或长期无泄漏，不增加 Worker、缓存层或重型优化。补充 engineering-candidate-rc4-ui.json：实际全局搜索结果可见 18–30ms，三次资产切换（标题及 iframe URL 已更新）393–1002ms；含自动化等待，不等价于 iframe 内容可交互延迟，未做同口径历史对照。所有运行证据独立于 Git，candidate sourceHead 为工作树基线，bundleSha256 与 Registry 指纹绑定实际产物。

未启用 exactOptionalPropertyTypes、未完整迁移 React 业务或所有协议；保留现有发布安全边界。历史私有资产、锁及来源项目不改，不推送、不合并、不发布。

## 累计工程审查与交付边界收口（2026-11-29）

基线 739184e；相对本地 origin/main f1d14fb 的七个提交共 123 个变更文件。优先复核公共 Registry、生成类型、宿主版本检查、安装更新协议和回归门禁；未声称对全部 123 个文件完成独立逐行审查。

- 浏览器与 CLI 复用公开 v1 索引校验和路径、运行依赖名称判断；拒绝 Windows 保留名、锁文件路径、重复依赖、非字符串哈希、空范围和大小写文件冲突。支持 scoped 包名；索引与模块标题、版本、协议、许可、依赖、文件摘要一致性由同一规则核对。旧索引可缺少文件摘要；实际文件内容仍由 CLI 安装闭包校验。完整指纹进一步核对索引与各模块，保持既有 JSON 表示和 SHA-256 算法，不宣称签名或防御并发不可信目录替换。
- 安装输出 indexSha256 绑定本次读取的索引字节，不再安装后重新读取；snapshotSha256 绑定本次加载的快照 JSON 表示（并非全部未选模块已安装或已验证）；完整 --fingerprint 才校验全部闭包。版本差异与宿主声明只读取自有键，避免 constructor 等合法依赖名称命中对象原型。拒绝目标大小写冲突及跨平台保留目录名，原安装权限策略不变。
- 启用 exactOptionalPropertyTypes：渐变和阴影控件显式默认 disabled=false，新增反向类型断言；无新增依赖，29 个兼容产物一致性。Foundation 研发候选 1.2.0-rc.5，主站 0.10.0 不变；新增共享索引与宿主检查文件触发 Registry 独立 CI（尚未触发远端工作流）。
- rc.1、rc.3、rc.4 真实历史快照读取与全闭包指纹通过，rc.3/rc.4 既有摘要一致。rc.4→rc.5 使用私有 engineering-rc4-upgrade-rc5，实际历史安装 29/29、独立候选 29/29；2 个交付文件改变，依赖不变、旧安装保持完整。16 模块、50 个去重文件，新指纹 d9cef34d1df7c0f50de66fd9059da73f3f4555a500a8383d194223c5dd898d29。
- 完整 npm run check 443/443、严格类型、11 语义色、lint、字体/React/静态构建及产物验证通过；最终恢复原 mkdir 权限策略后再次通过 15/15 定向测试、typecheck 和 lint。真实 Chromium 1440 浅/390 深主站 Registry，1100 浅/390 深独立安装组件，拖拽/撤销、弹簧反向、取消、减少动画、键盘及横向溢出检查通过。证据 registry-engineering-site-rc5 与 registry-engineering-runtime-rc5 保留于 Git 外，运行结果不代表正式截图基线审查或四浏览器认证。
- Firefox 仍仅有 mini.local 在线；不重复无变化的启动失败试验。MRR 本地 release/v1.2.0-candidate-20261129 04330eb9 与设计分支 87e38ee7 的筛选栏仍为直接 useElementSize(root)，未采纳此前 rAF 隔离候选，保持来源阻塞；不修改 MRR。正式远端 CI、四浏览器门禁及实际宿主升级尚未完成；不推送、合并、发布。

## 资产生产、布局动效与真实宿主（2026-11-29）

基线 300e26a；Foundation 研发候选 1.2.0-rc.6，主站 0.10.0。18 模块、58 去重交付文件，v1 协议、原资产 ID 与锁格式不变；完整指纹 9a826ec4f171da656f2b8da503fd1f8a50254d51b1ded6b9347df22620a58a04。公共目录仍 531 个资产；Registry 新增模块不是新增目录 Demo。

生产流程：在 scripts/lib/component-assets.mjs 登记类型化公开组件及固定依赖、显式公开文件，src/typed 维护 TS/TSX，npm run types:sync 生成兼容文件和声明（35 个），预览在 RegistryAssetPreview 中使用实际组件；Registry 构建和知识交付夹具读取同一登记清单。新增自动测试遍历登记、生成目标、实际预览支持、静态 import 及运行依赖闭包、索引和 CLI 文件/依赖一致性，保留既有安全白名单。未构建新管理平台、未自动发现私有文件；静态检查不覆盖所有动态导入。展厅增加宽度 280/480/自适应、双主题、禁用、时长、空列表、重置，Registry 详情展示版本、去重交付文件、依赖与索引冲突提示；仅索引信息，不冒充文件校验。

新增 foundation-react-animated-tabs：Radix Tabs 1.4.3（底层 react-tabs 1.1.13）负责受控语义、键盘、禁用和焦点；WAAPI 指示器按实际几何 FLIP、取中断帧当前位置和宽度重定向、ResizeObserver 重测、减少动画即时定位。不宣称物理速度继承、通用多维布局或面板形变引擎。新增 foundation-react-sortable-list：复用 TODO 已使用的 dnd-kit core 6.3.1、sortable 10.0.0、utilities 3.2.2，React/ReactDOM 19；受控 ID 列表、指针手柄、键盘操作、Escape 取消、减少动画、禁用/空状态，不实现跨列表/虚拟化/业务持久化。依赖固定，MIT 实际许可在 assets/vendor/Layout-motion-LICENSE.txt；React19 缺失的全局 JSX.Element/IntrinsicElements 仅由独立声明桥补齐，保持 skipLibCheck=false 和严格类型。主站 React bundle 本机未压缩 631450 字节；未实施新分包或全站性能前后对照。

真实证据（Git 外新目录，不覆盖历史）：registry-layout-runtime-rc6-final，37/37 真实安装，1100浅/390深；原材质撤销、开合/弹簧反向取消、减少动画，新页签中断采样位置和宽度差均0px、选中状态确实改变，方向键跳过禁用、宽度重测、减少动画，排序键盘提交/取消、指针重排至第三位、禁用/空/重置及无横向溢出。首次验收依次发现键盘传感器延迟注册、重置后视觉几何仍过渡、dnd-kit pointer release 后 50ms 文档 click guard，分别等待实际 drag 状态/碰撞/几何收敛以及明确的库清理窗口；未改期望顺序或减弱断言。registry-layout-site-rc6-b，1440浅/390深真实 dist，页签/排序、闭包展开及复制命令、无横溢，截图摘要保留。正式视觉基线未自动更新；Python 视觉回归新增对应场景，完整正式四浏览器和远程 CI 未执行。

真实 TODO 固定 a012057908a770fe256b0f357cf3ff890e6c5f39，原锁 SHA256 4ca8d905e8842f0606886dcb5b6c83770bf52df62251f3f900584a5025e3c5ee。首次从宿主依赖目录复制后 Vite 缺少已声明的 Radix Select；在新隔离目录 todo-sortable-rc6-b 按原锁 npm ci --offline --ignore-scripts 成功，原锁不变，14/14 安装及直接运行时版本检查通过，实际 TODO Vite 构建成功。设置组件展厅浅/深均键盘重排 b,a,c，宽563/scroll563，真实任务 localStorage 比较不变，原工作树不变。仅接入真实应用的展厅隔离样例，不接管任务业务排序、不声称实际数据迁移或移动真机触控验收。

layout-rc5-upgrade-rc6：从此前真实 rc.5 dist 封存快照，验证实际旧安装29/29；相同已存在的材质和开合 requested 集合升级候选29/29，反向回退候选29/29，原安装均保留，交付文件变化0（仅版本锁变化），新模块单独安装。本轮不把旧版不存在的新模块描述为可直接升级；没有切换真实宿主。Firefox 独立环境、MRR 筛选栏来源及正式发布门禁依旧未关闭。

最终完整 npm run check：446/446、35 个生成产物、11 组语义色、ESLint、字体/React/静态构建及 check-dist 全通过；最终 dist 指纹与封存独立安装37/37及真实TODO14/14再次逐文件匹配。原图鉴生成字节未变，原 TODO 与 UI-Vault-unified 并行工作区状态保留。已审查本批源码、生成映射、依赖锁、测试及证据；尚非累计全部历史文件逐行独立认证。
