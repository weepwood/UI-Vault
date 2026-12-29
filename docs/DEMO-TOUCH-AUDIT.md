# 非按钮触控目标审计 · 第 57–64 批（已完成）

第 65 批的动效、标题、标签、滚动键盘与选中信号逐页结论见[后续无障碍复核](DEMO-ACCESSIBILITY-AUDIT.md)。下表保留第 64 批原始候选基线。

基线 `8e6fb139`。沿用[链接与导航审计](DEMO-LINKS-AUDIT.md)的单文件范围，扫描 `demos/components/*/index.html` 和 `demos/curated/*/index.html`。排除跳转入口及依赖外部脚本或样式表的页面，共 364 个入口（116 个组件、248 个精选实验）。

**非按钮触控目标家族已完成。** 八组共修复 239 个不同入口。第 64 批消除最后 29 个入口的缺口，复扫 364 个入口，含目标的 296 个入口中剩余 **0 个**。完成范围限于下述初始化后可测的触控目标。

## 七类候选

[扫描脚本](../scripts/audit-demo-accessibility.py)在 Playwright Firefox 执行各页本地脚本，阻断外部请求，开启触控模拟和减少动效。在 390 × 850、1280 × 850 CSS px 下各测浅、深两种系统主题，手动主题沿用链接审计的切换方式。按页面初始化后已渲染的 DOM 统计，包含首屏以下可滚动到的内容。隐藏面板、未触发的业务流程和移出 DOM 的虚拟行不推定通过。

同一入口在任一组合下有一项命中即计一次，家族之间可重叠。下表是候选筛查结果，需结合具体控件判断实际影响。

| 候选 | 含目标入口 | 修复前缺口 | 第 57 批消除 | 第 58 批消除 | 第 59 批消除 | 第 60 批消除 | 第 61 批消除 | 第 62 批消除 | 第 63 批消除 | 第 64 批消除 | 剩余 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 图片、媒体缺替代信息或尺寸占位 | 21 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 标题层级跳跃 | 362 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 |
| 非按钮触控目标小于 44 × 44px | 296 | 239 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 29 | **0** |
| 动画缺减少动效处理线索 | 198 | 32 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 32 |
| 滚动容器缺显式键盘入口 | 52 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| 表单控件缺标签关联或可访问名称 | 224 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |
| 选中状态可能仅靠颜色表达 | 220 | 74 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 74 |

### 筛查边界

- **图片与媒体**取 `img`、音视频、画布、带图像角色的 SVG 和 SVG `image`，排除标记为装饰或隐藏的内容。检查替代文本、可访问名称、标题或后备文字。图片允许显式空 `alt`，不判断描述质量。尺寸检查采用宽高属性、行内宽高、纵横比或 SVG 视框，音频与自带绘图尺寸的画布不要求额外占位。不含 CSS 背景图。
- **标题**取文档顺序的可见原生标题和标题角色，后一个级别比前一个增加两级及以上才算跳跃。首个标题的级别、同级重复和向上返回不计。
- **减少动效**筛查样式中的关键帧和脚本中的 `requestAnimationFrame`、`.animate()`。记录相关代码缺少 `prefers-reduced-motion` 线索，或减少动效环境下仍检测到运行时间超过 100ms 的动画。32 个候选均来自脚本线索缺失。调度布局也可能使用动画帧，检测到媒体查询也无法证明所有分支已降级。
- **滚动容器**取可见且设置 `overflow: auto/scroll` 的内容区，任一轴溢出超过 1px 且自身和子项都没有可用 Tab 入口时计入。排除原生输入控件内部滚动。命中 `command-palette`，需复核组合控件的方向键处理及浏览器原生滚动行为。
- **表单**取可见的非按钮型 `input`、`select`、`textarea`，核对包裹或通过 `for` 关联的标签、非空 `aria-label` 和能解析到文字的 `aria-labelledby`。占位符不算标签。命中 `hover-preview-list-lab`、`liquid-orb`、`pinned-horizontal-scroll-lab`。
- **颜色之外的信号**只对现有有效的 `aria-checked`、`aria-selected`、`aria-pressed`、`aria-current` 临时切到 false，再恢复。比较目标、直接子元素及其前后伪元素的计算样式。前景、底色、边框色或 SVG 颜色有变化，但字重、文字装饰、轮廓、形状、位移、可见性等未测得差异时列为候选。原生输入的勾选外观、脚本替换字形、祖先联动和独立指示层需要人工复核。

