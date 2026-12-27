# 在线进度条 · 任务推进、确定性口径与播报节流

链式内嵌第 149 轮手工精选实验，状态 `draft`，待人工评审。本轮补「任务进度」本身的呈现状态机：仓库此前有 skeleton-load-lab（加载占位状态）、count-up-lab（数值补间呈现）、order-timeline-lab（节点状态时间线），但多任务队列的量化进度、确定性与不确定性两种呈现口径的对照、以及播报节流尚无 curated（查重见近邻区别）。

## 来源与授权

- 来源：[Carbon Design System · Progress bar 用法](https://carbondesignsystem.com/components/progress-bar/usage/)，实施前实际打开官方用法页核实以下条目：进度条分确定性（determinate）与不确定性（indeterminate）两式——确定性在轨道上自左向右填充、传达确切量化进度，百分比应随进度递增（count up）；不确定性在进度未知或等待时长不可计算时使用，条段以恒定速度自左向右重复移动（来回往复是留给骨架态的），不呈现百分比，信息足够时可转为确定性；两者都必须有标签（可视觉隐藏），辅助文本在确定性时给出百分比/分数/比值，不确定性时不适用，失败时必须在错误辅助文本中写明问题；标签在加载过程中不应改变，结束信息由条体颜色、状态图标与辅助文本传达；状态分 active / success / error——成功为全宽绿条加完成标记，失败时条体全宽标红并保留可见、另呈失败图标；手动操作才能推进的流程应改用 progress indicator（步骤条），五秒内能完成的用 loading。
- 上游 IBM Carbon Design System（carbon-design-system/carbon）为 Apache-2.0 许可证，复用已注册参考项目 `ref-carbon-design-system`。本实验对上述口径的落实：四条任务各有不变的标签与轨道；确定性呈现填充宽度随进度、辅助文本百分比递增；不确定性呈现条段恒速自左向右循环、不给百分比；成功结算全宽绿条保留，失败结算全宽红条保留并在辅助文本写明失败原因。
- 命名说明：规划时称「Carbon Progress indicator」，实施核实后确认 Carbon 的 Progress indicator 是多步流程的步骤条（手动推进型），与本实验的系统任务进度不是同一组件；任务进度对应的是 Carbon 的 Progress bar 组件，本轮来源据实改用 Progress bar 用法页，DESIGN 与登记均按此记录，不冒充步骤条口径。
- 与来源的自觉差异：Carbon 未规定任务队列的顺序执行、失败触发点与播报节流的具体口径，本实验的逻辑时钟、阶段派生（排队/进行/完成/失败）、在 65% 处失败的预设、节流间隔与拦截分类均为自定口径；不确定性条段的相位由逻辑时钟派生而非 CSS 动画（为可断言）；总量未知任务在确定性口径下仍作不确定性呈现，是对 Carbon「进度未知用不确定性」的直接落实而非偏离。
- 独立重实现：未复制 Carbon 组件源码，未引入依赖（原生事件 + 手写逻辑时钟）；页面页脚保留显著署名与原链接。场景（云岭观测站数据处理队列）与全部数值均为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 顺序队列：四条任务只存定义（名称/总时长/结果/失败比例/总量是否已知）与运行字段（startedAt、settledElapsed、settledStage、announced）。同一时刻至多一条进行中：`settleTask` 在一条任务结算时把下一条的 startedAt 置为当前时刻，队列终点由 `finished` 与 allDoneAnnounced 标记。阶段不单独存，`stageOf` 派生：settledStage 已置为 done/failed，未启动为 queued，其余为 running。
- 进度纯函数派生：`elapsedOf` 由逻辑时钟与 startedAt 派生（结算后冻结在 settledElapsed），`percentOf` = floor（已用时 / 总时长 × 100）钳制 0–100，`remainingOf` 同源派生。失败任务在已用时达到 duration × failAt 时结算为 failed，已用时冻结在该点（默认盘面「光谱定标处理」在 65% 冻结），不会继续涨到 100。
- 口径对照：全局呈现口径 mode 两档（determinate / indeterminate）经 `setMode` 切换（bad-mode 拦截），只改呈现不改底层进度与阶段；有效口径由 `effectiveMode` 派生——mode 为 indeterminate 或任务 totalKnown=false 时为不确定性。确定性呈现：填充宽度 = 百分比、progressbar 带 aria-valuenow、辅助文本给百分比与剩余时间；不确定性呈现：条段按 `INDET_MS` 相位自左向右循环、移除 aria-valuenow、辅助文本只给一般性说明，读数表 percent/valuenow 派生为 null（呈现为「—/无」）。
- 结算与状态呈现：完成与失败在 `scanTransitions` 集中结算，两种口径下同口径落实 Carbon 状态——成功全宽绿条 + ✓ 辅助文本，失败全宽红条 + ✕ 且辅助文本写明问题；结算后条体保留可见作确认，不自动消失。
- 播报节流：aria-live 只播报完成（每条一次）、失败（一次）、队列结束（一次）与拦截；进行中进度播报在 `scanTransitions` 内受三重约束——有效口径为确定性、整数百分比发生变化、距上次播报达到 throttleMs（2000–10000ms、步进 1000 可调，bad-value 拦截）。节流计数 progressAnnounces 与总播报 announces 分开统计，读数可对照百分比变化与播报次数的差距。
- 时钟与暂停：一切推进只经 `stepFrame`（单步 dt 钳制 DT_CLAMP=100ms，`advanceTime` 分片）；未启动、已结束或暂停（非 force）时不推进。暂停/继续只经 `togglePause`、开始只经 `startQueue`，非法状态记 bad-state 拦截；`resetAll` 时钟归零、任务回排队，口径与节流参数保留。

## 键盘与减少动效口径

- 数据行和读数节点只创建一次。隐藏页面、开启减少动效或暂停后停止自动时钟，恢复时从原进度继续。失败项保留失败当时的百分比，未知时长与已结算项不再显示预计剩余。

- 键盘：全部控件为原生元素——口径两档按钮（aria-pressed）、节流滑杆、开始/暂停/推进/复位按钮，Tab 顺序即视觉顺序，焦点样式统一。进度条本身是呈现而非操作对象，不设 tabindex；其无障碍信息由 role=progressbar 与 aria-valuenow（仅确定性）承担。
- 减少动效：`prefers-reduced-motion` 时 `setReduced(true)`——不确定性条段静止居中、自动时钟不自启，改用「推进 250ms」经 `advanceTime` 以 force 手动步进同一 `stepFrame`；阶段派生、结算与播报口径完全不变。

## 近邻区别

- `skeleton-load-lab`（第 135 轮）：内容落位前的占位状态派生（等待/闪烁/落位/超时），面向「内容还没来」的容器，进度不可量化；本实验面向任务本身的量化进度与口径对照，两者是加载反馈的两个不同阶段。
- `count-up-lab`（第 133 轮）：单个指标数值的补间呈现，显示值随进度连续变化、无任务/阶段/队列概念；本实验的数字只是进度的派生读数，核心是阶段与口径状态机。
- `order-timeline-lab`：离散节点的状态时间线（节点逐个推进、异常注入改变 ETA）；本实验是连续比例进度，节点概念不存在，失败由预设比例点触发而非外部注入。
- 普通资产 `scroll-progress-indicator`、`continuous-progress-panel`（非 curated）：分别是阅读滚动进度与连续进度面板的成品组件，无任务队列、口径对照与播报节流口径；本实验把这些口径摊开成可调实验台，按先例并存。

## 复用边界

- 时长是预设而非真实任务：本实验的总时长与失败点是写死的实验变量，生产接入应由真实任务的进度事件（字节数、条目数、阶段回调）驱动 percentOf 的输入，总量未知时按 Carbon 口径先不确定性、信息足够后转确定性。
- 失败口径是教学对照：在固定比例点失败是为了让错误状态可复现；真实失败应保留 Carbon 要求的错误辅助文本与后续处理入口（重试、查看详情），不要只留一条红条。
- 顺序队列是简化：真实队列常有并发上限、优先级与取消单个任务，本实验的单条顺序执行只演示阶段与口径，扩展时保持「阶段由结算字段派生、播报集中结算」的结构。
- 播报节流需按读屏实测：节流间隔与「只报整数百分比变化」是本实验口径，生产环境应结合 aria-live 礼貌级别与实际读屏播报队列长度调整，避免与页面其他 live 区互相打架。
