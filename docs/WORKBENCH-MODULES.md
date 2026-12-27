> **2026-11-22 更新**：本文列出的原生控制器 `assets/ui/viewport-switcher.js`、`assets/ui/project-dialog.js`、`assets/ui/mobile-navigation.js`，以及 `enhanceSelect()`、`projectRowMarkup()`、`initSettings()` 已删除，对应行为由 `src/components/` 中的 React 组件实现。下文仅作历史记录，模块表中的这些条目不再存在。

# Workbench 模块化架构（原生 JS 阶段历史记录）

> **历史文档**：本文记录 React 迁移前的原生模块边界。当前主站已由 React 19 单根、`src/useWorkbench.js` 与 `src/components/` 接管全部动态工作台交互；`assets/app.js` 仅负责初始化。新的功能修改请以 [REACT-MIGRATION.md](REACT-MIGRATION.md) 为准，下面的原生控制器仅供独立 Demo 和兼容适配参考。

> 本文记录已经完成的模块抽取，属于迁移 React 之前的第一步。UI-Vault 继续使用原生 ES Modules；不改变任何子项目的框架或独立 Demo 路径。

## 模块所有权

| 模块 | 责任 | 不应负责 |
| --- | --- | --- |
| `assets/app.js` | 启动顺序、DOM/URL 生命周期、业务事件协调、iframe 内容更新 | 各类筛选互斥规则、设备菜单内部的 hover/键盘行为 |
| `assets/core/workbench-state.js` | 工作台会话状态初始值、资产清单、过滤器转换、项目选择和预览模式 | DOM 查询、localStorage、历史记录、网络 |
| `assets/core/catalog.js` | 对资源进行检索、过滤与排序（已有） | 变更工作台状态或操作 DOM |
| `assets/core/settings.js` | 用户偏好的读取/验证/持久化/应用（已有） | 资源目录筛选或独立 Demo 内容 |
| `assets/core/preview.js` | 设备宽度常量、iframe 缩放计算（已有） | 设备菜单的键盘事件 |
| `assets/ui/viewport-switcher.js` | 当前设备标签同步、菜单展开关闭、键盘/触屏/焦点和事件清理 | 修改设备宽度或重建 iframe |
| `assets/ui/project-dialog.js` | 项目资料/源码标签页、懒加载、AbortController、过期响应保护、复制回调与焦点恢复 | iframe 更新、收藏数据、资源筛选 |
| `assets/ui/mobile-navigation.js` | 目录遮罩与移动端菜单、inert、键盘搜索快捷键、返回焦点 | 设置内容、项目筛选状态 |
| `assets/core/workbench-router.js` | `?asset=` 与 `?view=settings`、push/replace、popstate 订阅与深链接生成 | DOM、浏览器页面整页跳转、iframe 生命周期 |
| `assets/core/dropdown.js` | 原生 select 的可访问性增强（已有） | 决定业务上哪些标签可选 |
| `assets/ui/controls.css` | 搜索、按钮、筛选按钮与 Toast 的基础样式 | 三栏尺寸、页面特定布局 |
| `assets/ui/dropdown.css` | 增强下拉的基础样式、状态和动效 | 设置页与项目工具栏的定制尺寸 |
| `assets/ui/project-row.css` | ProjectRow 列表行、选中态、稳定 Emoji | 三栏布局和滚动容器大小 |
| `assets/ui/dialog.css` | 项目资料 Dialog、标签页和源代码视图样式 | 具体项目内容和源码请求 |
| `assets/ui/preview-toolbar.css` | 预览顶栏、设备菜单和悬浮展开动效 | 页面容器排列、媒体查询对其他控件的调整 |
| `assets/styles.css` | Design Tokens、工作台布局、组件的页面级覆盖与响应式 | 重复一遍基础控件样式 |

**真实组件的单一来源**：组件演示页仍加载 `assets/styles.css` 并调用真实业务模块；其 `demo.css` 只布局展示样本。不要在展厅中另写同名下拉或预览逻辑。

## 数据流

```text
catalog/assets/*.json -> content/assets.json（完整回退清单）
                    -> content/assets.index.json（首屏列表/检索字段）
                    -> content/assets.detail-NN.json（16 桶按需详情）
                    -> app.js (fetch/启动与 DOM 绑定)
                    -> workbench-state.js (会话状态与状态转换)
                    -> catalog.js (纯过滤、排序、搜索)
                    -> workbench.js (项目条目与详情 HTML)
                    -> UI DOM
                                    preview.js (iframe 尺寸计算)
                                    viewport-switcher.js (切换器交互)
settings.js -> localStorage (用户偏好)
favorites.js -> localStorage (收藏)
```

