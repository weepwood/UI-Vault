# 输入控件家族审计 · 第 48 批（已完成）

以 `a4c04c0` 为基线。[扫描脚本](../scripts/audit-demo-fields.py)沿用[选中态对比度专项](../tests/curated-selected-contrast.test.mjs)的单文件范围。遍历 `demos/components/*/index.html` 和 `demos/curated/*/index.html`，排除跳转入口和依赖外部脚本或样式表的入口。364 个单文件入口中，230 个含输入控件。第 41 批第一组修复 25 个入口。第 42 批从 `f0d8052` 剩余的 205 个入口中修复 30 个，剩余 175 个。第 43 批以 `278f127` 为起点修复 30 个，剩余 145 个。第 44 批以 `bd0592a` 为起点修复 30 个，剩余 115 个。第 45 批从 `048589b` 修复 30 个，剩余 85 个。第 46 批从 `3c8c42c` 修复 30 个，剩余 55 个。第 47 批从 `7a8a057` 修复 28 个，剩余 27 个。第 48 批从 `9656e76` 修复最后 27 个。**输入控件家族审计已完成，230 个含控件入口的已审计缺项全部清零。**

## 口径

- 参考第 11 批 [field-lab](../demos/curated/field-lab/DESIGN.md)。按入口统计，每个维度在任一控件、任一宽度或主题下有缺项即计一次。合计按入口去重。对照页自身的输入框为 48px，本轮跨 Demo 采用 44px 的最低操作高度，保留各自的主题与原有校验时机。
- 字段包括文本、数字、日期等输入框、选择框和多行文本。检查高度、16px 字号、占位符对比度、悬停、聚焦和禁用。复选、单选、滑杆、颜色与文件控件另列，检查高度与交互反馈。复选和单选允许实际关联的包裹标签提供点击高度。隐藏值和按钮类 input 不计。
- 只有逐项确认存在业务校验的字段才测错误和成功样式，覆盖第一组及对照页共 26 个入口。筛选器、偏好设置和未核对的入口不推定有校验。表中这两项清零仅限上述字段。
- 使用 Firefox，在 390px 和 1280px 各测浅色与深色，阻断外部请求。扫描时移除脚本，动态控件使用[人工夹具](../tests/helpers/field-fixtures.json)，展开隐藏步骤、面板与搜索框。以等权重属性模拟伪类，对比控件和近两层容器的计算样式。禁用只计作者样式。占位符按实际前景、透明度和背景逐层合成，无法解析的单列。

## 结果

同一入口的不同缺项分别计数。基线共 833 项，第一组消除 117 项，第二组消除 143 项，第三组和第四组各消除 120 项，第五组消除 92 项，第六组消除 79 项，第七组和第八组各消除 81 项，剩余 0 项。按入口去重后的数量见表末行。

| 缺项 | 基线入口 | 第一组消除 | 第二组消除 | 第三组消除 | 第四组消除 | 第五组消除 | 第六组消除 | 第七组消除 | 第八组消除 | 剩余入口 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 悬停反馈 | 224 | 25 | 30 | 30 | 30 | 28 | 26 | 28 | 27 | 0 |
| 聚焦反馈 | 16 | 0 | 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 禁用反馈 | 225 | 24 | 30 | 30 | 30 | 29 | 30 | 25 | 27 | 0 |
| 错误反馈 | 6 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 成功反馈 | 23 | 23 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 操作高度低于 44px | 196 | 14 | 28 | 30 | 30 | 16 | 23 | 28 | 27 | 0 |
| 字段字号低于 16px | 120 | 19 | 22 | 30 | 30 | 19 | 0 | 0 | 0 | 0 |
| 占位符对比度低于 4.5∶1 | 23 | 6 | 17 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 占位符无法解析 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **至少一项缺口** | **230** | **25** | **30** | **30** | **30** | **30** | **30** | **28** | **27** | **0** |

| 分类 | 含此类控件的入口 | 基线有缺口 | 第一组清零 | 第二组清零 | 第三组清零 | 第四组清零 | 第五组清零 | 第六组清零 | 第七组清零 | 第八组清零 | 剩余有缺口 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 字段 | 132 | 131 | 25 | 24 | 30 | 30 | 22 | 0 | 0 | 0 | 0 |
| 单选、复选、滑杆、颜色与文件 | 171 | 171 | 16 | 21 | 19 | 16 | 14 | 30 | 28 | 27 | 0 |

两类有 73 个入口重叠。八组同时含两类控件的入口依次为 16、15、19、16、6、1、0、0 个。各组分别有 12、17、16、8、4、21、0、0 个入口保留了小于 44px 的原生单选或复选框，关联标签的点击高度均达到 44px。已有焦点反馈的入口仍可能需要增强焦点环，这类调整不计为消除缺项。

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

