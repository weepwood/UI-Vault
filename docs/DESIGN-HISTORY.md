# UI Vault 设计决策历史

> 本文记录设计与架构规则的演变过程。**这里的旧规则仅供追溯，不再执行。**
> 当前有效的规则只看 [DESIGN.md](../DESIGN.md) 和 [AGENTS.md](../AGENTS.md)。
> 新增记录格式：版本 / 日期 · 决定了什么 · 替代了什么 · 原因。

---

## 2026-12-27 · 保留首屏索引与全文检索

- 按需检索取代只搜索索引字段的方案。当前目录中「无障碍」有 21 条命中全部来自正文，「布局」只查索引时从 112 条减至 47 条。
- 普通浏览、空查询和纯条件筛选只用索引。首次输入自由文本时，工作台按需请求一次完整 `content/assets.json`，与分片失败回退共享请求。校验通过且 ID 集合一致后，仅合并简介、复用说明和调参点，统一恢复目录与命令面板的全文检索。只拿到部分分片时按索引匹配，避免浏览历史影响命中。完整清单失败时，目录和搜索面板都标明当前只检索索引，允许原位重试。带查询的链接若仅命中正文，全文就绪后补选首个匹配项目。已选项目、版本和失效链接保持原样。
- 选中资产的分片和回退清单都失败时，保留真实预览，在项目说明中重试。AI 参考复制须等正文到齐。
- 浏览器性能测量把首个全文查询的清单大小与等待耗时单列。连续检索使用完整目录，保留逐查询的有序 ID 摘要与输入至渲染采样。

## 2026-12-27 · 工作台模块重试与首屏预算

- 用共享的动态导入函数和 `usePanelModule` 接替 12 月 24 日方案中的 `React.lazy`。首次指向、聚焦或打开入口时加载，保留慢连接中已经输入的文字，取消后忽略迟到结果。请求失败后重试使用新的 URL，避免浏览器复用失败的模块记录。
- 保留主线的 AI 复制、搜索结果行复用和预览生命周期。两处 AI 入口共享一个模块。首屏只预加载静态依赖，初始 gzip 上限 150 KiB，全部工作台 JS 仍受原始 600 KiB 和 gzip 192 KiB 限制。
- 生成目录按上轮清单和内容摘要清理。构建遇到同名手工文件会停止，发布只包含当前入口可达的模块。补齐目录详情或恢复会话时保持首行留白和滚动位置。

## 2026-12-24 · 主包按需拆分与首屏 JS 预算（Phase 1）

- **问题**：`assets/react-workbench.js` 为单一 esbuild 产物（585,585 B 原始 / 180,146 B gzip），设置页、命令搜索、项目说明弹窗、源码高亮、实时参数栏与 AI 参考资料全部进入首屏主包，超过 150 KiB gzip 的首屏 JS 预算；新增功能只能持续推高主包。
- **决定**：
  - `scripts/build-react.mjs` 对主工作台启用 `splitting: true`，入口保持 `assets/react-workbench.js`，按需块输出到 `assets/chunks/[name]-[hash].js`，每次构建前清理旧块；`.gitignore` 与 ESLint 忽略该产物目录。
  - `react-workbench.tsx` 用 `React.lazy` + 动态 `import()` 延迟加载 `CompactSearchPanel`、`ProjectDialog`、`ParameterDock`、`SettingsPanel`；弹窗、设置与参数栏首次打开后保留挂载，首屏不渲染也不请求对应块。新增 `ParameterDock.tsx` 承载原参数栏 JSX、`motionOptionsFor` 与 `DemoParameterPanel`/`ParameterDockResize`，主入口不再静态引入这些模块。设置入口在悬停/聚焦时预取设置块。
  - 新增轻量 `AIQuickCopy.tsx`：顶栏按钮与禁用态保持同步渲染，点击时才动态加载 `core/ai-context.js`（含参考校验）；以 promise 形式把文本传给 `writePreparedClipboard`，剪贴板写入仍在点击手势内发生，不扩大首屏依赖。
  - `scripts/build.mjs` 的 `withRevision` 扩展为同时版本化 `import ... from`、动态 `import()` 与副作用 `import` 的相对 JS 路径；`scripts/check-dist.mjs` 校验静态与动态模块引用都带同一构建指纹、所有分块可达、按需块不进入首屏静态闭包，并校验不存在未被引用的陈旧分块。
  - `scripts/lib/performance-budget.mjs` 的 `readBudgetedAssets` 改为递归统计入口与静态共享块（不跟随动态 `import()`）：原始合计 ≤ 600 KiB、gzip 合计 ≤ 150 KiB；`tests/performance-budget.test.mjs` 新增「只统计入口与静态共享块、动态懒加载块不计入」边界夹具（副作用导入计入、越界引用和缺失静态块直接失败）。
  - Chromium 回归新增 `verify_lazy_panel_chunks`：首屏不请求 `SettingsPanel` / `CompactSearchPanel` / `ProjectDialog` / `ParameterDock` / `ai-context` 任一按需块；搜索、项目说明、实时参数、AI 复制、设置首次打开各只请求一次且交互与剪贴板正常；调整设置页用例等待新面板标题后再断言。
