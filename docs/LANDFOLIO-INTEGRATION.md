# Landfolio → UI-Vault 风格整合与版本对照

## 当前库存

主目录有 12 个 Landfolio 风格入口，另有 26 个附加版本。对应的 38 个 HTML 位于 `demos/experiments/landfolio/themes/`。全部 201 份主题索引仍然保留，供溯源使用。索引存在不代表该主题当前可以运行。

预览保留原作者和 MIT 信息。带 `data-ui-vault` 的样式是本地适配，用于调整窄屏导航、控制装饰溢出及遵循系统减少动效偏好。升级前同时检查这些改动和上游差异。

## 历史导入范围

- 上游仓库：https://github.com/ctlsim/landfolio
- 固定上游提交：`566c8f0a97c87acd0b3ca0bcb911f53159883e63`
- MIT 许可证：`demos/experiments/landfolio/LICENSE.txt`（Copyright © 2026 ctlsim）
- 共 **201** 个独立 HTML 主题（上游 README 标明 201 个，并非泛指“200 多种”）。
- 与已有风格配对 **103** 个版本（同名 19 个，其他按明确设计语言匹配）。
- Landfolio 内部同主题归组 **12** 个版本。
- 新增风格主目录资产 **86** 个。
- 整合后 400 个风格主目录条目，设计风格类共 515 个可预览版本。

## 原始文件与导入状态

初次导入的 201 份 HTML 曾逐一核对上游 Git Blob SHA，当时 **201/201 一致**。这项记录只描述导入当时的文件。当前预览直接读取本地 HTML，部分外部字体和媒体在离线环境会回退。

`demos/experiments/landfolio/designs/*.md` 是由 Landfolio 官方主题名称、描述、标签生成的 **简要归档索引**，不是上游自带的完整 Design.md（Landfolio 并无 201 份同名完整指南）。此处明确区分原始素材与本站整理，避免把索引误称原作者设计文档。

## 分类决策与复查

逐个主题的映射记录在 `catalog/imports/landfolio.json`，包含：上游文件、原标题、描述、标签、匹配模式、对应 UI-Vault 资产 ID。对照优先级：完全同名 → 明确对应的设计流派/别名 → 新增风格。**不因颜色或单一视觉标签相近就强制合并**。个别跨流派混合范例（例如 Bauhaus / De Stijl）使用主导风格归组，保留原始名称供追溯；人工审查时可以调整映射。

## 版本展示协议

单一资产保留原始 ID、标题和 V1 路径。追加 `versions` 仅存其它实现的 `id/label/preview/code/designGuidePath/description/originRepo/sourceUrl/license/projectId`。Topbar 的版本选择改变右侧 iframe、独立打开链接、源码选项和 Design.md；`?asset=...&variant=...` 可分享或通过浏览器历史返回。

## 维护规则

- 新增真实设计流派：创建新的 `catalog/assets/<id>.json`，并登记独立 Project。
- 同一流派第二种实现：在原资产 `versions[]` 追加，禁止重复添加到项目主目录。
- 登记外部模板时保留原作者与 MIT 许可证，检查依赖资源的独立授权。
- 先检查 `catalog/imports/landfolio.json` 再升级上游版本；禁止启动时自动抓取或覆盖归档文件。
- 通过 `npm run catalog:sync` 和 `npm run check` 校验生成清单、静态发布和视觉交互。
