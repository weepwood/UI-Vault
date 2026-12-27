# UI-Vault 当前架构

以下按提交 `fb726fb` 核对源码与默认构建边界。部署结果须独立确认。

当前产品范围以 [ROADMAP.md](ROADMAP.md) 的 2026-12-04 冻结决定为准：只做浏览、真实预览、收藏和复制给 AI。本文“已冻结、仅保留的子系统”一节列出的代码与文档不再是当前方向，也不要据此新增功能。

## 项目定位

UI-Vault 是公开的静态 UI 资产库、交互实验室与跨仓预览工作台。主站使用 React 19 + esbuild；本地 Demo 和外部链接保留各自框架。避免为每个 Demo 增加主工作台特例。

## 运行时结构

[index.html](../index.html) 提供导航、目录、预览三栏的 DOM 锚点。开发时它加载 `assets/app.js`，由 [src/typed/app.ts](../src/typed/app.ts) 校验页面结构并调用 `mountWorkbench()`。实际挂载函数位于 [src/typed/react-workbench.tsx](../src/typed/react-workbench.tsx)，由 esbuild 打包为 `assets/react-workbench.js`。React 通过单根与 Portals 挂载，保留现有 CSS、响应式布局和深链接。

下面的维护路径均相对于 [src/typed/](../src/typed/)。

| 职责 | 规范源码 |
| --- | --- |
| 状态与副作用 | `useWorkbench.ts` 统一协调。`workbench-reducer.ts` 处理纯状态转换，`core/workbench-state.ts` 定义目录状态与操作 |
| 深链接、收藏和设置 | `core/workbench-router.ts`、`core/favorites.ts`、`core/settings.ts` |
| 目录与搜索 | `useCatalogResults.ts`、`core/catalog.ts`、`core/global-search.ts`、`useCommandPalette.ts` |
| 排序、筛选与目录展开 | `components/ListControls.tsx`、`components/QuickFilters.tsx`、`useDirectoryDisclosure.ts` |
| 真实预览 | `components/PreviewFrame.tsx`、`core/preview-policy.ts`。收藏、筛选、调整设置或窗口大小时保持当前 iframe 节点稳定 |
| 详情、源码与 AI 参考 | `components/ProjectDialog.tsx`、`core/source-files.ts`、`core/project-delivery.ts`、`core/ai-context.ts` |

### 兼容产物与浏览器构建

- `npm run types:sync` 按 [生成映射](../scripts/sync-typed-assets.mjs) 同步旧路径。`src/typed/core/` 的运行模块生成到 `assets/core/`，`src/typed/components/` 生成到 `src/components/`，其余工作台入口与 Hooks 生成到 `src/`，`app.ts` 单独生成 `assets/app.js`。相关声明及登记 Demo 的内嵌参数协议一起同步。
- 已迁移的脚本在 [scripts/typed/](../scripts/typed/) 维护，生成 `scripts/lib/` 下对应的 MJS 和声明。`scripts/catalog-map.mjs`、`scripts/build.mjs` 等未列入映射的脚本仍直接维护。修改规范源码后先同步，再运行 `npm run typecheck` 检查严格类型和兼容产物逐字节一致性。
- `npm run react:build` 由 [scripts/build-react.mjs](../scripts/build-react.mjs) 直接打包 `src/typed/react-workbench.tsx` 与 `src/typed/source-highlight-worker.ts`。兼容文件 `src/react-workbench.jsx` 供旧调用方使用。`npm run dev` 和 `npm run build` 都会执行浏览器打包，均不代替 `types:sync`。

## 资产协议

```text
catalog/projects/*.json + catalog/assets/*.json + content/categories.json
               │
               ▼
scripts/lib/projects.mjs + scripts/lib/catalog.mjs  （来源与交叉引用校验）
               │
               ▼
scripts/catalog.mjs sync  （npm run catalog:sync）
               │
               ▼
content/projects.json + content/assets.json + content/assets.index.json + 16 个详情分片 + 拼音索引 （自动生成，按 id 排序）
               ├─ src/typed/useWorkbench.ts 读取清单和分类
               └─ scripts/build.mjs 按白名单生成 dist/
```

