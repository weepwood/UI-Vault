# 网页设计风格 · website_designs

## 本仓库归档

当前目录保留 24 个独立 HTML 预览。历史导入清单记录 314 个名称，对应 314 份 Markdown 指南。已登记的预览与指南分别保存在以下位置。

- `demos/experiments/website-designs/examples/<风格名>.html`
- `demos/experiments/website-designs/designs/<风格名>.md`

所有 314 份指南均保存到 UI-Vault Git 仓库，**运行时不从上游仓库请求 Markdown**。资源元数据使用 `designGuidePath` 登记本地文件位置；静态构建将已登记的指南发布到 GitHub Pages，Design.md 标签按需使用 `resolveAsset` 从本站读取。复制和下载取自本站已加载的文档内容；不批量预加载 314 份指南，避免额外流量和渲染负载。

`catalog/assets/website-style-*.json` 是独立元数据源；`content/assets.json` 由 catalog 同步生成，禁止直接手动维护。[历史导入清单](../demos/experiments/website-designs/imported-styles.json) 保留全部指南名称。预览只从目录登记的 24 份 HTML 打开，避免根据指南名称推断不存在的页面。

## 本地预览的交互

本库对 website_designs 与 Landfolio 的 HTML 预览做了局部调整。原有章节导航和有效操作保留。无目标的导航以静态文字展示，示例按钮通过 [本地脚本](../assets/style-atlas/template-actions.js) 展示当前渲染的文字色、背景、字重、字号、内边距与圆角。按 Esc 或点击关闭可回到按钮。示例按钮不会创建账号、发送表单或发起付款。

8-Bit、Art Deco 和 Mid-Century Modern 的十六进制色值可以直接操作。剪贴板在沙箱中不可用时，页面会选中文字供手动复制。

这部分改动只涉及预览层。原版 Markdown 指南、上游链接、署名和许可证均保留。更新上游 HTML 后需要重新核对锚点与示例控件。

## 来源与完整性

- 上游项目：https://github.com/chrislemke/website_designs
- 作者：Chris Lemke
- 授权：MIT，见 `demos/experiments/website-designs/LICENSE.txt`
- 本次归档所依据的固定上游提交：`d533b7e2788d3928d5590c062e1a246d902f4365`
- 归档时将 314 份 Markdown 与上述提交逐一核对 Git Blob SHA，结果完全一致（314/314）。

保留来源链接、原作者署名和许可证。上游链接仅作归属/溯源，不影响 UI-Vault 中已有指南的展示。原始 HTML 可能引用第三方在线字体或图片，不保证 HTML 离线资源完整。

## 更新指南

后续上游更新时，不进行启动时自动抓取或覆盖。人工审核变更、许可证和依赖后，将对应 `.md` 直接更新到本仓库，再修改资产元数据（如需）并运行：

```bash
npm run catalog:sync
npm run check
```

发布前检查已登记的 HTML 和指南一一对应、无外部 `designGuideUrl`、静态产物包含对应 Markdown。历史清单仍有 314 个不同名称。

本地 HTML 针对窄屏换行、图表尺寸、SVG 语法及减少动效做了适配。标有 `data-ui-vault` 的样式属于本地改动。与上游逐字节核对的结论仅针对导入时的指南。

## 多来源风格版本

本仓按主题组织版本。资产的 `preview` 和 `code` 指向默认实现，`versions[]` 保存其他来源的实现。切换版本时仍保留资产 ID 与收藏。分享时使用 `?asset=…&variant=…`。

当前这两类来源合计 36 个主入口。website_designs 有 24 个，Landfolio 有 12 个。另有 26 个 Landfolio 附加版本，共 62 个预览。原始导入的 400 个条目、515 个实现是历史统计。详见 [Landfolio 导入记录](LANDFOLIO-INTEGRATION.md)。
