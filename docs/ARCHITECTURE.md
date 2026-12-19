# UI-Vault 当前架构

更新：2026-12-20。以下描述源码与默认构建边界，不代表所有分支已上线；发布状态及历史记录见 ROADMAP 与 docs/history。

当前产品范围以 [ROADMAP.md](ROADMAP.md) 的 2026-12-04 冻结决定为准：只做浏览、真实预览、收藏和复制给 AI。本文“已冻结、仅保留的子系统”一节列出的代码与文档不再是当前方向，也不要据此新增功能。

## 项目定位

UI-Vault 是公开的静态 UI 资产库、交互实验室与跨仓预览工作台。主站使用 React 19 + esbuild；本地 Demo 和外部链接保留各自框架。避免为每个 Demo 增加主工作台特例。

## 运行时结构

```text
index.html  （三栏外壳、初始回退 DOM）
  └─ assets/app.js  （加载/版本错配保护）
       └─ assets/react-workbench.js  （esbuild 构建）
            ├─ src/react-workbench.jsx   React 单根、Portals 与各挂载区的 DOM 同步
            ├─ src/useWorkbench.js       useReducer + Effects
            ├─ src/workbench-reducer.js    无 DOM 的纯状态转换
            ├─ src/useCommandPalette.js 全局搜索面板的开关、焦点与快捷键
            ├─ src/components/ListControls.jsx   排序、筛选、分组与筛选方案
            ├─ src/components/QuickFilters.jsx   全部 / 手工精调 / 收藏 / 跨仓快捷筛选
            │   └─ src/useDirectoryDisclosure.js  筛选面板展开动画
            ├─ src/components/          目录、预览、菜单、设置和 Dialog
            └─ assets/core/             可测试的纯函数
                 ├─ catalog.js          搜索/排序/过滤
                 ├─ workbench-state.js  状态转换
                 ├─ workbench-router.js 浏览器深链接
                 ├─ favorites.js        收藏持久化
                 ├─ settings.js         偏好持久化
                 ├─ preview-policy.js   iframe 权限白名单
                 └─ source-files.js     源码清单和下载
```

界面分成导航、项目目录、主预览三个区域。React 通过原有 DOM 锚点 Portal 挂载，保留现有 CSS、屏幕适配和 URL。主状态由 `useWorkbench` 管理，不应再把全局事件或业务状态写回 `assets/app.js`。

预览区保持 iframe 节点稳定：收藏、搜索、设置变化不应重载当前 Demo。外部页面不能被强行要求适配主站框架。

## 资产协议

```text
catalog/projects/*.json + catalog/assets/*.json + content/categories.json
               │
               ▼
scripts/lib/projects.mjs + scripts/lib/catalog.mjs  （来源与交叉引用校验）
               │
               ▼
scripts/catalog.mjs sync
               │
               ▼
content/projects.json + content/assets.json （自动生成，按 id 排序）
               │
               ▼
assets/core/catalog.js → React 工作台
               │
               ▼
scripts/build.mjs        （白名单静态发布）
               │
               ▼
dist/ → GitHub Pages
```

`catalog/project.schema.json` 与 `catalog/asset.schema.json` 分别定义 Project 和 Asset 的可接受字段；`scripts/lib/catalog.mjs` 执行运行时及跨字段验证。JSON Schema 2020-12 由 Ajv 实际验证；手写语义检查保留，新增字段需同步必要的业务规则，严禁直接编辑生成的 `content/assets.json`。

`source=local` 的资源由 `preview` 指向本地 Demo HTML；`source=external` 可登记真实存在的 `siteUrl`，在 iframe 加载失败或被 CSP 拦截时保留原站链接。

`previewCapabilities` 只允许受限的 `downloads`、`popups`、`fullscreen`、`webgpu`。所有默认 iframe 都使用 opaque origin，不得附加 `allow-same-origin`。需要高权限能力的完整应用，应在原站独立运行而不是扩权内嵌。

## 当前公开构建与历史交付边界

- 当前默认路径是[浏览、真实预览、收藏、复制给 AI](SIMPLIFIED-WORKFLOW.md)。公开站点发出原有预览、获准源码与显式登记的独立 ZIP；它不发布整个仓库。
- 历史 Registry、Foundation 安装和完整私有资产仍可保留研究证据，不是主站依赖，也不随默认构建公开发布。不要因某个资产能预览、能看获准源码，就称它可安装或可再分发。
- 维护入口仍是 catalog 源数据。组件展陈可组合已有资产和可直达示例；除非有证据表明现有模型无法满足，不添加平行清单、运行时在线编译或共享认证。
- Pages 部署、正式版本说明校验和 GitHub Release 是不同结果。普通修复保持版本不变；准备正式升级时先在 PR 校验对应说明，不从 PR 发布。

## 已冻结、仅保留的子系统

以下模块不在任何构建产物中（按 esbuild metafile 核对，2026-12-20），只被 `scripts/` 中的 CLI 和 `tests/` 引用。它们属于已冻结的 Registry 安装、项目运维与设计研究流程，按 ROADMAP 保留实现与证据，不参与主站交互，也不应继续扩展：

