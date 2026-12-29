# 链接与导航项状态审计 · 第 49–56 批

基线 `4ba949a`。沿用[选中态对比度专项](../tests/curated-selected-contrast.test.mjs)与[输入控件审计](DEMO-FIELDS-AUDIT.md)的单文件范围，扫描 `demos/components/*/index.html` 和 `demos/curated/*/index.html`。去掉跳转入口与外部脚本、外部样式表依赖后，共 364 个入口（116 个组件、248 个精选实验）。

## 五类候选（第 56 批已完成）

[扫描脚本](../scripts/audit-demo-links.py)按入口统计。一个入口中任一目标、任一测量组合缺一项，该家族就计一次。不同家族可以重叠。只统计实际控件，CSS 中出现类名、正文提到交互或脚本含有 HTML 字符串都不单独计数。

| 候选 | 含目标的入口 | 第 49 批前缺口 | 第 56 批修复 | 剩余入口 | 检查内容 |
| --- | ---: | ---: | ---: | ---: | --- |
| 链接与导航项 | 249 | 242 | 31 | 0 | 悬停、键盘聚焦、按下、已有当前项 |
| 列表行 | 31 | 15 | 15 | 0 | 可操作行的悬停 |
| 开关、复选、单选 | 88 | 4 | 4 | 0 | 悬停、键盘聚焦、勾选、禁用 |
| 标签页与分段控件 | 43 | 3 | 3 | 0 | 悬停、键盘聚焦、按下、选中 |
| 可点击卡片 | 15 | 0 | 0 | 0 | 整卡操作区、指针事件、键盘入口 |

第 56 批消除 53 个家族入口缺口，按页面去重为 **49 个入口**（5 个组件、44 个精选实验）。`liquid-orb` 同时计入列表行、开关和标签页，`segmented-control-lab` 计入单选和分段控件，`xiangqi-lab` 计入链接和列表行。

- 取 Firefox 页面初始化后的 DOM，阻断外部请求，开启减少动效。390px 与 1280px 各测浅、深两种环境，保留固定配色。对手动主题按页面自身属性切换。除下述展开步骤外，未进入的业务流程及未生成的控件不推定通过。
- 列表取可操作的选项、树节点、列表项中的单一按钮、可聚焦列表项、行或条目按钮和标签、带选行控件的表格行。导航地标另计。标签页取 `role=tab` 和明确命名的标签、分段键与键组。
- 开关等取原生单选及复选、相关 ARIA 角色（含菜单项）和带开关指示器的按压按钮。原生勾选外观沿用浏览器反馈，透明或自绘控件检查本体和关联标签。禁用只计作者样式。这里增加了自绘控件与勾选态，范围和输入家族不同。
- 卡片只取以整卡或整块磁贴为操作目标的按钮、链接、标签、瀑布流卡片及卡片展开键。操作区至少 44 × 44 CSS px，可接收指针，有原生或可聚焦入口。排除棋盘格和仅内含局部操作的容器，不要求整张内容卡可点击。

候选数反映可由 CSS 表达但未测得的状态，不等同于功能故障数。菜单勾号的显隐、开关滑块的左右位置、插画标签页与父层同步的选中类均纳入复核。纯脚本更新字形、星级填充或指示层的效果，不能由伪类模拟完全判定。卡片的 0 项限于上述命中范围，不推断所有内容卡的设计意图。

第 49 批前，链接与导航项缺口最多。249 个入口中，242 个缺少按下反馈，另外 7 个仅有导航控件且已具备对应状态。八组修复后，249 个入口均无缺项。

## 链接与导航项口径

