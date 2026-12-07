# 在线复选组 · 全选半选、分组联动与批量状态

链式内嵌第 124 轮手工精选实验，状态 `draft`，待人工评审。本轮继续补 `component` 类高频控件：仓库此前无带父级全选的复选组 curated 实验。复选组的关键不在单个复选框，而在父级 mixed（半选）状态只能由子项集合派生、不得独立存储的口径；分组父子两级联动（改父级批量改子项、改子项回算父级）；禁用子项在全选/半选计算中的排除口径；以及批量操作计数与 `aria-checked="mixed"` 的呈现。

## 来源与授权

- 规范方向参考 [W3C APG · Checkbox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/)。实施前实际打开官方模式页核实以下条目：WAI-ARIA 支持双态与三态两种复选框；三态框的经典用途正是代表并控制一整组选项——组内全选时三态框显示 checked、部分选中时显示 partially checked、全未选时显示 not checked；激活三态框可用一次操作改全组（本实验的父级批量口径正源于此，APG 另提到「第三次激活恢复上次半选构成」的可选特性，本实验未采用，理由见状态模型）；聚焦时按 Space 改变状态；role=checkbox，aria-checked 取 true / false / mixed；逻辑分组应放进 role=group 并用 aria-labelledby 指向可见组标签。模式页的 Mixed-State 示例用 fieldset 内的原生 HTML 复选框实现，本实验改用自定义 role=checkbox 元素以便把派生口径写成可断言的状态机（见下）。
- 独立重实现：未复制或移植 APG 示例源码，未引入依赖（原生事件 + 手写状态机）；页面页脚保留显著署名与原链接。上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。订阅分组与选项（云岭观测站订阅偏好）均为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 父级只派生、不存储：`state` 里只保存 `checked`（子项 id → 布尔）一张表，外加口径开关与计数。组父级状态由 `groupState(groupId)` 经 `leafStats` 从子项现算（可用子项全选 → checked、全未选 → unchecked、其余 → mixed），总父级由 `overallState()` 对全部子项同法派生。渲染每次都重新派生，页面里不存在第二份父级状态——这是刻意杜绝「父级存一份布尔、子项改了父级忘了同步」这一复选组最常见的双写 bug。`setChecked` 对组 id 与总父级 id 直接返回 `not-leaf` 拦截：父级在数据层根本不可写。
- 单入口：一切改子项勾选都汇入 `setChecked(id, value, source)`——子项点选/键盘（`toggleItem`）、组父级批量（`toggleGroup`）、总父级批量（`toggleAll`）都只调它，统一做布尔值校验、id 校验（未知 / 非子项分开给原因）、禁用拦截（计 `counts.blocked` 并把禁用原因写进 lastNote）、同值拦截，并累计改动计数。批量路径逐项调 setChecked、不开后门，因此禁用子项在批量时是逐项跳过（在 toggleGroup/toggleAll 内先过滤 disabled 再调，避免把「批量路过禁用项」误计为用户被拦截）。
- 父级批量口径：点组父级按「非全选 → 全选、全选 → 全清」——当前组状态不是 checked（含 mixed 与 unchecked）时把本组可用子项全设为选中，是 checked 时全清；总父级同理。每次批量计 `counts.batchOps` 一次（不是按子项数计），子项的实际变更数写进播报文案。APG 提到的可选特性「第三次激活恢复上次半选构成」未采用：它要求额外保存一份历史构成，与「父级零存储」的本实验主题相冲突，且恢复目标对用户不可见、容易困惑；若产品确需，应把历史构成作为显式状态建模并在界面呈现，而不是藏在父级里。
- 禁用子项与分母口径：禁用子项（天气组的「土壤湿度」、天文组的「卫星过境」）用 aria-disabled 而非原生 disabled——原生 disabled 收不到点击事件，就无法实现「点击被拦截并说明原因」；键盘上 tabindex=-1 不可聚焦。默认口径下禁用项**不计入分母**：`leafStats` 跳过禁用项，total 只数可用子项，父级可以到达 checked。页内对照开关 `countDisabled` 打开后，禁用项计入 total（其勾选值仍锁定为 false），同一盘面下已全选的组立刻掉回 mixed——这个对照是为了把「分母含不含禁用项」这一平时隐形的产品决定变成可见、可验的读数（已选数 / 分母随开关实时变化）。默认取「不计入」的理由：禁用是能力缺失而非用户未选，让父级永远到不了全选会把系统限制伪装成用户的未完成；但某些合规场景（如必填字段组）要求计入，故做成可对照口径而非写死结论。
- 呈现：父级与子项同为 role=checkbox 的自定义元素，aria-checked 由派生状态经 `ariaCheckedFor` 映射（checked→"true"、mixed→"mixed"、unchecked→"false"）；视觉上 checked 显示 ✓、mixed 显示 –（横线）、unchecked 空框。每组容器 role=group + aria-labelledby 指向组父级行内的标题 span。子项计数（已选 x / y · 状态）渲染在每行右侧，与读数卡同源派生。

