# UI-Vault 资产与多框架扩展指南

本指南针对当前 React 工作台。开始前先阅读 [当前架构](ARCHITECTURE.md)、[设计规范](../DESIGN.md) 与 [第三方授权声明](../THIRD_PARTY_NOTICES.md)。

## 新增独立 Demo

```bash
npm ci
npm run new:demo -- components magnetic-button 磁吸按钮
npm run catalog:sync
npm run check:fast
```

脚手架创建 `demos/<类别>/<slug>/index.html` 和 `catalog/assets/<slug>.json`。Demo 应尽量独立运行，资源使用相对路径，并兼容 GitHub Pages 的 `/UI-Vault/` 子路径。

**双层数据源**：`catalog/projects/*.json` 保存来源项目，`catalog/assets/*.json` 保存独立资产。每条资产需要 `projectId`。`npm run catalog:sync` 同时生成两个 content 清单。详见 [Project 注册表](PROJECT-REGISTRY.md)。类别定义位于 `content/categories.json`；修改类别不需要更新主站导航组件。

### 单选下拉菜单

给单选字段写好 `label`、`select`、`option`，需要分组时使用 `optgroup`。保留控件原有的表单名、校验与 `input`、`change` 处理函数。箭头和右侧留白由共享样式管理，避免额外放置箭头图标。多选、常驻列表和隐藏字段保留自己的行为。

- 工作台和 React 展厅在文档级安装 [共享菜单](../src/typed/core/select-menu.ts)。已有的 `WorkbenchSelect` 沿用其图标与选项渲染。两个入口共用关闭逻辑。
- 独立案例新增或移除单选字段后，运行 `npm run types:sync`。脚本扫描各案例的 `index.html`，在已有脚本中同步 `UI-Vault select-menu` 标记段。单文件复制后仍可离线使用。其他多文件入口由 [内嵌脚本清单](../scripts/lib/select-embeds.mjs) 登记。
- 选择项随打开时的 DOM 更新。键盘可用方向键、Home、End 和字符定位，用回车确认，Esc 取消，Tab 继续浏览。菜单按可用空间上下展开。设计时注意短字段、长选项、深色背景及窄屏下的可读性。

## 新增外部设计参考

```bash
npm run new:reference -- example-ui https://github.com/example/repo 参考项目
```

外部资源需登记 `projectId` 与 `url`（脚手架可为 GitHub 来源自动创建 Project），可选 `siteUrl`（真实可访问的公开演示）、`originRepo`、`sourceUrl` 和 `reuseNotes`。源仓维护独立 React/Vue 站点时，通过 `siteUrl` 内嵌即可，不复制全部源码进入 UI-Vault。

外站可能拒绝 iframe 嵌入，或需要 File System Access、IndexedDB 等沙箱无法允许的能力。用户必须能通过原站链接获得完整体验。不要为了解除限制直接添加 `allow-same-origin`，尤其同为 `weepwood.github.io` 域名不同路径的站点。

## 预览权限白名单

本地表单需要在默认预览里完成校验和模拟操作。部分浏览器会在派发 `submit` 之前阻止原生提交。可让表单的 `submit` 和提交按钮的 `click` 共用一个处理函数，在函数开头调用 `event.preventDefault()`，然后做校验和状态更新。需要原生约束时先调用 `form.reportValidity()`。关闭原生对话框可用 `type="button"` 与 `dialog.close()`。多行输入保留换行和输入法选词，发送快捷键需判断 `isComposing`。在预览内分别用指针与回车验证，并确认每次操作只生效一次。可参考 [多步表单](../demos/curated/multi-step-form-lab/index.html) 和 [消息发送](../demos/curated/message-motion-lab/index.html)。

默认本地 iframe 为 `sandbox="allow-scripts"`；默认外站 iframe 为 `sandbox="allow-scripts allow-forms"`。确实需要的功能，在资产元数据中声明：

```json
{
  "previewCapabilities": ["downloads"]
}
```

可用选项：

| 权限 | 适用场景 | 说明 |
| --- | --- | --- |
| `downloads` | 需要导出文件的 Demo | 允许沙箱下载，仍需要浏览器支持 |
| `popups` | 需要在新标签页打开外部资源 | 可跳出沙箱打开新页面，务必审查来源 |
| `fullscreen` | 本地全屏演示 | 仅允许本地资源 |
| `webgpu` | 本地 WebGPU 材质实验 | 仅允许本地资源，依赖设备支持 |

权限实现位于 [src/typed/core/preview-policy.ts](../src/typed/core/preview-policy.ts)，目录验证位于 [scripts/lib/catalog.mjs](../scripts/lib/catalog.mjs)。禁止自行拼接任意 sandbox 标志。新增权限必须同时更新 schema、验证逻辑和测试。