- 取 `a[href]`、链接角色、导航地标和侧栏的操作键、当前页按钮及项目导航项。保留来源与许可链接，排除禁用、inert 元素和不可点击的面包屑末级。自动触发后即销毁的下载节点不计。
- 触发表单空提交、展开折叠路径与导航菜单、聚焦悬浮卡片触发器。版本目录若尚未收到滚动侦测回调，按页面逻辑给首项设置 `aria-current="true"`。已挂载的响应式隐藏导航和未激活菜单面板也参与样式检查。
- 用同权重属性替换作者 CSS 伪类，暂停过渡和动画，比较目标与直接子节点的文字装饰、颜色、底色、描边、阴影、字重、变换等计算样式。仅改光标、声明没有生效或只有浏览器默认反馈均不计。悬停与静止应有差异，按下叠加悬停后还要区别于悬停、静止两态。键盘聚焦单独与静止比较。
- 只对已有的有效 `aria-current` 比较移除标记前后的样式，联动的 `.current` 同步移除。当前项也测悬停、按下、焦点。普通来源链接不添加当前页语义。

## 修复进度

下表只统计链接与导航项，第一至第八组依次对应第 49–56 批。

| 缺项 | 基线入口 | 第一组消除 | 第二组消除 | 第三组消除 | 第四组消除 | 第五组消除 | 第六组消除 | 第七组消除 | 第八组消除 | 剩余入口 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 悬停 | 239 | 27 | 30 | 30 | 30 | 30 | 30 | 31 | 31 | 0 |
| 键盘聚焦 | 165 | 15 | 22 | 17 | 21 | 20 | 23 | 24 | 23 | 0 |
| 按下 | 242 | 30 | 30 | 30 | 30 | 30 | 30 | 31 | 31 | 0 |
| 已有当前项与普通项无样式差异 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **至少一项缺口** | **242** | **30** | **30** | **30** | **30** | **30** | **30** | **31** | **31** | **0** |

同页同一维度只计一次。各维度共 646 项，前七组分别消除 72、82、77、81、80、83、86 项，第八组消除 85 项，剩余 0 项。按入口去重后，组件区 8 个缺口已清零，精选区从 234 个依次降至 212、182、152、122、92、62、31、**0 个**。

## 第一组（第 49 批）

优先处理组件区和含动态导航、菜单、文内链接的入口，再按目录顺序补齐 30 个入口。保留链接地址、来源、颜色体系与导航语义。文字链接用下划线粗细及线型区分悬停和按下，键盘焦点有独立轮廓。导航使用原位描边或下划线，不移动指示层，不覆盖当前项底色。

| 目录 | 入口 | 核对要点 |
| --- | --- | --- |
| components | `animated-breadcrumb`、`form-error-summary` | 动态路径、折叠菜单序号、校验后生成的两个跳转目标 |
| components | `animated-hero-section`、`changelog-page`、`dashboard-overview-page`、`pricing-page-section` | 顶部与侧栏导航、当前版本和日期、当前页 |
| components | `glass-panel`、`mega-footer-section` | 手动明暗主题、深底页脚、社交图标与文字链接 |
| curated | `anchor-nav-lab`、`breadcrumb-lab`、`gooey-nav-lab`、`navigation-menu-lab`、`rare-interactions` | 当前章节、折叠路径、画布指示器、菜单面板、筛选与胶囊导航 |
| curated | `hover-card-lab`、`link-preview-lab` | 悬浮卡片内的链接、文内预览与来源 |
| curated | `accordion-lab`、`activity-rings-lab`、`alert-dialog-lab`、`angle-slider-lab`、`animated-beam-lab`、`appliance-repair-lab`、`audio-waveform-lab`、`avatar-group-lab` | 自适应主题、深色活动环、暖色维修页与波形页的参考链接 |
| curated | `ballpit-lab`、`breakout-lab`、`calligraphy-lab`、`car-maintenance-lab`、`card-swap-lab`、`carousel-lab`、`cascade-tree-lab` | 页脚来源、多个出处、各页强调色和焦点色 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐动态父级链接、折叠项与序号、错误摘要、章节、菜单和版本目录。[选中态专项](../tests/curated-selected-contrast.test.mjs)单独要求命中当前路径、菜单序号和版本日期。序号在浅色选中底上的对比度原为 4.48∶1，改用该页强调色。大型页脚在系统浅色模式下仍是深底，原悬停文字仅 1.70∶1，改用浅绿。活动环页脚采用页面已有的金色。

