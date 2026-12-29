# 输入控件家族审计 · 第 45 批

以 `a4c04c0` 为基线。[扫描脚本](../scripts/audit-demo-fields.py)沿用[选中态对比度专项](../tests/curated-selected-contrast.test.mjs)的单文件范围。遍历 `demos/components/*/index.html` 和 `demos/curated/*/index.html`，排除跳转入口和依赖外部脚本或样式表的入口。364 个单文件入口中，230 个含输入控件。第 41 批第一组修复 25 个入口。第 42 批从 `f0d8052` 剩余的 205 个入口中修复 30 个，剩余 175 个。第 43 批以 `278f127` 为起点修复 30 个，剩余 145 个。第 44 批以 `bd0592a` 为起点修复 30 个，剩余 115 个。第 45 批从 `048589b` 修复 30 个，累计修复 145 个，剩余 85 个。

## 口径

- 参考第 11 批 [field-lab](../demos/curated/field-lab/DESIGN.md)。按入口统计，每个维度在任一控件、任一宽度或主题下有缺项即计一次。合计按入口去重。对照页自身的输入框为 48px，本轮跨 Demo 采用 44px 的最低操作高度，保留各自的主题与原有校验时机。
- 字段包括文本、数字、日期等输入框、选择框和多行文本。检查高度、16px 字号、占位符对比度、悬停、聚焦和禁用。复选、单选、滑杆、颜色与文件控件另列，检查高度与交互反馈。复选和单选允许实际关联的包裹标签提供点击高度。隐藏值和按钮类 input 不计。
- 只有逐项确认存在业务校验的字段才测错误和成功样式，覆盖第一组及对照页共 26 个入口。筛选器、偏好设置和未核对的入口不推定有校验。表中这两项清零仅限上述字段。
- 使用 Firefox，在 390px 和 1280px 各测浅色与深色，阻断外部请求。扫描时移除脚本，动态控件使用[人工夹具](../tests/helpers/field-fixtures.json)，展开隐藏步骤、面板与搜索框。以等权重属性模拟伪类，对比控件和近两层容器的计算样式。禁用只计作者样式。占位符按实际前景、透明度和背景逐层合成，无法解析的单列。

## 结果

同一入口的不同缺项分别计数。基线共 833 项，第一组消除 117 项，第二组消除 143 项，第三组和第四组各消除 120 项，第五组消除 92 项，剩余 241 项。按入口去重后的数量见表末行。

| 缺项 | 基线入口 | 第一组消除 | 第二组消除 | 第三组消除 | 第四组消除 | 第五组消除 | 剩余入口 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 悬停反馈 | 224 | 25 | 30 | 30 | 30 | 28 | 81 |
| 聚焦反馈 | 16 | 0 | 16 | 0 | 0 | 0 | 0 |
| 禁用反馈 | 225 | 24 | 30 | 30 | 30 | 29 | 82 |
| 错误反馈 | 6 | 6 | 0 | 0 | 0 | 0 | 0 |
| 成功反馈 | 23 | 23 | 0 | 0 | 0 | 0 | 0 |
| 操作高度低于 44px | 196 | 14 | 28 | 30 | 30 | 16 | 78 |
| 字段字号低于 16px | 120 | 19 | 22 | 30 | 30 | 19 | 0 |
| 占位符对比度低于 4.5∶1 | 23 | 6 | 17 | 0 | 0 | 0 | 0 |
| 占位符无法解析 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **至少一项缺口** | **230** | **25** | **30** | **30** | **30** | **30** | **85** |

| 分类 | 含此类控件的入口 | 基线有缺口 | 第一组清零 | 第二组清零 | 第三组清零 | 第四组清零 | 第五组清零 | 剩余有缺口 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 字段 | 132 | 131 | 25 | 24 | 30 | 30 | 22 | 0 |
| 单选、复选、滑杆、颜色与文件 | 171 | 171 | 16 | 21 | 19 | 16 | 14 | 85 |

两类有 73 个入口重叠。五组同时含两类控件的入口依次为 16、15、19、16、6 个。各组分别有 12、17、16、8、4 个入口保留了小于 44px 的原生单选或复选框，关联标签的点击高度均达到 44px。已有焦点反馈的入口仍可能需要增强焦点环，这类调整不计为消除缺项。

