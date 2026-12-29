# UI Vault 资产导航与整理计划

知道名称时用全局搜索，想比较实现时从第二栏的「同类索引」开始。维护目录从 `npm run catalog:map` 开始。下列数字按 2026-12-30 的公开目录统计，历史版本数量见各自的验收记录。

## 同类索引

1. 在「全部资源」保持「精选优先」，打开第二栏的「同类索引」。例如选择「背景与材质」里的「网格背景」，目录会定位到该组并展开，右侧预览不变。
2. 点标题打开对应示例，点右侧数字展开或收起。数字是整组条目数，包含首项。收起时仍保留当前选中项与收藏项。「全部展开」可查看完整列表。
3. 分类内只归并当前分类中的实现。搜索、查看收藏、手工精选、跨仓资源、显式筛选、分组或改用其他排序时逐条列出。索引只在有可归并组时显示。

## 找到合适的实现

| 需求 | 在目录或全局搜索中输入 | 如何继续 |
| --- | --- | --- |
| 精确呈现金额 | 金额变化、NumberFlow | 在[多语言金额变化](../demos/curated/amount-transition-lab/DESIGN.md)中切换地区和币种，改变报价时观察符号与小数位 |
| 多选后保持相对顺序 | 多选排序、Batch Reorder | 在[素材清单](../demos/curated/batch-reorder-lab/DESIGN.md)里把 B、D 放到 E 后，分别用键盘和指针试一次 |
| 决定是否执行 AI 提议 | 工具调用、Agent Approval | 在[封面改名](../demos/curated/agent-approval-lab/DESIGN.md)中拒绝一个方案，或模拟部分失败后仅重试第二项 |
| 估算正文会占多少行 | 混排测量、Pretext | 在[流式字号标尺](../demos/experiments/fluid-type-ruler/DESIGN.md)中固定字号、收窄正文栏，对照浏览器的实际行数和高度 |
| 只接收部分文件 | 部分接收、LocalSend | 在[文件队列](../demos/components/file-selection-queue/DESIGN.md)中模拟邀请和撤回，再到[任务恢复](../demos/components/job-recovery-panel/DESIGN.md)选「部分接收」，检查只有已选文件会进入任务。两页使用同一组样例，各自独立运行 |
| 看清减小图片的代价 | 图片压缩、Squoosh | 在[对比滑杆](../demos/curated/compare-slider-lab/DESIGN.md)里选择「图片压缩」，比较输出字节数与灯塔边缘，再到[截图美化](../demos/curated/screenshot-beautify-lab/DESIGN.md)检查文字细节 |
| 从设计问题找到规范 | 设计词汇库、设计资源索引 | 从[多行文本截断](../demos/experiments/design-vocabulary/DESIGN.md)或[输入法选词误提交](../demos/experiments/design-resource-library/DESIGN.md)出发。在「项目说明 / 源码」中打开 Design.md，可从「本页目录」直达参数和反例 |
| 看相同用途的不同做法 | 网格特效、图标坞、验证码输入、选座（任选其一） | 打开详情的「相关实现」，比较行为及来源 |
| 区分输入建议和选择 | 自动补全、Autocomplete 或 Autosuggest | 能提交任意词时看[搜索建议](../demos/curated/search-suggest-lab/DESIGN.md)，只接受列表值时看[限定单选](../demos/components/combobox-search/DESIGN.md)，要执行动作时看[命令面板](../demos/curated/command-palette/DESIGN.md) |
| 选择数字反馈 | 入场计数、计数 动画中断、逐位翻牌 | 对照[一次进入](../demos/components/animated-counter/DESIGN.md)、[连续改变目标](../demos/curated/count-up-lab/DESIGN.md)和[逐位进借位](../demos/curated/flip-counter-lab/DESIGN.md)的终值与中断处理 |
| 区分预览和保存 | 取色器 松手提交 | 在[取色器](../demos/components/color-picker-pro/DESIGN.md)中拖动后取消，再试键盘调整和手输色值 |
| 选择出错后的下一步 | 失败恢复、选择性重试 | 区分[恢复同一确认操作](../demos/curated/alert-dialog-lab/DESIGN.md)、[恢复内容](../demos/experiments/contextual-empty-states/DESIGN.md)和[只重试失败项](../demos/components/job-recovery-panel/DESIGN.md) |
| 找可调的背景 | 背景特效 定制导出 | 8 项，按密度、速度、相位等字段继续查找 |
| 调整滚动节奏 | 滚动动画 定制导出 | 7 项，包含滚动字带、堆叠卡片和吸附 |
| 比较表面材质 | 材质效果 定制导出 | 3 项，方向性材质、折射玻璃、噪点覆层 |
| 测试宽度与排版 | 布局组件 定制导出 | 3 项，面包屑、构图、Frame Lab |
| 找全部主站参数面板 | 实时调参 | 38 项，其中 34 项支持「定制导出」或「自定义 HTML」 |

