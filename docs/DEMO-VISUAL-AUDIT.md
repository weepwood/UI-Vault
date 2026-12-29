# 单文件 Demo 视觉精致度复核 · 第 74 批（已完成）

本批基线 `56f9c287`。**修复最后 17 页，数字与英文排版 13 页、间距节奏 4 页。八个视觉家族复核后均无待修项，去重剩余 0 页。** 结论限于本轮审计范围和已验证状态，保留原始候选及排除依据。

| 家族 | 最初确认缺口 | 第 74 批修复 | 剩余 |
| --- | ---: | ---: | ---: |
| 数字与英文排版 | 68 | 13 | 0 |
| 间距节奏 | 4 | 4 | 0 |
| 阴影层次、圆角一致性、图标与文字对齐、分隔线重量、卡片边界、暗色模式质感 | 各 0 | 各 0 | 各 0 |

| 复核阶段 | 本批修复排版 | 剩余排版 | 剩余间距 | 仍有缺口的入口（去重） |
| --- | ---: | ---: | ---: | ---: |
| 初筛后人工确认（`c9db94fd`） | — | 68 | 4 | 70 |
| 第 72 批第一组 | 25 | 43 | 4 | 47 |
| 第 73 批第二组 | 30 | 13 | 4 | 17 |
| 第 74 批收尾 | 13 | 0 | 0 | 0 |

118 页排版候选中确认 68 页，三批累计修复 68 页。间距 4 页中，`counseling-lab`、`legal-consult-lab` 的读数已在第一组修复，本批补齐间距。合计修复 72 个页面问题，按入口去重共 70 页。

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

## 第二组 · 30 页

本批覆盖选区、筛选与计数 14 页，参数、区间与运动读数 10 页，进度与动态统计 6 页。仅改各入口内的 CSS，在读数及相关数值列启用 `font-variant-numeric:tabular-nums`。跨位数会挤动控件时，按本页量程和单位留宽。保留各自的字体、字号、主题色、断点和脚本。

| 入口 | 处理与换值复测 |
| --- | --- |
| `data-table-sortable`、`editor-selection-motion`、`multi-select-tags` | 筛到空表、清空画布选区、移除标签。表格总数、库存、页码和选中行详情使用等宽数字，库存按三位数留宽。 |
| `cascade-tree-lab`、`faceted-filter-lab`、`permission-matrix-lab` | 全选 17 个叶子、按类别筛选、切换编辑者整列授权。树汇总和筛选结果保留两位数字空间，授权分组、变更与延迟读数沿用原有层级。 |
| `coding-lab`、`electric-border-lab`、`flow-graph-lab` | 编辑代码、点击计数、增加节点。覆盖行数与字符数、通过率、打卡和进度、按钮点击次数、节点与连线、历史计数及吸附半径。 |
| `pet-adoption-lab`、`rental-viewing-lab`、`pose-reference-lab` | 切换物种、区域和姿势类别。目录从 12 项筛到个位数，前两页按各自的结果文案留宽，另覆盖收藏、费用、时段和会话序号。 |
| `undo-history-lab`、`week-schedule-lab` | 新增图形和切换周末显示。合并窗口与历史上限按毫秒和节点数量留宽，日程覆盖可见数、隐藏数、冲突数、时长及小时高度。 |
| `arc-picker`、`tilt-card`、`wheel-picker` | 方向键改变风级、倾角和提醒分钟数。保留风速区间的小数、正负角度和滚轮的选中字重。 |
| `linked-activity-timeline`、`chart-brush-lab` | 选最后 7 天、调整区间终点。补齐累计和峰值附注、峰值时刻及图内选区时间。 |
| `gr8r-task-workbench`、`map-cluster-lab` | 圆角调至 2px、地图放大一级。半径分别按两位、三位和 px 留宽，任务数、聚类数、缩放倍数、评分及门店时间使用原主题字形。 |
| `marquee-lab`、`scroll-snap-lab`、`typewriter-lab` | 调到最高速、前进一页、切换下一句。仅补舞台位移、速度、距离、句序、字数和耗时读数，保留原运动逻辑。 |
| `diff-viewer-lab`、`merge-conflict-lab` | 定位下一处变更、接受一侧冲突。变更摘要与当前序号共用稳定宽度，行号、增删数、已解决与剩余数量对齐。 |
| `online-course-lab`、`rare-interactions` | 标记课程完成、勾选任务。总进度按 100% 留宽，章节计数、课时、任务完成数、未读数与计数差值沿用原字号。 |
| `smart-home-lab`、`typing-lab` | 调高电价、实际击键。补齐电费、设备状态、传感器与触发时刻，以及练习字数、进度、击键、速度和打卡统计。 |

