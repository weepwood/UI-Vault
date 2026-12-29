# 可复制组件小字号审计 · 第 40 批收尾

第一组基线为 `2212334`，第二组基线为 `2547197`，第三组基线为 `8ee1e42`，第四组基线为 `21076d1`。按 `type=component`、`copyable=true` 过滤，预览路径去重后有 291 个入口。沿用 [外壳专项](../tests/motion-demo-shells.test.mjs) 的口径，只统计内联样式表中显式写为 8、9、10、11px 的 `font-size`。断点覆写单独计数，注释、简写和小数不计。统计单位是 CSS 声明，同一条规则可能影响多个节点。

## 分类和进度

逐条根据实际文字和交互用途归类。正文包含说明、反馈和导出内容，标签包含名称、数值、快捷键和图例，徽标包含紧凑状态、步骤圆标和计数，刻度用于轴线和坐标，装饰包括箭头与画面题签。混合文件按表内顺序取第一个命中的类别作为主类，每个文件只计一次。每条声明仍按自身用途计数。

| 用途 | 原文件 | 原声明 | 第 37 批文件 | 第 37 批消除的声明 | 第 38 批文件 | 第 38 批消除的声明 | 第 39 批文件 | 第 39 批消除的声明 | 第 40 批文件 | 第 40 批消除的声明 | 剩余文件 | 剩余声明 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 正文 | 11 | 27 | 5 | 10 | 6 | 17 | 0 | 0 | 0 | 0 | 0 | 0 |
| 标签 | 53 | 95 | 18 | 31 | 20 | 42 | 15 | 22 | 0 | 0 | 0 | 0 |
| 徽标 | 30 | 63 | 2 | 6 | 0 | 22 | 15 | 21 | 13 | 14 | 0 | 0 |
| 刻度 | 6 | 20 | 0 | 2 | 0 | 0 | 0 | 9 | 6 | 9 | 0 | 0 |
| 装饰 | 4 | 16 | 0 | 8 | 0 | 3 | 0 | 1 | 4 | 4 | 0 | 0 |
| 合计 | 104 | 221 | 25 | 57 | 26 | 84 | 30 | 53 | 23 | 27 | 0 | 0 |

第 37 批的 8 个暖绿外壳已全部处理，固定眉题仍为 0。圆柱轮播同时属于两组，共涉及 32 个不同入口。文件队列合并了被后续规则覆盖的旧配色，保留紫色主题。高级设置与文件队列保留表单底板，主视觉、轮播与状态按钮去掉多余外框，仪表盘、定价和页脚保留各自的导航及内容分区。

小字号第一组优先处理可复制组件中的正文和主要标签。保留的文字采用至少 12px，较长说明采用 13px，同时调整行高、换行和容器留白。圆柱轮播删除了冗余眉题及其两条字号规则。多处窄屏覆盖改为继承可读的基础字号。书脊作者、风速范围、唱片元数据和色板名称仍在各自的布局中展示。

第 38 批处理了 6 个正文入口和 20 个标签入口，全部位于 `demos/curated/`。正文及主要标签采用 12–13px，命令别名和底栏快捷键可分组换行，权限依赖与 SVG 导出区增加了行高和空间。预约表保留局部滚动，窄屏步骤、流程节点和地图标尺沿用基础字号。会议卡片为角色和状态预留独立位置。举手标记的 10.5px 和寄养日历日期在 `font` 简写中的 11px 也已提升到 12px，按原口径不计入本批 84 处。暖绿组合与固定眉题复扫均为 0。

第 39 批处理了全部 15 个标签入口和按表中顺序排列的前 15 个徽标入口，其中 27 个在 `demos/curated/`，3 个在 `demos/components/`。本组消除的 53 处声明包括 22 处标签、21 处徽标、9 处刻度和 1 处装饰。标签和徽标均采用至少 12px，月历事件和并排日程取消窄屏降字号，进度圆标与未读数同步调整尺寸和留白。协作光标按真实子元素匹配段落号与姓名旗标。虚拟列表保留 32px 最小行高，等级徽标在 `font` 简写中的 11px 也提升到 12px，不计入 53 处。

