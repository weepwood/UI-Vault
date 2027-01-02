# 在线滑杆 · 单值调节、刻度吸附与数值播报

链式内嵌第 147 轮手工精选实验，状态 `draft`，待人工评审。仓库里已有双拇指价格区间、spinbutton 步进器与 radiogroup 评分，但 APG 经典模式里最基础的单值滑杆一直是空白：值只存一个数、改值路径却有四五条（拖动、方向键、大步、到界、点刻度），每条都要收敛到同一套钳制与播报口径。本实验把这条收敛路径摊开成可断言的状态机，并加上「吸附 / 连续」两种取值口径的对照。

## 来源与授权

- 来源：[W3C APG · Slider Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)，实施前实际打开官方模式页核实以下条目：滑杆是「在给定范围内选择一个值」的输入，通常有可沿轨道移动的拇指；焦点落在拇指本身；键盘为 →/↑ 加一步、←/↓ 减一步、Home 到第一个允许值、End 到最后一个允许值、PageUp/PageDown 为可选的更大幅度增减；拇指元素 role=slider，带 aria-valuenow / aria-valuemin / aria-valuemax，aria-valuenow 不够友好时（如数值代表星期）以 aria-valuetext 给出可读字符串，模式页的温度示例正是以 aria-valuetext 传达单位；有可见标签时以 aria-labelledby 引用；竖直滑杆以 aria-orientation="vertical" 标注（默认 horizontal）。
  - 上游：WAI-ARIA Authoring Practices Guide（w3c/aria-practices），许可证 W3C Software and Document License；复用已注册参考项目 `ref-w3c-apg`。
  - 方式：独立重实现，未复制 APG 示例源码，未引入依赖（原生指针/键盘事件 + 手写派生函数）；页面页脚保留显著署名与原链接。场景（云岭观测站环境参数：目标温度、相对湿度、曝光补偿）为自写虚构，状态只在页面内存，不联网、不保存。
  - 自觉差异（如实标注）：吸附两档口径（按步长吸附 / 连续值）、四类拦截计数（bad-id / bad-value / at-min / at-max）、切回吸附时全体当前值重新对齐、点刻度标签直达均为 APG 未规定的自定口径；PageUp/PageDown 的大步取 10 步（APG 只说「更大幅度」未给数值）；本实验只做水平滑杆，未做 aria-orientation 竖直变体；APG 提示触摸类辅助技术操作滑杆可能有困难，本实验未对此做专项处理，复用时需实测。

## 状态模型

- 值只存一个数：每条滑杆在 `state.values` 里只有一个数值，定义（min / max / step / tickStep / unit）只存 `SLIDERS` 常量；位置百分比 `percentOf`、刻度表 `ticksFor`、格式化 `formatValue` 与可读文本 `valueTextOf` 全部同源派生，不另存。
- 改值单入口：一切改值只经 `setValue(id, raw, opts)`——指针拖动（轨道 pointerdown/move，ratio 由轨道宽度实测换算，属 DOM 层）、方向键与 PageUp/PageDown（经 `stepValue` 按步数换算）、Home/End（经 `goBoundary`）、点刻度标签（直达该刻度值）全部汇入。入口内顺序固定：查 id（bad-id）→ 查数值（bad-value）→ 按口径吸附 → 钳制 → 与当前值比较。
- 吸附口径：snap 档下目标值先经 `snapValue` 以 round 派生到最近刻度（min + round((v−min)/step)×step）再钳制，因此落位必在刻度上；free 档下只钳制不吸附，拖动可停任意位置，方向键仍按步长增减、结果保留偏移（`onGrid` 以 (v−min)/step 是否为整数判定并在读数中标「未落刻度」）。切回 snap 时全体当前值经同一 `snapValue` 重新对齐，实际移动的条数计 aligns——改口径不改历史计数、只改值本身，口径写明。
- 钳制与到界：钳制实际改变落位时计 clamps 并在反馈中注明「已钳制到边界」；目标与当前值相同且请求推向已达边界时，对离散来源（键盘/刻度）分别计 at-min / at-max 并播报，指针拖动到界不计到界拦截（连续手势贴边是常态、逐帧计数只会刷屏），同值且不在界上则静默不变。
- 播报口径：拇指 aria-valuenow 与 aria-valuetext 随值原位更新，valuetext 按参数给可读文本（温度负数作「零下 X 摄氏度」、湿度作「百分之 X」、曝光作「正/负 X EV」）；aria-live 只播报落位结论，拖动过程 quiet、松手（pointerup）时播报最终值，不逐格刷屏。

## 键盘与减少动效口径

- 键盘焦点落在拇指（`role=slider`、`tabindex=0`）。→/↑ 加一步，←/↓ 减一步，PageUp 和 PageDown 增减十步，Home 和 End 直达两端，均调用 `setValue`。Tab 依次访问拇指和当前可操作的刻度，跳过仅供阅读的次刻度。
- 减少动效：本实验无逻辑时钟、无自动推进，`prefers-reduced-motion` 只关拇指与填充的 CSS 过渡，状态机与读数完全不变。

## 近邻区别

- `price-range-lab`（第 38 轮）：双拇指区间——存两个值、有最小间隔约束与直方图联动；本实验存一个值，研究的是单值多路径改值的收敛与吸附口径。
- `stepper-lab`（第 122 轮）：spinbutton——按钮步进 + 文本输入解析 + 长按连发，值是离散整数；本实验是 slider——连续轨道 + 指针拖动 + 刻度，值可连续。
- `rating-lab`（第 121 轮）：radiogroup 评分——离散单选语义；本实验是 slider 角色的连续量调节，aria 条目完全不同。
- 普通资产 `elastic-range-slider`、`range-slider-wave`、`spring-detent-slider`、`visual-comparison-slider`：写死参数的成品动效滑杆组件（非 curated），没有单入口状态机、拦截计数与吸附口径对照，本实验不与其重复。

## 复用边界

- 几何实测：指针换算依赖轨道 `getBoundingClientRect` 的实时宽度，逻辑层不存像素值；轨道被隐藏（宽度 0）时回退为当前值不改值，复用时若轨道可折叠隐藏需另行处理焦点与重显后的位置同步。
- 步长与范围：snapValue 以 min 为吸附原点，步长不能整除范围时最大刻度会落在 max 之前（本实验三条参数均整除）；生产中若需 max 本身可达，应改以 max 为第二锚点或单独放行 max。
- 连续值的呈现：free 档值保留 3 位小数、读数格式化保留 2 位，真实产品若把连续值提交给后端，应在提交口径里再定舍入规则，不要把本实验的呈现舍入当作数据口径。
- 数值等价入口：APG 与 Carbon 都建议滑杆旁配数值输入框作为非手势等价入口，本实验为聚焦单入口状态机未配输入框；生产复用时应补上，并让输入框同样汇入 setValue。

## 2026-12-07 精调

单层调节区与折叠诊断；44px 轨道命中区。按住滑块边缘不跳值，按指针 ID 捕获，取消和丢失捕获均结束拖拽；拖拽期间取消滞后动画。

## 2027-01-02 精调（11O P1）

- 温度、湿度、曝光始终显示 11、11、7 个刻度。宽度不超过 430px 或存在粗指针时，只有 6、6、4 个主刻度可直接点选，每个目标至少 44×44px。次刻度保留文字，设置 `aria-disabled="true"`、`tabindex="-1"` 并关闭指针命中。回到宽屏且无粗指针时，恢复全部刻度的点选和键盘入口。
- 快速调节时立即更新可见读数和滑块 ARIA 值。实时区在 400ms 内合并连续输入，窗口结束后补发最后一条结果。
