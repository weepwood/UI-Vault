# 在线步进器 · 设计说明

## 来源与授权

- 设计参考 [W3C APG · Spinbutton Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/)：spinbutton 把值限制在离散集合/区间内，通常由文本框 + 增加/减少按钮组成，文本框可直接编辑且通常是唯一可聚焦部件（加减功能由方向键提供）；范围大时支持小步与大步两档。
- 上游：WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices），许可证为 W3C Software and Document License；复用已注册参考项目 `ref-w3c-apg`。
- 本页为独立重实现：未复制或移植 APG 示例源码，未引入依赖（原生事件 + 手写逻辑时钟）。页面页脚保留署名与原链接。商品（云岭观测站星空露营套票）、单价与库存均为自写虚构，状态只在页面内存，不联网、不保存、不下单。

## 状态模型

- 唯一状态 `state`：`value`（当前数量）、`stock`（虚构库存）、`step`/`bigStep`（小步 1/2、大步 5/10）、`reduced`、`hold`（长按连发子状态）、`counts`（增/减/输入/钳制/连发/回退计数）、`lastClamp`（最近钳制说明）。
- **单入口**：一切改值汇入 `setValue(next, source)`——按钮步进、键盘（↑/↓、`PageUp`/`PageDown`、`Home`/`End`）、直接输入提交、长按连发、库存收紧都只调它。`setValue` 统一做整数校验、`[min, maxFor]` 钳制、钳制计数、同值拦截与来源计数，调用方不得各自判界。
- **有效上限**：`maxFor = min(HARD_MAX=20, stock)`。库存是业务约束而非控件静态属性：`setStock` 调低库存到现值以下时，立即经 `setValue` 把现值收紧到新上限并呈现原因；上限来源由 `maxReason` 派生（库存 < 硬上限时为「库存」，否则「硬上限」），`aria-valuemax` 随之同源更新。库存为 0 时 `maxFor=0 < min=1`，`clampValue` 以下限优先（数量回到 1），舞台读数会同时呈现「库存 0、上限由库存决定」的矛盾态——这是演示口径，生产环境应在库存为 0 时直接禁用控件并隐藏步进器，见复用边界。
- **直接输入**：`parseInput` 只接受可选符号 + 整数（全角数字先归一化）。解析失败（空、小数、混入其他字符、超安全整数）一律**回退**到提交前的值、置 `aria-invalid` 并播报原因，不钳制、不猜测——因为「3.5」可能是想输入 35 也可能是 3.5 张，两者业务含义不同；解析成功但超界才钳制落位并把 `lastClamp` 呈现出来。Enter 与失焦都走同一 `commitInput`。
- **长按连发**：`holdStart` 在 pointerdown 立即步进一次，之后 `stepFrame` 逻辑时钟推进：起步延迟 400ms 内不连发，越过延迟后按 `HOLD_STAGES` 三段间隔（160 → 90 → 45ms）加速；单步 dt 钳制 100ms 防切后台回来跳变。连发仍走 `setValue`，到界后空转（acc 清零、不计 `holdFires`）。松开/取消/丢失指针捕获即 `holdEnd`。
- **金额**：单价以整数分存（26800 分），`totalCents = value × 单价` 全程整数运算，`formatYuan` 只在呈现层格式化，`aria-valuetext` 写「N 张，合计 ¥X」的完整可读形式而非裸数字（按 APG 对 valuetext 的要求）。

## 键盘与减少动效口径

- 按 APG：↑/↓ 小步、PageUp/PageDown 大步（APG 标为可选，本实验实现）、Home/End 到最小/最大。焦点始终留在文本框；加/减按钮 `tabindex="-1"` 不进 Tab 顺序（APG：文本框通常是唯一可聚焦部件），但保留指针操作与可访问名。
- 键盘直接触发按钮（Enter/Space 产生 detail===0 的 click）只步进一次、不进连发——连发是按压时长语义，键盘重复触发由系统 keydown 重复率承担，不在本实验模拟。
- `prefers-reduced-motion` 或页内开关开启时 `setReduced` 立即结束进行中的连发，之后按住按钮只保留 pointerdown 的最初一步，改点按步进同一 `setValue` 状态机。

## 与 APG 原文的偏离

1. APG 允许 spinbutton 值越界时以 `aria-invalid` 呈现、由应用决定是否拦截；本实验提交时钳制并注明（电商数量场景的常见口径），但解析失败仍回退而非钳制，两者分开。
2. `aria-valuemax` 随库存动态变化——APG 未讨论业务约束动态收紧，本实验把库存联动做成显式状态机并呈现上限来源，代价是读屏用户听到的 max 会随库存按钮变化（舞台外操作、本页演示范围内可接受）。

## 近邻区别

- `rating-lab`：离散档位单选（radiogroup + roving tabindex），值域是 10 个半星档，没有任意数值输入、解析校验与连发。
- `price-range-lab`：双拇指滑杆选连续价格区间，无文本输入通道。
- `split-pane-lab`：separator 的 valuenow 是双栏比例，与数量语义无关。
- 普通资产 `adaptive-stepper` 是多步表单的步骤向导（stepper 的另一种含义），与数量步进无关。

## 复用边界

- 库存为 0 / 上限小于下限的生产口径：应禁用控件并给出缺货态，而不是像本实验这样保留可演示的矛盾读数。
- 真实库存应由服务端返回并在提交订单时再次校验；本页库存按钮只是演示联动收紧，`setValue` 的钳制不能替代下单时的库存校验。
- 单价、税费与优惠未纳入：总价只是 `数量 × 单价` 的整数分派生，接入真实价格体系时应在服务端重新计价。
- 长按连发的三段间隔与起步延迟是演示取值，移动端还需考虑长按触发系统手势（已用 `touch-action:none` 与 `preventDefault` 抑制，后续接入真实页面时要与滚动手势冲突再评估）。
