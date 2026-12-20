# UI Vault · AI Agent 协作约定

**当前有效产品约束（2026-12-04，用户确认）**：只做资产展示、搜索收藏、真实预览和 AI 参考复制。暂停旧 V0.11 工程化研发；不再新增安装器、宿主认证、运维平台或通用属性检查器。下文旧工程规则仅适用于仍在使用的历史功能，逐项解耦前不擅自跳过其安全/测试边界。保持三栏、深链接、白名单、私有隔离，不推送/发布。

UI Vault 是长期维护的个人 UI 资产库，用于收藏、预览和复用原创 Demo 与外部 UI 设计参考。
**保持可扩展性和向后兼容，不要因为新增一个 Demo 而重写整个网站。**

产品范围：优先资源展示、检索、真实预览、源码交付、设计 Token 与组件复用。不建设个人资产研究工作台（评分、研究状态、笔记、智能收藏夹等）或双预览设计对比工作台；保留既有基础收藏及筛选方案。

## 统一资产平台（V0.11 研发）

- UI-Vault 是唯一产品仓库；原 UI-Registry 只保留迁移来源，不继续独立发展。内部模块在 scripts/lib/product-registry/；Foundation 及公开 Registry 原样复用。
- 私有 config、workspace、截图和研究样本在独立 Git 外目录，禁止复制进公开 Catalog、assets、demos、Git 历史或发布包。详见 [统一资产平台](docs/PRODUCT-ASSET-REGISTRY.md)。
- 本地完整模式复用既有三栏与目录，源码档案不得标为可运行/可安装；新增私有预览按白名单、CSP 和 loopback 约束。公开构建禁止私有前缀。
- 研究与许可证证据见 [研究矩阵](docs/OPEN-SOURCE-ASSET-RESEARCH.md)。按实际需求评估成熟依赖、固定版本及许可；仅使用授权的本地试点与真实浏览器专项。

## 开始之前

- 原创 UI Skills 与跨项目模板见 [交付说明](docs/ai-ui-skills/README.md)。仅手工选用 `skills/ui-vault-*`，不覆盖目标项目的规范，不自动运行第三方工具；新增研究内容需同步 `research.json`、HTML 与 Markdown，运行 `node --test tests/design-skill-kit.test.mjs`。

- 涉及 AI UI 设计 Skills 选型、设计系统提取及视觉验收：参考 [AI UI Skills 使用手册](docs/UI-SKILLS-HANDBOOK.md)；网页和 Markdown 同步维护，标注来源、类型、适用边界及核对日期，不安装未审计的第三方 Skill，不替代 DESIGN.md 或真实验收。

- 涉及 UI 或页面改版：先读 [DESIGN.md](DESIGN.md)（当前有效的设计规范）。
- 涉及新增资产：先读 [docs/EXTENDING.md](docs/EXTENDING.md) 和 [docs/ADDING-DEMO.md](docs/ADDING-DEMO.md)。
- 需要了解某条规则为什么存在、以前是什么样：查 [docs/DESIGN-HISTORY.md](docs/DESIGN-HISTORY.md)。**不要**按历史记录里已被替代的规则执行。
- 文档和代码不一致时：以代码和测试为准，并在回复中指出不一致的地方。

---

## 任务路由

| 用户要求 | 做法 |
| --- | --- |
| 新增 UI / Demo | `npm run new:demo -- <components\|effects\|layouts\|experiments> <slug> <中文标题>`，实现独立演示并补全元数据 |
| 收藏网址 / GitHub 项目 | `npm run new:reference -- <slug> <HTTPS URL> <中文标题>`，补充设计解读、作者和许可证信息 |
| 精调某个外部 UI | 在 `demos/curated/<id>/` 手工实现，见下文「手工精选实验」 |
| 增加 UI 类别 | 修改 `content/categories.json`，不需要改页面导航代码 |
| 统一设计规范 / 新增主题 | 在 `content/tokens/` 添加 Token 并关联到资产 JSON；不要写死进全站 CSS |
| 修改工作台功能 | 改 `src/typed/components/`、`src/typed/useWorkbench.ts`、`src/typed/react-workbench.tsx` 及对应测试 |
| 修改设计规则 | 改 `DESIGN.md` 对应章节，并在 `docs/DESIGN-HISTORY.md` 追加记录 |

---

## 硬性约束

### 数据