第 40 批完成最后 23 个入口。按文件主类计，徽标 13 个、刻度 6 个、装饰 4 个。按声明用途计，徽标 14 处、刻度 9 处、装饰 4 处，均提升至 12px。翻译订单的序号、已完成与当前步骤改为匹配列表项内的圆标。紧凑状态增加内边距，进度标题和撤销记录可换行。文件树的类型徽标、文件树和两种滑杆的键盘提示采用 `font` 简写，热力图图例原为 11.5px，也一并提升到 12px，不计入上述 27 处。

本批另复核了浅色和深色下的徽标配色。滑杆的两种刻度状态在深色模式下改用深底，树形表格的焦点行徽标在浅色模式下加深蓝字，婚礼供应商的金底徽标沿用正文墨色。这些读数没有选中属性，由外壳专项单独检查对比度。医生接诊状态、订单当前步骤、撤销分支与合并次数由[选中态专项](../tests/curated-selected-contrast.test.mjs)检查。

**最终结果**　四批累计处理 104 个不同入口，消除 221 处固定小字号声明。复扫 291 个入口，五类剩余均为 0，无保留项。刻度用于定位和读数，箭头提示排序或开合方向，调整间距与换行后都可按 12px 展示。数字仅覆盖本页定义的显式整数声明。暖绿外壳、固定眉题不计入小字号家族。

## 第一组处理明细

四组明细按各自改动前的基线记录。目录对应 `demos/components/<目录>/index.html` 或 `demos/curated/<目录>/index.html`。未加括注的选择器沿用主类。同一选择器的多个值按照原文件出现顺序列出。

| 入口目录 | 主类 | 原选择器、字号和用途 |
| --- | --- | --- |
| `cylinder-carousel` | 正文 | `header .tag` 11 / 9px（装饰）、`.record .meta` 10px |
| `linked-activity-timeline` | 正文 | `.metric .metric-note` 11 / 10px、`.legend` 11px（标签）、`.scale` 10px（刻度）、`.axis` 10px（刻度）、`.metric dt` 11px（标签） |
| `liquid-orb` | 正文 | `#engine` 11px（标签）、`.row-sub` 11px（标签）、`.well` 11px（标签）、`.palettes button` 11px（标签）、`#quality-status` 11px、`.side-foot` 11px、`.size-menu .size-note` 11px（标签）、`.orb-progress-caption` 11px、`.fallback #status` 10px、`.dialog-mode .orb-loading-label` 11px |
| `luminous-flow-field` | 正文 | `.caption-plate small` 10px（装饰）、`.caption-plate p` 11px、`.meta` 11px（标签） |
| `refractive-glass-panel` | 正文 | `.glass-content .eyebrow` 10px（装饰）、`.glass-content p` 11px、`.chip` 10px（徽标）、`.stage-label` 10 / 9px（装饰） |
| `adjustable-property-inspector` | 标签 | `.preview .chip` 11px（徽标）、`.tag` 11px |
| `anchored-overlays` | 标签 | `.sample-head` 11px、`.sample-list li small` 10px |
| `arc-picker` | 标签 | `.opt span` 11px |
| `bookshelf` | 标签 | `.spine .a` 10px |
| `canvas-alignment-workbench` | 标签 | `.object span` 11px、`.stage-note` 10px |
| `context-menu` | 标签 | `.ctxlabel` 11px、`.mi .sc` 11px |
| `contextual-floating-toolbar` | 标签 | `.art span` 10 / 8px（装饰）、`.mark` 11px（徽标）、`.meta-sub` 11px |
| `directional-material-swatch` | 标签 | `.scene-caption` 11px |
| `dropdown-menu` | 标签 | `.mi .sc` 11px、`.mlabel` 11px |
| `editor-selection-motion` | 标签 | `.object .state` 10px（徽标）、`.numbers dt` 10px |
| `editorial-composition-study` | 标签 | `.caption` 11px |
| `flight-seat-map` | 标签 | `.exit-tag` 11px |
| `magnetic-view-switcher` | 标签 | `.face` 11px、`.item small` 11px |
| `preview-rail` | 标签 | `.thumb span` 11px |
| `shared-element-motion` | 标签 | `.detail dt` 11px |
| `split-flap-display` | 标签 | `.board-head` 10px |
| `theme-studio-page` | 标签 | `.sw span` 11px |
| `wave-reveal` | 标签 | `.swatch span` 11px |
| `bouncy-accordion` | 徽标 | `.badge` 11px |
| `pricing-toggle` | 徽标 | `.save` 11px |