唯一的脚本调整在 `breadcrumb-lab`。按钮重绘后，文档级点击处理原来会把旧按钮误判为外部目标，导致菜单立即关闭。现在按事件原始路径判定。430px 及以下菜单锚定导航栏，320px 视口内两侧边缘为 34px 和 286px。验证了展开、方向键、Esc 归还焦点、Enter 重新展开和点击外部关闭。

## 第二组（第 50 批）

从 `6bfa34a` 的 212 个缺口入口中，按目录顺序取前 28 个，再纳入页内跳转和当前页分页两个实验。30 个入口都在 `demos/curated/`，仅修改各页 CSS。悬停加粗下划线，按下改为双线并切换到本页正文色或按下色，触屏按下不依赖悬停。22 页补齐键盘焦点环，其余 8 页沿用已有轮廓。

| 入口 | 核对要点 |
| --- | --- |
| `chart-brush-lab`、`drop-upload-lab` | 顶部来源与页脚的底色不同，各有 3 个链接 |
| `modal-dialog-lab`、`pagination-lab` | 「回到顶部」、页脚来源、当前页与普通页码、下一页，保留浅深主题和 44px 操作区 |
| `click-spark-lab`、`decay-card-lab`、`dock-magnify-lab`、`clipboard-lab`、`combobox-lab` | 青绿、紫色与靛蓝链接，沿用各自的焦点色 |
| `chess-lab`、`coding-lab`、`counseling-lab`、`dance-course-lab`、`connect-four-lab`、`coupon-promo-lab` | 沿用棋盘、课程、咨询与促销页的强调色或深色变体 |
| `collab-cursor-lab`、`email-thread-lab`、`diff-viewer-lab` | 灰蓝底上的文字对比度和原有通用焦点环 |
| `color-picker-lab`、`count-badge-lab`、`count-up-lab`、`date-input-lab` | 同一页脚内多处来源、文档与许可证链接 |
| `character-mix-lab`、`checkbox-group-lab`、`circular-text-lab`、`confetti-lab`、`curved-loop-lab`、`day-night-lab`、`electric-border-lab`、`equal-height-lab` | 固定浅色页脚与局部选中态主题分别取色 |

`collab-cursor-lab` 和 `email-thread-lab` 的强调色在页脚底色上只有 4.41∶1，链接分别复用该页选中文字和主按钮悬停时的深蓝色。链接测试按实际背景检查静止、悬停、叠加按下、单独按下与键盘聚焦时的文字对比度。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)按分页首屏在 `#page-window` 内放入第 1、2、24 页及省略号，只有第 1 页带 `aria-current="page"` 和指示线。选中态专项明确要求命中当前页码。已禁用的上一页和省略号不计入可操作目标，普通来源与页内链接不添加当前页标记。

## 第三组（第 51 批）

从 `a07200e` 剩余的 182 个入口中按目录顺序取前 30 个。只改精选页内的 CSS，保留地址与来源。链接悬停时加粗下划线，按下时用正文色和双下划线。17 页补上键盘焦点环，流程图页脚的半透明轮廓改用不透明的主题强调色，其余沿用原有焦点样式。

| 入口 | 核对要点 |
| --- | --- |
| `flip-grid-lab`、`inertia-throw-lab`、`faceted-filter-lab` | 两处顶部来源、页脚文档与仓库链接分别取色 |
| `field-lab`、`frozen-panes-lab`、`gantt-lab` | 浅深主题与原有操作区 |
| `flight-checkin-lab`、`gomoku-lab`、`guitar-practice-lab`、`housekeeping-lab` | 参考链接与当前步骤、当前棋谱分开验证 |
| `eyewear-lab`、`fitness-live-lab`、`florist-lab`、`go-game-lab`、`hover-preview-list-lab` | 延续各页强调色和独立焦点色 |
| `floating-panel-lab`、`flowing-menu-lab`、`hyperspeed-lab`、`image-trail-lab` | 段落式页脚的青绿文字与暖色焦点环 |
| `flow-graph-lab`、`image-crop-lab`、`import-mapping-lab` | 灰蓝底上的链接、轮廓和页脚说明 |
| `evervault-card-lab`、`falling-blocks-lab`、`feed-lab`、`flickering-grid-lab`、`fuzzy-text-lab`、`glitch-text-lab`、`hex-minesweeper-lab`、`icon-cloud-lab` | 保留固定浅底、红蓝强调色及局部控件主题 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐值机步骤的当前序号、已完成和禁用步骤，五子棋复盘的当前与普通手次，以及陪练、家政订单的当前阶段。选中态专项要求实际命中这些当前项的文字。它们不额外计入链接统计，来源链接不加当前项标记。