1. **Project / Asset 双层数据源**：来源项目维护在 `catalog/projects/<id>.json`，独立资产维护在 `catalog/assets/<id>.json`，新资产需要已注册的 `projectId`。修改后运行 `npm run catalog:sync`。**不要**直接编辑生成的 `content/assets.json` 和 `content/projects.json`。新增字段同步更新权威 JSON Schema、需要的语义校验和对应测试；Ajv 仅验证结构，路径/许可/跨字段规则仍保留。
2. **向后兼容**：已有的资产 ID、预览路径（`demos/.../index.html`）、URL 参数、收藏和设置的存储键不能随意改名。
3. 新增 `originRepo` 资产时，必须能通过跨仓筛选找到，并且有真实可访问的主要源码链接和具体的复用说明。

### Demo 与复制

4. **独立 Demo**：每个 Demo 有自己的入口，尽量不依赖主站就能打开；内部资源一律用相对路径，兼容 `/UI-Vault/` 子路径。
5. **复制规则**：只有完整自包含的单文件 Demo 可以标记 `copyable: true`。多文件独立 ZIP 只能在人工核实可再分发的运行文件后登记 `bundleFiles`，必须使用同一个 Demo 目录、显式发布白名单；`sourceFiles` 仅表示源码浏览能力，不是完整工程。详见 `docs/MULTI-FRAMEWORK.md`。

### 来源与发布

6. **内容来源（个人学习与研究）**：保留原站链接、作者/权利归属及已知许可信息。对用于学习、设计研究和视觉复刻的既有素材，授权尚未核实不再作为自动删除或禁止展示的理由；明确标注未核实状态，不因授权未知降低还原度。尊重已知许可限制，不将学习用途、Base64 或本仓许可证解释为第三方授权；收到明确权利要求时按实际情况处理。
7. **静态发布**：`scripts/build.mjs` 按白名单复制，不能把整个仓库部署到 Pages。不得发布密钥和隐私信息。个人学习演示可保留来源已记录、许可尚未核实的参考素材（含内嵌 Base64），不以授权待核实作为一律禁止公开展示的项目门禁。可复用的复制/下载/Registry 交付与学习展示分开：`copyable:true` 必须是独立单文件且具备相应再分发依据，不得将第三方素材自动纳入可再分发包。
8. 不自动安装第三方设计 Skills 或组件库。如果决定使用，先检查版本、依赖和许可证。

### 架构边界

9. 主站唯一的状态协调点是 `src/typed/useWorkbench.ts`（React Hooks + `useReducer`，纯状态转换在 `src/typed/workbench-reducer.ts`）；组件入口是 `src/typed/react-workbench.tsx`；界面按职责拆分在 `src/typed/components/`。
10. `src/typed/app.ts` 生成的 `assets/app.js` 只负责静态页面版本校验和 `mountWorkbench()`。**禁止**在这里恢复项目筛选、路由、设置或 iframe 的原生 DOM 控制逻辑。
11. React 单根通过 Portals 挂载到 `index.html` 原有的三栏容器。保留旧 DOM 锚点和 CSS class；修改壳层结构时，必须同时更新快照和兼容测试。
12. `PreviewFrame` 必须保持 iframe 节点稳定：收藏、筛选、调整字体、切换设置、改变窗口大小都不应触发重新加载。
13. `demos/`、`subprojects/` 和页面镜像不需要使用 React，也不加入主站构建，继续按白名单发布各自的静态文件。不同 Demo 禁止运行时跨目录 import，独立跨仓项目不能依赖 UI-Vault 的业务 Bundle。iframe 新权限只能在资产 `previewCapabilities` 声明，并经 schema 和运行时白名单校验；不得引入 `allow-same-origin`。
14. `src/typed/core/` 放可测试的纯函数（检索、状态、路由、存储协议、预览计算），继续被 React 层复用。

存储可靠性：读取 `localStorage` / `sessionStorage` 对象本身也可能抛出异常，必须放在 `try` 内；不可用时保持会话可操作，写入失败不得报告已持久化。见 [docs/SETTINGS.md](docs/SETTINGS.md) 与 `tests/storage-resilience.test.mjs`。

### 布局不变式