## 第一组

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| components | `advanced-setting-disclosure`、`form-controls`、`form-error-summary`、`mega-footer-section` | 提交时机、原生约束、摘要和订阅后的清空 |
| components | `canvas-alignment-workbench`、`contrast-proof`、`timeline-range-selector` | 坐标、色值、联动边界的应用与恢复 |
| components、curated | `otp-input`、`otp-input-lab` | 沿用原有整组校验，悬停保留当前格及结果信号 |
| curated | `date-input-lab`、`time-input-lab`、`timer-lab`、`price-range-lab`、`stepper-lab` | 范围重判、键盘输入、联动数值和重置 |
| curated | `eyewear-lab`、`florist-lab`、`pet-adoption-lab`、`secondhand-inspection-lab` | 规格步长、留言长度、分步申请和报价 |
| curated | `gr8r-task-workbench`、`inline-edit-lab`、`modal-dialog-lab`、`multi-step-form-lab`、`password-input-lab`、`virtual-scroll-lab`、`vocabulary-lab` | 动态编辑器、切换规则、清空、重新打开和下一题 |

第一组四种测量组合均无缺项。运行时另由[字段事件测试](../tests/demo-fields.test.mjs)和已有的弹窗、虚拟列表、词汇、两种验证码专项核对。Firefox 实际页面在 320、390、768、1280px 下复查了 25 个入口的可见控件尺寸及页面宽度，修正了行内编辑器在窄屏撑宽网格的问题。本轮未截图，样式和尺寸检查不代表完成视觉验收。

## 第二组

优先处理聚焦反馈缺失的 16 个入口和占位符对比度不足的 17 个入口。两项重叠 3 个，合计 30 个入口。保留各自主题、布局断点和校验时机。组合输入框在外层绘制焦点环，带独立滚动区的命令搜索框使用内侧焦点环。禁用时停止悬停反馈，复选框用关联标签提供点击高度。

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| components | `combobox-search`、`expandable-search`、`morphing-modal`、`multi-select-tags` | 展开与收起、焦点可见性、浅深主题占位符 |
| components | `liquid-orb` | 原生滑杆与可见滑块、色井、菜单触发器、导入和导出 |
| curated | `cascade-tree-lab`、`combobox-lab`、`faceted-filter-lab`、`map-cluster-lab`、`search-suggest-lab`、`tag-input-lab` | 搜索、筛选、只读复制、标签上限与恢复 |
| curated | `desktop-shell-lab`、`studio-project-workbench`、`pivot-table-lab` | 动态设置、任务勾选、筛选重绘后的焦点与透视表分组 |
| curated | `coding-lab`、`fitness-live-lab`、`message-motion-lab`、`rare-interactions`、`screenshot-beautify-lab` | 行号与编辑区行高、弹幕、消息、任务及预设名称 |
| curated | `connect-four-lab`、`masonry-lab`、`rhythm-tap-lab`、`whack-mole-lab` | 种子数值输入框的字号、宽度和主题描边 |
| curated | `hover-preview-list-lab`、`multi-cursor-lab`、`pinned-horizontal-scroll-lab`、`popover-lab`、`seat-map-lab`、`select-lab`、`undo-history-lab` | 滑杆、选项标签与下拉框的悬停、键盘焦点和禁用反馈 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)和字段扫描共用桌面设置、分类筛选、透视表及项目工作台的动态样本。扫描时打开形变弹窗，按实际主题开关设置工作台、交互示例和液态球的浅深配色。第二组每种组合测量 134 个控件样本，四种组合均无缺项，占位符最低对比度 5.02∶1。

Firefox 另在阻断外部请求、开启减少动效的环境中运行页面脚本。320、390、768、1280px 各测浅深两种环境，覆盖 240 组基础页面和 82 组展开、切换或输入后的状态，未发现页面横向溢出或可见字段尺寸不足。复查了形变弹窗打开与 Esc 返回、液态球滑块键盘调节、动态下拉框重绘后的焦点，以及标签达到上限后删除再输入。未截图，未做视觉验收。

## 第三组