## 第四组（第 52 批）

从 `c6d251a` 剩余的 152 个入口中按目录顺序取前 30 个，共 40 个来源链接。仅修改各页局部 CSS。支持悬停的设备上加粗下划线，按下时切换为双下划线和本页正文色，触屏可直接触发。21 页新增键盘焦点环，地图页脚将已有轮廓改为不透明的青绿色，其余 8 页保留原有焦点环。

| 入口 | 核对要点 |
| --- | --- |
| `inline-edit-lab`、`kanban-drag-lab`、`merge-conflict-lab`、`mention-completion-lab` | 行内编辑顶部和页脚分别取底色，看板与冲突处理页保留文档和仓库两处链接 |
| `infinite-menu-lab`、`lanyard-lab`、`magic-bento-lab`、`magnet-lines-lab`、`meta-balls-lab` | 段落式页脚复用青绿文字和暖色焦点环，便当格随系统切换浅深配色 |
| `isometric-icon-lab`、`logo-wall-lab` | 固定深底的橙色链接和浅蓝焦点环 |
| `legal-consult-lab`、`moving-service-lab` | 保留暖底、各自的焦点色与订单当前步骤 |
| `map-cluster-lab`、`month-calendar-lab` | 地图页脚的焦点环、月历的三处参考链接 |
| `link-match-lab`、`memory-match-lab`、`mental-math-lab`、`minesweeper-lab` | 浅底红色强调与棋盘、答题区的按键反馈各自独立 |
| `magnetic-hover-lab`、`marquee-lab`、`masonry-lab`、`menu-button-lab` | 各页两处来源、规范或文档链接分别检查 |
| `interactive-grid-lab`、`lamp-glow-lab`、`lens-lab`、`listbox-lab`、`logo-loop-lab`、`magnet-button-lab`、`meter-lab` | 沿用各自的蓝色强调和正文色，保留局部控件配色 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)按实际订单展示法律咨询的「咨询结束」和文书的「材料收集中」，搬家服务展示「运输」。每条进度保留一个 `aria-current="step"`，选中态专项同时核对当前步骤样式和语义标记。进度不计入链接数，普通来源链接不添加当前页标记。

## 第五组（第 53 批）

从 `ca4a496` 剩余的 122 个入口中按目录顺序取前 30 个，共 35 个页脚链接。沿用各页配色，悬停加粗下划线，按下改用双下划线和正文色，单独按下也有反馈。20 页补上键盘焦点环，另 10 页沿用已有轮廓。保留来源、地址、脚本和当前项语义。