本组处理剩余 22 个有字段缺口的入口和 8 个动效滑杆入口。字段字号、高度、悬停和禁用缺口均已清零。第五组完成时，剩余 85 个入口的缺口均在单选、复选、滑杆、颜色与文件控件这一类。错误和成功反馈仍按第一组及对照页的已核对字段统计。

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| components | `adjustable-property-inspector`、`editor-selection-motion`、`hierarchy-resource-tree`、`linked-activity-timeline`、`luminous-flow-field`、`shared-element-motion`、`spring-detent-slider` | 属性、时长、移动目标、时间范围、流场和阻尼 |
| components | `animated-color-selector`、`applied-filter-chips`、`data-table-sortable`、`draft-save-conflict`、`theme-studio-page`、`transfer-picker`、`zone-planner` | 手动复制、筛选、草稿、配色单选、展单勾选和时区安排 |
| curated | `character-mix-lab`、`command-palette`、`number-input-lab`、`pagination-lab`、`translation-lab`、`tweet-card-lab`、`typing-lab`、`wizard-lab` | SVG 源码、命令搜索、数字输入、跳页、翻译、卡片、打字和分步填写 |
| curated | `animated-beam-lab`、`cursor-glow-lab`、`evervault-card-lab`、`flickering-grid-lab`、`magnet-button-lab`、`spotlight-lab`、`true-focus-lab`、`wobble-card-lab` | 动效参数滑杆的键盘调节和操作高度 |

沿用各页的配色、布局断点和校验时机。搜索框的焦点环绘在组合控件外层，向导校验失败时保留错误描边。主题工作室将色相与音量滑杆的操作高度扩到 44px，可见轨道分别保留 10px 和 6px。透明单选覆盖关联标签，悬停与禁用样式落在可见表面。

[字段夹具](../tests/helpers/field-fixtures.json)和[选中态夹具](../tests/helpers/selected-fixtures.mjs)共用主色、灰阶与预设单选组，穿梭选择两侧的列表项，以及向导的岗位、资料和班次。每种测量组合包含 82 个控件样本，四种组合均无缺项。占位符最低对比度为 5.37∶1。

Firefox 在阻断外部请求和开启减少动效的环境中运行页面脚本。320、390、768、1280px 各测浅深两种环境，覆盖 240 组基础页面和 104 组交互后状态。复查了颜色与时区安排的手动复制、搜索清空、展单移动与撤销、配色键盘切换、向导校验和返回。未发现页面横向溢出或可见控件尺寸不足。未截图，未做视觉验收。

## 第六组

本组补齐 30 个入口的控件状态。单选、复选和文件控件已无缺项。第六组完成时，余下 55 个入口均为滑杆，全部需要补悬停和操作高度，其中 52 个还缺禁用反馈。`directional-material-swatch`、`glass-panel` 和 `refractive-glass-panel` 已有禁用反馈。

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| components | `anchored-overlays`、`file-selection-queue`、`magnetic-view-switcher`、`visual-comparison-slider` | 密度单选、文件选择、磁吸选项、对照比例与预设 |
| curated | `activity-rings-lab`、`car-maintenance-lab`、`housekeeping-lab`、`moving-service-lab`、`renovation-lab`、`smart-home-lab`、`wedding-planning-lab` | 三环目标、保养与服务报价、离线设备、预算分配和筹备任务 |
| curated | `count-badge-lab`、`coupon-promo-lab`、`email-thread-lab`、`permission-matrix-lab` | 静音、商品与优惠券勾选、邮件批选、行列联动与锁定格 |
| curated | `drop-upload-lab`、`field-lab`、`flight-checkin-lab`、`online-course-lab` | 文件选择按钮和队列参数、字段设置、值机确认、图解进度与测验 |
| curated | `diff-viewer-lab`、`gantt-lab`、`image-crop-lab`、`rich-text-toolbar-lab`、`video-timeline-lab` | 双栏同步、排期设置、裁剪网格、选区同步与时间轴缩放 |
| curated | `inertia-throw-lab`、`order-timeline-lab`、`scroll-snap-lab`、`shimmer-button-lab`、`spring-cursor-lab`、`sticky-scrollytelling-lab` | 物理参数、自动推进、手动时钟、流光与减少动效 |