- **替代**：单个 React bundle 首屏加载全部面板（585,585 B / gzip 180,146 B）；`readBudgetedAssets` 只看 `react-workbench.js` 单文件且 gzip 上限 192 KiB。
- **验证**：`npm run types:sync`（184 个兼容产物）、`npm run react:build`、`node scripts/build.mjs`、`npm run check-dist`（首屏 JS 444,995 B 原始 / gzip 143,481 B，10 个首屏静态块，16 个分块中 7 个按需块）；`tests/performance-budget.test.mjs` 11/11 与全量单测通过；`npm run lint`、`npm run typecheck`、`node scripts/design-audit.mjs`、`npm run validate`；Chromium 回归 `verify_lazy_panel_chunks`、`verify_live_parameter_dock`、`verify_ai_reference`、`verify_settings_popover_boundaries`、`verify_favorites_backup`、`verify_directory_url_state`、`verify_sidebar_collapse`、`verify_compact_search_and_fixed_icons`、`verify_search_palette_motion`、`verify_search_experience`、`verify_search_syntax_and_actions`、`verify_search_row_continuity`、`verify_catalog_layering`、`verify_startup_and_short_shell`、`verify_catalog_and_source_recovery`、`verify_synthetic_grouped_directory`、`verify_directory_session_and_search_limit` 等通过；`verify_dialog_tab_motion`、`verify_dialog_close_motion`、`verify_foundation_parameters`、`verify_effect_parameters`、`verify_warm_layout_parameters`、`verify_parameter_readiness`、`verify_project_operations`、`verify_workbench_surface_states` 通过。

## 2026-12-24 · 目录数据分层：首屏索引与 16 桶按需详情（Phase 1）

- **问题**：`content/assets.json` 为 951,708 B（gzip 274,944 B），首屏一次下载全部简介与复用说明；详情正文只在选中资产后的项目说明、AI 参考资料与知识记录中需要。
- **决定**：
  - `catalog-manifest.ts` 新增 `encodeAssetIndex` / `decodeAssetIndex`（`ui-vault-assets-index/2` 信封，沿用字符串驻留）、`stripAssetDetail` 去掉 `description` / `reuseNotes` / `tuningPoints`、`detailShardOf`（FNV-1a mod 16）、`detailShardPath`、`decodeAssetDetailShard`（严格校验桶号、格式、非空描述与字符串数组）与 `mergeAssetDetails`（按值比较、只替换正文变化的条目、重复合并幂等）。
  - `scripts/lib/catalog.mjs` 生成索引与 16 个详情分片并纳入同步校验与原子写入；`scripts/build.mjs` 往发布目录写入紧凑版索引与分片，同时保留完整 `content/assets.json` 作为单文件回退；`scripts/serve-local.mjs` 为私有目录即时生成同名索引与分片并沿用跨站拒绝头。
  - `useWorkbench` 首屏优先请求 `content/assets.index.json`，404/格式不兼容时退回 `content/assets.json`；选中资产后按桶拉取详情分片，分片缺少当前资产或失败时退回完整清单一次性补齐；`workbench-reducer` 新增 `details` 动作合并正文并同步更新当前选中项引用。
  - 目录与命令面板检索传 `includeDetail: false`，只使用索引字段；`assetRelevance` / `filterAssets` / `searchCommandAssets` / `suggestSearchQueries` 默认仍兼容完整清单。`aiContextPlan` 与 `detailReady` 控制 AI 快捷复制和 AI 面板等详情到达后再启用。
  - `scripts/lib/performance-budget.mjs` 新增 `readFirstScreenJsonBudget`：索引 + 项目 + 分类 + 预览健康快照 + 拼音索引 gzip 合计 ≤ 140 KiB；`check-dist` 校验索引不含详情字段、16 个分片桶齐全、紧凑序列化与索引+分片可语义还原完整清单。
- **替代**：首屏直接下载完整 `content/assets.json` 并在内存中检索简介/复用说明；正文未到达时 AI 参考资料不完整的历史行为。首屏目录 JSON 实测 108,320 B gzip（索引 69,852 B，约原完整清单 gzip 的 25%）。
- **验证**：`npm run types:sync`、`npm run react:build`、`node scripts/build.mjs`、`npm run check-dist`；全量单测 874/874（新增 `tests/catalog-layers.test.mjs` 与首屏 JSON 预算边界）；`npm run lint`、`npm run typecheck`、`node scripts/design-audit.mjs`、`npm run validate`；Chromium 回归新增 `verify_catalog_layering`（桌面/移动首屏只请求索引与当前分片、索引无详情字段、gzip 预算、索引 404/损坏回退完整清单），并更新依赖正文检索的 `verify_search_row_continuity`、`verify_directory_session_and_search_limit` 与三处清单拦截场景。

## 2026-12-24 · 字体减重：两档字重与首屏分组（Phase 1）

- **问题**：三个字重 × 三组子集共 9 个 WOFF2，首屏实际加载 6 个文件约 1.09 MB，超过 500 KB 首屏字体预算。
- **决定**：
  - 字重由 400/500/700 收敛为两档：400 映射 `400–599`，700 映射 `600–900`；不再生成 500 子集。
  - `ui` 拆为 `ui-core` 与 `ui-tail`：前者取入口 HTML、React 界面文案（`src/typed/components`、`react-workbench.tsx`、`useWorkbench.ts`）及资产标题/标签元数据；后者是其余公开说明与正文的字符。
  - `manifest.json` 增加 `initial` 标记（`latin`、`ui-core` 为 true），生成器清理旧命名分片，并在生成阶段固定首屏预算 500 KiB 与总量安全上限。
  - 性能预算扩展 `readFontBudget`：校验字体清单、首屏分组字节 ≤ 500 KiB、全量 WOFF2 ≤ 3 MiB，由 `check-dist` 与单测夹具执行；Chromium 回归新增 `verify_font_budget_and_delivery` 验证桌面/移动首屏仅请求 4 个初始分片、总字节 ≤ 500 KiB 且已加载 400/700 两档。
