# 单文件 Demo 视觉精致度复核 · 第 72 批

基线 `c9db94fd`。**首组选定数字与英文排版。118 页候选中确认 68 页动态数字缺口，修复 25 页，剩余 43 页。** 英文紧字距未命中。另确认间距 4 页，其中 2 页与本组排版重合。按入口去重，本轮复核共 70 页有缺口，修后仍有 47 页至少一项待处理。

## 初筛范围

[视觉探针](../scripts/audit-demo-visual.py)沿用[无障碍审计](DEMO-ACCESSIBILITY-AUDIT.md)的单文件范围，覆盖 components 和 curated 共 364 页。Playwright Firefox 离线运行，阻断外网及 Service Worker，启用触控与减少动效。390、1280 × 850px 浅深环境共 1,456 页次。按家族和页面去重，家族之间可以重合。

| 家族 | 候选页数 | 初筛条件 |
| --- | ---: | --- |
| 阴影层次 | 0 | 无边界的浮层，或垂直偏移至少 4px、模糊小于偏移且不透明度至少 0.35 的硬阴影。 |
| 圆角一致性 | 0 | 同排同标签、等高相邻控件的统一圆角相差至少 4px，排除胶囊和连体边。 |
| 间距节奏 | 32 | 相邻独立控件间距大于 0 且小于 4px，或连续三个同类等高行的间距差至少 6px。 |
| 图标与文字对齐 | 0 | 控件直接子图标与单行文字横向并列，纵向中心差大于 2.5px 且小于两者最小高度。 |
| 分隔线重量 | 10 | 横向单边线占父宽超过 45%，可解底色上的对比至少 2.5，或线宽至少 2px 且对比至少 1.6。 |
| 卡片边界 | 15 | 未被初筛识别为选中的面板或卡片四边对比均至少 2.5，或四边宽度至少 2px 且对比均至少 1.6。 |
| 数字与英文排版 | 118 | 字体栈未标称等宽且数字读数未明确启用等宽数字特性，或连续至少五个英文字母的字距小于 −0.06em。 |
| 暗色模式质感 | 2 | 暗色下页面相对亮度低于 0.15，存在至少 12,000 平方像素、亮度高于 0.7 的浅色卡片。 |

## 复核判定

初筛看初始化后的几何与计算样式，不打开折叠浮层。八项为独立筛查，零命中只说明相应条件未筛出候选。下列数量限本次候选和已验证状态。

### 数字与英文排版

- `numeric-text` 113 页，`numeric-output` 12 页，交集 7 页。按页面核对命中节点、脚本中写入值的位置、字体和布局。优先判断必须随操作更新的金额、计时、计数、进度、参数和列读数。单次播报、日期说明、固定选项、装饰编号、已有等宽主值的重复说明不纳入。固定容器还要核对里面的数字及单位能否对齐。
- [换值专项](../scripts/verify-demo-numerals.py)记录每页一个代表性读数、操作控件和按键或点击。390 × 850px 浅色、减少动效下，68 页均用实际操作改变了数值。取真实节点的字号、字重、字距和数字特性，在独立测量节点里比较 0–9 各重复三次的宽度，除以 3 求单字宽极差。原字体和比例数字两种结果分开统计。
- 本机中文默认字体下，68 页同位数数字宽差均为 0。另用本机 Alegreya Sans Medium，仅在测量节点对 ASCII 数字使用该字体，复核支持 `tnum` 的比例数字环境。修前这 68 页单字宽差为 **2.083–5.917px**，均超过 0.1px。这里统计的是可复现的跨字体对齐缺口，不能解读为 68 页在默认字体下都发生了跳动。测试字体不进入 Demo、仓库或构建。
- 另外核对默认字体下**跨位数**变化对布局的影响。390px 时选座费 ¥60 → ¥120，“清空”按钮横移 10.03px。判定线 25% → 0%，滑杆增长 7.22px。轮播延迟 5 → 10 秒、侧栏偏移 24 → 120px，行内读数各增宽 7.22px。窄屏维修费用区间需要保留完整金额。仅加等宽数字不能解决这些问题。