## 本地资源与源码下载

只有完整自包含、`preview===code`、且不需要 `publish` 附加文件的 HTML，才允许设置 `copyable:true`。使用外部 CSS/JS、字体或图片的 Demo 不应标为单文件可复制；可单独登记已获分发权限的 `sourceFiles`：

```json
{
  "copyable": false,
  "sourceFiles": [
    {"path": "demos/components/example/index.html", "label": "HTML"},
    {"path": "demos/components/example/demo.css", "label": "CSS"}
  ],
  "publish": [
    "demos/components/example/demo.css"
  ]
}
```

`publish` 仅列出浏览器运行所需的公开文件，路径必须位于本仓允许的 `demos/` 内；`sourceFiles` 支持多种源码扩展名，但只有经过许可核实的文件才允许登记和发布。源文件清单和编译产物不是同一回事，不能把构建后单页虚称为完整 React/Vue 源码。

个人学习与设计研究演示可以保留来源已记录、许可尚未核实的参考素材，不再仅凭待核实状态删除或禁止展示。记录原站链接、权利归属和待核实状态；不要将其自动打包成可再分发组件，也不要把个人学习用途解释为第三方授权。

## 项目独立性与分发

UI-Vault 优先作为项目索引，不强制所有 React/Vue/HTML 项目共享同一个工具链。源码弹窗对独立 GitHub 仓库提供整仓 ZIP 快照；子目录项目仍会下载整个仓库。

本地 Demo 经人工确认可独立运行且素材可分发后，可用 `bundleFiles` 登记完整运行文件，由构建器输出 `downloads/<id>.zip`。单文件包只登记可复制的 HTML 入口。多文件包必须包含预览入口，其余文件限于同一 Demo 目录内显式列入 `publish` 的文件。`sourceFiles` 只代表允许浏览的文件。不要将需要 UI-Vault React 业务模块或跨 Demo 相对路径依赖的页面标记为独立 ZIP。

详见 [多框架管理与独立交付规范](MULTI-FRAMEWORK.md)。

## 主站新功能应放在哪

主站在 [src/typed/](../src/typed/) 维护。`src/` 下旧路径的 JS、JSX 和 `assets/core/` 下的兼容模块由 `npm run types:sync` 生成。修改脚本前先查 [生成映射](../scripts/sync-typed-assets.mjs)，已迁移的脚本在 [scripts/typed/](../scripts/typed/) 维护。

| 需求 | 代码位置 |
| --- | --- |
| 启动与 React 挂载 | `src/typed/app.ts`、`src/typed/react-workbench.tsx` |
| 目录筛选与全局检索 | `src/typed/core/catalog.ts`、`src/typed/core/global-search.ts`、`src/typed/useCatalogResults.ts` |
| 目录状态与深链接 | `src/typed/core/workbench-state.ts`、`src/typed/core/workbench-router.ts` |
| 工作台状态协调与纯状态转换 | `src/typed/useWorkbench.ts`、`src/typed/workbench-reducer.ts` |
| 具体交互控件与预览 | `src/typed/components/`、`src/typed/components/PreviewFrame.tsx` |
| 公开源码白名单与交付标注 | `src/typed/core/source-files.ts`、`src/typed/core/project-delivery.ts` |
| 共享 CSS | `assets/ui/`、`assets/styles.css` |
| 既有跨项目 Token 与样式参考 | `subprojects/ui-foundation-kit/` |
| 元数据与发布协议 | `catalog/asset.schema.json`、`catalog/project.schema.json`、`scripts/lib/catalog.mjs`、`scripts/lib/projects.mjs`、`scripts/build.mjs` |
| 回归测试 | `tests/`、`scripts/visual-regression.py` |

`src/typed/app.ts` 只校验静态页面结构并启动工作台。筛选、路由、设置与 iframe 生命周期由 React 层管理。

## 变更完成的检查清单

1. 记录来源、已知许可证及待核实状态，区分学习展示与可再分发交付。
2. 改动规范 TypeScript 后运行 `npm run types:sync` 和 `npm run typecheck`。改动资产或项目登记后运行 `npm run catalog:sync`。
3. 保留稳定 ID、URL、存储键与三栏 DOM 锚点。
4. 日常运行 `npm run check:fast`。构建或发布白名单变更运行 `npm run check`，涉及交互和预览权限时加做浏览器专项。详见 [检查与构建](../README.md#检查与构建)。
5. PR 描述中写明新权限、外部依赖和测试结果；参见 [贡献指南](../CONTRIBUTING.md)。