## 选定家族与测量方式

非按钮触控目标缺口最多。基线有 205 个入口的缺口仅来自页脚链接，适合先局部扩大命中区。44px 是本项目的触控尺寸目标。行内来源文字也纳入检查，统计结果不直接等同于无障碍规范违规数。

- 取链接、`summary`、非按钮表单控件、可编辑区、明确的链接、开关、单选、复选、标签页、选项、树节点、滑杆、菜单项、数字输入等角色，以及带行内点击处理的节点和有 `tabindex` 的列表项、动作或棋谱节点。排除原生按钮、按钮角色及其内部节点、按钮型输入、禁用或 inert 项、隐藏目标和原生选择器内部选项。
- 使用 CSS 像素读取 `getClientRects()`，对控件和可接收指针的关联标签，取短边最长的一块矩形。任一边小于 44px 即命中。换行链接逐片取矩形，不用包含片段间空白的总包围盒。没有可测区域的节点不计数。
- 各组另在 320、390、768、1280px 宽、850px 高的浅深环境下逐页检查。逐项核对本组目标数量，要求每个目标只占一个连续矩形、宽高均至少 44px、横向不超出视口、文字未被水平裁切。时间轴标尺沿用内部横滚，检查滚动容器边界并将标尺中心滚入视口。滚动后，在中心及横纵各偏移 20px 的九个位置调用 `elementFromPoint`，全部命中该目标或其子元素。页面中其余命中的非按钮目标有尺寸缺口也会报错。

| 维度 | 修复前入口 | 第一组消除 | 第二组消除 | 第三组消除 | 第四组消除 | 第五组消除 | 第六组消除 | 第七组消除 | 第八组消除 | 剩余入口 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 高度不足 | 238 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 28 | **0** |
| 宽度不足 | 21 | 4 | 1 | 0 | 0 | 2 | 3 | 1 | 10 | **0** |
| 至少一个维度不足 | 239 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 29 | **0** |

## 第一组（第 57 批，已完成）

按精选目录名称排序，取仅页脚来源链接存在触控尺寸缺口的前 30 个入口，共 38 个链接。每个文件均为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `accordion-lab`、`alert-dialog-lab`、`animated-beam-lab`、`appliance-repair-lab`、`audio-waveform-lab`、`avatar-group-lab`、`ballpit-lab`、`breakout-lab` |
| 1 | `car-maintenance-lab`、`card-swap-lab`、`carousel-lab`、`character-mix-lab`、`chess-lab`、`circular-text-lab`、`click-spark-lab`、`coding-lab` |
| 1 | `collab-cursor-lab`、`combobox-lab`、`confetti-lab`、`connect-four-lab`、`counseling-lab`、`curved-loop-lab`、`dance-course-lab` |
| 2 | `anchor-nav-lab`、`angle-slider-lab`、`calligraphy-lab`、`clipboard-lab`、`color-picker-lab`、`count-up-lab` |
| 3 | `count-badge-lab` |

只改各页已有的 `footer a` 或 `.footer a` 规则。用行内弹性布局使长链接可在自身区域内换行，短链接有独立的最小宽高。保留每页的文字颜色、下划线、焦点环、地址、授权说明和脚本。树行、组合控件、拖动手柄、正文内的其他操作等留待后续按实际交互处理。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步家电维修阶段的序号、标题和说明，书法点评、车辆保养、判题、咨询、舞蹈课的当前步骤及组合框的选中项。[选中态专项](../tests/curated-selected-contrast.test.mjs)要求实际命中阶段文字，[链接专项](../tests/demo-links.test.mjs)覆盖来源语义、尺寸声明和原有交互样式。

## 第二组（第 58 批，已完成）

从 `7fd97c0d` 复扫得到的 209 个入口中，按精选目录名排序，继续取仅页脚链接有尺寸缺口的 30 个入口，共 33 个链接。文件路径仍为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `day-night-lab`、`decay-card-lab`、`diff-viewer-lab`、`dock-magnify-lab`、`electric-border-lab`、`equal-height-lab`、`evervault-card-lab` |
| 1 | `eyewear-lab`、`falling-blocks-lab`、`feed-lab`、`fitness-live-lab`、`flickering-grid-lab`、`flight-checkin-lab`、`floating-panel-lab` |
| 1 | `florist-lab`、`flow-graph-lab`、`flowing-menu-lab`、`fuzzy-text-lab`、`gantt-lab`、`glitch-text-lab`、`go-game-lab` |
| 1 | `gomoku-lab`、`gooey-nav-lab`、`guitar-practice-lab`、`hex-minesweeper-lab`、`housekeeping-lab`、`hover-preview-list-lab` |
| 2 | `date-input-lab`、`faceted-filter-lab`、`hover-card-lab` |