## 第三组 · 17 页（已完成）

### 数字与英文排版 · 13 页

各页只给读数及关联数值列启用 `font-variant-numeric:tabular-nums`，保留原字体、字号、配色、主题及计算逻辑。

- 棋盘与游戏的进度、计时和动态统计（5 页）含 `gomoku-lab`、`hex-minesweeper-lab`、`link-match-lab`、`minesweeper-lab`、`number-merge-lab`。
- 课包折算、剩余次数与服务时长（8 页）含 `calligraphy-lab`、`dance-course-lab`、`guitar-practice-lab`、`painting-lab`、`personal-training-lab`、`pet-grooming-lab`、`piano-practice-lab`、`yoga-course-lab`。

五子棋覆盖手数、棋子序号与棋谱。两种扫雷覆盖安全格进度，连连看和数字合并覆盖计时与统计。六个课包页的折合单价和宠物洗护时长位于合计行首列，末列金额保持整段，时钟、时段和附加费同步处理。私教页覆盖课包余量、排班和预约读数。

### 间距节奏 · 4 页

| 入口 | 按钮组与间距 |
| --- | --- |
| `counseling-lab` | 咨询流派和价格上限沿用筛选区的 8px 间距。 |
| `legal-consult-lab` | 执业年限下限沿用筛选区的 8px 间距。 |
| `flip-grid-lab` | 分类按钮按工具栏的 8px 间距换行。 |
| `podcast-queue-lab` | 倍速按钮沿用播放控制区的 9px 间距。用带名称的按钮组关联原倍速文字，修正原标签指向不存在的控件的问题。 |

五组按钮均使用可换行的弹性布局，保留选中态、按钮大小和操作逻辑。

## 复测与复现

### 第 72 批第一组记录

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

这些标签与第一组复测的动态数值分别核对，保留原始探针和阈值。

- 390px 浅色下，修前与修后对同一组 68 页执行相同操作。默认字体下单字宽差超出 0.1px 的均为 0 页，比例数字样本由 68 页降到 **43 页**。这 43 页即第二组 30 页与第三组排版 13 页。修复页不通过修改初筛正则或删去测量目标来消除命中。
- 本组 25 页在 320、390、768、1280 × 850px 浅深环境、触控及减少动效下共 **200 页次通过**。点击或按键前后均取读数，实际数字发生变化。两种字体测量均等宽，无整页横向溢出或所测金额断行。另对 7 页核对读数或相邻控件的横坐标和宽度，变化均未超过 0.1px。
- [选中态夹具](../tests/helpers/selected-fixtures.mjs)和[共享字段](../tests/helpers/field-fixtures.json)在原入口同步目标值、报价行、时段、数量、费用与说明。续方单价与小计跟随药品行，移除原有的后置补入路径。核对对象字面量、共享字段展开、`Object.fromEntries` 与 21 页分段追加，保留 208 个唯一夹具键、228 个唯一必测入口和原 609 条选择器。汽车保养、心理咨询、家政、寄养共增 6 条，合计 **615 条**，同入口内无重复。
- Node 专项 **505 项通过**，失败、跳过、取消均为 0。[选中态对比度](../tests/curated-selected-contrast.test.mjs)浅色测得 1,247 项，深色 1,242 项，低于 4.5∶1 均为 0。浅色 1 项、深色 6 项静态未解析，保留原插画和动态主题专项。两份 Python 脚本语法、新文件行尾与 `git diff --check` 通过。未跑完整 `check:fast`，未截图，未做视觉验收。

