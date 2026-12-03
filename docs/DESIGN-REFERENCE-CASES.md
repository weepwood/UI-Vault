# UI 设计参考案例：从原文到可复用样例

## 为什么先做这批

本轮加入前，目录有 531 条资源，其中 459 条属于「设计风格」或「视觉风格」。已有客户端风格实验覆盖 Carbon 和 Atlassian，但目录中没有把提交前复核、批量选择、空态恢复登记为独立交互案例。首批补这三条，便于在 MRR、TODO 和 UI-Vault 复用具体行为，而不是再加同一套系统的入口。

| 案例 | 来源 | 先尝试用到 |
| --- | --- | --- |
| [提交前复核](../demos/experiments/review-before-submit/DESIGN.md) | [GOV.UK · Check answers](https://design-system.service.gov.uk/patterns/check-answers/) | 发布前确认、打印前核对 |
| [表格批量选择](../demos/experiments/batch-selection-table/DESIGN.md) | [Carbon · Data table](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) | 多选审核、任务归档 |
| [空态与解决路径](../demos/experiments/contextual-empty-states/DESIGN.md) | [Atlassian · Empty state](https://atlassian.design/content/designing-messages/empty-state/) | 首次使用、搜索无结果、加载失败和权限不足 |

## 后续怎么收集与集成

1. **按问题收集，不按品牌凑数。** 先写清「什么人、在什么情况下、完成什么动作」，再查已有资产是否已覆盖该行为。
2. **用一手来源。** 链接到官方说明或具体示例，记录能观察到的交互、不能确定的细节和许可边界。授权不清楚时保留外链，不打包源代码、字体、插画或截图。
3. **区分两种交付。** 仅收藏原站用外部参考；需要试用时，做最小的原创 HTML 样例和 DESIGN.md。只有确认自包含且允许再分发时才提供复制或 ZIP。
4. **把方法写成复用任务。** 每份指南包括适用场景、状态与操作规则、不适用边界、宿主接入与验收。通过现有「设计参考 → 项目说明 / 源码」交付，不新增导航或运行时依赖。
5. **验收后登记。** 在 `catalog/assets/` 登记 `sourceUrl`、`designGuidePath`、`reuseNotes`，执行 `npm run catalog:sync`。至少复验关键行为、键盘路径、明确的错误或空态，并检查预览能在现有 iframe 中运行。

使用时可把「宿主约束 + 指南行为 + 对应源码」一起交给 AI：保留项目自己的设计 Token、数据与授权机制，只移植已证明有意义的状态变化。

本批浏览器验收：构建后运行 `python scripts/visual-reference-cases.py`（需要 Playwright Chromium）。