沿用首组的局部页脚规则。30 页原本均有高度缺口，其中 `hover-card-lab` 还有宽度缺口。长来源名可在链接内部折行，正文链接、各页主题、布局断点和脚本保持原样。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐当前日期、增删行及词级高亮、配镜和花店订单、跟练动作、流程图节点、围棋棋谱、吉他陪练阶段和预览列表文字。[选中态专项](../tests/curated-selected-contrast.test.mjs)合并同一页的断言，`gooey-nav-lab` 同时检查当前导航项和分段按钮。

## 第三组（第 59 批，已完成）

从 `0812e128` 复扫得到的 179 个入口中，按精选目录名排序，继续取仅页脚链接有尺寸缺口的 30 个入口，共 35 个链接。文件路径为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `hyperspeed-lab`、`icon-cloud-lab`、`image-crop-lab`、`image-trail-lab`、`import-mapping-lab`、`infinite-menu-lab`、`interactive-grid-lab` |
| 1 | `isometric-icon-lab`、`lamp-glow-lab`、`lanyard-lab`、`legal-consult-lab`、`lens-lab`、`link-match-lab`、`logo-loop-lab` |
| 1 | `logo-wall-lab`、`magic-bento-lab`、`magnet-button-lab`、`magnet-lines-lab`、`map-cluster-lab`、`memory-match-lab`、`mental-math-lab` |
| 1 | `mention-completion-lab`、`meta-balls-lab`、`meter-lab`、`minesweeper-lab` |
| 2 | `magnetic-hover-lab`、`marquee-lab`、`masonry-lab`、`menu-button-lab`、`merge-conflict-lab` |

本组 30 页均有高度缺口，宽度缺口为 0。只扩展各页原有的 `footer a` 或 `.footer a` 规则，短链接保留独立的 44 × 44px 最小区域，长链接在自身区域内换行。各页主题、布局断点、正文控件、来源和脚本不变。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步裁剪比例、连连看图案与网格状态、扫雷的八种提示数字，以及合并冲突标题和提示。[选中态专项](../tests/curated-selected-contrast.test.mjs)在原有条目内补测门店选项、律师价格、扫雷数字和已解决、未解决两种徽章。连连看使用实际图形符号和可访问名称，符号不计入文字配色。

## 第四组（第 60 批，已完成）

从 `75727c4f` 复扫得到的 149 个入口中，按精选目录名排序，继续取仅页脚链接有尺寸缺口的 30 个入口，共 36 个链接。文件路径为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `moving-service-lab`、`multi-cursor-lab`、`music-practice-lab`、`neon-gradient-card-lab`、`nonogram-lab`、`nonogram-race-lab` |
| 1 | `number-input-lab`、`number-merge-lab`、`one-stroke-lab`、`online-course-lab`、`online-meeting-lab`、`order-timeline-lab` |
| 1 | `otp-input-lab`、`packet-journey-lab`、`paddle-ball-lab`、`painting-lab`、`palette-context-lab`、`permission-matrix-lab` |
| 1 | `personal-training-lab`、`pet-adoption-lab`、`pet-boarding-lab`、`pet-grooming-lab`、`pet-medical-lab`、`photography-lab`、`piano-practice-lab` |
| 2 | `notification-center-lab`、`parallax-lab`、`particle-burst-lab`、`password-input-lab` |
| 3 | `month-calendar-lab` |

本组链接原高度为 18–20px，宽度均已达标。只调整各页原有的 `footer a` 基础规则，设置 44 × 44px 最小区域和 100% 最大宽度。长文本在链接内部换行，保留各页主题、焦点环、布局断点、来源和脚本。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐月历日期与日程、编辑器当前行、通知类型、预约时段、练习进度和摄影选片文字。[选中态专项](../tests/curated-selected-contrast.test.mjs)分别检查四类日程、两种车型提示、三种寄养疫苗状态和私教的已约、候补时段。同页的断言合并在原条目中。

## 第五组（第 61 批，已完成）