| 入口 | 核对要点 |
| --- | --- |
| `multi-cursor-lab`、`notification-center-lab` | 浅底原强调色分别为 4.46∶1、4.41∶1，链接复用各页主按钮悬停时的深橙和深蓝。通知中心深色模式仍用浅蓝 |
| `multi-step-form-lab`、`online-course-lab`、`order-timeline-lab`、`pet-adoption-lab` | 当前步骤、课名与类型、运输节点与时间、领养申请和审核进度 |
| `number-input-lab`、`otp-input-lab`、`packet-journey-lab`、`pinned-horizontal-scroll-lab`、`online-meeting-lab` | 数字输入的蓝色链接、深底验证码、数据包路线、横向展览和会议页各自的焦点色与正文色 |
| `music-practice-lab`、`painting-lab`、`pet-grooming-lab`、`photography-lab`、`piano-practice-lab` | 使用各页较深的强调色，核对订单当前阶段的白字和实色底 |
| `personal-training-lab`、`pet-boarding-lab`、`pet-medical-lab` | 保留暖底和浅绿底、预约与订单的独立状态 |
| `neon-gradient-card-lab`、`palette-context-lab`、`permission-matrix-lab`、`parallax-lab`、`particle-burst-lab`、`password-input-lab` | 保留各页蓝色、动效参考与文档链接，密码页随系统切换明暗 |
| `nonogram-lab`、`nonogram-race-lab`、`number-merge-lab`、`one-stroke-lab`、`paddle-ball-lab` | 页脚使用红色强调和焦点环，保留棋盘、画布与操作键的样式 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)按实际结构区分当前、可跳转和未解锁步骤。多步表单的当前步禁止重复点击，原先也被禁用样式淡化，序号在浅、深底上分别只有 2.53∶1 和 3.67∶1。现在保留当前步的完整不透明度，未解锁步骤仍淡化。可跳转步骤在悬停和按下时分别显示 1px 和 2px 内描边。课程、进度、输入位置与订单当前项由选中态专项核对，均不计入来源链接数。

## 第六组（第 54 批）

从 `0f9a98a` 剩余的 92 个入口中按目录顺序取前 30 个，共 36 个页脚链接。仅改各页 CSS。悬停加粗下划线，按下改用正文色和双下划线，无悬停时也可区分。23 页补齐键盘焦点环，7 页沿用现有轮廓。保留链接地址、来源和脚本。

| 入口 | 核对要点 |
| --- | --- |
| `pivot-table-lab`、`popover-lab`、`price-range-lab`、`prize-wheel-lab`、`rhythm-tap-lab` | 沿用透视表的蓝色、浮层的靛蓝与暖色焦点、价格区间的青绿、转盘的棕红与蓝色焦点、节奏页的红色 |
| `pixel-trail-lab`、`ribbons-lab`、`scramble-text-lab`、`screenshot-beautify-lab` | 三处暖底段落使用青绿和橙色焦点，截图美化页保留深底橙字与浅蓝焦点 |
| `podcast-queue-lab`、`pose-reference-lab`、`seat-map-lab`、`secondhand-inspection-lab` | 播客页脚显式使用本页深底，保留顶部渐变，链接用紫色与金色焦点。另查当前章节、姿势、选座和担保进度 |
| `presence-lab`、`press-charge-lab`、`progress-bar-lab`、`radio-group-lab`、`ripple-lab`、`scroll-area-lab` | 每页两处链接，分别核对文档和仓库，保留蓝色或紫色焦点 |
| `prescription-refill-lab`、`renovation-lab`、`rental-viewing-lab`、`search-suggest-lab` | 保留各页绿系与暖色主题，搜索建议同时核对键盘选中的结果及匹配文字 |
| `rainbow-button-lab`、`rating-lab`、`retro-grid-lab`、`scroll-reveal-lab`、`scroll-snap-lab`、`scroll-velocity-lab`、`rich-text-toolbar-lab` | 保留各页蓝色与明暗模式。富文本编辑区生成的占位链接单独测试，不计入初始页脚目标 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)区分当前与普通章节、当前集的名称与状态、姿势卡片的名称与分类、担保交易的已完成和当前步骤。原先姿势卡片悬停或按下时，通用内描边覆盖了当前项的标记。现在当前项始终保留主题强调色，静止、悬停和按下时内描边分别为 2、3、4px。[链接测试](../tests/demo-links.test.mjs)对比当前与普通卡片、章节的三种状态。普通来源链接不添加当前项标记。

## 第七组（第 55 批）

从 `e3b386e7` 剩余的 62 个入口中按目录顺序取前 31 个，共 43 个链接。支持悬停时加粗下划线，按下改用本页正文色和双下划线，触屏按下不依赖悬停。24 页补上键盘焦点环，另 7 页保留原有轮廓。保留来源、链接地址和脚本。

