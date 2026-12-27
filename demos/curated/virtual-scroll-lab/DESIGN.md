# 虚拟滚动长列表 · 窗口渲染、键盘定位与滚动锚定

链式内嵌第 9 轮手工精选实验（draft，待人工评审）。

## 来源

- 设计参考：[TanStack Virtual 官方文档](https://tanstack.com/virtual/latest/docs/api/virtualizer) 的窗口化交互方向——以总条数、预估行高与 overscan 计算可视窗口，只渲染窗口内条目，并提供按索引定位。
- 上游：[TanStack/virtual](https://github.com/TanStack/virtual)（TanStack），MIT 许可证（实施前经官方文档与公开许可记录核实）。
- 方式：独立重实现，未复制或移植 TanStack Virtual 源码，未引入依赖；页面页脚保留显著署名与原链接。日志为虚构演示数据。

## 能力与状态

- 窗口渲染：默认 10,000 条虚构日志，`getVirtualRange` 按 `scrollTop`、行高与 overscan 计算起止索引，`renderWindow` 按数据对象复用相邻窗口内的行，只创建进入窗口的节点，及时释放离开的节点，总高占位撑住滚动条；读数区显示 DOM 行数、节省比例与上次渲染耗时。
- 可调参数：行高 32–64px（切换时按首行锚定不跳位）、overscan 0–20 行、总条数 1,000 / 5,000 / 10,000 / 30,000 重新生成。
- 键盘与定位：列表为 `listbox`，活动行经 `aria-activedescendant` 指向已渲染行，行带 `aria-setsize` / `aria-posinset` / `aria-selected`；方向键、PageUp / PageDown、Home / End 移动活动行并保证可见，行号输入经 `scrollToIndex` 居中定位，`aria-live` 播报定位与插入结果。
- 滚动锚定：`prependRows` 在顶部插入 50 条时记录当前首行，`anchorScroll` 按插入高度补偿 `scrollTop` 使首行不跳位；关闭锚定开关可对照跳位差异。活动行索引随插入同步偏移。
- 动效与响应式：定位始终直接落位，避免长距离滚动；窄屏隐藏服务列，控制栏移到列表下方。

## 与近邻资产的区别

- `batch-selection-table` 是批量选择与全选状态，`data-table-sortable` 是列排序；本实验不做选择与排序，只做万级行数的窗口渲染与定位。
- `infinite-mosaic-gallery` 是图片墙的无限加载拼贴；本实验是固定行高日志列表的总高占位与滚动锚定。
- `image-viewer-lightbox` 已覆盖图片缩放平移，本轮未重复图片展开。

## 复用边界

- 单文件自包含，可整份复制，复制时保留页脚署名。窗口计算集中在 `getVirtualRange` / `renderWindow` / `scrollToIndex` / `prependRows` / `anchorScroll`，参数在脚本顶部 `PARAMS` 与 CSS 顶部 TUNING 注释。
- 本实验是固定行高模型；真实接入可变行高需测量缓存与高度修正，服务端分页、筛选与数据一致性需另行设计。`aria-setsize` 反映当前总量，筛选后须同步更新。
- 目前仅完成元数据与静态检查，不将这些结果称为浏览器视觉验收；`curationStage` 保持 `draft`。

## 2026-12-07 业务组件精调

总高度先更新再设置 scrollTop，显式以首行 ID 与行内偏移锚定，禁用浏览器二次锚定；行高修改保留相对偏移。跳转即时完成，避免活动项与窗口不一致。输入拒绝非安全整数，越界回填有效行号；焦点重新进入时从可见行导航。参数折叠，深色主题。