## 第二组处理明细

| 入口目录 | 主类 | 原选择器、字号和用途 |
| --- | --- | --- |
| `car-maintenance-lab` | 正文 | `.slot small` 11px |
| `command-palette` | 正文 | `.count` 9px（徽标）、`.glabel` 9px（标签）、`.label` 11px（标签）、`.alias` 10px（标签）、`kbd` 9px（标签）、`.empty` 11px、`.empty span` 10px、`.fkey>span` 9px（标签）、`.toast` 11px |
| `mention-completion-lab` | 正文 | `.popup .hint` 11px、`.opt .ini` 11px（标签）、`.opt .dup` 11px（徽标） |
| `permission-matrix-lab` | 正文 | `.role-meta` 11px、`.perm-dep` 11px、`.group-count` 11px（标签）、`.lock-tag` 10px（徽标）、`.tag` 11px（徽标）、`.readout span` 11px（标签） |
| `rare-interactions` | 正文 | `.tag` 11px（徽标）、`.count-note` 11px（标签）、`.sample-index` 11px（装饰）、`.sample-foot span` 11px（标签）、`.sample-foot a` 11px（标签）、`.micro-label` 11px、`.picker-sub` 11px、`.picker-option small` 11px、`.status-chip` 11px（徽标）、`.badge-count` 11px（徽标）、`.notification-panel .row-heading` 11px（标签）、`.notification-panel .row-heading button` 11px（标签）、`.notification-list li` 11px、`.effort-group button` 11px（标签）、`.prompt-result` 11px、`.file-text small` 11px（标签）、`.confirm-box p` 11px、`.danger-button` 11px（标签）、`.toast-preview p` 11px、`.toast-item p` 11px、`.footer p` 11px、`.footer a` 11px（标签） |
| `whiteboard-freehand-lab` | 正文 | `textarea#svgOut` 11px |
| `accordion-lab` | 标签 | `.eyebrow` 11px（装饰）、`.acc-tag` 11px（徽标）、`.stats span` 11px |
| `color-picker-lab` | 标签 | `.swatch .hx` 11px、`.tag` 11px（徽标）、`.suggest .hx` 11px |
| `counseling-lab` | 标签 | `.tag` 11px（徽标）、`.slot small` 11px |
| `faceted-filter-lab` | 标签 | `.readout span` 11px、`.badge` 11px（徽标）、`.minichip` 11px（徽标）、`.card .foot` 11px |
| `flow-graph-lab` | 标签 | `.stacked .node .kind` 11px |
| `housekeeping-lab` | 标签 | `.slot small` 11px |
| `image-crop-lab` | 标签 | `kbd` 11px |
| `kanban-drag-lab` | 标签 | `.wip` 11px（徽标）、`.card .meta` 11px |
| `legal-consult-lab` | 标签 | `.tag` 11px（徽标）、`.slot small` 11px |
| `map-cluster-lab` | 标签 | `.scale-note` 11px |
| `moving-service-lab` | 标签 | `.tag` 11px（徽标）、`.slot small` 11px、`.vehicle .tag` 11px（徽标） |
| `online-meeting-lab` | 标签 | `.tile .meta` 11px、`.tile .role` 11px（徽标）、`.ctl .st` 11px、`.msg .who` 11px、`.unread` 11px（徽标） |
| `personal-training-lab` | 标签 | `.slot small` 11px、`.tag` 11px（徽标） |
| `pet-boarding-lab` | 标签 | `.steps li` 11px |
| `pivot-table-lab` | 标签 | `.chip .kind` 11px（徽标）、`.filter-values legend` 11px、`kbd` 11px |
| `prescription-refill-lab` | 标签 | `.steps li` 11px |
| `renovation-lab` | 标签 | `.slot small` 11px、`.stages .dot` 11px（徽标） |
| `rental-viewing-lab` | 标签 | `.badge` 11px（徽标）、`.slot small` 11px |
| `rich-text-toolbar-lab` | 标签 | `.tbtn .kbd` 11px |
| `tabs-lab` | 标签 | `.eyebrow` 11px（装饰）、`.stats span` 11px |