| 入口 | 核对要点 |
| --- | --- |
| `spring-cursor-lab`、`sticky-scrollytelling-lab` | 顶部来源和页脚分别取色。弹簧光标舞台的「来源文档」使用舞台表面色衬底，滚动叙事保留当前导航序号与章节 |
| `select-lab`、`signature-pad-lab`、`splash-cursor-lab`、`split-text-lab` | 保留靛蓝、青绿、紫色与各自的焦点色 |
| `shimmer-button-lab`、`slider-lab`、`sortable-table-lab`、`switch-group-lab`、`tabs-lab` | 沿用系统明暗主题与表格页的三个 44px 高来源链接 |
| `segmented-control-lab`、`skeleton-load-lab`、`spotlight-lab`、`tag-input-lab` | 每页两处参考、文档或仓库链接分别检查 |
| `sliding-puzzle-lab`、`snake-lab`、`sokoban-lab`、`sudoku-lab`、`sudoku-race-lab` | 保留红色强调、数独深色变体和棋盘焦点 |
| `smart-home-lab`、`telehealth-lab`、`sticky-card-stack-lab` | 智能家居页脚将行内金色移入 CSS，保留浅绿焦点。另查问诊进度和当前卡片文字 |
| `sparkles-lab`、`split-pane-lab`、`spreadsheet-formula-lab`、`spring-bounce-lab`、`star-border-lab`、`stepper-lab`、`sticky-footer-lab`、`sticky-sidebar-lab` | 保留各页蓝色强调、正文色与原有操作区 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)按实际结构补齐分段键的选中与普通项、滚动叙事的五个步骤导航按钮，以及问诊从选医生到取药的四步进度。当前问诊步骤使用「排队候诊」，选中态专项检查步骤文字、当前叙事序号与标题。普通来源链接不添加当前页标记。

## 第八组（第 56 批）

从 `d3d624c1` 的最后 31 个精选入口中按目录顺序收尾，共 36 个来源链接。31 页在支持悬停的设备上加粗下划线，按下显示双下划线和本页正文色。23 页新增键盘焦点环，8 页沿用已有轮廓。视频时间轴与白板页沿用各自已有的深蓝链接色，婚礼页焦点环使用酒红强调色，避免降低原页面对比度。

| 入口 | 核对要点 |
| --- | --- |
| `text-pressure-lab`、`threads-lab`、`tilt-lab`、`time-input-lab`、`timer-lab`、`toast-lab`、`tooltip-lab`、`tracing-beam-lab` | Carbon、Motion、React Bits、Ark UI 与 Aceternity 来源链接，各自复用页面强调色与焦点色 |
| `translation-lab`、`treegrid-lab`、`true-focus-lab`、`tutoring-lab`、`tweet-card-lab`、`two-way-stroke-lab`、`typewriter-lab`、`typing-lab` | 表单、树表格、课程和文字动效页的来源链接，保留浅深主题 |
| `undo-history-lab`、`video-dialog-lab`、`video-timeline-lab`、`virtual-scroll-lab`、`vocabulary-lab`、`vortex-lab`、`wedding-planning-lab`、`week-schedule-lab` | 编辑器、时间轴、虚拟列表、词汇、Vortex、婚礼和日程页的来源链接与焦点色 |
| `whack-mole-lab`、`whiteboard-freehand-lab`、`wobble-card-lab`、`word-reveal-lab`、`word-rotate-lab`、`xiangqi-lab`、`yoga-course-lab` | 保留游戏、画布、卡片和课程页主题，来源链接按下时不依赖悬停 |

### 同批修复的另外三类候选