### 第 73 批第二组记录

- Firefox 离线复扫 364 页、1,456 页次。排版初筛候选 **106 → 80 页**，其中普通数字 105 → 80 页，原生 output 2 → 0 页，紧字距英文保持 0 页。其余七项的候选名单不变。
- 复扫的 80 页包含初筛排除的 50 页、第一组仍命中的 13 页、本组仍命中的 4 页和余下 13 页待修读数。本组仍命中 `linked-activity-timeline` 的 `#status` 日期选择反馈、`marquee-lab` 和 `typewriter-lab` 的 `#advance-time`、`typing-lab` 的 `#advance-timer` 固定推进步长。保留这些说明与按钮，分别检查实际变化的区间附注、舞台和打字进度读数。
- 修前 390px 下表格库存从 641 件筛到 0 件，搜索框从 326px 缩至约 180px，计数从第二行挤回第一行。领养和租房筛选的排序框各左移约 7.2px。320px 下差异查看器由“共 8 处变更”切到“变更 1 / 8”，序号从单独一行移到按钮旁。
- [换值专项](../scripts/verify-demo-numerals.py)将第二组 30 页从 `REVIEW` 移入 `CASES`。两组共 55 页，待复核 13 页，原 68 个入口的读数目标、操作控件与动作均保留。几何检查新增表格搜索框、树选中数、分面结果数、两处排序框、圆角、变更位置和课程总进度。
- 390 × 850px 浅色下对 68 页做前后对照，默认字体下单字宽差超过 0.1px 的均为 0 页。比例数字样本由 **43 页降至 13 页**，逐页与第三组排版名单一致。
- 320、390、768、1280 × 850px 浅深环境下启用触控和减少动效。第二组 **240 页次通过**，连同第一组共 **440 页次通过**。读数实际变化，两种字体的等位数宽差均未超过 0.1px，无整页横向溢出或所测金额断行。15 页另测控件或读数的横坐标和宽度，最大变化为 0px。
- 另在 320、768px 浅色和 390、1280px 深色下，每档补测 11 次操作，合计 44 次通过。包含合并窗口 1200 → 0ms、历史上限 24 → 8 个节点、聚类半径 56 → 104px、热度筛选 60 → 0 条、滚轮 15 → 120 分钟，以及表格单行结果、短名单收藏、保存延迟、折叠行数、端口吸附和圆角上限。
- [选中态夹具](../tests/helpers/selected-fixtures.mjs)在原有 208 个入口中补充 30 个容器样本，复用已有静态读数和权限矩阵共享字段。两套主题中 30 个代表性读数都能取得数字。表格数值单元格、选中题目的通过率和选中时段明细新增 3 条[对比度断言](../tests/curated-selected-contrast.test.mjs)。核对对象字面量、共享字段展开、`Object.fromEntries` 及分段追加，原 615 条选择器全部保留，合计 229 个必测入口、618 条选择器，同入口内无重复。
- Node 专项 **513 项通过**，失败、跳过、取消均为 0。选中态对比度浅色测得 1,248 项，深色 1,243 项，低于 4.5∶1 均为 0。浅色 1 项、深色 6 项静态未解析，涉及原插画与动态主题，保留对应专项。Python 语法检查与 `git diff --check` 通过。未跑完整 `check:fast`，未截图，未做视觉验收。

### 第 74 批收尾记录（已完成）