## 第三组处理明细

| 入口目录 | 主类 | 原选择器、字号和用途 |
| --- | --- | --- |
| `audio-waveform-lab` | 标签 | `.ruler` 11px（刻度）、`.keys kbd` 11px |
| `card-swap-lab` | 标签 | `.swap-card .kicker` 11px、`.swap-card .stamp` 11px（装饰） |
| `collab-cursor-lab` | 标签 | `.para.pnum` 10px（刻度）、`.caret.flag` 10px |
| `gantt-lab` | 标签 | `.day-head .dow` 11px（刻度）、`.row-label span` 11px、`.row-label b` 10px（徽标）、`.bar-percent` 11px |
| `guitar-practice-lab` | 标签 | `.fret .tfinger` 11px、`.marker .tfinger` 11px |
| `month-calendar-lab` | 标签 | `.event-bar` 11 / 11px |
| `nonogram-lab` | 标签 | `.board.small .clue` 11px |
| `nonogram-race-lab` | 标签 | `.board.small .clue` 11px |
| `piano-practice-lab` | 标签 | `.key .note` 11px |
| `secondhand-inspection-lab` | 标签 | `.marker text` 11px、`.badge` 11px（徽标） |
| `spring-detent-slider` | 标签 | `.labels` 11px（刻度）、`.metrics span` 11px、`.curve-axis` 10px（刻度） |
| `sudoku-lab` | 标签 | `.pad button small` 11px、`.cell.conflict::after,.cell.wrong::after` 10px（徽标） |
| `sudoku-race-lab` | 标签 | `.pad button small` 10px |
| `virtual-scroll-lab` | 标签 | `.time` 11px、`.log-id` 11px |
| `week-schedule-lab` | 标签 | `.corner` 11px、`.today-badge` 11px（徽标）、`.time-label` 11px（刻度）、`.lunch-band span` 10px、`.now-label` 11px（刻度）、`.event-meta` 11px、`.conflict-badge` 10px（徽标）、`.event.split .event-meta` 10px |
| `alert-dialog-lab` | 徽标 | `.tag` 11px |
| `appliance-repair-lab` | 徽标 | `.stages .dot` 11px |
| `chess-lab` | 徽标 | `.tag` 11px |
| `count-badge-lab` | 徽标 | `.tag` 11px |
| `date-input-lab` | 徽标 | `.tag` 11px |
| `email-thread-lab` | 徽标 | `.badge` 11px |
| `eyewear-lab` | 徽标 | `.stages .dot` 11px |
| `feed-lab` | 徽标 | `.tag` 11px |
| `florist-lab` | 徽标 | `.chip .tag` 11px、`.stages .dot` 11px |
| `gomoku-lab` | 徽标 | `.coords` 11px（刻度）、`.row-nums span` 11px（刻度）、`.point .stone` 11px |
| `hierarchy-resource-tree` | 徽标 | `.badge` 11px |
| `import-mapping-lab` | 徽标 | `.type-tag` 11px |
| `merge-conflict-lab` | 徽标 | `.badge` 11px |
| `meter-lab` | 徽标 | `.tag` 11px |
| `notification-badge-pop` | 徽标 | `.badge` 11px |

