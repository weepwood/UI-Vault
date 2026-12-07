# 分步表单 · 逐步校验、回退保留与草稿恢复

链式内嵌第 8 轮手工精选实验（draft，待人工评审）。

## 来源

- 设计参考：[Carbon Design System · Progress indicator](https://v10.carbondesignsystem.com/components/progress-indicator/usage/) 的多步进度指示与表单模式交互方向——按顺序展示步骤、明确当前步、允许返回上一步复核、校验确认上一步完成后再前进。
- 上游：[carbon-design-system/carbon](https://github.com/carbon-design-system/carbon)（IBM），Apache-2.0 许可证；复用已注册参考项目 `ref-carbon-design-system`。
- 方式：独立重实现，未复制或移植 Carbon 源码，未引入依赖；页面页脚保留显著署名与原链接。表单为虚构订阅资料，不真提交。

## 能力与状态

- 三步：资料（姓名/邮箱/手机号）→ 偏好（套餐单选/方向多选/频率/备注）→ 确认（汇总 + 修改跳回 + 勾选确认）。
- 逐步校验：`validateStep` 只校验本步字段，失败就地报错（`aria-describedby` + `role="alert"`）并聚焦首个错误；严格/宽松两档（严格额外查姓名长度、手机号格式、方向至少选 1 个）。
- 进度指示：`aria-current="step"` 标记当前步；已到达步可点击跳回，未达步禁用；校验失败的非当前步显示 `!`。
- 回退与跳步：回退/跳回保留全部已填值（表单 DOM 不销毁）；向前跳与模拟提交前逐歩复检，任一步失败停在该步并聚焦首错。
- 草稿：输入后防抖（可调 0–3000ms）写入 `localStorage`（键 `ui-vault-multi-step-form-draft-v1`，全程 try/catch，存储不可用时仅会话内保留并如实提示）；重开检测到草稿先提示恢复/丢弃，不擅自覆盖；模拟提交成功后清除草稿。
- 焦点与播报：步进后焦点移到步标题，错误聚焦首错，`aria-live` 播报步进、复检失败、草稿恢复与提交结果；键盘可完成全流程。
- 动效：滑动/淡入/无动效可调，`prefers-reduced-motion` 下无过渡；响应式下进度标签只保留当前步。

## 与近邻资产的区别

- `adaptive-stepper` 是步骤器本体动效（连接线生长、面板滑动）；本实验是三步真实表单内容的校验、回退与草稿状态机。
- `form-error-summary` 是整表提交后的错误汇总；本实验在每步前进时就地校验并聚焦。
- `inline-edit-lab` 是单字段就地编辑与撤销；本实验是跨步流程与草稿持久化。

## 复用边界

- 单文件自包含，可整份复制，复制时保留页脚署名。状态机集中在 `validateStep` / `goToStep` / `jumpToStep` / `saveDraft` / `restoreDraft` / `discardDraft` / `submitForm`，参数在脚本顶部 `PARAMS` 与 CSS 顶部 TUNING 注释。
- 草稿只存本机浏览器明文，真实接入敏感表单需评估存储合规与过期策略；前端校验不能替代服务端复验，提交需真实接口与防重复提交。
- 目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`。

## 2026-12-07 业务精调

草稿恢复提示期间表单 inert，防止未决草稿被覆盖；读取校验结构与步骤范围。复位与提交取消待执行的保存任务；模拟提交期间隔离字段，成功后禁止重复提交。pagehide 仅冲刷未完成的防抖保存。错误行预留空间、系统深色主题、参数默认折叠。