从 `2d03d9c1` 复扫得到的 119 个入口中，按精选目录名排序，继续取仅页脚链接有尺寸缺口的 30 个入口，共 37 个链接。文件路径为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `pinned-horizontal-scroll-lab`、`pivot-table-lab`、`pixel-trail-lab`、`podcast-queue-lab`、`popover-lab`、`pose-reference-lab`、`prescription-refill-lab` |
| 1 | `price-range-lab`、`prize-wheel-lab`、`rainbow-button-lab`、`renovation-lab`、`rental-viewing-lab`、`retro-grid-lab`、`rhythm-tap-lab` |
| 1 | `ribbons-lab`、`scramble-text-lab`、`screenshot-beautify-lab`、`scroll-reveal-lab`、`scroll-snap-lab`、`scroll-velocity-lab`、`search-suggest-lab` |
| 1 | `seat-map-lab`、`secondhand-inspection-lab` |
| 2 | `presence-lab`、`press-charge-lab`、`progress-bar-lab`、`radio-group-lab`、`ripple-lab`、`scroll-area-lab`、`segmented-control-lab` |

30 页均有高度缺口，其中 `progress-bar-lab` 和 `scroll-area-lab` 还存在宽度缺口。仅扩展现有的 `footer a`、`.footer a` 或 `.foot a` 规则。链接的最小宽高为 44px，长文字可在链接内部换行。保留各页主题、断点、正文控件、来源及脚本。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步当前展品、播客下载状态、续方有效期和金额、装修平面图、看房预约、搜索高亮和座位状态。[选中态专项](../tests/curated-selected-contrast.test.mjs)在原有条目中补测播客四组徽章配色、三种续方状态、标题与说明的高亮、三类座区和锁座文字。滚动区的边缘提示与原有按钮断言合并，保留先前分组的覆盖。

## 第六组（第 62 批，已完成）

从 `ae26daf8` 复扫得到的 89 个入口中，按精选目录名排序，继续取仅页脚链接有尺寸缺口的 30 个入口，共 37 个链接。文件路径为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `select-lab`、`sliding-puzzle-lab`、`smart-home-lab`、`snake-lab`、`sokoban-lab`、`sparkles-lab`、`splash-cursor-lab` |
| 1 | `split-pane-lab`、`split-text-lab`、`spreadsheet-formula-lab`、`spring-bounce-lab`、`star-border-lab`、`stepper-lab` |
| 1 | `sticky-card-stack-lab`、`sticky-footer-lab`、`sticky-sidebar-lab`、`sudoku-lab`、`sudoku-race-lab`、`switch-group-lab` |
| 1 | `tabs-lab`、`telehealth-lab`、`text-pressure-lab`、`threads-lab` |
| 2 | `shimmer-button-lab`、`signature-pad-lab`、`skeleton-load-lab`、`spotlight-lab`、`tag-input-lab`、`tilt-lab`、`time-input-lab` |

本组链接原高度为 18–20px，其中 `spreadsheet-formula-lab`、`tag-input-lab` 和 `time-input-lab` 还有宽度缺口。仅扩展原有的 `footer a` 或 `.footer a` 规则，设置 44 × 44px 最小区域，长链接在自身区域内换行。保留各页主题、布局断点、正文控件、来源和脚本。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐下拉选项、智能家居场景、公式单元格、竞速数独、开关、标签页和问诊医生的文字结构。[选中态专项](../tests/curated-selected-contrast.test.mjs)检查普通与高亮选项、五组单元格配色、三类竞速数独数字，以及开启、停用和待生效的开关文字。标签页的模式按钮和当前标签合并在同一条目中。

## 第七组（第 63 批，已完成）

从 `7554be4d` 复扫得到的 59 个入口中，先处理仅页脚有缺口的 25 个入口，再纳入 5 个同时有其他来源链接缺口的精选页，共 30 个入口、60 个页脚链接和 6 个额外来源链接。`glass-panel` 和 `mega-footer-section` 位于 `demos/components/`，其余 28 个入口位于 `demos/curated/`。

| 每页页脚链接数 | 入口 |
| ---: | --- |
| 1 | `sticky-scrollytelling-lab`、`timer-lab`、`toast-lab`、`tooltip-lab`、`tracing-beam-lab`、`translation-lab`、`true-focus-lab` |
| 1 | `tutoring-lab`、`tweet-card-lab`、`two-way-stroke-lab`、`typing-lab`、`undo-history-lab`、`video-dialog-lab`、`vocabulary-lab` |
| 1 | `vortex-lab`、`wedding-planning-lab`、`whack-mole-lab`、`whiteboard-freehand-lab`、`wobble-card-lab`、`word-reveal-lab`、`word-rotate-lab` |
| 1 | `yoga-course-lab` |
| 2 | `chart-brush-lab`、`flip-grid-lab`、`inertia-throw-lab`、`spring-cursor-lab`、`typewriter-lab`、`week-schedule-lab` |
| 8 | `glass-panel` |
| 18 | `mega-footer-section` |