- **替代**：旧的 `latin` / `ui` / `common` 三组九文件与 400–499 / 500–649 / 650–900 三档区间；`docs/FONT-OPTIMIZATION.md` 同步更新。
- **验证**：`npm run fonts:build`（首屏 485,016 B，全量 1,611,228 B，8 文件）、`npm run check-dist`、`tests/performance-budget.test.mjs`、`verify_font_budget_and_delivery` 与布局回归通过；首屏字体请求由 6 个约 1.09 MB 降至 4 个 473.6 KiB。

## 2026-12-24 · 收藏导出 / 导入 / 清空确认（Phase 1）

- **问题**：收藏只保存在当前浏览器的 `localStorage`，无法迁移或备份；也没有安全的清空入口。
- **决定**：
  - 新增设置「数据」页（`SettingsPanel` 与静态回退 `index.html` 同步），提供导出、导入与清空三个动作及 `role="status"` 状态行。
  - 导出格式固定为 `{"version":1,"favorites":[...]}`；`parseFavoritesBackup` 限制 256 KB / 5000 条，拒绝坏 JSON、未知版本、缺字段或非数组 `favorites`，跳过非字符串、空值、超长及不在当前目录词表中的条目，并对文件内重复 ID 去重。
  - 导入通过 `mergeFavorites` 与现有收藏合并去重，只追加不覆盖；`favorites.ts` 新增 `setFavorites` 批量写入，写入失败时保留本页会话覆盖并在后续成功写入后清除。
  - 清空采用页内二次确认：首次点击进入确认态并把焦点移到「确认清空」，确认后才写入空数组；取消或切换设置分类会收起确认态并归还焦点，不依赖阻塞式 `confirm()`。
  - 数据页沿用设置面板的两栏、语义色与按钮焦点样式，窄屏不产生横向滚动。
- **验证**：`tests/favorites-backup.test.mjs` 覆盖格式、版本、上限、校验跳过、合并去重与批量存储失败回退；`scripts/visual-regression.py` 的 `verify_favorites_backup` 在真实 Chromium 中验证导出下载内容、二次确认与取消、导入合并/重复导入/非法版本与坏 JSON、焦点与移动端无溢出。

## 2026-12-24 · 目录状态写入 URL（Phase 1）

- **问题**：目录的分类、分面、排序、分组与查询只存在于内存状态，刷新或分享链接就会丢失；浏览器历史只记录选中的资产。
- **决定**：
  - 新增 URL 查询参数：`q`、`category`、`tag`、`style`、`tech`、`source`、`project`、`reuse`、`sort`、`group`、`fav`、`imported`、`curated`；多值分面用重复参数，默认值不写入。
  - 目录状态变化通过 `workbench-router.ts` 的 `setDirectory` 默认以 `replaceState` 更新当前条目；选中资产仍由 `setAsset` 以 `pushState` 推送新条目，目录参数自动保留在分享链接（`assetURL`）中。
  - `popstate` 触发的 navigate 动作恢复历史条目的目录筛选，仅在无资产深链接时重新选择可见项；失效分类在目录到达后回落为全部，非法排序/分组/复用回落默认并从 URL 清理，`asset` / `variant` / `view` 与未知参数保持兼容。
  - 解析与规范化集中在 `src/typed/core/workbench-state.ts`：`normalizeDirectoryFilters`、`applyDirectoryFilters`、`readDirectoryFilters`、`writeDirectoryFilters`。
- **替代**：目录状态只保存在组件内存、刷新后回到默认筛选的行为。
- **验证**：`tests/workbench-router.test.mjs` 覆盖参数往返、多值分面、排序/分组耦合、默认值不写入与旧链接/非法值；`tests/workbench-recovery.test.mjs` 覆盖前进后退恢复筛选与失效分类回落；`scripts/visual-regression.py` 的 `verify_directory_url_state` 在真实 Chromium 中验证 `replaceState` 不新增历史条目、刷新与分享恢复、选中资产 `pushState` 与前进后退、`q` 查询与旧链接兼容。

## 2026-12-24 · 搜索 2.0：语法、拼音、建议与结果动作