`catalog/project.schema.json` 与 `catalog/asset.schema.json` 分别定义 Project 和 Asset 的可接受字段。Ajv 校验结构，项目和目录脚本继续检查路径、许可与跨字段约束。禁止手改生成清单。工作台通过 `decodeAssetIndex` 解码首屏索引，通过 `decodeAssetDetailShard` 校验所选资产所在的桶。完整清单由 `decodeAssetManifest` 解码，兼容 v1 数组与 v2 字典格式。`validateRuntimeCatalog` 区分索引和完整清单的必需字段。

普通浏览、空查询和纯条件筛选只用索引。首次输入自由文本时，工作台按需请求一次完整 `content/assets.json`，与分片失败回退共享请求。校验通过且 ID 集合一致后，仅合并简介、复用说明和调参点，统一恢复目录与命令面板的全文检索。只拿到部分分片时按索引匹配，避免浏览历史影响命中。完整清单失败时，目录和搜索面板都标明当前只检索索引，允许原位重试。带查询的链接若仅命中正文，全文就绪后补选首个匹配项目。已选项目、版本和失效链接保持原样。

`source=local` 的资源由 `preview` 指向本地 Demo HTML；`source=external` 可登记真实存在的 `siteUrl`，在 iframe 加载失败或被 CSP 拦截时保留原站链接。

`previewCapabilities` 只允许受限的 `downloads`、`popups`、`fullscreen`、`webgpu`。所有默认 iframe 都使用 opaque origin，不得附加 `allow-same-origin`。需要高权限能力的完整应用，应在原站独立运行而不是扩权内嵌。

## 当前公开构建与历史交付边界

[scripts/build.mjs](../scripts/build.mjs) 先校验公开目录，在临时目录完成构建后再替换 `dist/`。公开文件分三部分。

1. **站点与公共资源**包括 `index.html`、旧设置跳转页 `settings.html`、`favicon.svg`、公开清单、目录索引、16 个详情分片与拼音索引、按扩展名白名单复制的 `assets/` 与 `content/tokens/`。跳过内部声明 `assets/core/workbench-state.d.ts` 和[逐项排除的历史模块](../scripts/lib/public-assets.mjs)。发布页引用同一指纹的入口 JS 和合并后的 CSS，保留 `assets/app.js` 和 `assets/styles.css` 兼容路径。
2. **逐项登记的资源**包括本地 `preview`、`copyable !== false` 时的 `code`、已登记的指南、版本入口与源码及指南、`publish`、`sourceFiles`，以及登记的 `coverImage`。允许的部分源码位于 `src/components/` 等兼容路径，不会复制整个源码树。复制文件不赋予单文件交付资格，单文件仍要求显式 `copyable: true`。
3. **构建生成的文件**包括 [scripts/build-bundles.py](../scripts/build-bundles.py) 按 `bundleFiles` 生成的 `downloads/<id>.zip`，以及 `content/preview-health.json` 离线预览快照。`src/typed/core/project-operations.ts` 的快照逻辑仍在使用。离线状态为未核实，HTTP 成功或 iframe 加载事件也不能证明可交互。

[scripts/check-dist.mjs](../scripts/check-dist.mjs) 明确禁止 `dist/` 含有 `registry/`、`content/knowledge-index.json`、`content/project-health.json`、`downloads/ui-foundation-kit-project.zip` 或 `demos/private-registry/`。私有档案和验收样本不得进入公开目录。

## 已冻结、仅保留的子系统

Registry 安装、项目运维和设计知识工作流已冻结。主工作台不挂载下列历史面板。A06 第二批从公开静态站点排除 12 个历史兼容 JS，仓库内仍生成并保留它们。交互示例使用的 `RegistryAssetPreview.jsx` 仍随登记源码发布。逐项证据、旧地址风险与回退见[历史模块归属核对](MODULE-OWNERSHIP.md)。