**排除 50 页**，名单和上述 68 页互斥。导入映射的置信度样本只有 100% 和“手动”，固定数字列没有不同数值可比。时区页的主时钟已有等宽字形，命中的是日期。手工精选卡片的静态潮汐读数保留衬线字形。

- 固定选项、推进步长或序号（17 页）含 `ballpit-lab`、`card-swap-lab`、`click-spark-lab`、`clipboard-lab`、`count-up-lab`、`day-night-lab`、`flowing-menu-lab`、`memory-match-lab`、`meta-balls-lab`、`packet-journey-lab`、`press-charge-lab`、`progress-bar-lab`、`skeleton-load-lab`、`sliding-puzzle-lab`、`spreadsheet-formula-lab`、`spring-bounce-lab`、`sticky-scrollytelling-lab`。
- 时间描述、日期标签、固定示例与样本列（14 页）含 `animated-list-feed`、`border-beam-card`、`changelog-page`、`draggable-event-timeline`、`glare-hover`、`pull-to-refresh`、`theme-studio-page`、`zone-planner`、`desktop-shell-lab`、`email-thread-lab`、`import-mapping-lab`、`magic-bento-lab`、`pivot-table-lab`、`studio-project-workbench`。
- 操作反馈、设置摘要、正文和已有独立读数的说明（19 页）含 `advanced-setting-disclosure`、`animated-breadcrumb`、`animated-counter`、`avatar-group-motion`、`canvas-alignment-workbench`、`contextual-floating-toolbar`、`preview-rail`、`rating-stars-motion`、`swipe-deck`、`text-highlighter`、`collab-cursor-lab`、`count-badge-lab`、`fitness-live-lab`、`mention-completion-lab`、`music-practice-lab`、`photography-lab`、`stepper-lab`、`time-input-lab`、`tutoring-lab`。

### 其他家族

| 家族 | 真缺口 | 核对结果 |
| --- | ---: | --- |
| 间距节奏 | 4 | `counseling-lab` 的流派和价格、`legal-consult-lab` 的年限、`flip-grid-lab` 的分类、`podcast-queue-lab` 的倍速。320px 实测按钮高 44px，换行后的上沿与上一行下沿相接，横向只有约 3.1–3.4px 的文本空白。保留其余 28 页的分段控件、紧凑工具栏、分页、日历、琴键、平面图及连续棋盘。小数坐标舍入到 0 或 4px 的边缘命中不单独计入。 |
| 卡片边界 | 0 | 13 页是选中、推荐、正在阅读或当前项，包含 `aria-pressed` 及 `.on`、`.hot` 等状态。另两页为智能家居离线虚线与数独深色棋盘外框，保留原有层次。 |
| 分隔线重量 | 0 | 六页深色 1px 线复用原组件的 `--rule`，其余为校样、海报、流量图标题横线和树表表头。未发现多重叠线或分组层级冲突，单独达到采样对比值不计缺口。 |
| 暗色模式质感 | 0 | `editorial-composition-study` 为作品纸面。`typing-lab` 为 `aria-pressed` 反白选中卡，使用独立的选中文字色。 |
| 阴影、圆角、图文对齐 | 0 | 初筛未命中。 |

## 第一组 · 25 页

只在各自的 `index.html` 内调整原控件或读数。保留页面字体栈、配色、主题、字号、数据、切换与计算逻辑。金额和数量使用 `font-variant-numeric:tabular-nums`，有相邻控件或后缀时按局部量程留宽。单文件之间没有新增运行时依赖。

