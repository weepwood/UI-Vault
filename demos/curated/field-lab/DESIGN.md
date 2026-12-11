# 在线表单字段 · 描述关联与错误显现口径（field-lab）

## 来源与边界

- 灵感来自 Ark UI 的 Field 组件（https://ark-ui.com/docs/components/field，chakra-ui/ark，MIT 许可证），登记在已有参考项目 `ref-chakra-ui-ark` 下。
- 只根据「单字段包装器：label / helper / error 三段文本与状态派生」的概念独立重实现，未复制其源码；id 派生、describedby 组合、错误显现时机与播报口径、状态模型与文案均为本实验原创，报名数据为虚构。
- 与近邻的区别：form-error-summary 是提交后的错误汇总列表；multi-step-form-lab 是多步流程；inline-edit-lab 是行内编辑的提交/取消。本实验只研究单字段的描述关联与错误显现时机，不做汇总、不做流程。

## 状态模型

`state` 只存事实输入：每字段的 `value`、`touched`（失焦过）、`dirty`（改过）、`externalError`（模拟服务端错误）、`announcedError`（已播报的显现错误，仅用于跳变检测）；全局的 `submitAttempted`、校验时机模式与各开关。

label/helper/error 的 id、aria-describedby 组合、aria-invalid、aria-required、错误是否显现、字段阶段全部由 `deriveFieldState` 同源派生，不回存。字段 DOM 只建一次，渲染只更新属性与文本，输入中重渲染不丢焦点。

## id 与 describedby 组合口径

- id 派生规则：字段 id 为 `field-<key>`，label/helper/error 分别为 `field-<key>-label` / `-helper` / `-error`，label 用 `for` 指向输入框。
- describedby 按阅读顺序组合：helper 在前、error 在后；只引用当前真正显示的文本——错误未显现时 error id 不进 describedby（不引用空节点），帮助文本被关掉时 helper id 同步退出。
- 「错误时保留帮助」可关：关掉后错误显现时 helper 隐藏且退出 describedby，组合从两段缩成一段；默认保留，因为格式类帮助正是修正错误所需的信息。
- 备注字段的 helper 文本本身由值派生（已输入字数 / 20），describedby 引用不变、内容随输入更新。

## 错误显现时机口径

本地校验先算「潜伏错误」（规则当前不通过的原因），再由时机门控决定是否显现：

- 未触碰不报：初始空昵称虽不通过必填，也不显现、不标 aria-invalid。
- 失焦后报（默认）：`touched` 后显现；输入即时：`dirty` 后显现；仅提交时：只在 `submitAttempted` 后显现。三种模式下提交尝试后全部显现。
- 显现后随输入实时重算：改对即消失，不等下一次失焦——避免「已经改对还挂着错误」。
- aria-invalid 只跟随已显现的错误；潜伏错误只在右侧读数里标示，页面上不呈现。
- 服务端错误（模拟注入）不受触碰门控、立即显现且优先于本地错误；编辑该字段即清除，回到本地校验口径。注入与编辑清除分别计数。
- 禁用字段跳过校验并抑制错误显现（潜伏与显现都清零），label 转弱化；必填开关只影响昵称：星号、aria-required 与空值校验同源派生，关掉必填后空昵称不再是潜伏错误。

## 播报口径

- 错误显现/清除的跳变经 aria-live 播报并分别计数；逐字输入、潜伏错误变化不播报。
- 提交被拒时逐字段静默，只播报「有 N 个字段需要修正」汇总并聚焦首个错误字段，字段错误靠 describedby 在聚焦时读出，不逐字段刷屏。提交尝试/成功/被拒分别计数。
- 重置清空值、touched、dirty、submitAttempted 与服务端错误，逐字段静默、只播报一句重置；成功横幅由 `submittedOk` 派生，任意编辑即消失。

## 减少动效与响应式

系统 `prefers-reduced-motion` 或手动开关生效时取消输入框边框与错误文本过渡，显现与播报口径不变。<=860px 双栏堆叠，舞台保持最大 520px 宽。

## 精调优先点

- 默认时机定版：失焦后报对长表单最友好，但短表单（登录）常要求输入即时；模式默认值需按产品表单长度标定。
- 错误时是否保留帮助文本：格式类帮助应保留、纯说明类可让位，是否按字段逐个配置而非全局开关。
- 服务端错误清除时机：编辑即清除（本实验）还是等再次提交校验后清除，后者在「改了一半」时会误导。
- 字段组（Fieldset 多选/单选组）的 group 级 describedby 与错误归属未覆盖；异步校验（查重要求防抖与代次）不在本实验范围，组合框实验已研究竞态裁决。
