# 拖放上传 · 拖入高亮、类型校验与队列进度

## 来源

- 参考 [Carbon Design System · File uploader](https://v10.carbondesignsystem.com/components/file-uploader/usage/) 拖放变体的交互方向：拖入时拖放区边框变色变粗表示可放下，点击或键盘（Enter / 空格）激活选择，逐项呈现状态并可移除，错误信息要能被辅助技术感知。
- 上游 [carbon-design-system/carbon](https://github.com/carbon-design-system/carbon)（IBM）为 Apache-2.0 许可证，复用已注册参考项目 `ref-carbon-design-system`。
- 独立重实现：未复制或移植 Carbon 源码，未引入其依赖；页面页脚保留显著署名与原链接。演示文件为虚构条目。

## 状态机

- 加入：拖放、点击选择、粘贴、演示文件四条入口共用 `enqueueFiles`；拖入高亮用 `dragDepth` 计数避免子元素进出闪烁，窗口级兜底阻止浏览器直接打开拖入文件。
- 校验：`validateFile` 一次完成类型（扩展名白名单）、大小（单文件上限可调）、重复（同名同大小）三关；不过关以 `rejected` 入队并紧贴写清原因，不影响同批其他文件；上限调整只影响之后加入的文件。
- 队列：`queued → uploading → done / error`，`pumpQueue` 按并发数（1–4）启动排队项；`tickQueue` 按模拟速度推进字节数，演示文件首次在 62% 模拟失败，`retryItem` 从断点继续；`pauseItem` / `resumeItem` / `cancelItem` / `removeItem` 只改单项状态，全部暂停/继续与清除已完成是批量版。
- 总进度：只统计通过校验的文件（拒绝与取消不进分母），`totalProgress` 汇总字节比；单项与总进度都用 `role="progressbar"`，加入、失败、完成、取消经 aria-live 播报，进度百分比本身不逐 tick 播报。
- 边界：只读文件名、大小与类型做校验，不读取内容、不真正上传，页面有明确标注；真实接入时把模拟 tick 换成分片上传回调，失败保留已传字节与重试入口，服务端仍须复验类型与大小。

## 与近邻资产的区别

- `file-selection-queue` 是点击选择后的预检反馈（接受/拒绝共存、键盘删除），本实验聚焦拖入高亮、粘贴加入与带暂停/取消/重试的队列进度状态机。
- `inline-edit-lab` 是改已有字段值，本实验是引入新文件；两者同属数据录入但状态机完全不同。
- `file-tree` 是文件浏览，本实验不做目录导航。

## 复用边界

- 单文件自包含：无外部字体、图标包或网络请求，可直接整份复制，复制时保留页脚署名。
- 参数在脚本顶部 `PARAMS` 与 CSS 顶部 TUNING 注释；客户端校验只提供反馈，不替代服务端校验与病毒扫描。
- 模拟失败只演示一次断点重试；需要断点续传协议（分片序号、服务端偏移）时应另行设计，不要把本地百分比当作服务端进度。