| 入口 | 处理与换值复测 |
| --- | --- |
| `circular-text`、`magnetic-view-switcher`、`scroll-velocity-marquee` | 转速、磁吸强度、基准速度和增益。转速及基准速度预留两位数和单位，拖动时相邻控件保持位置。 |
| `flight-seat-map` | 数量、座位标签和合计。以四个优选座的最高三位数费用留宽，先选一张标准座，再加一张。 |
| `activity-rings-lab`、`anchor-nav-lab`、`audio-waveform-lab` | 三环目标、差值、周统计与表格，导航判定线百分比和波形缩放倍数。实测目标上限、判定线归零、缩放至 12.0×。 |
| `carousel-lab`、`message-motion-lab`、`sticky-sidebar-lab` | 轮播张数、间隔和恢复延迟、消息时长、停靠偏移。保留秒和 px 后的说明位置。 |
| `appliance-repair-lab`、`car-maintenance-lab`、`housekeeping-lab`、`moving-service-lab` | 维修估价允许整段移至下一行。工时、单价、里程、面积、楼层、距离与账单金额按各页结构处理。实测保修切换、勾选项目、加项与距离变化。 |
| `counseling-lab`、`legal-consult-lab`、`eyewear-lab`、`pet-medical-lab` | 咨询费率和时长、镜框镜片、就诊费用与时段。切换时长、镜片或服务后检查总价。 |
| `florist-lab`、`translation-lab`、`wedding-planning-lab` | 贺卡与计费字数、包装、翻译费用、预算占比与订金。实测加急开关、交付速度与总预算。 |
| `pet-boarding-lab`、`prescription-refill-lab` | 房型、附加服务、住宿晚数、盒数、单价和结算表。加一晚、增加一盒后复测金额列。 |
| `renovation-lab`、`secondhand-inspection-lab` | 面积、分项报价与总价，验机标价、参考区间、扣分列及让步比例。实测面积上限与让步下限。 |

## 剩余排版 · 43 页

- 选区、筛选与计数（14 页）含 `data-table-sortable`、`editor-selection-motion`、`multi-select-tags`、`cascade-tree-lab`、`coding-lab`、`electric-border-lab`、`faceted-filter-lab`、`flow-graph-lab`、`permission-matrix-lab`、`pet-adoption-lab`、`pose-reference-lab`、`rental-viewing-lab`、`undo-history-lab`、`week-schedule-lab`。
- 参数、区间与运动读数（10 页）含 `arc-picker`、`linked-activity-timeline`、`tilt-card`、`wheel-picker`、`chart-brush-lab`、`gr8r-task-workbench`、`map-cluster-lab`、`marquee-lab`、`scroll-snap-lab`、`typewriter-lab`。
- 进度、计时和动态统计（11 页）含 `diff-viewer-lab`、`gomoku-lab`、`hex-minesweeper-lab`、`link-match-lab`、`merge-conflict-lab`、`minesweeper-lab`、`number-merge-lab`、`online-course-lab`、`rare-interactions`、`smart-home-lab`、`typing-lab`。
- 课包折算、剩余次数与服务时长（8 页）含 `calligraphy-lab`、`dance-course-lab`、`guitar-practice-lab`、`painting-lab`、`personal-training-lab`、`pet-grooming-lab`、`piano-practice-lab`、`yoga-course-lab`。

上述 43 页后续仍需逐页处理。间距的 4 页独立保留，咨询两页本批只修读数。初筛命中的固定按钮或说明文字无需为清零而统一加样式。

## 复测与复现

- 全库 Firefox 离线复扫 364 页、1,456 页次。排版原始候选 **118 → 106 页**，其中普通数字 105 页，原生 output 2 页，交集 1 页，紧字距英文 0 页。其余七项数量与初筛相同。本组仍被初筛标出的 13 页按节点复查如下。

- `anchor-nav-lab` 仍命中 `div.progressrow > #progress-sec`。
- `appliance-repair-lab` 仍命中 `div.row > #clockBtn`。
- `car-maintenance-lab` 仍命中 `div.row > #clock24`、`div.row > #clock6`。
- `counseling-lab` 仍命中 `#priceChips > button.chip`、`div.row > #clock24`、`div.row > #clock6`。
- `eyewear-lab` 仍命中 `#priceChips > button.chip`、`div.row > #clock6Btn`、`div.row > #clockDayBtn`。
- `florist-lab` 仍命中 `div.row > #clockBtn`。
- `housekeeping-lab` 仍命中 `div.row > #clock24`、`div.row > #clock6`。
- `legal-consult-lab` 仍命中 `div.row > #clock24`、`div.row > #clock6`。
- `moving-service-lab` 仍命中 `div.row > #clock24`、`div.row > #clock6`。
- `pet-boarding-lab` 仍命中 `div.row > #advance-clock`。
- `pet-medical-lab` 仍命中 `div.row > #clock6Btn`、`div.row > #clockDayBtn`。
- `renovation-lab` 仍命中 `div.row > #clockBtn`、`div.row > #clockDayBtn`。
- `translation-lab` 仍命中 `section.panel > #countHint`。