- 历史组件保留在 `src/typed/components/`，例如 `RegistryBrowser.tsx`、`ProjectOperationsPanel.tsx`、`ProjectHealthPanel.tsx`、`KnowledgeRecord.tsx` 和 `DesignPlan.tsx`。
- 历史协议保留在 `src/typed/core/`，例如 `registry-browser.ts`、`project-health.ts`、`knowledge-record.ts` 和 `design-plan.ts`。旧 CLI 和测试仍有相应依赖。
- 对应文档：[PRODUCT-ASSET-REGISTRY.md](PRODUCT-ASSET-REGISTRY.md)、[REUSE-REGISTRY.md](REUSE-REGISTRY.md)、[PROJECT-OPERATIONS.md](PROJECT-OPERATIONS.md)、[KNOWLEDGE-INDEX.md](KNOWLEDGE-INDEX.md)

部分兼容路径已写入公开 `sourceFiles`。修改实现时保留这些路径、资产 ID 和既有链接。

## 源码与设计基础

- `assets/styles.css` 和 `assets/ui/*.css` 提供工作台样式，[DESIGN.md](../DESIGN.md) 记录当前设计规则。
- `npm run react:build` 还单独打包工作台组件展厅、交互示例、Ant Design 与 Material Web 图鉴。这些入口使用独立脚本，不并入工作台主包。`assets/react-workbench.js`、`assets/chunks/`、`assets/source-highlight-worker.js`、`assets/showcase/` 和两个 `assets/style-atlas/*-demo.js` 均为忽略入库的构建产物。
- 工作台预加载入口与静态依赖。`panelModules.ts` 在用户指向、聚焦或打开相应入口时加载设置、命令搜索、项目说明、实时参数和 AI 资料模块。构建只发布入口实际引用的代码块，预加载、静态与动态引用及重试使用同一版本指纹。
- `subprojects/ui-foundation-kit/` 提供跨项目 Token 与样式基础，不应直接与业务型 Workbench 组件混同。
- `demos/components/workbench-system/` 展示工作台真实 React 组件，避免生产组件和展示代码分叉。
- 多文件 Demo 使用 `sourceFiles` 显式列出允许查看/下载的文件；`copyable:true` 仅用于真正自包含的单文件 HTML。
- 外部网站、素材与组件来源必须保留链接和权利说明，相关登记见 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)。

## 测试与发布

- 日常使用 `npm run check:fast`，完整本地检查 `npm run check` 另含构建和发布目录检查。正式发布还要单独执行 Chromium、WebKit 与无障碍验收。命令见 [README](../README.md#检查与构建)，分级见 [CI 计划](../scripts/ci-plan.mjs) 和 [部署工作流](../.github/workflows/deploy.yml)。Windows 专项仅手动触发。
- 定向复验可用 `node --test --import ./tests/helpers/jsx-register.mjs tests/<name>.test.mjs`。跨模块源码断言统一使用 [readWorkbenchSource()](../tests/helpers/workbench-source.mjs)。
- [版本计划](../scripts/release-plan.mjs) 在 PR 或 main 推送发生版本升级时检查 `docs/releases/v<版本>.md` 非空。只有 main 推送升级会生成发布计划。版本说明、标签、Pages 部署和 GitHub Release 分别核实。
- [每周外链巡检](../.github/workflows/link-check.yml) 只报告可达性，不阻断发布。旧 Demo URL、`?asset=` 深链接与本地偏好键应保持兼容。

## 暂不引入的复杂度

不统一迁移所有 HTML/Vue/React Demo，不建立账号系统，不要求数据库，不自动抓取私有仓库，不把第三方设计参考当作已授权可安装组件。

现有 Registry v1 的源码快照、文件白名单、依赖闭包与版本锁仍受原有校验约束。[组件登记](../scripts/lib/component-assets.mjs) 仍用于生成映射与隔离测试，旧索引校验的维护入口为 [registry-browser.ts](../src/typed/core/registry-browser.ts)。历史约束见 [Registry 文档](REUSE-REGISTRY.md)。