**分类**决定浏览入口，**组件家族**连接相同用途的实现，**交互机制**描述具体行为，**交付能力**说明能拿到什么。比如点阵背景登记在界面组件，互动网格登记在动效实验，两者能通过「网格特效」一起找到。想跨分类时先清空当前分类或使用全局搜索。来源、许可、参数和评审状态按各自 ID 保留。

预览下方的「相关组件」会把文件接收与重试、图片对比与截图美化、设计词汇与资源索引、Infinity New Tab 的静态布局与 Vue 交互镜像分别列为「配套案例」。这些入口能双向跳转，保留各自的家族、收藏与来源。切换时不传递输入内容。

没有独立站点的外部项目在预览区直接展示来源、复用要点、技术与许可。下方「本地案例」提供两个可操作的对照。例如，查看 Ant Design 穿梭框时可进入本库的双栏分配与层级选择示例。配对只表示交互任务相关，不代表实现或授权相同。

长指南的目录参考 [Starlight 的章节导航](https://github.com/withastro/starlight/blob/ea2fd28b3ee3bba3ae4b55409af02d993ab7be8b/packages/starlight/src/components/TableOfContents.astro#L7)。正文至少 900 个字符且含至少 4 个二、三级标题时，Design.md 标签页会列出章节。超过 8 节时默认折叠。选中标题后按「回到目录」，焦点返回对应条目。带井号的代码示例留在代码块内，页面分享地址保持不变。

## 读懂目录

- 86 个来源项目，564 条公开资产，480 项本地、84 项外部。默认收起时，空收藏且未选中备选的目录展示 420 行。57 个组件家族覆盖 168 项，18 个视觉主题覆盖 51 项，共 75 组。另有 345 个独立入口。
- 原始类型中，界面组件 304、动效实验 62、布局模板 28、独立 Demo 9、视觉风格 58、设计风格 37、设计资源 5、设计参考 61。精选是跨类型集合，251 项均为草稿，不另计入总数。
- 精确标题、预览入口、单个本地入口文件字节三项比对均未发现重复。结果不涵盖相似视觉、依赖目录、URL 跳转或外站内容。相似项先做关联，只有核对指南、实现差异和许可后才考虑按主题收拢。
- 480 项本地资产均已登记 `designGuidePath`。其中 53 个原版在复制 AI 参考时附带专项行为约束与建议验收场景。此统计只反映已登记的内容，不表明已通过浏览器验收。
- [旧玻璃演示](GLASS-MATERIAL-LAB.md) 有独立的离线材质操作，继续保留。已移除按 314 个指南名拼接预览地址的旧图鉴，导入名称保存在 [风格导入记录](../demos/experiments/website-designs/imported-styles.json)。

### 复用时先看什么

| 入口 | 设计指南 | 使用边界 |
| --- | --- | --- |
| 浏览器设置指南 | [列表、详情与本地清单](../demos/experiments/browser-flags-guide/DESIGN.md) | 仅查阅资料，保留原始核对日期 |
| AI UI Skills 手册 | [阅读顺序与指令复制](../demos/experiments/design-skill-handbook/DESIGN.md) | 仅展示命令，不自动安装 |
| 设计词汇 | [检索与实践指令](../demos/experiments/design-vocabulary/DESIGN.md) | 支持逐词指令，保留原始来源和整页复制限制 |
| Workbench 组件展厅 | [真实 React 控件接入说明](../demos/components/workbench-system/REUSE.md) | 沿用已审阅的文件范围 |
| Forma 展厅 | [操作、降级与源码入口](../demos/experiments/immersive-3d-forma/DESIGN.md) | 浏览构建产物，从 React 与 Three.js 源码复用 |

`npm run --silent catalog:map -- --json` 的 `review.missingGuides` 应为空。本地资产可以登记已有的接入文档。设计指南要能回答使用场景、交互边界和验证方法，登记时保留原有复制、打包和许可范围。

### 复用筛选与旧方案

在「复用条件」中选「单文件复制」可找到全部可复制的单文件 HTML，选「独立 ZIP」可找到登记了完整运行文件的本地包。两种筛选可以命中同一个资产。目录与全局搜索都显示同一交付标签，统计见 [源码登记与交付标签](COMPONENT-PLAYGROUND.md#源码登记与交付标签)。

「按复用主组」每个 ID 只列一次。本地资产依次优先归入精选定稿、独立 ZIP、单文件、本地实现。精选定稿只表示人工精选的 `curationStage` 为 `stable`，不承诺安装或跨项目兼容。外部参考仍归入外部项目。

读取、应用或导入 v1 方案时，原 `reuse` 值按旧主组恢复。`copyable` 显示为「单文件组」，`installable` 显示为「ZIP 主组」，`verified`、`sample`、`reference` 仍分别表示精选定稿、本地实现、外部项目。需要交叉匹配时，重新选择「单文件复制」或「独立 ZIP」并保存方案，新值分别为 `singleFile`、`standaloneBundle`。旧方案不会自动改写。

## 文件归属

| 修改目的 | 维护位置 | 验证方式 |
| --- | --- | --- |
| 改标题、分类、来源、许可 | `catalog/assets/<id>.json` 和 `catalog/projects/<id>.json` | `npm run catalog:sync` 后检查生成差异，禁止手写 content 下的聚合清单 |
| 改本地实现 | 以资产 preview、designGuidePath 和 sourceFiles 为准 | 核对独立打开、主站沙箱与复制边界。不要按类型搬目录 |
| 增加同类导航 | [src/typed/core/component-families.ts](../src/typed/core/component-families.ts) 的 `COMPONENT_FAMILIES` | 按 section 指定索引分区。一个 ID 只归一个家族，至少两个真实实现，双向可达 |
| 补充行为搜索 | [src/typed/core/interaction-mechanisms.ts](../src/typed/core/interaction-mechanisms.ts) 的 `INTERACTION_MECHANISMS` | 同一实现可以有多个经过核对的机制 |
| 调整主题与默认折叠 | [src/typed/core/catalog-consolidation.ts](../src/typed/core/catalog-consolidation.ts) 的 `THEME_GROUPS`、`directoryGroups` 和 `directoryRows` | 保留收藏、选中项、单独检索与原深链接 |
| 增加调参和独立导出 | [组件接入说明](COMPONENT-PLAYGROUND.md) | 核对参数、许可、原生回读、移动端与下载还原 |
| 检查发布内容 | 构建脚本、白名单、dist | dist 是可重建产物，私有档案、截图和本机盘点输出不进入公开目录 |

修改上述 TypeScript 源码后运行 `npm run types:sync` 和 `npm run typecheck`。盘点脚本读取 `assets/core/` 下生成的兼容文件，同步后再核对结果。

## 接下来按顺序维护

1. **先提升桌面资产质量。** 按 [桌面批次](ROADMAP.md#桌面资产质量优先) 逐项改进视觉、交互与复用说明。移动端专项适配后置。
2. **再消化现有候选。** 按 [逐项清单](CONTROL-CANDIDATES.md) 的「下一批」处理 22 项。先解决复古网格色相步长、边框裁切、轮播重测和滚动位置保持。一次处理一个样例，完成后同步清单与专项测试。
3. **继续补高频家族。** 先查导航与表单，再查数据编辑与时间轴。对剩余 39 个动效候选逐项确认暂停、重放、键盘和减少动效。只对有可靠对应实现的项目建立关系，避免强行给单例分组。
4. **单独处理混合控件。** 17 项先拆分外观和业务状态，34 项保留原生业务操作。用户评审后再调整精选阶段。新增组件先搜索已有家族和交互机制，记录新实现的区别。
5. **每批结束核对目录。** 先运行 `npm run catalog:check` 和 `npm run catalog:map`。需要逐项明细时使用 `npm run --silent catalog:map -- --json`，输出到仓库外。命令只读公开登记和本地入口，发现重复时列出 ID 供人工核对。再运行项目测试与相关浏览器验收。

更多入口见 [当前路线](ROADMAP.md)、[来源注册表](PROJECT-REGISTRY.md)、[添加示例](ADDING-DEMO.md) 和 [手工精选规则](CURATED-LABS.md)。
