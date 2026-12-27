# 在线计量表 · 区间分段、阈值着色与数值派生

链式内嵌第 152 轮手工精选实验，状态 `draft`，待人工评审。仓库里已有随时间推进的任务进度条、目标完成比例环与可拖动的滑杆，但「只读计量」本身的呈现状态机一直是空白：值落在 [min, max] 内，由 low / high / optimum 三个分段点派生所在区间与优劣判定——optimum 在低段时越低越好、在高段时越高越好、在中段时中间最好，同一数值在不同分段配置下结论可以相反。本实验把这套区间语义摊开成可断言的状态机，并用储水量的双口径预设把「结论相反」做成可现场对照的变量。

## 来源与授权

- 来源：[W3C APG · Meter Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/)，实施前实际打开官方模式页核实以下条目：meter 是「在确定范围内变化的数值的图形呈现」，示例为设备电池百分比、汽车油量；没有有意义上限的量（如世界人口）不应用 meter；meter 不得用来表示进度（如加载或任务完成百分比），表示进度应用 progressbar 角色；键盘交互「不适用」；呈现元素 role=meter，带 aria-valuenow（介于 aria-valuemin 与 aria-valuemax 之间的小数）、aria-valuemin（须小于 max）、aria-valuemax（须大于 min）；辅助技术常把 aria-valuenow 呈现为百分比，若仅按百分比传达对使用者不友好，应设置 aria-valuetext 给出可理解的字符串，模式页电池示例为 `50% (6 hours) remaining`；有可见标签时以 aria-labelledby 引用，否则以 aria-label 提供标签。
  - 上游：WAI-ARIA Authoring Practices Guide（w3c/aria-practices），许可证 W3C Software and Document License；复用已注册参考项目 `ref-w3c-apg`。
  - 三分段语义对照：low / high / optimum 三个分段点与「按 optimum 所在段定优劣」的着色规则来自 HTML meter 元素的既有语义（见 [MDN · The Meter element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meter)，CC-BY-SA 2.5）——值所在段与 optimum 所在段相同时为最优段；optimum 在中段时两外段均为次优；optimum 在外段时相邻中段次优、最远外段为再次优。本实验的等级命名（最优 / 可接受 / 警戒）是对这三档的中文呈现。
  - 方式：独立重实现，未复制 APG 示例源码，未引入依赖（原生按钮 + 手写派生函数）；页面页脚保留显著署名与原链接。场景（云岭观测站资源计量：储水量、电池电量、机柜温度、舱内气压）为自写虚构，状态只在页面内存，不联网、不保存。
  - 自觉差异（如实标注）：读数单入口与三类拦截计数（bad-id / bad-value / bad-config）、储水量双口径预设、模拟读数的确定性漂移序列、区间跨越单次播报、距段界读数均为 APG 未规定的自定口径；计量表本身按 APG 不聚焦，键盘路径由各表的原生按钮承担。

## 状态模型

- 细竖线标记目标值。分段底色与当前数值都从最优值所在区间派生，储水量切换口径时颜色随之反转。标签独立换行，避免气压等相近阈值在小屏重叠。

- 值与配置分开存：每个计量表只在 `state.values` 存一个当前值，分段配置（min / max / low / high / optimum）只存 `METERS` 常量；储水量另有两套口径预设（丰水 optimum 85 / 节水 optimum 15，low / high 同为 30 / 70），当前口径存 `state.configs`。所在段、等级、百分比位置、距段界距离、格式化与可读文本全部由 `zoneOf` / `percentOf` / `distToBoundary` / `valueTextOf` 同源派生，不另存。
- 判定方向由 optimum 所在段决定：`zoneOf` 先按 low / high 把值与 optimum 各自落段，再比对——同段为最优；optimum 在中段时两外段均为可接受；optimum 在外段时中段可接受、最远外段警戒。因此舱内气压（optimum 101 在中段）永远不会出现警戒，机柜温度（optimum 8 在低段）值越高结论越差，与储水量丰水口径（optimum 85 在高段）方向正好相反。
- 同值反结论对照：储水量初始 78% 落在高段，丰水口径下与 optimum 同段为最优；经 `setConfig` 切到节水口径后值不变、optimum 落到低段，高段成为最远外段，结论变为警戒。口径切换只改配置不改值，结论变化经同一播报通道报告。
- 读数单入口：一切读数只经 `applyReading(id, raw)`——步进按钮（经 `stepReading` 按步长换算）与模拟读数（经 `simulateReading` 按每表预置的确定性漂移序列推进）全部汇入。入口内顺序固定：查 id（bad-id）→ 查数值（bad-value）→ 钳制（超界计 clamps 并在反馈中注明）→ 与当前值比较（同值不计 changes）。口径切换只经 `setConfig`，无口径预设的表或未知口径记 bad-config。
- 播报口径：meter 元素 aria-valuenow 与 aria-valuetext 随值原位更新，valuetext 按 APG 口径给出「数值 + 所在段 + 等级结论」的可读文本（如「百分之 78，处于高段，最优区间」）；aria-live 只在区间跨越（段或等级任一变化）时播报一次并计 crossings，同段内变化只更新视觉反馈不播报，避免逐次读数刷屏。

## 键盘与减少动效口径

- 键盘：APG Meter 的键盘交互为「不适用」，计量表是只读呈现、本身不进 Tab 顺序；本实验的全部操作按钮（步进、模拟读数、口径切换、复位）都是原生 button，Tab 顺序即视觉顺序，Enter / Space 原生触发并汇入同一入口。
- 减少动效：本实验无逻辑时钟、无自动推进，`prefers-reduced-motion` 只关填充条的宽度过渡，状态机与读数完全不变。

## 近邻区别

- `progress-bar-lab`（第 149 轮）：任务进度随时间推进的呈现状态机（确定性 / 不确定性两式、顺序队列、播报节流）；APG 明确 meter 不得表示进度、进度用 progressbar，两者的 aria 角色与语义对象都不同。
- `activity-rings-lab`（第 41 轮）：目标完成比例的环形呈现，没有 low / high / optimum 分段与优劣判定。
- `count-up-lab`（第 133 轮）：单个数值的补间呈现，研究的是到达口径而非区间语义。
- `slider-lab`（第 147 轮）：role=slider 的可输入连续量（拖动、吸附、到界拦截）；本实验是 role=meter 的只读呈现，值只能经按钮汇入单入口，APG 对两者的键盘口径也完全不同（slider 焦点落拇指、meter 键盘不适用）。

## 复用边界

- 分段点合法性：本实验四表的 low / high / optimum 均满足 min ≤ low ≤ high ≤ max 且 optimum 在范围内，`zoneOf` 不校验配置合法性；生产复用时应在配置入口先校验分段点次序与 optimum 归属，否则派生结论无意义。
- 等级命名的领域差异：本实验把 HTML meter 的三档着色命名为最优 / 可接受 / 警戒，真实产品（如医疗、工业报警）对中间档与最差档的命名与颜色须按领域规范另行确定，不能直接沿用演示文案。
- 读数来源：模拟读数是确定性漂移序列、只为可复现地演示跨段；真实计量应由传感器或接口事件汇入同一 `applyReading`，并另行处理读数频率、抖动过滤与过期口径。
- valuetext 的百分比陷阱：APG 指出辅助技术常把 valuenow 呈现为百分比——气压、温度这类非百分比量若不给 valuetext 会被误读，本实验已逐表给出带单位与结论的 valuetext，复用时不可省略。