- **问题**：全局搜索只能做字面子串匹配，用户无法按类型、主题、项目、标签或收藏收窄结果；超出 240 条的结果被硬截断；错字（如「玻璃材制」）只得到空列表；收藏与定位必须关闭面板或离开搜索；长列表一次性挂载全部节点。
- **决定**：
  - 查询语法：`type:`、`theme:`、`project:`、`tag:`、`fav:` 在存在目录词表时校验取值，非法或未知取值回落为字面词；已识别条件与字面词取交集，并在输入框下方渲染为可单独移除的芯片。识别与移除逻辑集中在 `src/typed/core/search-query.ts`。
  - 拼音：构建期用 `pinyin-pro`（仅开发依赖）生成 `content/search-pinyin.json`（首字母、全拼，按标题/副标题/标签脱敏索引），运行时首次打开搜索面板按需加载并校验版本；索引缺失或加载失败时静默退回字面匹配。
  - 空结果建议：`suggestSearchQueries` 从近似标签、去掉或改写无效 token、热门标签中给出最多 3 条确实能命中的改写；高亮与匹配详情只看去掉语法后的字面词。
  - 结果动作：每行在选项按钮旁提供收藏（切换 `aria-pressed`、不关闭面板、持久化）与在目录中定位（关闭面板、切回目录、焦点移到目标行、更新可分享 URL）。
  - 渐进渲染与最近搜索：移除 240 条硬上限，结果按 60 项分块，滚动近底、键盘越块或「显示更多」继续加载，`Control+End` 直接展开并跳到末项；空查询展示最近 5 条可复用的搜索。
- **替代**：240 条截断与「请缩小关键词范围」提示；搜索只支持字面匹配；结果行只有选择动作。V0.11 的定位稳定性规则（只滚动结果容器、次帧复核、查询变更取消待处理帧）继续保留。
- **验证**：`tests/search-query.test.mjs` 覆盖语法、回退、拼音索引解码、建议与最近搜索；`scripts/visual-regression.py` 的 `verify_search_syntax_and_actions` 与更新后的 `verify_directory_session_and_search_limit`、`verify_search_row_continuity`、`verify_search_experience` 在真实 Chromium 中验证芯片、第二动作、定位、拼音、建议、最近搜索、分块加载与移动端无溢出。

## 2026-12-23 · 面板动效改为锚定内容优先（Phase 0）

- **问题**：全局搜索、目录筛选、设备菜单三处浮层过去先绘制一块不含内容的纯色底板再整体缩放到约 0.1 倍，圆角与描边被压成直角方块，内容又要等到 50%（或 24%）才出现；关闭时触发按钮的 `aria-expanded` 立即复位，形成「方块盖住图标 → 图标突然跳到别处 → 空白块缩回」的断裂。项目说明弹窗则缺少关闭退场，按下 Escape 或点击遮罩时瞬间消失。
- **决定**：删除 `.command-palette-surface`、`.directory-facet-surface`、`.viewport-menu-surface` 三块空白底板，改由面板本体携带内容、边框与圆角参与过渡。
  - 全局搜索与设备菜单：对真实面板节点做 `transform + opacity`，`transform-origin` 取触发按钮中心；收起/重开从当前计算帧续接；触发按钮的视觉激活态独立于 `aria-expanded`，延续到退场结束（`data-search-visible`、`data-viewport-menu-visible`）。
  - 目录筛选：表单留在真实文档流中过渡 `height`、`margin/padding`、透明度与 `translateY(-4px)`，列表随高度自然让位；语义 `hidden/inert` 立即生效，视觉退场用 `fill:'both'` 收尾。
  - 项目说明弹窗：Escape（拦截 `cancel`）、遮罩与关闭按钮共用 140ms 淡出下移 4px 的退场，`::backdrop` 同步淡出，结束后才 `close()` 并归还焦点。
  - 时长与曲线集中到 `src/typed/core/panel-motion.ts`：指针 / 触屏 / 键盘分档，展开 `cubic-bezier(.2,.8,.2,1)`、收起 `cubic-bezier(.4,0,1,1)`；减少动效（系统、应用内、强制颜色）直接显隐。
- **替代**：此前 CSS 为三处浮层单独写的 `@keyframes` 底板缩放、`data-search-moving` 换底、`[data-directory-exit]` 等规则。
- **验证**：`tests/panel-motion.test.mjs` 锁定共享参数与源码结构；`scripts/visual-regression.py` 新增帧采样断言（首帧内容可见、原点命中触发按钮中心、反向连续、退场语义即时、按钮激活态延后、收尾无残留）与弹窗退场检查。

## 2026-12-19 · 同类实现就地展开

过去只有视觉主题默认收起，组件家族要进详情比较。目录改为按已登记的家族和主题就地展开，增加分区跳转，减少重复滚动。保留独立 ID、当前预览、收藏和检索入口。

## 2026-11-22 · 同步上游 PR #43（Style Atlas 客户端组件图鉴）

- **背景**：本轮文档与代码改动基于提交 `2d5e187`，上游在此期间合并了 PR #43（`b86f2a0`）。
- **与本轮改动相关的上游变化**：
  1. 三栏宽度调整：导航栏 236 → 208px、项目栏 320 → 292px；窄屏 204/275 → 190/252px，182/245 → 168/218px。
  2. `ProjectDialog` 新增第三个标签页「页面信息」：本地 Demo 通过 `postMessage` 提供说明，主站只接受当前预览 iframe 且路径一致的消息，并校验链接与颜色。
  3. `scripts/build-react.mjs` 新增 Ant Design 与 Material Web 两个图鉴的打包入口（本轮新增的组件展厅入口追加在其后）。
- **处理**：`assets/styles.css`、`assets/ui/dialog.css` 把本轮改动重新应用到上游新版本上；DESIGN.md、COMPONENT-SYSTEM.md 中的宽度和标签页描述已同步。
- **提醒**：上游已按新宽度更新过 `tests/visual-baselines.json`；本轮的动效改动会再次改变截图，需要重新生成基线。

## 2026-11-22 · 统一动效 Token 与交互反馈（v1.1）

