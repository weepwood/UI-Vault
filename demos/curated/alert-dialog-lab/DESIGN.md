# 在线警告对话框 · 破坏性确认、焦点落点与撤销口径

第 145 轮手工精选实验，状态 `draft`，待人工评审。

## 什么时候用

**一次决定会让哪些数据永久消失？** 云岭观测站删除夜班记录 R-1042 前，值班员需要知道具体时段、记录内容和月度统计会留下的缺口。只有看清这些后果，才适合执行删除。清空 37 条运行日志和重置望远镜终端也沿用这一结构。

**反例**　只要通知用户「草稿已保存」，就用[吐司通知](https://weepwood.github.io/UI-Vault/?asset=toast-lab)。频繁拦截常规保存会打断键盘操作，还容易让用户习惯性按下确认。能轻松撤销的操作，优先在操作后提供撤销入口。

| 任务 | 推荐示例 | 选择依据 |
| --- | --- | --- |
| 最后一次确认不可撤销的删除 | [警告对话框](https://weepwood.github.io/UI-Vault/?asset=alert-dialog-lab) | 先聚焦取消，提交失败仍能看到风险、对象及下一步，成功后按按钮是否保留分配焦点 |
| 填表、阅读长说明或打开嵌套确认 | [模态对话框](https://weepwood.github.io/UI-Vault/?asset=modal-dialog-lab) | 观察多层模态如何保存和归还焦点，适合处理表单内容 |
| 删除一项后接着阅读 | [信息流](https://weepwood.github.io/UI-Vault/?asset=feed-lab) | 关注列表删项后的阅读位置和相邻条目 |

可用「警告对话框 / Alert Dialog」或「删除确认 / Destructive confirmation」检索。优先按用户要做的决定选型。

## 四条可操作路径

| 路径 | 操作与可见结果 | 焦点与记录 |
| --- | --- | --- |
| 正常完成 | 保持默认，打开「清空运行日志」，确认目标为 37 条日志，按 Tab 选择「清空（不可撤销）」 | 打开时焦点在「取消」。成功后回到「清空…」，记录增加一条 |
| 失败后重试 | 开启「模拟首次提交失败」，打开「删除观测记录」并确认。等待 900 毫秒后，在原框看到繁忙提示、R-1042 与删除后果。点「重试删除（不可撤销）」 | 失败时保留原按钮和原记录数。重试等待 900 毫秒后只登记一次，删除入口消失，焦点落到「后果记录区」标题 |
| 取消并重新打开 | 选「全部复位」，再开启失败模拟。提交「重置控制终端」后立即按 Esc，再次打开同一个动作，等过上一次的提交时间 | 焦点先回「重置…」，重开时回到「取消」。旧提交不能向新对话框写入错误或结果。失败后按 Esc 也能直接退出 |
| 比较关闭策略 | 切到「Esc / 点遮罩被拦截」，打开任一操作，按 Esc 或点遮罩，随后点「取消」 | 每次拦截增加一次 `dismiss-blocked`，对话框保持打开。取消后焦点回原按钮，记录不增加 |

模拟开启期间，每次打开对话框都从首次尝试开始。等待时反复点确认不会发起第二次提交。重试等待期间也允许取消。对照拦截档只拦截 Esc 和遮罩，等待中的模拟操作仍会继续。

## 实现与复用

- `setDialog` 管理开合。打开后以 `openAction` 锁定对象，`lastTrigger` 记录入口。目标、警告与按钮动词来自同一项 `ACTIONS`。默认确认立即成功。开启 `failFirst` 后，`confirmAction` 将 `phase` 从 `idle` 置为 `pending`，首次失败转为 `error`，重试回到 `pending`。
- `pendingSubmission` 保存这一次尝试。等待期间 `aria-disabled` 让提交按钮保留焦点和 Tab 顺序，逻辑层另行拒绝重复激活。关闭、取消、复位均清除定时器，回调还会核对尝试身份与动作 ID。
- 成功时 `commitAction` 才追加 `log` 并标记一次性动作 `done`。失败留在框内，既不计为成功，也不计入六类操作拦截。`summary` 分开统计确认、按钮取消与 Esc/遮罩取消。`resetAll` 清空读数、错误及已执行标记，关闭失败模拟，恢复默认 Esc 策略。
- `focusLandingFor` 按关闭原因和 `removesTrigger` 决定落点。打开、等待、失败和取消均保留同一个触发按钮。删除成功后优先聚焦可说明操作结果的标题，标题用 `tabindex="-1"` 接收程序焦点。

## 键盘、播报与窄屏

- `role="alertdialog"` 通过 `aria-labelledby` 和 `aria-describedby` 关联标题、风险说明和退出方法。背景在遮罩打开时启用 `inert` 和滚动锁。Tab 与 Shift+Tab 在取消和确认之间循环。默认 Esc 关闭，触发按钮归还焦点。
- 等待状态使用框内 `role="status"`，失败原因用 `role="alert"`，重试按钮通过 `aria-describedby` 关联错误。关闭后才通过背景的实时区域报告结果。点遮罩须在遮罩上同时按下和松开，避免选字跨界时意外取消。
- 900 像素起左右分栏，窄屏单栏。预览宽度不超过 400 像素时，两个按钮按键盘顺序纵向排列，短窗口允许框内滚动。建议在 320 像素宽度检查错误换行、焦点可见性和重试按钮。高对比度下保留系统焦点色与边框。
- 减少动态时去掉按钮位移和过渡，保留模拟等待，仍可中途取消。等待时长由 `SUBMIT_DELAY_MS` 控制，动画时长不参与业务结算。

## 来源与授权

- [W3C APG · Alert Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/) 和 [Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) 提供主参考，包括警告语义、背景隔离、初始焦点、Tab 循环与关闭后的焦点恢复。上游为 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices），采用 W3C Software and Document License。继续关联 `ref-w3c-apg`，复制时保留页脚署名和原链接。
- [Cloudflare Kumo · Delete Resource 错误状态](https://github.com/cloudflare/kumo/blob/e300bc4ed6b9be3e0012326c1c3496310c7b9b45/packages/kumo-docs-astro/src/pages/blocks/delete-resource.mdx#L126) 给出删除时呈现错误信息的示例。此处仅借鉴框内反馈思路。首次失败、延迟和重试成功由本例自定。
- [Front-End Checklist · Accessibility Essentials](https://github.com/thedaviddias/Front-End-Checklist/blob/4bab469fa87246679a299596e619e730a174e1f9/packages/content/checklists/en/accessibility-essentials.mdx#L36) 用于梳理键盘路径、可见焦点、可读对比和错误提示。上述路径留作后续人工评审。
- 独立使用原生 HTML、CSS、JavaScript 实现，未复制上游示例代码，也未加入外部运行依赖。Esc 拦截档是本地对照选项，APG 的默认行为为 Escape 关闭。遮罩共用退出策略和删除后聚焦记录区标题均为本例设计决定。

## 真实业务边界

云岭观测站台账、日志和终端均为虚构。页面只将成功后果记在内存里，不联网、不持久化。真实删除应等待服务端明确返回成功，失败时保留目标与风险说明。若请求结果未知，应先核对实际状态和重复提交保护，再开放重试。关闭界面不能保证撤回已经送出的请求。

重置、清空等高风险操作可能还需校验权限或输入目标名称。产品若提供限时撤销，需要同步调整确认文案、操作记录与焦点去向。