15. 桌面端固定为 **导航 / 目录 / 预览** 三栏（`aside#sidebar`、`section#project-panel`、`main#main`），前两栏包在 `div#library-rail` 中。不得合并导航和目录，不得退回卡片画廊。
16. **网页预览永远不放进弹窗、抽屉或侧边框**。手机上只能临时覆盖**目录**。
17. 唯一允许的项目级弹窗是 Topbar「项目说明 / 源码」打开的居中原生 `<dialog>`。

### 图标

18. 主站图标只用 Lucide SVG 子集（`assets/icons/lucide.svg`、`src/typed/core/icons.ts`），规则见 [DESIGN.md §6](DESIGN.md#6-图标) 和 [docs/ICONOGRAPHY.md](docs/ICONOGRAPHY.md)。

### 验证与提交

19. **日常迭代快速检查，高风险改动专项验证，正式发布完整验收。** 日常 PR 优先 `npm ci`（依赖未变且已安装时无需重复安装）与 `npm run check:fast`；核心交互、iframe 权限、构建、CI 或跨平台改动按风险执行专项验证；正式发布运行 `npm run check`、Chromium 回归、WebKit 冒烟与无障碍检查；Windows 本地开发环境专项仅手动触发，不作为合并或发布门禁。无法运行时明确说明未验证项，禁止将跳过视为通过。main 合并后只执行资产协议校验、构建与发布目录检查，不重复常规 PR 测试。
20. 没有看过真实浏览器渲染（截图或 Chromium 视觉回归），不能声称「视觉已验收」，只能说「构建与测试通过」。
21. 所有 Git commit 信息使用中文。

---

## 手工精选实验（优先于批量导入）

用户要求跨仓 UI 一个一个精调，因此：

- **不要**使用自动抓取仓库、批量生成、自动更新镜像的方案。
- 人工阅读源仓库的具体文件，然后在 `demos/curated/<id>/` 独立实现一个可交互的样例；每次只处理一个范围明确的 UI。
- 每个实验在 CSS 顶部写 `TUNING` 注释，说明主题 Token、布局阈值和可调的交互，并保留来源文档。
- 只有经过人工审查的本地 Demo 才能设置 `curated: true`，并填写 `curationStage`、`tuningPoints`、`tuningGuide`。
- `draft` → `refining` → `stable` 只能在用户实际评审后修改，**不能**由自动构建或 Agent 自行升级。
- 一次只改一个实验，避免全站或其他实验跟着变化。

详见 [docs/CURATED-LABS.md](docs/CURATED-LABS.md)。

---

## UI 改动自查清单

提交任何影响主站的前端改动前，逐项确认：

- [ ] 符合 [DESIGN.md](DESIGN.md) 当前规范（三栏、Topbar、弹窗范围、设计变量）
- [ ] 没有引入 [DESIGN.md §8](DESIGN.md#8-禁止的模板化装饰) 中禁止的模板化装饰
- [ ] 保留了 Demo 原有的艺术风格（只收敛主站，不删除实验）
- [ ] 桌面 / 平板 / 手机布局都检查过
- [ ] 键盘导航、可见焦点、长文本、空状态、`prefers-reduced-motion` 都检查过
- [ ] 动态文本用 `textContent` 或经过审查的转义函数输出
- [ ] 按 [docs/OPEN-SOURCE-DESIGN-WORKFLOW.md](docs/OPEN-SOURCE-DESIGN-WORKFLOW.md) 的顺序审查过
- [ ] 通过对应风险等级的检查（日常 `npm run check:fast`，高风险专项，正式发布完整）；如有截图，注明视口和主题

---

## 常用命令

```bash
npm ci
npm run dev                  # http://localhost:4173
npm run new:demo -- components gradient-button 渐变按钮
npm run new:reference -- ui-project https://github.com/example/repo 参考项目
npm run catalog:sync
npm run design:audit
npm run visual:test          # Chromium 视觉回归
npm run types:sync           # 修改 canonical TypeScript 后生成兼容产物
npm run typecheck            # 严格类型与生成一致性
npm run check:fast           # 日常迭代
npm run check                # 正式发布或构建专项检查
```

架构细节：[docs/REACT-MIGRATION.md](docs/REACT-MIGRATION.md)、[docs/TWO-PANE-WORKBENCH.md](docs/TWO-PANE-WORKBENCH.md)、[docs/COMPONENT-SYSTEM.md](docs/COMPONENT-SYSTEM.md)。

### 集中收口检查

共享主站 CSS、目录行/虚拟窗口及 Demo 参数组件均视为视觉风险；正式发布必须保留完整 Chromium、WebKit 与无障碍验收，禁止自动接受新基线。待核实第三方许可不得通过根 MIT 推定。

正式发布增加 `scripts/release-browser-audit.py`：axe JSON 报告、明确语义缺陷门禁、WebKit 冒烟（Firefox 按需）。报告中的非门禁缺陷不得视为通过；需要逐项复审。独立运行使用浏览器 context.route 拒绝外部网络，不放宽截图夹具守卫。

Frame Lab 的 12 项资产依赖主站共享 reference-shell CSS/JS，不得标记为独立单文件，除非完成实际依赖闭包和独立运行验收。来源许可不明确的资产不能仅凭同属个人 GitHub 账户推定再分发许可。

完整发布验收：独立 Chromium 场景应收集全部失败并在末尾统一报错，不因第一个场景失败而隐藏其余问题。axe 与跨浏览器报告不依赖 Chromium 交互成功，但构建、环境安装必须成功；任何验收失败仍阻断发布。涉及浏览器布局的断言等待真实几何收敛，不降低原阈值或使用固定 sleep。

响应式图标按钮必须拥有独立于可能隐藏的可见文字的可访问名称，并同时检查首屏静态 HTML 与 React 渲染；移动端 axe 报告不能通过隐藏、排除节点或降低规则门禁规避。

## 当前有效的补充约束（2026-11-29）

- 用户已确认三栏及展厅嵌套导航：保留现有结构、栏宽策略、全屏/折叠/独立打开，不新增专注预览模式。项目工作区按明确授权隔离；不擅自清理其他 worktree 或未提交修改。同一功能批次集中交付。
- 学习参考与可再分发资产的许可边界分开；原参考素材不因未核实授权自动删除，不推断根 MIT 适用于第三方。单文件复制必须显式 copyable:true；其他源码展示按白名单。
- 目录标签仅依据明确命名/来源；虚拟滚动恢复首行 ID；5000 项压力测试使用合成夹具。不要把 HTTP、iframe load/timeout 当作可交互证据。
- 参数编辑只用于登记资产；白名单 CSS/消息协议、保留断点和默认值、显式导入确认；不自动应用导入文件，不重建 iframe。实测应用、重置、撤销、超时恢复；不降低现有延迟及几何门禁。
- TypeScript 的维护源码位于 src/typed 与 scripts/typed；原 JS/JSX/MJS 和声明是兼容产物，修改后执行 types:sync。严格索引检查、精确可选属性检查、TS Lint、运行时校验和逐字节一致性均保留。主站入口、组件、Hooks 与核心函数均维护 TypeScript 源码，不机械迁移独立 Demo。
- Registry 仍是 v1 源码快照协议，不自动安装依赖/执行源码/覆盖宿主；资产 ID、锁、依赖闭包、路径及 SHA-256 保持向后兼容。框架适配改动必须走独立 Registry runtime 验收（真实复制、编译、浏览器操作）；Vue 源码 ZIP 使用真实锁与独立 CI。版本指纹不是签名。浏览器与 CLI 共用公开索引校验；旧索引可缺少文件摘要，但真实安装内容和锁仍须校验。
- 公开类型化 React 资产优先在 scripts/lib/component-assets.mjs 登记（生成路径、依赖闭包、公开文件）；预览必须直接使用实际组件。使用 types:sync / typecheck、完整 Registry 闭包和真实浏览器验收；新依赖固定版本并登记实际许可。动效和排序不得绕过宿主业务状态。
- 私有历史锁与证据只读，新增试验用独立 Git 外目录；最终运行证据必须关联准确快照和实际提交/源码摘要。保留 Chromium、WebKit 和无障碍门禁；Windows 和 Firefox 按需独立诊断，不自动更新基线。
- 当前候选与发布状态见 [ROADMAP](docs/ROADMAP.md)、[Registry](docs/REUSE-REGISTRY.md)、[V0.11 冻结记录](docs/releases/v0.11.0-rc.md)。本地独立研发分支不得擅自推送、合并、发布；Firefox/MRR 原来源阻塞尚未关闭。
- 历次执行记录已原样存档 [历史 AGENTS](docs/history/AGENTS-through-0917b5b.md)，仅作证据，不能把其中已过时的任务、分支或 CI 状态当作当前指令。