- **决定**：新增三档时长（120 / 160 / 220ms）、两条曲线，以及按主题和强调色取值的状态色 Token（`--hover`、`--accent-line` 等）。规则写入 [DESIGN.md §7](../DESIGN.md#7-动效与交互)。
- **替代**：各组件里零散的 `.14s` / `.15s` / `.16s` / `.18s` 和 `ease` / `ease-out`；写死的蓝灰色边框和悬停色。
- **新增反馈**：按钮按下收缩、目录选中强调条、收藏点击轻跳、弹窗与遮罩淡入、标签页内容淡入、移动端遮罩淡入、菜单从触发点放大。
- **修复的问题**：
  1. 首屏加载时项目列表显示“没有找到符合当前条件的项目”，预览区显示“左侧没有匹配项”。现在显示占位行和“正在加载项目目录”。
  2. 切换项目后 iframe 加载期间没有任何提示。现在顶部显示进度条。
  3. 切换到 teal / violet 强调色后，筛选、下拉、设备按钮的边框仍是蓝色。
  4. 深色主题下“单独打开”按钮和来源链接没有悬停反馈。
  5. 分类导航、快捷筛选、下拉选项、弹窗标签等十多处控件的悬停是瞬间跳变，没有过渡。
  6. 项目条目的键盘焦点框被滚动容器边缘裁掉。
- **视觉基线**：以上改动会改变截图，Chromium 视觉回归需要在人工确认后重新生成基线。

## 2026-11-22 · 删除 React 迁移前的原生控制器

- **决定**：删除 `assets/ui/viewport-switcher.js`、`assets/ui/project-dialog.js`、`assets/ui/mobile-navigation.js`，以及 `assets/core/dropdown.js` 的 `enhanceSelect()`、`assets/core/workbench.js` 的 `projectRowMarkup()`、`assets/core/settings.js` 的 `initSettings()`。
- **替代**：[REACT-MIGRATION.md](REACT-MIGRATION.md) 中「原生控制器继续保留作为独立适配器与测试合同」的决定。
- **原因**：组件展厅改用 React 组件后，这些代码已没有任何页面使用方，只剩测试在测它们，真正运行的 React 代码反而缺少对应检查。
- **测试处理**：原来的行为合同改为检查 React 组件；`projectRowMarkup()` 的副标题逻辑抽成纯函数 `projectRowSubtitle()`，`ProjectRow` 直接使用并单独测试。
- **顺带修复**：
  1. `closeDropdowns()` 原本只能关闭 `enhanceSelect()` 创建的菜单，React 迁移后一直是空操作。现在 `WorkbenchSelect` 展开期间通过 `trackDropdown()` 登记，切换到设置视图或打开移动端目录时会正确收起。
  2. `WorkbenchSelect` 用键盘移动选项时补上 `scrollIntoView`，标签较多时焦点不会移出可见范围（原生版本有这个行为，迁移时漏掉了）。
- **未恢复**：原生下拉支持按首字母快速定位选项，React 版本没有；标签以中文为主，暂不补。

## 2026-11-22 · 组件展厅改用主站 React 组件

- **决定**：`demos/components/workbench-system/` 改为由 `demo.jsx` 直接渲染 `src/components/` 中的 `SearchField`、`WorkbenchSelect`、`CategoryNavigation`、`ProjectList`、`ViewportSwitcher`，检索使用 `filterAssets()`。删除原生 `demo.js`。
- **替代**：展厅调用 `enhanceSelect()`、`projectRowMarkup()` 和手写按钮的旧实现。
- **原因**：展厅和主站是两套行为实现，展厅正常不能说明主站正常。
- **配套改动**：`ProjectRow`、`ProjectList`、`CategoryNavigation`、`SearchField`、`Icon` 从 `react-workbench.jsx` 拆到 `src/components/`；`ViewportSwitcher` 改为导出；展厅打包为 `assets/showcase/workbench-system.js`（IIFE，适配 sandbox iframe）；相关测试改为读取新的组件文件。

## 2026-11-22 · 组件系统文档按 v1.0 架构更新

- **决定**：[COMPONENT-SYSTEM.md](COMPONENT-SYSTEM.md) 的组件清单改为以 React 组件为主站行为实现，`assets/core/` 为共享纯函数，`assets/ui/*.css` 为共享样式。
- **替代**：原清单中「`Ctrl/⌘+K` 在 `assets/app.js`」「本地 iframe 生命周期仍在 `assets/app.js`」以及以 `enhanceSelect()`、`projectRowMarkup()` 为主站实现的描述。
- **核对结果**：
  - `⌘/Ctrl+K` 与 `/` 搜索快捷键在 `src/react-workbench.jsx` 的 `WorkbenchPortals` 中。
  - iframe 生命周期在 `src/components/PreviewFrame.jsx`（`React.memo` + `ResizeObserver`）。
  - `assets/app.js` 只检查 DOM 锚点并调用 `mountWorkbench()`。
- **新发现**：组件展厅 `demos/components/workbench-system/demo.js` 仍调用原生的 `enhanceSelect()` 和 `projectRowMarkup()`，与主站的 React 组件形成两套行为实现。处理方案记录在 COMPONENT-SYSTEM.md 第 3 节。

## 2026-11-22 · 规范文档合并

- **决定**：DESIGN.md 和 AGENTS.md 改为只描述当前有效规则；按版本追加的历史段落移到本文。
- **替代**：原先「v0.x 小节 + 后文声明优先于前文」的写法。
- **原因**：规则层层叠加后，人和 AI 都必须读完全部历史才能判断哪条有效，容易执行过期条款。
- **合并时解决的冲突**：
  1. **弹窗范围**：AGENTS.md 的 v0.6 小节禁止用 modal 显示项目详情，而 v0.7 允许用居中原生弹窗显示「项目说明 / 源码」。统一为：网页预览永远不进弹窗或抽屉；唯一允许的项目级弹窗是「项目说明 / 源码」。
  2. **布局尺寸**：DESIGN.md 开头仍写着 v0.4 的「侧栏 228px、卡片 1.52:1、3/2/1 列」，与 v0.6 双栏（330px）和 v0.8 三栏（236 / 320px）并存。统一为 v0.8 三栏（宽度已被上游 PR #43 调整为 208 / 292px，见下方同日记录）。
  3. **工作台逻辑位置**：v1.0 规定 `assets/app.js` 只做版本校验和挂载，React 层负责全部动态界面；旧的 `assets/app.js` 承担 iframe 生命周期、`Ctrl/⌘+K` 等描述作废。
- **已同步**：COMPONENT-SYSTEM.md 已按 v1.0 架构更新（见上一条）。

---

## v1.0 · React 全工作台架构

- **决定**：主站动态界面全部由 React 19 管理；`src/useWorkbench.js`（Hooks + `useReducer`）是唯一状态协调点；`src/components/` 按职责拆分；React 单根通过 Portals 挂载到原 `index.html` 三栏容器。
- **替代**：原生 JS 控制器（`assets/app.js` 中的筛选、路由、设置、iframe 逻辑）。
- **保留**：旧 DOM 锚点、CSS class、URL 参数、收藏和设置存储键；`assets/core/` 的纯函数继续复用。
- **约束**：`PreviewFrame` 保持 iframe 节点稳定；`demos/` 和 `subprojects/` 不迁移到 React。
- 细节：[REACT-MIGRATION.md](REACT-MIGRATION.md)。

## v0.9 · UI 组件体系：Workbench × Foundation

- **决定**：新增 Workbench UI 组件展厅（`?asset=workbench-components`）；区分 Foundation（跨项目 Token 和 recipes）、Workbench（本站工作台）、展厅（只做演示）三层所有权。
- **原因**：避免把主站业务样式误称为通用组件库，避免演示代码和生产代码分叉。
- 细节：[COMPONENT-SYSTEM.md](COMPONENT-SYSTEM.md)。

## v0.8 · 三栏信息架构

- **决定**：桌面端改为 导航（约 236px）/ 目录（约 320px）/ 预览（剩余空间）三栏；前两栏包在 `div#library-rail` 中，手机上合为一个临时目录面板。
- **替代**：v0.6 的双栏（左侧 330px 项目导航 + 右侧预览）。
- **原因**：用户希望资源导航和项目目录各自独立成栏。
- 细节：[TWO-PANE-WORKBENCH.md](TWO-PANE-WORKBENCH.md) 的 v0.8 小节。

## v0.7 · 顶部工具栏与按需弹窗

- **决定**：项目分类、名称、副标题、设备宽度、收藏、复制链接、单独打开、「项目说明 / 源码」全部集中在预览栏顶部一条 Topbar；「项目说明 / 源码」用居中原生弹窗，源码懒加载。
- **替代**：标题栏和设备预览栏分开的两条工具栏；页面底部固定的状态文字和说明折叠栏。
- **原因**：把最大面积留给真实网页。

## v0.6 · 常驻左右双栏（已被 v0.8 替代）

- **决定**：放弃卡片画廊，改为左侧项目目录 + 右侧常驻真实网页预览；项目详情不再用抽屉或侧边弹出层显示。
- **替代**：v0.4 的卡片画廊和详情抽屉。
- **仍然有效的部分**：网页预览永远不进抽屉或弹窗；收藏和筛选不重新加载 iframe；支持 390 / 768 / 1280px 与自适应预览；外站 iframe 受限时提供单独打开入口。
- **已失效的部分**：左栏 330px 的宽度约定（被 v0.8 三栏替代）。

## v0.4 · 设计质量检查与交互评审

- **决定**：引入 `npm run design:audit`（WCAG AA 4.5:1 对比度与基础交互规范）；资产详情支持手机 / 平板 / 桌面预览宽度；支持 `?asset=<id>` 分享链接；采用开源 UI 设计审查流程。
- **仍然有效的部分**：对比度要求、设备预览宽度、分享链接、收藏不重建列表和 iframe、只保留用户触发的动效、审查流程。
- **已失效的部分**：桌面侧栏 228px、卡片预览约 1.52:1、大屏 3 列 / 中屏 2 列 / 手机 1 列的卡片画廊、详情抽屉的布局与关闭动效。
- 审查流程：[OPEN-SOURCE-DESIGN-WORKFLOW.md](OPEN-SOURCE-DESIGN-WORKFLOW.md)。

## v0.2 · 基础架构

- 每条资产独立 JSON，自动生成前端聚合索引。
- 分类导航数据化，新增分类不改展厅源码。
- 搜索、收藏和视图渲染模块化。
- 本仓 Demo / 外部参考的创建脚本。
- 静态资源白名单构建、Node 原生测试、自动部署。
- 保持原有 Demo URL 与收藏 ID 兼容。

---

## 长期有效的原则（各版本一直保留）

- 主站是工具型工作台，不是营销网页。
- 去 AI 味针对的是主站的模板化设计，不删除 Demo 的艺术风格。
- 没有真实浏览器渲染，不称视觉已验收。
- 第三方内容先保留来源，不无许可镜像。


## 2026-11-23｜设计风格同条目多版本

同一视觉语言可以收录不同开源作者的实现，主目录仍只显示一个风格条目。Topbar 根据 `versions` 展示版本下拉；版本切换同步预览、源码、Design.md、外部来源与可分享链接 `?variant=`，但不更改资产 ID 或收藏键。风格名称与实现模板是两个层次；新风格仍注册为独立资产。初次引入 landfolio（MIT）时以固定提交归档 HTML，新增 86 个风格并附加 115 个版本。

## 2026-11-23 · 全局搜索入口与视觉结构

- 将唯一的全局搜索图标从侧栏移至预览顶栏最左侧，保持 `Ctrl/⌘ K` 和 `/` 快捷键。
- 搜索面板扩为 720px 自适应窗口，使用半透明背景和实际 `backdrop-filter`，为深浅色分别配置透光度；只搜索，不联动目录筛选。
- 搜索结果直接复用 `projectEmoji(asset.id)`，与项目列表保持一致，显示命中片段与匹配字段，保留键盘操作和减少动画设置。

### 2026-11-23 · 搜索入口位置修正

- 按截图标注将全局搜索按钮从顶栏最左端改为设备选择器右侧、竖向分隔线左侧；保持同一行并在 React 与首屏 HTML 中同步结构。

## 2026-11-23 · 设备选择器可用性重设计

- 取消经过即展开：改为点击、Escape 和方向键控制。
- 112px 轻量按钮 + 238px 信息面板，展示设备宽度、选中状态和真实缩放比例。
- 新增 320–2560px 自定义预览宽度、拖动/键盘调节、独立模式记忆，避免重建 iframe。
- 同步更新组件展厅、回归断言及视觉截图基线。

## 2026-11-24 · Phase 1 目录治理：受控标签词表与复用度筛选

- **决定**：`catalog/tag-vocabulary.json` 提供封闭词表（内容类型 38 词 + 风格视觉 59 词），validate 对词表外标签硬性拦截；372 个历史标签经 `catalog/tag-migrations.json` 显式归并，中英重复词合并，技术标签迁入 `technologies`，机器组标签（网页风格/设计语言/视觉参考/Style Atlas 等，共 1287 个实例）删除，`tags` 允许为空数组。
- **替代**：自由打标导致的 372 个零散标签与被批量组标签淹没的标签筛选下拉。
- **新增交互**：项目栏在「排序 / 标签」旁新增「复用程度」筛选（已验证 / 可安装 / 可复制 / 本地实现 / 外部项目），从既有元数据派生（`assets/core/catalog.js` 的 `reuseLevelOf`），状态协议新增 `reuse` 字段并随重置清除。
- **原因**：528 条资产中 400+ 为 Style Atlas 类批量参考，目录被参考流淹没，能拿走复用的部分（可复制/可安装/已验证）无法按需过滤；词表封闭使标签长期保持检索价值。
- **提醒**：项目栏布局变化需要重生成 Chromium 视觉基线（CI workflow_dispatch 勾选 `regenerate-baselines`，产物经人工审核后提交）。

## 2026-11-24 · 目录工具栏与组合筛选

标题行恢复独立的标题/计数，排序与筛选移至第二行，复用度不再固定占用标题行。新增技术栈、资源形式、来源项目和标签的交叉筛选及条件清除；保持主站三栏和 Topbar 对齐。

## 2026-11-24 · 独立风格与目录工作台

拆分视觉风格与内容标签，分组与排序解耦，支持本地筛选方案和未分组长列表窗口化。保留分组原生折叠和完整列表回退。

## 2026-11-24 · 进阶目录筛选

受控风格词表二级组织，多选分面和无覆盖方案备份；大组按窗口渲染、折叠卸载。保留小组和完整列表原有渲染。

## 2026-11-24 · 收敛产品边界

取消个人资产研究与双预览对比工作台；保留三栏、原基础收藏、多维检索、筛选方案及单预览。复用信息沿用项目说明/源码弹窗，不新增工作台或弹窗。

## 2026-11-24 · Foundation 参数编辑试点

在独立 Demo 内编辑 Token，主站复用现有页面信息区。参数协议仅允许固定类型和值域，无任意代码或样式字符串，无额外 iframe 权限。

## 2026-11-24 · 集中质量收口

主站参数面板统一控件尺寸、焦点、枚举、开关和窄屏栅格；数值编辑允许临时清空并明确错误，错误时禁用应用及导出。源码复用操作沿用同一控件视觉。目录行缓存与分组派生保持原 DOM 和预览节点。终末地导航仅保留交互/几何参考，改用独立素材，不再承诺素材级复刻。

## 2026-11-24 · 移动端复用说明视觉复核

CI 45395809046 的实际截图（artifact 14921435938）与此前移动端截图逐项查看：背景效果实验室说明页新增两条复用说明，弹窗 358×456 → 358×584；标题、标签页、信息卡、标签及底部操作完整可读，无裁切。接受这一处预期内容高度变化，仅从实际 PNG 重新采样 mobile-dialog-dark，不修改其他八个基线与比较阈值。完整交互、axe 和跨浏览器验收仍待重新执行。

- 2026-11-25 · v0.7 视觉候选：1600px 以上标准三栏适度放宽目录，保持窄栏偏好与常规尺寸；目录标题13px、紧凑12px、次级11px，选中强调色；将重复标题/计数/控件声明归入 project-row.css 与 directory-controls.css，不改变虚拟行距。原视觉基线保留待正式对照。

- 2026-11-25 · 公共控件候选：设置下拉以触发器为锚点进行 viewport 定位，避开设置滚动容器裁剪，实际锚点移动后关闭并恢复焦点；上展动效从触发器方向进入。公共按钮 hover、pressed 使用共享语义色，系统/应用减少动效均关闭按压缩放与收藏弹跳。

- 2026-11-25 · 源码短屏阅读优先：≤360px 宽或 ≤440px 高默认折叠交付及阅读工具，保留所有入口与可键盘聚焦的独立代码滚动区；短屏压缩弹窗标题/标签。参数错误边框、轮廓和状态文字使用双主题错误令牌，不再以焦点色表示无效值。


## 2026-11-26 · 统一资产平台

保留三栏、既有设计变体与 Foundation 交付；新增仅本地的产品源码历史档案，由私有数据 overlay 进入统一目录。与公开构建隔离，不建设第二工作台，不把源码证据当作独立运行资产。

## 2026-11-26 · 统一资产平台第二批

既有 Topbar 切换固定历史展厅/源码证据，原项目说明增加同类设计参考；保留三栏和独立产品样式。真实宿主复用试验只作为候选证据，不自动晋升或覆盖源项目。

## 2026-11-26 · 统一资产平台第三批

沿用三栏、原 Topbar 与主预览区。追加历史快照不重写旧身份；独立组件夹具可切主题/尺寸并操作实际支持的状态。档案首屏章节及版本锚点、同类真实截图、历史与复用候选、私有交付预检分区。保留产品自身颜色、密度与语义；同类不等于兼容。未新增独立工作台。

## 2026-11-26 · 统一资产平台第四批

真实组件并排运行及固定组合双槽位复用既有选择器、预览和三栏；独立控制各自主题及状态，窄屏顺序堆叠。版本差异采用固定来源文件 Git diff；交付与回滚均新建候选。FrameSlice 接入真实分页/媒体时间轴及字幕、播放器源码档案。宿主继续保留自身设计语言。

## 统一资产平台第五批

保留三栏与现有配方实验室，增加真实项目快捷入口、运行证据标签、并排研究交换和纵向布局，以及只读版本预检。FrameSlice 专业媒体资产使用原组件和锁定来源；会话内存草稿、合成媒体及受限权限均明确展示。配方接入私有版本引用，避免增加独立组合编辑器或混合公开源码。候选阶段冻结范围，Firefox 未完成列为正式发布阻塞。

## 2026-12-02 · 工作台目的地导航

「项目状态」与「设置」按同级独立行呈现；去掉将项目状态复用为设置按钮的样式继承。路由当前项使用强调底色与短竖线，非当前项悬停使用中性底色，键盘焦点单独描边。保留原深链接、三栏结构和窄栏图标。

## 2026-12-02 · 预览状态与恢复路径

显式区分加载、未响应、加载异常和有新鲜响应头证据的内嵌限制。外站 iframe 的 load 仅收起进度，不作为成功证据；空白时可展开帮助、重试当前预览或打开原站。保持三栏、版式、历史行为和沙箱权限。

## 2026-12-02 · 工作台窄屏层级与焦点

预览 Topbar 在窄屏中先显示可读的项目标题，再显示可触控的操作；设备弹层从安全侧展开。移动目录进入时转移焦点，离开或清除筛选时恢复到相应入口。桌面三栏和虚拟目录行几何不变。

### 目录与全局搜索的交付标注

复用次级文字行，不添加徽章、交互入口或第三行。优先保留交付标注，长描述可截断。标签依据实际登记文件和主站已有交付策略，而非人工精选阶段、复制次数或宿主兼容性。

### 2026-12-19 · 组件展示与实时调参

保留原三栏、设备预览、单一资料弹窗和停靠区。目录副标题标明可调能力，全局搜索提供快捷入口。十二项本地组件在同一预览下显示示例和专属字段，允许复制参数和下载带当前值的独立 HTML。外部参考、私有档案及未登记组件不获得额外权限。

### 2027-01-01 · 07A 预览区减负

移除预览与源码底部的相关栏，家族导航留在项目说明。加载只显示顶部细进度条并保留读屏播报。桌面外边距上限从 16px 降到 8px，手机贴边。精简顶栏文案和描边，收紧目录筛选间距，区分分区标题与快捷入口。

### 2027-01-02 · 07B 按基础元素找组件

- 左栏以用户要找的控件为入口，展厅和实验室下移，手工精调和跨仓资源并入目录筛选。
- 每项仅归入一个主类。元素目录按样式平铺，左栏给出总数，目录标题给出当前结果数。
- 收藏、标签、查询与次级条件可以叠加。旧类型链接、全局搜索和原资产 ID 保持兼容。
- 手机选分类后继续展示结果，选中具体样式再回到预览。沿用三栏、现有焦点反馈和预览节点。