本组以原生下拉框为主，30 个入口各消除悬停、禁用、高度和字号四类缺项。沿用各自的强调色、焦点色和布局断点，保留选中底色。复选、单选使用关联标签扩大点击范围，滑杆保留原有轨道样式。导入映射和续方列表重绘后，焦点回到原控件。点击通知复选框周围的标签只切换选择，保留未读状态。

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| components | `editorial-composition-study` | 配色、版面留白、密度和辅助线 |
| curated | `calligraphy-lab`、`dance-course-lab`、`guitar-practice-lab`、`music-practice-lab`、`painting-lab`、`pet-grooming-lab`、`photography-lab`、`piano-practice-lab`、`tutoring-lab`、`yoga-course-lab` | 难度、时长、数量、费用、排序和拍号 |
| curated | `counseling-lab`、`legal-consult-lab`、`personal-training-lab`、`pet-boarding-lab`、`prescription-refill-lab`、`rental-viewing-lab` | 自评单选、材料勾选、预约、附加服务、续方和房源筛选 |
| curated | `audio-waveform-lab`、`chart-brush-lab`、`collab-cursor-lab`、`flip-grid-lab`、`mention-completion-lab`、`noise-overlay-lab`、`packet-journey-lab`、`podcast-queue-lab`、`pose-reference-lab` | 播放进度与倍速、图表选区、动效参数和开关 |
| curated | `import-mapping-lab`、`kanban-drag-lab`、`notification-center-lab`、`week-schedule-lab` | 导入映射、看板移动、通知批选和周视图设置 |

[动态控件夹具](../tests/helpers/field-fixtures.json)在字段扫描与选中态专项间共享。补测自评单选题，并对齐映射行、通知、材料、附加服务和续方列表的 DOM。每种测量组合包含 108 个样本，四种组合均无缺项。字段统计仅覆盖输入状态，业务校验的核对范围沿用第一组。

Firefox 在阻断外部请求和开启减少动效的环境中执行了页面脚本。320、390、768、1280px 各测浅深两种环境，共 240 组基础页面和 16 组自评结果、看板移动弹窗。页面未横向溢出。窄屏导入表格保留内部横向滚动，滚到映射列后操作并测量下拉框。未截图，未做视觉验收。

## 第四组

本组选择 30 个同时缺少悬停、禁用、操作高度和字段字号的精选入口。沿用各页的主题和布局断点，输入时保留焦点环，禁用时停止悬停反馈。只读框仍可聚焦、选择和复制。公式栏的输入框与引用高亮层共用字号、行高和内边距。取药方式切换时只更新账单，方向键可连续选择。

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| curated | `equal-height-lab`、`falling-blocks-lab`、`hex-minesweeper-lab`、`link-match-lab`、`memory-match-lab`、`mental-math-lab`、`minesweeper-lab`、`number-merge-lab`、`paddle-ball-lab`、`sliding-puzzle-lab`、`snake-lab` | 种子、题量和时限的输入宽度与数字排版 |
| curated | `circular-text-lab`、`curved-loop-lab`、`fuzzy-text-lab`、`glitch-text-lab`、`split-text-lab`、`text-pressure-lab`、`word-rotate-lab` | 文案、词表、动效滑杆和窄屏换行 |
| curated | `clipboard-lab`、`color-picker-lab`、`count-up-lab`、`isometric-icon-lab`、`palette-context-lab`、`whiteboard-freehand-lab` | 只读复制、色相和明度、目标值、图标参数和 SVG 导出 |
| curated | `flow-graph-lab`、`merge-conflict-lab`、`month-calendar-lab`、`spreadsheet-formula-lab` | 节点重命名、手动合并、日程设置和公式编辑 |
| curated | `online-meeting-lab`、`telehealth-lab` | 入会、聊天、候诊速度和取药选项 |

[字段夹具](../tests/helpers/field-fixtures.json)和[选中态夹具](../tests/helpers/selected-fixtures.mjs)共用复制行、HSL 三通道、整数与小数目标、手动合并区和取药单选组。每种测量组合包含 88 个控件样本，四种组合均无缺项。四个入口有占位符，最低对比度 5.98∶1。业务校验范围沿用第一组。

