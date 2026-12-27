# UI Vault 组件展示与调参

公开目录统计更新于 2026-12-27。可用 `npm run catalog:map` 复核。

## 从翻牌字幕牌开始

运行 `npm run dev`，访问 [翻牌字幕牌](http://localhost:4173/?asset=split-flap-display)。也可以在全局搜索的空白状态点「查看可调组件」，或输入「实时调参」。结果的第二行显示可以修改的字段，目录里的「可调」与源码交付标注相互独立。

1. 填写首条标语，试一下「快讯」和「老式站牌」。标语按 Unicode 码点计数，最多八个。组合字符可能占多格。修改参数会从首条重新播放，暂停轮播可持续观察同一句。
2. 用滑块试手感，用数字框给精确值。无效值可以按 Esc 恢复。关闭实时应用后，手工点「应用参数」。减少动效偏好下翻牌直接落字。
3. 面板标题旁可切换 34 项组件。切换前点「读取、导入与预设」保存需要的参数。项目深链接只记录资产身份和已有版本，个人输入不会附在 URL。
4. 「源码」查看登记的原始 HTML。「复制参数」保存当前编辑值的 JSON。「下载当前 HTML」将校验后的编辑值写入独立示例。手动模式下编辑值可能与画面不同。下载不包含点赞、播放进度、悬停和焦点等临时状态。
5. 参数接口超时会保留编辑值并暂停自动发送。可重新读取或手动应用。导入 JSON 只恢复编辑值，须自行确认应用。

## 资产盘点

按 `catalog/assets` 中每个资产 ID 计一次，项目按 `catalog/projects` 计。版本、文件、同主题备选不能混作资产数。83 个项目中有 561 条资产，477 条本地、84 条外部。默认目录收拢组件家族与同主题条目，空收藏且未选中备选时展示 420 行。检索可以定位独立 ID。

| 类型 | 总数 | 本地 | 明示单文件复制 | 设计指南 | 主站参数 |
|---|---:|---:|---:|---:|---:|
| component | 301 | 296 | 291 | 296 | 23 |
| effect | 62 | 59 | 58 | 59 | 9 |
| style | 58 | 55 | 0 | 55 | 0 |
| design-style | 37 | 37 | 0 | 37 | 0 |
| layout | 28 | 17 | 17 | 17 | 5 |
| demo | 9 | 5 | 3 | 5 | 1 |
| reference | 61 | 3 | 3 | 3 | 0 |
| resource | 5 | 5 | 3 | 5 | 0 |
| 合计 | 561 | 477 | 375 | 477 | 38 |

### 源码登记与交付标签

- **源码浏览**有 42 项显式登记 `sourceFiles`。其中 41 项显示「源码参考」，另 1 项 Notion Design Demo 同时提供独立 ZIP，显示「可独立交付」。单文件回退读取的 `code` 不计入显式登记。
- **独立 ZIP** 有 7 项登记 `bundleFiles`。其中 6 项各登记一个 HTML，均在 375 项 `copyable: true` 的单文件资产内。只有 Notion 登记了 9 个运行文件，需整包使用。
- **可独立交付**按资产 ID 取两种能力的并集，共 375 + 7 − 6 = 376 项。外部 GitHub 仓库快照不计入本地独立 ZIP。标签逻辑见 [project-delivery.ts](../src/typed/core/project-delivery.ts)，集合核对见 [交付测试](../tests/project-delivery.test.mjs)。

248 项人工精选仍处在 draft。按 projectId 有 32 项属于 ref-davidhdev-react-bits，按 sourceUrl 包含 reactbits.dev 有 38 项，两个集合的定义不同。

## 设计决策与实现边界

- 参考 [React Bits 的 Split Flap Text](https://reactbits.dev/text-animations/split-flap-text) 的预览、调节和源码组织方式。沿用库内原创实现，不引入外部运行时。
- 保持单根 React、三栏和一个主预览。嵌入时突出组件，独立打开保留原说明和本地操作。
- 只有登记了 ID、来源和路径的本地示例可以打开参数面板。原有的 `ui-foundation-kit`、`aurora-field`、`liquid-orb`、`warm-workbench` 保留手动打开和读取方式。
- 34 项可导出组件默认展开，预览加载后读取。iframe 的 load 只触发握手，收到当前窗口、当前请求 ID 和完整合法值的响应后才报告同步。
- `src/typed/core/demo-parameters.ts` 管字段和校验。`src/typed/core/motion-playground.ts` 管分组、示例和单文件定制。搜索与目录使用同一登记表。
- `src/typed/components/useDemoParameters.ts` 管连接与编辑版本，复用单在途请求、最新值队列、超时和导入竞态保护。`src/typed/components/DemoParameterPanel.tsx` 管理输入和撤销。每个组件自己管理动画、手势和业务状态。
- `scripts/lib/motion-bridge.mjs` 提取单文件所需的协议和该项字段。Foundation、Aurora、Liquid Orb 和 Warm Workbench 也按页内嵌所需声明，支持[逐页回退完整核心](DEMO-PARAMETERS.md#单文件生成与回退)。禁止运行时依赖主站参数模块或相邻 Demo。
- 下载要求 copyable 为 true、登记源码路径与预览一致、非私有且仅有一个配置槽。使用原有源码读取器和完整快照校验，写入 JSON 时转义小于号。切换资产会取消尚未完成的读取。

## 首批十二项组件

每项有两种可一键应用的示例，共 41 个字段。原有四个示例合计 57 个字段。

| ID | 调节内容 | 需要观察的行为 |
|---|---|---|
| split-flap-display | 首句、翻片时间、错峰、停留、颜色 | 连续换字后上下半片一致，旧轮次不回写 |
| decrypted-text | 文案、间隔、乱码停留 | 输入按纯文本渲染，读屏文本同步 |
| shine-text | 文案、周期、角度、高光宽度 | 暂停与恢复不重建节点 |
| split-text-reveal | 逐字、上浮、副标题和分句时间 | 重播可以打断上轮 |
| circular-text | 转速、悬停比例、惯性 | 改向保留角度 |
| animated-counter | 时长、减速、错峰 | 最终数值保持固定，数字是演示数据 |
| magnetic-button | 吸附强度、半径、回弹 | 点击语义不受位置变化影响 |
| hold-to-confirm-button | 确认时间、回退、圆角 | 修改时长打断手势，松手或失焦不误确认 |
| like-particle-button | 数量、距离、时长 | 调参仅播放粒子，不改变赞数 |
| dock-magnifier | 放大、范围、上浮 | 键盘也能聚焦放大 |
| glare-hover | 光角、半宽、时长、跟随 | 固定角度与跟随模式分开 |
| border-beam-card | 周期、光束粗细、圆角 | 暂停后保持边框样式 |

## 原生控件接入

[查看 134 项候选及处理依据](CONTROL-CANDIDATES.md)。本轮接入背景 8 项、滚动与视差 7 项、材质 3 项、布局 3 项和逐词揭示 1 项。分组按体验划分，资产统计仍按原目录类型。

示例各有两组可试用的参数。主站滑块连续应用，预览原生滑块完成调整后触发回读。回读要求当前 iframe、资产、请求和编辑版本匹配，保留未提交草稿。协议只传整数，原生小数在适配处换算。下载只保存面板列出的字段。

新增示例逐项核实身份和单文件交付资格，在字段表、分组和示例中登记。复用 `nativeBridgeSource(id)` 并显式绑定现有输入及重置事件。只有滑块且输入事件能完整驱动渲染时才使用 `bindRanges`。其余使用 `bindControls` 显式实现读写。禁止按 DOM 自动开放任意控件。

## 验收

先运行 `npm run check`，再使用项目视觉测试的 Python 环境运行以下命令。脚本启动临时 loopback 服务，使用隔离 profile，限制请求来源，不修改视觉基线。

```sh
python scripts/verify-motion-playground.py --output <本次验收目录> --profiles <独立浏览器配置根目录>
```

专项覆盖翻牌三种视口、异常恢复、快照确认、源码焦点、连改打断、34 项切换与下载后独立页面参数对照，以及新增 22 项的原生控件回读、边界和重置。完整发布仍需单独执行正式浏览器与无障碍门禁。