## 第四组处理明细

| 入口目录 | 主类 | 原选择器、字号和用途 |
| --- | --- | --- |
| `notification-center-lab` | 徽标 | `.bell .dot` 11px |
| `online-course-lab` | 徽标 | `.badge` 11px |
| `pet-adoption-lab` | 徽标 | `.badge` 11px |
| `pet-medical-lab` | 徽标 | `.stages .dot` 11px |
| `progress-bar-lab` | 徽标 | `.tag` 11px |
| `slider-lab` | 徽标 | `.tag` 11px、`.tick-label` 11px（刻度） |
| `telehealth-lab` | 徽标 | `.badge` 11px |
| `time-input-lab` | 徽标 | `.tag` 11px、`.axis .ticks` 11px（刻度） |
| `translation-lab` | 徽标 | `.stages.dot` 11px |
| `treegrid-lab` | 徽标 | `.tag` 11px |
| `undo-history-lab` | 徽标 | `.node .tag` 11px、`.node .merged` 11px |
| `wedding-planning-lab` | 徽标 | `.tag` 11px |
| `xiangqi-lab` | 徽标 | `.tag` 11px |
| `activity-rings-lab` | 刻度 | `.goalline` 11px |
| `calendar-heatmap` | 刻度 | `.months` 11px、`.wdays` 11px |
| `elastic-range-slider` | 刻度 | `.ticks span` 11px |
| `range-slider-wave` | 刻度 | `.ticks span` 11px |
| `timeline-range-selector` | 刻度 | `.ruler` 10px |
| `video-timeline-lab` | 刻度 | `.ruler` 11px |
| `data-table-sortable` | 装饰 | `.sortbtn .arr` 10px |
| `file-tree` | 装饰 | `.row .caret` 11px |
| `menu-button-lab` | 装饰 | `button.menu-button .caret` 11px |
| `navigation-menu-lab` | 装饰 | `.nav-trigger .caret` 10px |

## 第四组刻度与装饰逐项评估

| 入口目录 | 评估与处理 |
| --- | --- |
| `slider-lab` | 刻度本身可点击设值。加高按钮和刻度行，保留负数与端点的定位。 |
| `time-input-lab` | 读数用于判断跨日范围。两端时间向轴内对齐，给中间整点留出间距。 |
| `activity-rings-lab` | 目标值含单位，随指标和目标调整。图表顶部给读数预留 22px，虚线在下方随目标移动，避免高目标下读数遮住虚线或柱顶数字。 |
| `calendar-heatmap` | 月份和星期分别定位周列与日期行。保持列宽、行距和局部滚动，星期在对应行中居中，首月向左留位以免挤到次月。 |
| `elastic-range-slider` | 数值对应弹性滑杆的停靠位置。加高刻度行，数字与短线分开。 |
| `range-slider-wave` | 数字给出波形滑杆的量程。增大刻度行高度，保留波形与拖动区。 |
| `timeline-range-selector` | 五个时间标签用于估算选区起止位置。保留两端对齐并设置最小间距。 |
| `video-timeline-lab` | 缩放后仍要读出小数秒。标尺加高，时间文字上移，与底部短线分开。 |
| `data-table-sortable` | 排序箭头提示当前方向。加宽符号槽，切换排序时表头占位稳定。 |
| `file-tree` | 展开箭头在 16px 槽内可容纳 12px 字形。保持树层级缩进和旋转中心。 |
| `menu-button-lab` | 下拉箭头提示菜单入口。保留文字与箭头的间隔，菜单右缘对齐按钮。宽度不超过 560px 时按钮独占一行，菜单靠左并限制在可用宽度内。 |
| `navigation-menu-lab` | 旋转箭头显示面板开合。保留导航换行和原有旋转行为。 |
