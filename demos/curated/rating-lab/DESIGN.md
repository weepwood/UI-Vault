# 在线评分 · 星级步进、悬停预览与分布统计

链式内嵌第 121 轮手工精选实验，状态 `draft`，待人工评审。本轮继续补 `component` 类高频组件：仓库此前无评分（rating）curated 实验，已有 component 实验里 activity-rings-lab 是进度环只读展示、coupon-promo-lab 是金额试算，均不覆盖「已提交值 vs 悬停预览值」的双值状态、半星粒度与键盘步进口径、清零口径，以及只读聚合与可评输入之间的边界。

## 来源与授权

- 规范方向参考 [W3C APG · Radio Group Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)。实施前实际打开官方模式页核实以下条目：单选组是「至多一项被选中」的 checkable 按钮集合，可全未选中以强制用户作出选择；容器 role=radiogroup、每项 role=radio、选中项 aria-checked=true；Tab/Shift+Tab 只进出组一次，有选中项时焦点落在选中项、无选中项时落在第一项；方向键（→/↓ 与 ←/↑）移动焦点并同时取消前一项、选中新聚焦项，首尾循环；Space 选中聚焦项（已选中则无动作）。该模式页本身就给出 **Rating Radio Group Example**（五星评分单选组），因此本实验的 aria 语义选 radiogroup/radio 而非 slider——理由：评分是有限离散档位的单选语义，APG 有现成评分示例背书；slider 口径（连续值、aria-valuenow）更适合音量/进度类，普通资产 `rating-stars-motion` 已用 slider 口径实现，本实验正好与其构成两种语义口径的对照。
- 独立重实现：未复制或移植 APG 示例源码，未引入依赖（原生事件 + 手写状态机）；页面页脚保留显著署名与原链接。上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices），许可证为 W3C Software and Document License；复用已注册参考项目 `ref-w3c-apg`。课程文案与评价计数均为自写虚构。

## 状态模型

- 双值分离：`state.value` 是唯一已提交值（0 表示未评分），`state.hover` 是悬停预览值（null 表示指针不在星上）。指针移动只经 `setHover` 改 hover——`previewValue` 派生当前显示值（hover 优先），渲染填充按显示值走，但 `aria-checked` 只认 value，提交计数也只在 `commitValue` / 键盘选中时变化；指针移出置 hover=null，显示立即恢复已提交值。hover 绝不写 aria-checked 是本实验与「划过即半提交」写法的核心区别。
- 半星粒度：可提交值集合 `VALUES` = 0.5–5.0 共 10 档，DOM 上每颗星由左右两个半星段 radio 构成，指针命中段即其值（`valueFromSegment` 按星内横向比例 ≤0.5 取半星、>0.5 取整星，是同一口径的纯函数形式）；`clampRating` 把任意数值吸附到 0.5 网格并钳制 0–5，`isSettable` 校验提交值必须落在 10 档之内，非法值整步拦截。
- 提交与清零：点击经 `commitValue` 单入口——与已提交值不同则提交并计 `submissions`；相同则看 `clearOnRepeat` 开关：开（默认）时清零并计 `clears`，关时无动作返回 false。清零按钮与 Delete 键走 `clearRating`，未评分时拦截。清零后焦点锚点保留在原值位置（`focusValue` 不变），方便改评。
- 聚合派生：只读区聚合不写死任何平均数——`aggregate` 从原始计数 `BASE_COUNTS`（虚构五档整数计数 18/26/74/168/214，共 500 条）出发，派生总数、加权平均分与五档分布百分比。`includeMine` 开（默认）且已评分时，我的评分按 `bucketFor` 向上归档计入一条（0.5→1 档、3.5→4 档、5→5 档），平均分随之由整数档重算——因此聚合平均分用的是归档后的整数档值，与我的精确半星值不同，页内与读数（「含我的 1 条，按 n 星档计入」）都写明这一口径，避免读者拿 4.07 去和半星值对账对不上。

## 键盘与减少动效口径

- 键盘（严格按 APG 单选组 + 两处评分扩展）：roving tabindex 由 `anchorValue` 派生——已评分时锚点=已提交值，未评分时锚点=`focusValue`，只有锚点 radio 的 tabindex=0，Tab 只进出组一次，进组焦点落在锚点；方向键经 `stepFocus` 移动焦点并同时选中（选中跟随焦点，与 APG 一致），Space 经 `checkFocused` 选中聚焦项（已选中无动作）。两处偏离 APG 的扩展并注明：① Home/End 跳到 0.5/5（APG 单选组未定义 Home/End，借 slider/通用口径补齐）；② Delete/Backspace 清零（单选组本身无清零，评分场景需要撤销评分）。方向键在首尾**不循环**而是钳制停住——APG 原文是循环回绕，本实验选择钳制：评分有明确的最小/最大语义端点，循环会把「想给 5 星」误绕成 0.5 星，代价是与 APG 原文不一致，评审时可改回循环。
- 键盘步长：`keyStep` 可在 0.5 / 1 两档切换（`setKeyStep` 只接受这两档）。步长 1 时方向键一次跳过一个 radio，这偏离 APG「方向键移到相邻 radio」——理由是 10 档半星下逐档步进过慢，给出整星快进档作为可调口径；Space 选中与焦点落点口径不随步长变化。
- 减少动效：本实验无自动推进时钟，`prefers-reduced-motion` 只关停星形填充与分布条的过渡，评分直接落位；其余状态机口径完全一致。

## 近邻区别

- 普通资产 `rating-stars-motion`（评分星级）：对方是 role=slider 的星形动效成品组件——双层 SVG 裁剪半星填充、落值时逐星弹性点亮，卖点是动效手感，无参数对照、无清零/步长口径、无聚合读数，非 curated；本实验是 radiogroup 口径的评分状态机实验台（双值分离、清零与步长口径可调、聚合由原始计数派生），与其关系同 magnetic-button 之于 magnetic-hover-lab 的先例。两者还构成 slider vs radiogroup 两种 aria 语义口径的对照。
- `activity-rings-lab`：对方是健身活动环的只读进度展示（比例、连续达标天数），无可评输入；本实验核心在可评输入的双值与键盘口径，聚合区才是只读展示。
- `coupon-promo-lab`：对方是优惠金额试算（整数分口径的金额组合），与评分的档位选择状态机无关。

## 复用边界

- 聚合归档口径是演示取舍：真实产品若要精确平均分，应保存每条评分的精确值再求平均，而不是先归档到整数档；本实验故意用「原始计数 + 归档」呈现计数型聚合的常见实现（数据库里只有五档计数时只能这样算），并把误差来源写明。
- 半星命中区占整组宽度的 10%，最宽 44px，窄屏会小于 44px：触屏上半星精度难以可靠命中，生产实现应在触屏降级为整星粒度或放大命中区，本实验保留半星以完整呈现粒度口径，未做设备分流。
- 焦点锚点在清零后停留在原值：这是本实验的选择（方便改评），若产品要求清零后焦点回第一项，只需改 `anchorValue` 在 value=0 时返回首档，状态机其余部分不受影响。
- 分布条只呈现五档整数分布：半星分布（如 3.5 星有多少条）在计数型聚合里不存在对应档位，若要呈现需改存原始评分明细，属于数据模型升级而非本实验的渲染问题。