## 键盘与减少动效口径

- 键盘：按 APG 复选框原文，聚焦时 Space 切换（子项切换自身、父级触发批量）；Enter 不绑定动作（APG 未给 checkbox 定义 Enter 行为，避免与表单提交语义冲突）。Tab 按 DOM 顺序逐项移动（子项与父级都是独立 Tab 停靠点，与原生 checkbox 的行为一致）；禁用项 tabindex=-1 跳过。渲染为整段重建（innerHTML），重建前记录焦点元素的 kind/id、重建后恢复，避免 Space 切换后焦点丢失。
- 播报：勾选改动、批量结果、禁用拦截都经 aria-live 节流播报（600ms 内合并）；口径切换本身也播报其后果（父级可能从全选掉回半选）。
- 减少动效：`prefers-reduced-motion` 或页内开关开启时，勾选框背景/标记过渡关停、直接落位；状态机口径完全一致。

## 近邻区别

- `permission-matrix-lab`：对方是网格（role=grid）内的权限批量编辑——行列头联动、权限依赖闭包、变更集保存；本实验是纵向两级分组的父子派生，无网格、无依赖关系。
- `faceted-filter-lab`：对方的复选是筛选条件——条件组合、逐维计数与结果集联动，勾选服务于过滤；本实验的勾选本身就是被管理的订阅状态，无结果集。
- `cascade-tree-lab`：对方是树形级联多选——半选状态在任意深度的祖先/后代间传播（勾父级联后代、勾子项回算多层祖先）；本实验只有固定的两级（组 + 总父级），派生深度为一层，核心对照是分母口径而非级联传播。
- 普通资产中的复选行（如 `dropdown-menu` 的复选/单选行）：是菜单成品组件内的局部用法，选中不关菜单是其形态约定，非 curated、无父子派生与分母口径。

## 复用边界

- 派生深度固定两级：若产品分组超过两级（组中组），应改走 cascade-tree-lab 的级联口径，不要在本实验上叠深度；本实验的 leafStats/groupState 只处理一层派生。
- 自定义 role=checkbox vs 原生 input：生产实现若无特殊口径需求，优先用原生 `<input type=checkbox>`（父级用 indeterminate 属性呈现半选），可省下焦点、键盘与读屏兼容的自理成本；本实验用自定义元素是为了让派生与拦截口径可脱离 DOM 断言。迁移时状态机（单入口、只派生、分母口径）可原样保留，只换呈现层。
- 分母口径是产品决定：本实验默认禁用不计入分母并提供对照，但具体产品（尤其合规必填、配额类场景）应显式选定一档并写进需求，不要沿用演示默认。
- 勾选状态只在页面内存：真实订阅偏好需要服务端持久化与并发合并（多端同时修改同一订阅），本实验不涉及；批量口径在服务端应做成单次事务而非逐项请求。