| 家族 | 入口 | 核对要点 |
| --- | --- | --- |
| 列表行（5 个组件） | `arc-picker`、`wheel-picker`、`form-controls`、`hierarchy-resource-tree`、`liquid-orb` | 弧形与滚轮选项、开关标签、树行、对话框文字行。树的子行悬停不同时点亮祖先，保留选中底色 |
| 列表行（10 个精选） | `cascade-tree-lab`、`gr8r-task-workbench`、`listbox-lab`、`notification-center-lab`、`particle-burst-lab`、`podcast-queue-lab`、`press-charge-lab`、`rare-interactions`、`ripple-lab`、`xiangqi-lab` | 聚焦行、任务标签、选项、已读和未读通知、三种舞台行按钮、当前集、模型选择与当前棋谱 |
| 开关、复选、单选（4 个） | `liquid-orb`、`checkbox-group-lab`、`rating-lab`、`segmented-control-lab` | 3 页缺悬停、2 页缺勾选、2 页缺禁用样式。三态框按实际子元素着色，半星用底部标记区分已提交值，保留星形预览和键盘轮廓 |
| 标签页与分段控件（3 个） | `liquid-orb`、`magic-bento-lab`、`segmented-control-lab` | 3 页均补齐悬停和按下，选中键保留底色与指示层，禁用分段不响应指针样式 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐树行的标签和计数、复选框的父子结构、班次、通知、评分星左右半区、舞台行按钮、试听与正式课进度、瑜伽课进度和象棋当前手次。[选中态专项](../tests/curated-selected-contrast.test.mjs)要求命中对应文字。[交互测试](../tests/demo-links.test.mjs)另核对无文字的评分半区、可操作行、开关和分段键。普通来源链接不添加当前页语义。

## 复查

从仓库根目录运行。浏览器扫描执行本地单文件 Demo 的脚本，使用项目已有的 Playwright Firefox。可用 `--executable` 指定浏览器，用 `--demos` 指定基线导出的同名目录。全库报告候选分布。分组专项核对每页目标数、当前项与状态缺项，第一组另测折叠菜单，失败时返回非零。

```bash
python3 scripts/audit-demo-links.py --json /tmp/ui-vault-links.json
python3 scripts/audit-demo-links.py --first-group
python3 scripts/audit-demo-links.py --second-group
python3 scripts/audit-demo-links.py --third-group
python3 scripts/audit-demo-links.py --fourth-group
python3 scripts/audit-demo-links.py --fifth-group
python3 scripts/audit-demo-links.py --sixth-group
python3 scripts/audit-demo-links.py --seventh-group
python3 scripts/audit-demo-links.py --eighth-group
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{demo-links,demo-fields,curated-selected-contrast,curated-demos,curated-button-states,button-family-completion,motion-button-states,motion-demo-shells,component-families,field-lab,flight-checkin-lab,gantt-lab,magic-bento-lab,otp-input-lab,endfield-nav-tab,theme-studio-colors,rare-interactions,virtual-scroll-lab,liquid-orb*}.test.mjs
git diff --check
```

首组在 390px 每个主题测 140 个链接与导航项，1280px 每个主题测 139 个。窄屏动效面包屑多一个折叠触发器。四种组合共 558 次目标测量，链接家族均无缺项。另在 320、390、768、1280px 浅深两种环境复核页面宽度与文字颜色，抽查真实指针悬停、按下和键盘焦点。未截图，未做视觉验收。

第二组在 390px 和 1280px 的浅深两种环境中，每组测 41 个文字链接、4 个分页按钮，共 180 次目标测量，链接家族均无缺项。另在 320、390、768、1280px 的浅深两种环境复核页面宽度、文字颜色和键盘翻页。390px 和 1280px 逐一实测 Tab 聚焦、指针悬停和按下，链接文字最低对比度为 4.542∶1，焦点环与底色最低为 4.295∶1。未截图，未做视觉验收。

第三组在 390px 和 1280px 的浅深两种环境中各测 35 个链接，共 140 次目标测量，均无缺项。与第 50 批全库报告逐项比对，目标数与目标类型不变。用本组复测结果更新这 30 页，其余 334 页沿用原报告。未截图，未做视觉验收。

第四组在 390px 和 1280px 的浅深两种环境中各测 40 个链接，共 160 次目标测量，均无缺项。与改动前重新扫描的 364 页逐项比对，本组链接目标和数量不变，其他四类控件的结果也未变化。用本组复测结果更新 30 页，其余 334 页沿用本批改动前的报告。第二至第四组的[链接测试](../tests/demo-links.test.mjs)同时要求文字与底色对比度至少 4.5∶1，键盘焦点环与底色至少 3∶1。