`useWorkbench` 首屏优先请求 `content/assets.index.json`，索引不可用时回退 `content/assets.json`；选中资产后按 `detailShardOf(id)` 拉取对应详情分片并合并到 `state.assets`，失败时用完整清单一次性补齐。普通浏览、空查询和纯条件筛选只用索引。首次输入自由文本时，工作台按需请求一次完整 `content/assets.json`，与分片失败回退共享请求。校验通过且 ID 集合一致后，仅合并简介、复用说明和调参点，统一恢复目录与命令面板的全文检索。只拿到部分分片时按索引匹配，避免浏览历史影响命中。完整清单失败时，目录和搜索面板都标明当前只检索索引，允许原位重试。带查询的链接若仅命中正文，全文就绪后补选首个匹配项目。已选项目、版本和失效链接保持原样。

入口 `assets/react-workbench.js` 与静态依赖由构建生成的 `modulepreload` 链接并行加载。`src/typed/panelModules.ts` 提供搜索、设置、参数、项目说明和 AI 资料五个模块的加载函数。聚焦、指向和打开入口复用请求。项目说明同时加载 AI 资料模块，顶栏的 `AIQuickCopy` 复用该模块，剪贴板写入仍由点击触发。`usePanelModule` 管理各面板的加载、取消与重试，延迟响应不会重新打开已关闭的面板。预览信息由 `usePreviewInfo` 维护，独立于弹窗代码的下载与挂载。

项目说明由 `project-dialog.js` 管理独立源码请求的中断与延迟响应检查。移动端菜单状态由 `mobile-navigation.js` 维护，路由模块仅修改 History API 中的 URL，页面是否显示/隐藏仍由主工作台协调。这种分层确保视图切换不会被路由层误当成“重建 iframe”。

会话状态沿用 `filterAssets()` 支持的扁平字段结构，避免一次迁移中改写资源索引协议。`changeCatalogFilter` 使快捷模式互斥；`activateAsset` 在重复选中同一 ID 时返回 `false`，以保留 iframe 状态。工作台仍只有在真实资源切换时才更新 iframe HTML。

## 样式导入与兼容

`assets/styles.css` 的开头按以下顺序导入：

```css
@import url("./fonts/975-yuan.css");
@import url("./ui/controls.css");
@import url("./ui/dropdown.css");
@import url("./ui/project-row.css");
@import url("./ui/dialog.css");
@import url("./ui/preview-toolbar.css");
```

随后保留主站语义 Token、工作台布局及 CSS 覆盖。**组件基础样式在导入文件中定义一次**，原来的移动端/深色/设置视图特定覆写仍在主样式表。保留相同 DOM class 和 data 属性，避免主站、UI Foundation Kit 演示页或外部 Demo 出现断裂。

目前通过浏览器 `@import` 加载五份组件 CSS，会增加少量请求；将来若指标显示请求开销明显，可在构建阶段合并，但不能手动复制两份源码造成差异。

## 验收

```sh
npm run validate
npm run test
npm run design:audit
npm run check
```

新增 Chromium 截图测试覆盖明暗主题、移动端 Dialog、导航和设备工具栏；普通 CI 只读取固定基线。新增 `tests/workbench-router.test.mjs`、`tests/mobile-navigation.test.mjs` 和 `tests/project-dialog-controller.test.mjs` 覆盖 URL 状态、导航 inert/焦点、源码请求取消/过期响应。此前新增的 `tests/workbench-state.test.mjs` 验证过滤器互斥、重置和重复选择，`tests/workbench-modules.test.mjs` 验证共享 CSS 和设备组件真实事件；`tests/viewport-controls.test.mjs` 改为组件边界测试。构建后的 `scripts/check-dist.mjs` 还会校验组件文件存在、ES module 的 URL 版本和 CSS 导入。

## 后续工作

1. **已完成**：项目详情 Dialog、源码加载取消与焦点回收已经抽出独立控制器。
2. **已完成**：移动导航与浏览器 URL 路由已经独立；主工作台仅协调当前视图及 iframe 生命周期。
3. **已完成**：ProjectRow、Dialog、PreviewToolbar 的组件样式已独立。保留主站响应式布局规则，九组 Chromium 截图回归已固化为仓库内基线；完整规则见 [CSS-MODULES-VISUAL.md](CSS-MODULES-VISUAL.md)。
4. 等状态边界稳定且有实际需求时，再评估将**主工作台**迁移 React，所有 Demo 和 JSON 资源保持独立。

当前改动不意味着已经有跨框架组件库；跨项目通用设计基础依然由 `subprojects/ui-foundation-kit/` 维护。