这些标签与本次复测的动态数值分别核对，保留原始探针和阈值。
- 390px 浅色下，修前与修后对同一组 68 页执行相同操作。默认字体下单字宽差超出 0.1px 的均为 0 页，比例数字样本由 68 页降到 **43 页**。余下 43 页与上文逐页名单一致。修复页不通过修改初筛正则或删去测量目标来消除命中。
- 本组 25 页在 320、390、768、1280 × 850px 浅深环境、触控及减少动效下共 **200 页次通过**。点击或按键前后均取读数，实际数字发生变化。两种字体测量均等宽，无整页横向溢出或所测金额断行。另对 7 页核对读数或相邻控件的横坐标和宽度，变化均未超过 0.1px。
- [选中态夹具](../tests/helpers/selected-fixtures.mjs)和[共享字段](../tests/helpers/field-fixtures.json)在原入口同步目标值、报价行、时段、数量、费用与说明。续方单价与小计跟随药品行，移除原有的后置补入路径。核对对象字面量、共享字段展开、`Object.fromEntries` 与 21 页分段追加，保留 208 个唯一夹具键、228 个唯一必测入口和原 609 条选择器。汽车保养、心理咨询、家政、寄养共增 6 条，合计 **615 条**，同入口内无重复。
- Node 专项 **505 项通过**，失败、跳过、取消均为 0。[选中态对比度](../tests/curated-selected-contrast.test.mjs)浅色测得 1,247 项，深色 1,242 项，低于 4.5∶1 均为 0。浅色 1 项、深色 6 项静态未解析，保留原插画和动态主题专项。两份 Python 脚本语法、新文件行尾与 `git diff --check` 通过。未跑完整 `check:fast`，未截图，未做视觉验收。

在装有 Playwright 的 Python 环境运行。令 `FF` 指向本机 Playwright Firefox，`DIGITS` 指向本机 Alegreya Sans Medium TTF。字体仅用于内存中的测量样本。省略 `--digit-font` 可检查默认字体，无法复现比例数字列。基线提取至仓库外，当前工作区保持不变。

```bash
TMP=$(mktemp -d)
git archive c9db94fd demos/components demos/curated | tar -x -C "$TMP"
python3 scripts/audit-demo-visual.py --executable "$FF" --demos "$TMP/demos" --json "$TMP/before.json"
python3 scripts/audit-demo-visual.py --executable "$FF" --json "$TMP/after.json"
python3 scripts/verify-demo-numerals.py --executable "$FF" --digit-font "$DIGITS" --review --demos "$TMP/demos" --json "$TMP/baseline.json"
python3 scripts/verify-demo-numerals.py --executable "$FF" --digit-font "$DIGITS" --review --json "$TMP/review.json"
python3 scripts/verify-demo-numerals.py --executable "$FF" --digit-font "$DIGITS" --json "$TMP/fixed.json"
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{curated-selected-contrast,curated-demos,curated-button-states,button-family-completion,demo-fields,demo-links,motion-button-states,motion-demo-shells,theme-studio-colors,endfield-nav-tab,studio-project-workbench.behavior,interaction-mechanisms,field-lab,layout-motion-assets,demo-parameters,component-families,demo-icons,catalog,showcase-guide,ai-context,magic-bento-lab}.test.mjs
git diff --check
```

## 初筛清单

### 间距节奏 · 32 页

- `animated-breadcrumb`、`animated-pagination`、`calendar-picker`、`contextual-floating-toolbar`、`dashboard-overview-page`、`date-range-picker`。
- `glass-panel`、`gradient-mesh-background`、`liquid-orb`、`shared-layout-background`、`theme-studio-page`、`counseling-lab`。
- `dance-course-lab`、`flip-grid-lab`、`go-game-lab`、`gomoku-lab`、`gooey-nav-lab`、`hex-minesweeper-lab`。
- `legal-consult-lab`、`link-match-lab`、`minesweeper-lab`、`nonogram-lab`、`nonogram-race-lab`、`pagination-lab`。
- `pet-boarding-lab`、`piano-practice-lab`、`podcast-queue-lab`、`renovation-lab`、`studio-project-workbench`、`sudoku-lab`。
- `sudoku-race-lab`、`xiangqi-lab`。