`chart-brush-lab`、`flip-grid-lab`、`inertia-throw-lab` 和 `sticky-scrollytelling-lab` 各有 1 个顶部来源链接，`spring-cursor-lab` 还在演示区底部提供来源链接，共 2 个。第七组对这 6 个链接另核数量，沿用页脚的连续矩形、尺寸、裁切和九点命中检查。

30 页原有链接高度为 17–34px，只有 `mega-footer-section` 还有宽度缺口。文字链接最小宽高 44px，长文字可在链接内换行。该组件的 3 个社交链接在 44px 方框下四角未命中，改用 48px 方框，保留原有 9px 圆角和 17px 图标。各页主题、布局断点、文字、地址和脚本保持不变。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐翻译加急选项、家教试听、瑜伽体式、打字筛选和词汇主题等动态文字。[选中态专项](../tests/curated-selected-contrast.test.mjs)同步检查课程选项、时段与任务、四类暂停提示、历史节点和当前练习文字。同一入口的断言合并保留。

## 第八组（第 64 批，已完成）

从 `6f6f3aed` 复扫得到最后 29 个入口。8 个组件在 `demos/components/`，21 个精选实验在 `demos/curated/`。其中 19 个仅高度不足，1 个仅宽度不足，9 个两边均不足。下表每个入口只列一次。

| 范围 | 页脚链接数（合计） | 其他目标 | 入口 |
| --- | ---: | --- | --- |
| 组件 | 0 | 面包屑、导航、版本列表 | `animated-breadcrumb`、`animated-hero-section`、`changelog-page`、`dashboard-overview-page`、`pricing-page-section` |
| 组件 | 0 | 2 个滑块、9 个滚轮选项 | `elastic-range-slider`、`range-slider-wave`、`wheel-picker` |
| 精选 | 3 | 3 个折叠标题 | `activity-rings-lab`、`frozen-panes-lab`、`treegrid-lab` |
| 精选 | 8 | 4 个折叠标题，上传、行内编辑另有 2 个顶部来源链接 | `drop-upload-lab`、`inline-edit-lab`、`kanban-drag-lab`、`multi-step-form-lab` |
| 精选 | 5 | 2 个面包屑、4 个正文预览链接、1 个导航链接、8 个示例来源链接 | `breadcrumb-lab`、`link-preview-lab`、`navigation-menu-lab`、`rare-interactions` |
| 精选 | 4 | 10 个树节点、15 个复选行、13 个可用选项、1 个初始棋谱节点 | `cascade-tree-lab`、`checkbox-group-lab`、`listbox-lab`、`xiangqi-lab` |
| 精选 | 2 | 8 个商品、8 个优惠、7 个邮件线程的复选框标签 | `coupon-promo-lab`、`email-thread-lab` |
| 精选 | 1 | 10 个独立半星选项 | `rating-lab` |
| 精选 | 2 | 1 个对比分割柄、3 个滑块、1 个折叠标题、1 条可横滚的时间轴标尺 | `compare-slider-lab`、`slider-lab`、`video-timeline-lab` |

- 20 页共 25 个页脚链接。来源和正文链接在自己的区域内换行。导航保留各页原有的折叠、当前项和焦点样式，票务链接用 48px 保留圆角处的命中。
- 原生折叠标题保留展开标记。商品、优惠和邮件沿用关联标签扩大命中区域，复选框图形大小不变。
- 滚轮的选中带、滚动步长与选项对齐。列表框保留 7 行可见内容，行高 44px、内容区 308px，键盘定位与可见范围按相同行高计算。
- 评分仍按半星选择，左右各 44px，窄屏按整颗星换行。星形文字不接收指针事件，避免换行后覆盖上一排选项。只读评分沿用原尺寸。
- 圆形滑块用伪元素保留 27px 或 22px 的外观，触控区为 44px。对比页的 3px 分割线与握柄分开定位，滑到两端时握柄仍完整可用。时间轴保留原有秒数与横滚坐标。
- [选中态夹具](../tests/helpers/selected-fixtures.mjs)同步活动日期与趋势、优惠券状态、滑杆和四类时间轴片段。[选中态专项](../tests/curated-selected-contrast.test.mjs)增加门槛、叠加规则、金额、时间轴标题和导航文字的配色要求。合并后夹具 208 个唯一键，选中态要求展开为 226 个唯一入口、592 条选择器，原有 569 条全部保留。[触控专项](../tests/demo-links.test.mjs)覆盖本组并核对八组入口并集。

