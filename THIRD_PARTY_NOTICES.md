# 第三方软件与素材声明

UI-Vault 包含原创代码、第三方开源组件，以及用于研究的外部设计参考。**本文件是来源登记和许可检查清单，不是对任何第三方资产的再分发授权。**

| 范围 | 来源 | 授权状态 / 注意事项 |
| --- | --- | --- |
| Lucide 图标 | [lucide.dev](https://lucide.dev/) | Lucide 图标依其 ISC 许可证使用，保留相关声明 |
| Liquid Orb / WGSL 演示 | [LerSent001/orb](https://github.com/LerSent001/orb) | 上游 MIT；本仓 Demo 附有上游许可文件，改编内容需保留署名 |
| Ant Design 图鉴 | [ant-design/ant-design](https://github.com/ant-design/ant-design) | 使用 npm 依赖；按依赖锁文件和对应包许可证执行 |
| Material Web 图鉴 | [material-components/material-web](https://github.com/material-components/material-web) | 参考官方组件，按相应许可证执行 |
| 终末地导航标签中的激活插画 | 《明日方舟：终末地》官方网站素材 | 未核实公开再分发许可；本次从当前版本移除，使用独立 CSS 渐变替代 |
| 终末地导航标签中的 HarmonyOS Sans SC 字体 | 来自原站的字体文件 | 未核实公开再分发许可；本次从当前版本移除，使用系统字体替代 |
| Page Mirror 外部镜像 | 各网站与源仓库 | UI-Vault 仅登记链接；站点镜像本身的代码与素材授权需在源仓逐项核实 |
| [多语言金额变化](demos/curated/amount-transition-lab/DESIGN.md) | [NumberFlow](https://github.com/barvian/number-flow) | 参考数字分段思路（MIT），本例使用浏览器原生国际化 API 独立实现 |
| [素材清单成组排序](demos/curated/batch-reorder-lab/DESIGN.md) | [dnd kit](https://github.com/clauderic/dnd-kit)、[React Aria](https://github.com/adobe/react-spectrum) | 参考取消恢复和键盘拖放（MIT、Apache-2.0），本例的封面与交互均为原创，无需加载组件库 |
| [工具调用与确认](demos/curated/agent-approval-lab/DESIGN.md) | [affectUI](https://github.com/flohoeller/affectui)、[BoardUI](https://github.com/BoardUI/boardui) | 参考调用状态与日志表现（均为 MIT），本例采用原创封面与模拟事件，未引入上游代码、图标或品牌素材 |
| [流式字号标尺](demos/experiments/fluid-type-ruler/DESIGN.md) | [Pretext](https://github.com/chenglou/pretext/blob/6ed1edd294698374ab2fb0d3eb36276527084879/README.md#L253) | 参考字体与排版的测量限制。原项目采用 [MIT 并附第三方声明](https://github.com/chenglou/pretext/blob/6ed1edd294698374ab2fb0d3eb36276527084879/LICENSE)，本例自行用浏览器接口测量，未移植代码、断行表或字库 |
| [文件接收](demos/components/file-selection-queue/DESIGN.md)与[任务恢复](demos/components/job-recovery-panel/DESIGN.md) | [LocalSend](https://github.com/localsend/localsend/blob/0ec50e5829e8cdb3e8b53379b25edccbdb42f47d/app/lib/pages/receive_page.dart#L340) | 参考接收选择、拒绝与撤回状态。原项目采用 [Apache-2.0](https://github.com/localsend/localsend/blob/0ec50e5829e8cdb3e8b53379b25edccbdb42f47d/LICENSE)，本例用虚构文件和本地事件独立演示 |
| [在线对比滑杆](demos/curated/compare-slider-lab/DESIGN.md)与[截图美化](demos/curated/screenshot-beautify-lab/DESIGN.md) | [Squoosh](https://github.com/GoogleChromeLabs/squoosh/blob/e8d35e0fb66eb16eff6fe8fc773eabcbb7128de3/src/client/lazy-app/Compress/index.tsx#L658) | 参考旧任务失效的处理方式。原项目采用 [Apache-2.0](https://github.com/GoogleChromeLabs/squoosh/blob/e8d35e0fb66eb16eff6fe8fc773eabcbb7128de3/LICENSE)，本例用浏览器内置编码器处理原创画面，未引入上游编解码包或样图 |
| [设计指南页内目录](src/typed/components/DesignGuide.tsx) | [Starlight](https://github.com/withastro/starlight/blob/ea2fd28b3ee3bba3ae4b55409af02d993ab7be8b/packages/starlight/src/components/TableOfContents.astro#L7) | 参考按标题层级组织章节的方式。原项目采用 [MIT](https://github.com/withastro/starlight/blob/ea2fd28b3ee3bba3ae4b55409af02d993ab7be8b/LICENSE)，目录沿用本仓 Markdown 渲染器，未引入 Astro 组件 |

终末地导航保留原站来源链接，当前版本不再引用或发布原站插画及字体，仍不声明原作品的商业复用授权。历史 Git 提交或旧部署可能仍包含原资源；本次没有重写 Git 历史。

根目录的 [LICENSE](LICENSE)（MIT）自 2026 年起生效，**仅覆盖仓内原创的代码、文档与示例 Demo**。上表及各素材自带许可文件所涵盖的第三方素材不受根许可证约束，授权状态以对应来源及其原许可证为准；"未核实公开再分发许可"的素材在得到授权证明或被替换前，不得视为可自由复用。

新增第三方素材时记录：源项目、原始 URL、权利人、许可证类型、获取日期、是否允许修改和再分发、是否需要保留声明。

- [pinyin-pro 3.29.5](https://github.com/zh-lx/pinyin-pro)（MIT，Copyright (c) 2022-present zh-lx）。2026-12-27 核对锁定版本的 npm 包及随附 LICENSE。只在构建时生成拼音搜索索引，站点运行时不加载该库。

- axe-core 4.10.3：MPL-2.0，开发测试依赖，供本仓浏览器无障碍审计；不作为公开站点运行时文件交付。

### 目录授权复核（2026-11-24）

基于本轮 528 项目录的许可说明文本筛查，33 项明确标有未声明/未核实等字样：30 项为 Style Atlas 本地展示，均未标记可复制；3 项为 Background Effects、Emboss Poster Lab、Glass Lab 外部索引。本次未核实上游最新许可证或全部素材权利，不将筛查视为授权证明。12 项 Frame Lab 的共享资源依赖另行修正，教学样例的许可说明不自动扩展为商业再分发许可。

- PrismJS 1.30.0（MIT，Copyright 2012 Lea Verou）：用于独立源码解析 Worker，仅使用 tokenize，不启用 DOM 高亮插件；保留 `assets/vendor/Prism-LICENSE.txt`。版本和 tarball integrity 固定，待真实 npm ci 验证。上游 https://github.com/PrismJS/prism/tree/v1.30.0 。

- Radix UI 1.4.3（Tabs 使用 @radix-ui/react-tabs 1.1.13）及 dnd-kit core 6.3.1 / sortable 10.0.0 / utilities 3.2.2 / accessibility 3.1.1：MIT；主站按需打包交互实现，保留实际 npm 许可文本 `assets/vendor/Layout-motion-LICENSE.txt`。Registry 只交付原创适配器，宿主按声明版本自行安装运行时。