### 分隔线重量 · 10 页

- `animated-alert-banner`、`animated-color-selector`、`combobox-search`、`contrast-proof`、`editorial-composition-study`、`file-tree`。
- `flow-allocation`、`multi-select-tags`、`pricing-page-section`、`treegrid-lab`。

### 卡片边界 · 15 页

- `contextual-floating-toolbar`、`glass-panel`、`pricing-page-section`、`pricing-toggle`、`car-maintenance-lab`、`feed-lab`。
- `fitness-live-lab`、`masonry-lab`、`moving-service-lab`、`pet-boarding-lab`、`pinned-horizontal-scroll-lab`、`prescription-refill-lab`。
- `smart-home-lab`、`sudoku-lab`、`typing-lab`。

### 数字与英文排版 · 118 页

- `advanced-setting-disclosure`、`animated-breadcrumb`、`animated-counter`、`animated-list-feed`、`arc-picker`、`avatar-group-motion`。
- `border-beam-card`、`canvas-alignment-workbench`、`changelog-page`、`circular-text`、`contextual-floating-toolbar`、`data-table-sortable`。
- `draggable-event-timeline`、`editor-selection-motion`、`flight-seat-map`、`glare-hover`、`linked-activity-timeline`、`magnetic-view-switcher`。
- `multi-select-tags`、`preview-rail`、`pull-to-refresh`、`rating-stars-motion`、`scroll-velocity-marquee`、`swipe-deck`。
- `text-highlighter`、`theme-studio-page`、`tilt-card`、`wheel-picker`、`zone-planner`、`activity-rings-lab`。
- `anchor-nav-lab`、`appliance-repair-lab`、`audio-waveform-lab`、`ballpit-lab`、`calligraphy-lab`、`car-maintenance-lab`。
- `card-swap-lab`、`carousel-lab`、`cascade-tree-lab`、`chart-brush-lab`、`click-spark-lab`、`clipboard-lab`。
- `coding-lab`、`collab-cursor-lab`、`counseling-lab`、`count-badge-lab`、`count-up-lab`、`dance-course-lab`。
- `day-night-lab`、`desktop-shell-lab`、`diff-viewer-lab`、`electric-border-lab`、`email-thread-lab`、`eyewear-lab`。
- `faceted-filter-lab`、`fitness-live-lab`、`florist-lab`、`flow-graph-lab`、`flowing-menu-lab`、`gomoku-lab`。
- `gr8r-task-workbench`、`guitar-practice-lab`、`hex-minesweeper-lab`、`housekeeping-lab`、`import-mapping-lab`、`legal-consult-lab`。
- `link-match-lab`、`magic-bento-lab`、`map-cluster-lab`、`marquee-lab`、`memory-match-lab`、`mention-completion-lab`。
- `merge-conflict-lab`、`message-motion-lab`、`meta-balls-lab`、`minesweeper-lab`、`moving-service-lab`、`music-practice-lab`。
- `number-merge-lab`、`online-course-lab`、`packet-journey-lab`、`painting-lab`、`permission-matrix-lab`、`personal-training-lab`。
- `pet-adoption-lab`、`pet-boarding-lab`、`pet-grooming-lab`、`pet-medical-lab`、`photography-lab`、`piano-practice-lab`。
- `pivot-table-lab`、`pose-reference-lab`、`prescription-refill-lab`、`press-charge-lab`、`progress-bar-lab`、`rare-interactions`。
- `renovation-lab`、`rental-viewing-lab`、`scroll-snap-lab`、`secondhand-inspection-lab`、`skeleton-load-lab`、`sliding-puzzle-lab`。
- `smart-home-lab`、`spreadsheet-formula-lab`、`spring-bounce-lab`、`stepper-lab`、`sticky-scrollytelling-lab`、`sticky-sidebar-lab`。
- `studio-project-workbench`、`time-input-lab`、`translation-lab`、`tutoring-lab`、`typewriter-lab`、`typing-lab`。
- `undo-history-lab`、`wedding-planning-lab`、`week-schedule-lab`、`yoga-course-lab`。

### 暗色模式质感 · 2 页

- `editorial-composition-study`、`typing-lab`。