## 复查

使用项目已有的 Playwright Python 环境，可通过 `--executable` 指定本地 Firefox。全库模式输出分布和供比对的 JSON，分组命令分别检查各组尺寸、命中和数量，失败返回非零。复测基线可用 `--demos` 指向导出的 `8e6fb139`、`7fd97c0d`、`0812e128`、`75727c4f`、`2d03d9c1`、`ae26daf8`、`7554be4d` 或 `6f6f3aed` 的 `demos` 目录。

```bash
python3 scripts/audit-demo-accessibility.py --json /tmp/ui-vault-touch.json
python3 scripts/audit-demo-accessibility.py --first-group
python3 scripts/audit-demo-accessibility.py --second-group
python3 scripts/audit-demo-accessibility.py --third-group
python3 scripts/audit-demo-accessibility.py --fourth-group
python3 scripts/audit-demo-accessibility.py --fifth-group
python3 scripts/audit-demo-accessibility.py --sixth-group
python3 scripts/audit-demo-accessibility.py --seventh-group
python3 scripts/audit-demo-accessibility.py --eighth-group
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{demo-links,demo-fields,curated-selected-contrast,curated-demos,curated-button-states,button-family-completion,motion-button-states,motion-demo-shells,component-families,field-lab,magic-bento-lab,interaction-mechanisms,endfield-nav-tab,theme-studio-colors,coupon-promo,rare-interactions}.test.mjs
git diff --check
```

Firefox 在第 64 批修复前后分别复扫 364 个入口。390px 与 1280px 浅深四种组合下，触控目标的类型、标识和数量不变，其余六类候选的缺口名单不变。触控缺口从 29 个入口（组件 8 个、精选 21 个）降至 **0 个**，宽度缺口 10 → 0，高度缺口 28 → 0。第 63 批已清零的仅页脚缺口仍为 0。

第八组在 320、390、768、1280px 下，每种主题分别检查 153、154、158、162 个修复目标。差异来自动态面包屑（1、2、6、6 个链接）和定价页导航（仅 1280px 展示 4 个链接）。浅深合计 1,254 次目标检查、11,286 个采样点，全部命中，最小宽高均为 44px。本组另对初始化后所有可测非按钮目标检查尺寸，共 1,564 次，缺口为 0。

前七组链接的尺寸和九点命中检查均已通过。第 58 批复测第一组 38 个链接共 304 次，最小宽度约 62.03px，第二组 33 个链接共 264 次，最小宽度 52.75px。第 59 批测量第三组 35 个链接共 280 次，最小宽度约 50.30px。第 60 批测量第四组 36 个链接共 288 次，最小宽度约 60.20px。第 61 批测量第五组 37 个链接共 296 次，最小宽度约 62.03px。第 62 批测量第六组 37 个链接共 296 次，最小宽度 44px。第 63 批测量第七组 66 个链接共 528 次，最小宽度 44px。七组最小高度均为 44px。

第 60、62 批另在 320px 浅深主题下补测，分别覆盖 72、74 个链接样本。距链接上边缘 3px 处模拟触屏点击，全部命中对应链接，测试拦截跳转。将链接文字临时替换为 145 个连续英文字母，均可在链接内部换行，未裁切或扩大页面宽度。

第 64 批复测前七组共 210 个入口、282 个链接，四档宽度的浅深主题共 2,256 次检查全部通过。另在 320px 浅色和 1280px 深色下实测半星点按、复选标签切换、折叠标题开合、滚轮对齐、列表首尾定位、滑杆拖动与键盘端点、对比分割柄两端命中和横滚后的标尺定位。

16 个相关测试文件共 452 项通过，无失败、跳过或取消。选中态文字浅色测得 1208 项、深色 1203 项，低于 4.5∶1 的均为 0。插画标签与动态主题仍有浅色 1 项、深色 6 项无法静态取色，各自专项均通过。`git diff --check` 通过。未运行完整 `check:fast`，未截图，未做视觉验收。