- `src/components/`：`RegistryBrowser`、`ProjectOperationsPanel`、`ProjectHealthPanel`、`PrivateStudyPanel`、`PrivateVersionPanel`、`KnowledgeRecord`、`DesignPlan`、`DesignPlanPreview`、`DesignRegistryDelivery`、`DesignMaterialDelivery`
- `assets/core/`：`registry-browser`、`registry-profiles`、`reuse-manifest`、`project-health`、`knowledge-*`、`design-plan`、`design-plan-style`、`design-material`、`design-registry-delivery`
- 对应入口脚本：`install-registry.mjs`、`project-health.mjs`、`search-knowledge.mjs`、`verify-knowledge-handoff.mjs`、`verify-registry-frameworks.mjs`
- 对应文档：[PRODUCT-ASSET-REGISTRY.md](PRODUCT-ASSET-REGISTRY.md)、[REUSE-REGISTRY.md](REUSE-REGISTRY.md)、[PROJECT-OPERATIONS.md](PROJECT-OPERATIONS.md)、[KNOWLEDGE-INDEX.md](KNOWLEDGE-INDEX.md)

`assets/core/` 目前是平铺目录，其中多数文件被约 170 处 import 引用，部分路径还作为公开的 `sourceFiles` 写入资产清单。在提供路径迁移方案之前不要按领域移动这些文件。

## 源码与设计基础

- `assets/styles.css` 和 `assets/ui/*.css` 提供工作台样式；`DESIGN.md` 记录当前设计规则。
- esbuild 产物一律不入库：`assets/react-workbench.js`、`assets/source-highlight-worker.js`、`assets/showcase/` 和 `assets/style-atlas/*-demo.js` 均由 `npm run react:build` 生成，已列入 `.gitignore`。
- `subprojects/ui-foundation-kit/` 提供跨项目 Token 与样式基础，不应直接与业务型 Workbench 组件混同。
- `demos/components/workbench-system/` 展示工作台真实 React 组件，避免生产组件和展示代码分叉。
- 多文件 Demo 使用 `sourceFiles` 显式列出允许查看/下载的文件；`copyable:true` 仅用于真正自包含的单文件 HTML。
- 外部网站、素材与组件来源必须保留链接和权利说明；相关登记见 `THIRD_PARTY_NOTICES.md`。

## 测试与发布

```text
npm ci
npm run check
  ├─ 严格类型与兼容产物逐字节检查
  ├─ Schema + 资产目录语义验证
  ├─ Node 单元 / 协议回归
  ├─ 设计对比度审计
  ├─ React + 图鉴 + 字体构建
  └─ dist 完整性检查

.github/workflows/deploy.yml
  ├─ 普通 PR：快速资产校验、单测、lint、设计审计
  ├─ 高风险 PR：按变更路径触发构建、Chromium 或 Windows 专项
  ├─ 手动 full / v* tag：完整验收
  └─ main push：资产校验、构建、dist 检查后发布 Pages

.github/workflows/link-check.yml
  └─ 每周报告外部 siteUrl 可达性（不阻断发布）
```

主站的 `dist/` 由白名单生成，不能直接发布整个仓库。旧 Demo URL、`?asset=` 深链接与本地偏好键应保持兼容。

## 暂不引入的复杂度

不统一迁移所有 HTML/Vue/React Demo，不建立账号系统，不要求数据库，不自动抓取私有仓库，不把第三方设计参考当作已授权可安装组件。

进一步的组件行为测试、无障碍审计、性能预算和多技术栈安装支持见 `ROADMAP.md`。


## TypeScript 与交付边界

- src/typed 与 scripts/typed 为已迁移核心资产和 Registry 的维护源；tsc 固定生成旧路径兼容 JS/JSX/MJS 与声明，非全库 TS。
- 主站状态模型 canonical src/typed/workbench-state.ts，生成 assets/core/workbench-state.js；纯 reducer 不依赖 window，Hook 负责路由、存储及副作用。
- 工作台入口层已类型化的模块：`source-highlight`、`source-highlight-worker`、`workbench-reducer`、`useCatalogResults`、`useDirectoryDisclosure`、`useCommandPalette`。规范 TS 在 `src/typed/`，`npm run types:sync` 把 JS 与声明生成回 `src/` 下的原路径，导入方无需改动；`WorkbenchSession` 与 `WorkbenchAction` 是 reducer 及其调用方的类型契约。
- `assets/core/` 多数模块仍是 JS，其推断签名偏窄；类型化模块在调用点用显式别名声明真实入参，待对应模块转为 TS 后移除。
- 原 CSS/HTML Demo 与跨框架适配器保持独立。Registry 以显式模块白名单、依赖闭包及 v1 版本锁交付；新 fingerprint 对实际完整快照校验，不新增协议或服务。
- 静态相对 import 图在维护源码范围内验证循环，类型专用边及动态 import 不在本次认证范围。
- 日常定向复验使用 Node 原生 `node --test --import ./tests/helpers/jsx-register.mjs tests/<name>.test.mjs`，不能替代正式检查。未知核心源码默认触发视觉+构建，不再依赖逐个新增文件名。
- 行为合同类测试会读取工作台源码文本。涉及多个模块的断言统一使用 `tests/helpers/workbench-source.mjs` 的 `readWorkbenchSource()`，拆分或移动模块时只改这一处清单。

以下两段描述 Registry 的索引与交付协议。该方向已冻结（见上文“已冻结、仅保留的子系统”），保留在此仅说明现有代码的约束：

公开 Registry 索引结构由 assets/core/registry-browser.js 统一执行；CLI 和完整快照指纹同时核对原始模块描述与索引，保留旧索引可选文件摘要。CLI 仍独立核验实际内容哈希与安装闭包。

已类型化的公开 React 资产由 scripts/lib/component-assets.mjs 显式登记：生成映射、Registry 模块文件与依赖、隔离测试夹具共享该来源。Registry 实际预览使用内置 React 实现，不执行下载 JSON；索引闭包仅展示已登记去重文件与运行依赖，CLI 负责真实字节校验。动态页签使用 Radix 语义与 WAAPI FLIP，单列排序使用 dnd-kit 受控 ID 序列。