第四组另在 Firefox 逐一实测 Tab 聚焦、指针悬停与按下，并操作法律咨询、搬家订单核对进度夹具。链接文字最低对比度为 4.542∶1，焦点环最低为 4.295∶1。补查 320px 和 768px 浅深两种环境时，`magic-bento-lab` 的卡片舞台在 320px 下有 59px 横向溢出。与 `c6d251a` 对照，溢出量和页脚链接位置均未改变，焦点环完整可见。未截图，未做视觉验收。

第五组在 390px 和 1280px 的浅深两种环境中各测 35 个链接，共 140 次目标测量，链接均无缺项。与第 52 批报告逐项比对，目标数量、类型和其他四类控件的结果都未改变。用复测结果更新这 30 页，其余 334 页沿用上批报告。

另用 Firefox 逐一实测 Tab 聚焦、指针悬停和按下。链接文字最低对比度为 4.542∶1，焦点环最低为 4.412∶1。实测表单跳回、课程切换、物流异常恢复和五项预约流程，共 32 次。当前表单序号浅、深底对比度分别提升至 6.26∶1 和 8.89∶1。320、390、768、1280px 浅深环境均未发现横向溢出。未截图，未做视觉验收。

第六组在 390px 和 1280px 的浅深两种环境中各测 36 个页脚链接，共 144 次目标测量，链接均无缺项。与改动前重扫的 364 页逐项比对，本组链接目标、数量与其他四类控件的结果均未改变。用复测结果更新这 30 页，其余 334 页沿用本批改动前的报告。

Firefox 逐一实测 Tab 聚焦、悬停、按下与释放。富文本与滚动吸附页从折叠区的 `summary` 按 Tab 进入页脚。144 次交互中，链接文字最低对比度为 4.542∶1，焦点环最低为 4.295∶1。320、390、768、1280px 浅深环境均未发现页面横向溢出。另实测播客章节与队列切换、姿势切换、搜索建议键盘导航、选座取消和担保交易推进，共 20 次。未截图，未做视觉验收。

富文本编辑区的占位链接只演示格式，点击时脚本阻止跳转。样式测试覆盖其悬停和按下规则。Firefox 实测悬停可见，按下时焦点仍在 `contenteditable` 编辑区，未触发占位链接的原生 `:active`。保留原有文字选择和编辑行为，该项不计入页脚交互通过数。

第七组在 Firefox 390px 和 1280px 浅深两种环境中各测 43 个链接，共 172 次目标测量，链接均无缺项。与第 54 批报告比对，链接数量和类型不变。用复测结果更新这 31 页，其余 333 页沿用上批报告。未截图，未做视觉验收。

第八组在 Firefox 390px 和 1280px 浅深两种环境中各测 36 个链接，共 144 次目标测量。逐一实测 Tab 聚焦、悬停、按下与释放，通知、提示框和虚拟滚动页从折叠区的 `summary` 按 Tab 进入页脚。链接文字最低对比度为 4.542∶1，焦点环最低为 4.295∶1。补测 320px 和 768px 浅深环境，四种宽度均未发现本组 31 页横向溢出。

以 `d3d624c1` 的 49 个改动前入口复现全部缺口，再用 Firefox 复扫全库 364 个入口。与第 55 批报告逐页比对，四种测量组合中的目标类型、标识和数量均未变化，五类候选剩余均为 0。49 页只改 CSS，来源地址、页面结构和业务脚本未变。

另在 390px 浅色和 1280px 深色环境各选取 15 个列表入口的代表行，悬停与移出恢复共 30 次。资源树、列表框、三态复选、半星评分、三处分段或标签控件、试听转正式课、瑜伽跟练和象棋复盘共 20 次交互复核通过。未截图，未做视觉验收。

上述 26 个相关测试文件共 494 项通过，无失败或跳过。`curated-selected-contrast` 在浅色测得 1114 项文字配色，深色测得 1109 项，低于 4.5∶1 的均为 0。静态取色仍有浅色 1 项、深色 6 项已知未解析，涉及插画标签和动态主题，分别由 `endfield-nav-tab` 和 `theme-studio-colors` 专项复核。两项专项均通过。`git diff --check` 通过。