Firefox 阻断外部请求并开启减少动效，在 320、390、768、1280px 各测浅深两种环境，覆盖 240 组基础页面和 104 组交互后状态。修正四个文字动效页和问诊聊天页的窄屏网格溢出，复测未发现整页横向溢出或可见控件尺寸不足。1280px 下原测试公式能完整显示，加长公式后复测，输入框与高亮层同步横向滚动，F4 切换引用正常。未截图，未做视觉验收。

## 第五组

本组处理剩余 22 个有字段缺口的入口和 8 个动效滑杆入口。字段字号、高度、悬停和禁用缺口均已清零。剩余 85 个入口的缺口均在单选、复选、滑杆、颜色与文件控件这一类。错误和成功反馈仍按第一组及对照页的已核对字段统计。

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| components | `adjustable-property-inspector`、`editor-selection-motion`、`hierarchy-resource-tree`、`linked-activity-timeline`、`luminous-flow-field`、`shared-element-motion`、`spring-detent-slider` | 属性、时长、移动目标、时间范围、流场和阻尼 |
| components | `animated-color-selector`、`applied-filter-chips`、`data-table-sortable`、`draft-save-conflict`、`theme-studio-page`、`transfer-picker`、`zone-planner` | 手动复制、筛选、草稿、配色单选、展单勾选和时区安排 |
| curated | `character-mix-lab`、`command-palette`、`number-input-lab`、`pagination-lab`、`translation-lab`、`tweet-card-lab`、`typing-lab`、`wizard-lab` | SVG 源码、命令搜索、数字输入、跳页、翻译、卡片、打字和分步填写 |
| curated | `animated-beam-lab`、`cursor-glow-lab`、`evervault-card-lab`、`flickering-grid-lab`、`magnet-button-lab`、`spotlight-lab`、`true-focus-lab`、`wobble-card-lab` | 动效参数滑杆的键盘调节和操作高度 |

沿用各页的配色、布局断点和校验时机。搜索框的焦点环绘在组合控件外层，向导校验失败时保留错误描边。主题工作室将色相与音量滑杆的操作高度扩到 44px，可见轨道分别保留 10px 和 6px。透明单选覆盖关联标签，悬停与禁用样式落在可见表面。

[字段夹具](../tests/helpers/field-fixtures.json)和[选中态夹具](../tests/helpers/selected-fixtures.mjs)共用主色、灰阶与预设单选组，穿梭选择两侧的列表项，以及向导的岗位、资料和班次。每种测量组合包含 82 个控件样本，四种组合均无缺项。占位符最低对比度为 5.37∶1。

Firefox 在阻断外部请求和开启减少动效的环境中运行页面脚本。320、390、768、1280px 各测浅深两种环境，覆盖 240 组基础页面和 104 组交互后状态。复查了颜色与时区安排的手动复制、搜索清空、展单移动与撤销、配色键盘切换、向导校验和返回。未发现页面横向溢出或可见控件尺寸不足。未截图，未做视觉验收。

## 复查

在装有项目 Playwright 和 Firefox 的环境中，从仓库根目录运行。可用 `--executable` 指定已有浏览器，使用 `--demos` 对照基线导出的同名目录。全库模式报告余量。各组专项遇到缺项均返回非零状态，第一组另检查校验字段数量，第二至第五组另检查每个入口的控件样本数量。

```bash
python3 scripts/audit-demo-fields.py --json /tmp/ui-vault-fields.json
python3 scripts/audit-demo-fields.py --first-group
python3 scripts/audit-demo-fields.py --second-group
python3 scripts/audit-demo-fields.py --third-group
python3 scripts/audit-demo-fields.py --fourth-group
python3 scripts/audit-demo-fields.py --fifth-group
node --test --import ./tests/helpers/jsx-register.mjs tests/{demo-fields,field-lab,modal-dialog-lab,virtual-scroll-lab,vocabulary-lab,otp-input,otp-input-lab,curated-selected-contrast}.test.mjs
node --test --import ./tests/helpers/jsx-register.mjs tests/{studio-project-workbench.behavior,rare-interactions,liquid-orb*,motion-button-states,button-family-completion}.test.mjs
node --test --import ./tests/helpers/jsx-register.mjs tests/{theme-studio-colors,pagination-lab,tweet-card-lab,typing-lab,practical-resources}.test.mjs
```