沿用各页主题和布局断点，禁用控件不触发悬停反馈。复选框保留原尺寸，用关联标签扩大点击范围。商品名称和券名仍可单独点击，权限矩阵保留管理员锁定、依赖联动和方向键导航。婚礼预算页复用滑杆和任务节点，连续调节、勾选及重置时同步读数。流光按钮页的三条滑杆在手机、平板和桌面均高 44px。

[字段夹具](../tests/helpers/field-fixtures.json)和[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步了 10 个入口的动态样本，覆盖权限矩阵的行、列、可编辑格与锁定格等结构。每种测量组合包含 103 个样本，四种组合均无缺项。唯一同时含字段的入口是对照页 `field-lab`，本组只补设置选项的禁用反馈。原有三个校验字段仍参与测量，占位符最低对比度为 5.91∶1。

Firefox 在阻断外部请求、开启减少动效的环境中执行页面脚本。320、390、768、1280px 各测浅深两种环境，覆盖 240 组基础页面和 112 组交互后状态。320px 下婚礼预算分项滑杆由 26px 拓宽到 65px，复测未发现页面横向溢出或可见控件操作高度不足。另在 320px 浅色和 1280px 深色下验证标签边缘点击、键盘选择文件、矩阵焦点恢复和预算连续拖动。全库复扫中，组外 334 个入口的测量结果与改前一致。未截图，未做视觉验收。

## 第七组

本组按目录顺序处理组件区余下的 11 个入口和精选区前 17 个入口，共 75 条原生滑杆。28 个入口补齐悬停反馈和操作高度，25 个补齐禁用反馈。三款材质演示保留原有禁用透明度。第七组完成时，剩余 27 个入口均在 `curated`，从 `parallax-gallery-lab` 到 `vortex-lab`，共 70 条滑杆。当时每个入口均缺悬停、禁用和操作高度三项。

| 目录 | 入口 | 主要核对内容 |
| --- | --- | --- |
| components | `animated-breadcrumb`、`circular-text`、`scroll-velocity-marquee`、`text-generate-effect` | 舞台宽度、转速、速度增益和逐词间隔 |
| components | `color-picker-pro`、`directional-material-swatch`、`glass-panel`、`refractive-glass-panel` | 渐变色带、透明度、材质与折射模式切换 |
| components | `dither-background`、`heatwave-background`、`meteors-background` | 格距、流速、热度和密度的标签与读数 |
| curated | `anchor-nav-lab`、`avatar-group-lab`、`carousel-lab`、`day-night-lab`、`flip-counter-lab`、`frozen-panes-lab` | 滚动位置与判定线、头像数量、轮播间隔、时刻和步长 |
| curated | `confetti-lab`、`electric-border-lab`、`icon-cloud-lab`、`interactive-grid-lab`、`lamp-glow-lab`、`neon-gradient-card-lab` | 粒子、边框、图标、网格、光束和渐变参数 |
| curated | `lens-lab`、`link-preview-lab`、`logo-loop-lab`、`magnetic-hover-lab`、`marquee-lab` | 放大倍率、预览延时、标志尺寸与间距、磁吸强度和滚动速度 |

滑杆沿用各页主题，原生输入区高 44px。悬停描边只用于已启用且未显示键盘焦点环的滑杆。取色器将色相和透明度渐变绘在 16px 的可见轨道上，保留原有滑块形状。三款背景演示将标签和读数分别关联到对应滑杆。锚点导航仅在原有的 900px 及以上双栏布局中粘性停靠，避免单栏阅读进度条挡住滑杆。冻结窗格按实际可滚动距离启用各轴的滑杆。

75 条滑杆均在静态 HTML 中。[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步了取色器四种色值输出、锚点当前章节、昼夜关键帧与速度按钮、循环标志的可交互组。选中态专项逐一检查八种标志底色和品牌文字。第七组在 390px 和 1280px 各测浅深两种环境，共 300 次测量，均无缺项。

Firefox 阻断外部请求，在 320、390、768、1280px 各测浅深两种环境，共 224 组页面、600 次滑杆尺寸与命中检查。320px 浅色和 1280px 深色另测轨道上下边缘点击、滑块上下边缘拖动、Tab 聚焦、方向键和禁用反馈。冻结窗格在宽屏无横向滚动时禁用横轴，收窄至 768px 后恢复操作。循环标志在减少动效时禁用速度，恢复动效后复测。折射玻璃在渲染帧更新后复测，并验证画布不可用时五条滑杆均禁用。全库复扫中，组外 336 个入口的测量结果与改前一致。未截图，未做视觉验收。

## 第八组 · 已完成

本组补齐 `curated` 最后 27 个入口的 70 条原生滑杆。悬停、禁用和操作高度各消除 27 项，共消除 81 项。滑杆沿用所在页面的主题色，悬停描边避开禁用和键盘焦点状态。操作区高度至少 44px，视频对话框的播放进度也覆盖窄屏布局。保留原有数值范围、步长和交互脚本。

| 入口 | 主要核对内容 |
| --- | --- |
| `parallax-gallery-lab`、`parallax-lab`、`scroll-area-lab`、`scroll-velocity-lab`、`tracing-beam-lab` | 视差与滚动参数、轨道、焦点环 |
| `particle-burst-lab`、`pulse-rings-lab`、`retro-grid-lab`、`ripple-lab`、`sparkles-lab`、`vortex-lab` | 粒子、网格、波纹与光圈的参数调节 |
| `press-charge-lab`、`prize-wheel-lab`、`rainbow-button-lab`、`star-border-lab`、`tilt-lab` | 蓄力、转盘、边框与倾斜参数 |
| `presence-lab`、`progress-bar-lab`、`skeleton-load-lab`、`spring-bounce-lab`、`spring-drawer-lab` | 进度、加载和弹簧动效参数 |
| `sticky-card-stack-lab`、`sticky-footer-lab`、`sticky-sidebar-lab`、`tooltip-lab`、`typewriter-lab`、`video-dialog-lab` | 粘性布局、延时、打字参数与播放进度 |

滑杆均来自静态 HTML。[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步打字机当前标语与可切换标语的按钮。Firefox 在 390px 和 1280px 各测浅深两种环境。第八组每种组合 70 条，共 280 次测量，均无缺项。全库复扫 364 个单文件入口，八组共 230 个含控件入口逐组通过检查。字段与其他控件均剩余 0 个有缺口的入口。校验反馈仍限于已核对的 26 个入口。未截图，未做视觉验收。

## 复查

第一组新增定价页的专业版与团队版席位输入框。两个字段共享席位数，按 1 到 999 的整数范围更新试算输出。此次仅登记字段和关联输出，未运行专项复查，前述历史测量数字保持原口径。

在装有项目 Playwright 和 Firefox 的环境中，从仓库根目录运行。可用 `--executable` 指定已有浏览器，使用 `--demos` 对照基线导出的同名目录。全库模式报告余量。各组专项遇到缺项均返回非零状态。第一组核对校验字段数量，第二至第八组核对每个入口的控件样本数量。

第 48 批后的新增控件尚未复测，上文保留当时的测量结果。当前各组按以下要求复查。

- 第二组的 `screenshot-beautify-lab` 共 6 个控件，包含预设名称文本框、原有的 3 条滑杆以及新增的 JPEG 质量和对比分界滑杆。
- 第六组继续核对 `field-lab` 的校验字段。`job-recovery-panel` 需保留 `#receipt-scope` 单选下拉框和 `#simulate-denied` 复选框，共 2 个控件。
- 第七组要求 `color-picker-pro` 保留 `#hue`、`#alpha` 两条滑杆，并检查 `#hex` 文本框的错误和成功反馈。第七组其他入口和第八组仍只接受滑杆。

```bash
python3 scripts/audit-demo-fields.py --json /tmp/ui-vault-fields.json
python3 scripts/audit-demo-fields.py --first-group
python3 scripts/audit-demo-fields.py --second-group
python3 scripts/audit-demo-fields.py --third-group
python3 scripts/audit-demo-fields.py --fourth-group
python3 scripts/audit-demo-fields.py --fifth-group
python3 scripts/audit-demo-fields.py --sixth-group
python3 scripts/audit-demo-fields.py --seventh-group
python3 scripts/audit-demo-fields.py --eighth-group
node --test --import ./tests/helpers/jsx-register.mjs tests/{demo-fields,field-lab,modal-dialog-lab,virtual-scroll-lab,vocabulary-lab,otp-input,otp-input-lab,curated-selected-contrast}.test.mjs
node --test --import ./tests/helpers/jsx-register.mjs tests/{studio-project-workbench.behavior,rare-interactions,liquid-orb*,motion-button-states,button-family-completion}.test.mjs
node --test --import ./tests/helpers/jsx-register.mjs tests/{theme-studio-colors,pagination-lab,tweet-card-lab,typing-lab,practical-resources}.test.mjs
node --test --import ./tests/helpers/jsx-register.mjs tests/{coupon-promo,flight-checkin-lab,gantt-lab,rich-text-toolbar-lab,shimmer-button-lab,curated-button-states,motion-demo-shells}.test.mjs
node --test --import ./tests/helpers/jsx-register.mjs tests/{glass-materials,demo-parameters,component-families,layout-motion-assets,interaction-mechanisms,curated-demos}.test.mjs
```
