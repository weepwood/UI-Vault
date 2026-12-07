# 在线警告对话框 · 破坏性确认、焦点落点与撤销口径

链式内嵌第 145 轮手工精选实验，状态 `draft`，待人工评审。仓库已有 modal-dialog-lab（通用模态对话框），但 Alert Dialog 在 APG 里是独立模式：它打断流程只为一件破坏性决策，关键不在焦点陷阱本身，而在确认口径——打开时焦点落在哪里、Esc 能不能绕过确认、确认与取消的后果与焦点落点为何不对称。

## 来源与授权

- 来源：[W3C APG · Alert Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/)，实施前实际打开官方模式页核实以下条目：警告对话框是打断用户流程、传达重要信息并取得回应的模态对话框，典型如动作确认与错误确认；容器元素 role=alertdialog、aria-modal="true"、aria-labelledby 指向对话框标题、aria-describedby 指向警告文案；键盘交互见 Dialog 模式页。
  - 键盘与焦点口径引自同次核实的 [Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)：打开时焦点移入对话框（一般为首个可聚焦元素）；Tab / Shift+Tab 在对话框内成环；Escape 关闭；注记 1——若对话框是某个不易逆转流程（如删除数据）的最后一步，宜把焦点设在最不具破坏性的动作上，并明言 Alert Dialog 正是常用于此类情形；注记 2——关闭后焦点回到触发元素，触发元素已不存在时改落到提供逻辑流向的另一元素；注记 3——Tab 序中应包含一个可见的关闭角色元素（如取消按钮）。另注：aria-modal="true" 只在「代码确实阻止与背景的一切交互」且「视觉上遮暗背景」两条同时成立时才应标注，本实验两者都落实（inert + 遮罩 + 滚动锁）。
  - 上游：WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices），许可证 W3C Software and Document License；复用已注册参考项目 `ref-w3c-apg`。
  - 方式：独立重实现，未复制 APG 示例源码，未引入依赖（原生事件 + 手写状态机）；页面页脚保留显著署名与原链接。场景（云岭观测站台账维护：删记录 / 清日志 / 重置终端）为自写虚构，状态只在页面内存，不联网、不保存；确认只把后果记入页面内记录区，不动舞台外数据。
  - 自觉差异（如实标注）：Esc 两档口径（等同取消 / 拦截须显式选择）是产品通行做法的对照变量，APG 只规定 Escape 关闭、未规定拦截档；点遮罩与 Esc 共用同一 dismiss 通道与口径（模式页未列点遮罩条目）；「删除记录」确认后把该行标记已执行并禁用其按钮，是为了让「触发元素已不存在」在演示里真实成立，而非 APG 条目；不做多层对话框与焦点栈（那是 modal-dialog-lab 的范围）。

## 状态模型

- 唯一状态：`openAction`（当前打开的是哪个动作，null 为关闭）、`escMode`、`lastTrigger`、`lastClose`（最近一次关闭的动作/原因/落点）、`done`（一次性动作的已执行标记）、`log`（已确认后果序列）。动作本体只存 id / 文案 / 警告 / 后果与 `once`、`removesTrigger` 两个标记。
- 开合单入口：一切打开/关闭只经 `setDialog(desc)`。打开依次校验动作不存在（bad-action）→ 已打开（at-open）→ 一次性动作已执行（done-action）；关闭在未打开时记 not-open。计数在关闭结算处统一发生，打开只记 opens。
- 确认与取消分路：确认只经 `confirmAction`——先把后果写入 `log`（序号由长度派生）、一次性动作打 `done` 标记，再以 reason='confirm' 走关闭；取消只经 `cancelDialog`（reason='cancel'），不产生任何后果记录。Esc / 点遮罩只经 `attemptDismiss`：未打开记 not-open；block 口径下记 dismiss-blocked 并保持打开；cancel 口径下以 reason='dismiss' 关闭、单独计 dismissCancels，不与按钮取消混记。
- 焦点落点派生：落点不落状态、由 `focusLandingFor(reason, action)` 纯函数派生——取消与 dismiss 恒为 trigger（回触发按钮）；确认且动作 `removesTrigger` 时为 fallback（触发按钮已随记录删除、落到后果记录区标题），其余确认为 trigger。DOM 层据 `lastClose` 在渲染后执行实际聚焦，fallback 时聚焦记录区标题（tabindex="-1"）。
- 读数同源派生：`summary` 由状态现算打开态、当前口径、四类计数、后果条数与六类拦截明细；逐动作行与后果列表都只是状态的呈现。resetAll 直接复位全部状态（含清 done 与 log）。

## 键盘与减少动效口径

- 键盘：对话框打开时 Tab / Shift+Tab 只在「取消 / 确认」两按钮间成环；Escape 走 attemptDismiss 按当前口径处理；打开瞬间焦点落「取消」。对话框外按钮为原生 button，Tab 顺序即视觉顺序。背景在打开期间 inert 且不可交互。
- 减少动效：本实验没有逻辑时钟与连续动画，`prefers-reduced-motion` 只关闭遮罩与对话框的淡入过渡；键盘全流程、拦截计数与读数完整保留。

## 近邻区别

- `modal-dialog-lab`（第 10 轮）：中性内容的通用模态——焦点陷阱、背景隔离、焦点栈与返回焦点，内容本身无破坏性；本实验是 role=alertdialog 的破坏性确认：焦点落最不破坏性动作、确认/取消后果不对称、Esc 可否绕过确认成对照变量、确认后触发元素消失的落点派生。
- `feed-lab`（第 143 轮）：信息流里删除条目后的阅读位置落点，删除是列表内的直接操作；本实验删除发生在对话框确认之后，落点由「确认还是取消 × 触发按钮是否还在」派生。
- `switch-group-lab`（第 125 轮）：有「延迟生效」开关的待生效状态；本实验没有待生效——确认即记后果、取消即无后果，摊开的是决策口径而非生效时序。
- `menu-button-lab`（第 139 轮）：Esc 收起菜单并归还焦点是无条件口径；本实验 Esc 本身就是被对照的变量。

## 复用边界

- 真实删除：本实验确认只登记后果；真实产品里确认必须与实际删除同一事务完成，且删除失败时对话框应保持打开并呈现错误，而不是先关框再报错——不要把本实验的「记后果」当作删除实现。
- 撤销窗口：生产口径常给破坏性动作配限时撤销（如订单时间线的异常处理）；本实验刻意取「不可撤销」呈现以对照焦点口径，若产品有撤销能力，确认按钮文案与焦点落点都应随之改写，不要混用。
- 高风险分级：清空/重置这类全局动作在真实系统里常要求二次输入（如键入目标名）或权限校验；本实验只到「一次确认」为止，分级确认是另一层状态机，超出本实验范围。
- 多层对话框：确认之上再叠确认（如删除中又报错）需要焦点栈，本实验明确不做，见 modal-dialog-lab 的焦点栈口径。