- Firefox 离线复扫 364 页、1,456 页次，初筛门槛未改。间距候选 **32 → 28 页**，减少的正是本批 4 页。其余 28 页保留上文复核结论。排版候选 **80 → 78 页**，原生 output 和紧字距英文均为 0 页，其余六个家族的候选名单未变。
- 排版初筛仍包含原排除的 50 页、前两组已说明的 13 页与 4 页，以及本组的 11 页固定操作步长。逐节点核对本组余下命中，仅涉及 `#advance-timer`、`#clock-6h`、`#clock-1d`。实际动态读数均通过换值复测，八个家族待修量均为 0。
- [数字换值专项](../scripts/verify-demo-numerals.py)保留原 68 个目标、操作控件与动作，全部纳入常规检查，扩展到课包和洗护表格的金额断行。390px 浅色下比例字体单字宽差超过 0.1px 的页数 **13 → 0**，默认字体保持 0 页。320、390、768、1280 × 850px 浅深环境，触控、减少动效下 **544 页次通过**，其中本批新增 104 页次。每项实际换值，两种字体字宽差均未超过 0.1px，无整页横溢或所测金额断行。原 15 页几何检查全部通过。
- [换行间距专项](../scripts/verify-demo-spacing.py)在同样的四档宽度、两套主题中逐组切换选项，检查选中项实际变更、触控尺寸、整页横溢及同排和跨行间距。320px 修前五组横向约 3.13–3.37px，跨行 0px。修后分别为 8px 或 9px，32 页次、40 组操作全部通过，触控目标至少 44 × 44px。
- [选中态夹具](../tests/helpers/selected-fixtures.mjs)更新原入口的读数、报价表与多选项样本，新增数字合并入口，播客复用静态倍速按钮。对象字面量、共享字段展开、`Object.fromEntries` 与分段追加核对通过。209 个唯一夹具入口、532 个容器样本，原 618 条必测选择器全部保留，新增 14 条，合计 229 个必测入口、632 条选择器，同入口内无重复。
- Node 专项 **513 项通过**，失败、跳过、取消均为 0。[选中态对比度](../tests/curated-selected-contrast.test.mjs)浅色 1,248 项、深色 1,243 项，低于 4.5∶1 均为 0。原有静态未解析项仍为浅色 1 项、深色 6 项，保留插画与动态主题专项。Python 语法检查与 `git diff --check` 通过。未跑完整 `check:fast`，未截图，未做截图视觉验收。

### 第 74 批复现命令

在装有 Playwright 的 Python 环境运行。令 `FF` 指向本机 Playwright Firefox，`DIGITS` 指向本机 Alegreya Sans Medium TTF。字体仅用于内存中的测量样本。省略 `--digit-font` 可检查默认字体，无法复现比例数字列。基线提取至仓库外，当前工作区保持不变。

```bash
TMP=$(mktemp -d)
git archive 56f9c287 demos/components demos/curated | tar -x -C "$TMP"
python3 scripts/audit-demo-visual.py --executable "$FF" --demos "$TMP/demos" --json "$TMP/before.json"
python3 scripts/audit-demo-visual.py --executable "$FF" --json "$TMP/after.json"
python3 scripts/verify-demo-numerals.py --executable "$FF" --digit-font "$DIGITS" --review --demos "$TMP/demos" --json "$TMP/baseline.json"
python3 scripts/verify-demo-numerals.py --executable "$FF" --digit-font "$DIGITS" --review --json "$TMP/review.json"
python3 scripts/verify-demo-numerals.py --executable "$FF" --digit-font "$DIGITS" --json "$TMP/fixed.json"
# 基线应报告间距不足，当前版本应全部通过。
python3 scripts/verify-demo-spacing.py --executable "$FF" --demos "$TMP/demos" || echo "请核对基线间距报告"
python3 scripts/verify-demo-spacing.py --executable "$FF"
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{curated-selected-contrast,curated-demos,curated-button-states,button-family-completion,demo-fields,demo-links,motion-button-states,motion-demo-shells,theme-studio-colors,endfield-nav-tab,studio-project-workbench.behavior,interaction-mechanisms,field-lab,layout-motion-assets,demo-parameters,component-families,demo-icons,catalog,showcase-guide,ai-context,magic-bento-lab,rare-interactions,typing-lab}.test.mjs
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
