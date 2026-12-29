# 单文件 Demo 无障碍复核 · 第 65–66 批

第 66 批见[选中信号收尾](#第-66-批选中信号收尾)和[六类复核](#第-66-批六类交互与可读性复核)。下列基线、逐页判定及验证记录保留第 65 批原始结果。

基线 `04b63f76`。沿用[第 57–64 批触控审计](DEMO-TOUCH-AUDIT.md)的 364 个入口及[原扫描器](../scripts/audit-demo-accessibility.py)。Playwright Firefox 阻断外网，启用触控与减少动效，分别扫描 390 × 850、1280 × 850 CSS px 的浅深主题。下表按家族、入口去重，同一入口可以跨家族。原始候选的分母仅含初始化时可测到该类目标的入口。

| 家族 | 原始候选 / 含目标 | 复核真缺口 | 已有有效处理 | 本批修复 | 剩余真缺口 | 复扫候选 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 减少动效 | 32 / 198 | 2 | 30 | 2 | 0 | 32 |
| 标题层级 | 10 / 362 | 10 | 0 | 10 | 0 | 0 |
| 表单标签 | 3 / 224 | 2 | 1 | 2 | 0 | 1 |
| 滚动键盘入口 | 1 / 52 | 0 | 1 | 0 | 0 | 1 |
| 选中状态的非颜色信号 | 74 / 220 | 25 | 49 | 20 | 5 | 59 |
| 非按钮触控尺寸 | 0 / 296 | 0 | 0 | 0 | 0 | 0 |
| 媒体替代信息或尺寸 | 0 / 21 | 0 | 0 | 0 | 0 | 0 |

前四类复核了全部 46 个候选，修复 14 个。五类合计修复 34 项，涉及 31 个不同 Demo。`theme-studio-page`、`switch-group-lab`、`flip-grid-lab` 各涉及两类。保留原筛查范围与阈值。结论限于本次候选及下述交互分支。

## 减少动效 · 32 个

32 个入口均有 CSS 减少动效规则。脚本都使用了动画帧 API 且脚本文本没有同名媒体查询，初始扫描只命中 `script`。逐页核对回调、CSS 与伪元素，另在减少动效下检查计算样式和正在播放的动画。两项修复均在实际产生位移的样式处生效，原来的 32 条脚本线索仍保留。

| 入口 | 复核证据与处置 |
| --- | --- |
| `theme-studio-page` | **已修**。首帧定位标签和写入进度。切换开关时，原来的通配规则漏掉滑块伪元素，Firefox 观测到 250ms 的位移与底色过渡。减少动效规则覆盖前后伪元素，保留最终开关位置。 |
| `switch-group-lab` | **已修**。关闭过渡后按住仍有 0.91 倍缩放。仅在系统允许且页内关闭减少动效时缩放。延迟生效、倒计时和手动步进照常运行。 |
| `activity-rings-lab`、`order-timeline-lab`、`rating-lab`、`seat-map-lab`、`smart-home-lab` | 帧回调只重写播报区。环、进度条、星形填充、锁定条和开关滑块分别有停用过渡的规则。自动推进或模拟更新业务数值。 |
| `cascade-tree-lab`、`email-thread-lab`、`floating-panel-lab`、`gantt-lab`、`permission-matrix-lab`、`pivot-table-lab` | 帧回调只重写播报区。展开箭头、面板归位、任务进度与放置区过渡受 CSS 控制，拖动和键盘调整继续直接更新位置。 |
| `faceted-filter-lab`、`mention-completion-lab`、`multi-cursor-lab`、`navigation-menu-lab`、`notification-center-lab` | 帧回调只重写播报区。卡片入场、建议弹出、光标闪烁、导航滑动、通知脉冲分别在减少动效下停用。 |
| `personal-training-lab`、`search-suggest-lab`、`undo-history-lab` | 帧回调只重写播报区。按钮与列表过渡已关停。保留搜索、预约和撤销反馈。 |
| `flow-graph-lab` | 播报及首帧 `fitView(false)`。适配视口不插值，端口的焦点提示直接落位。 |
| `password-input-lab` | 切换输入类型后恢复选区。 |
| `virtual-scroll-lab` | 合并滚动更新，按行高放置可见窗口。选中条伪元素已关闭过渡。 |
| `tooltip-lab` | 循环推进显示与关闭延时，气泡过渡已有降级。保持键盘聚焦、关闭和手动计时。 |
| `animated-color-selector`、`file-tree`、`shared-layout-background` | 分别测量并定位色环、行高亮、分段及菜单指示层，CSS 已取消移动过渡。 |
| `animated-list-feed` | 双帧添加入场类，减少动效下列表项从第一帧即为可见、无位移、无过渡。 |
| `directional-material-swatch`、`refractive-glass-panel` | 合并参数变更后的单次画布重绘，无持续追踪或自动播放。玻璃面板另有减少透明度偏好。 |
| `scroll-progress-indicator` | 滚动时按实际位置同步条形、环形和百分比，不做补间。 |

## 标题、表单与键盘

| 候选入口 | 复核与处理 |
| --- | --- |
| `bouncy-accordion`、`draggable-event-timeline`、`flip-grid-lab`、`switch-group-lab` | **已修**。一级标题下的动态分组改用二级标题。时间线把标题放在按钮外，内部标题、插画和说明改用行内元素，保留按钮的日期和事件名称、轨道测量和键盘定位。 |
| `cursor-glow-lab`、`scroll-velocity-lab`、`sticky-footer-lab`、`tracing-beam-lab` | **已修**。舞台、文章、动态段落及章节由四级改为三级，样式随选择器迁移。长文字带显式保留原本的 1em 字号。 |
| `guided-tour-lab`、`spring-drawer-lab` | **已修**。简报改为三级，巡演步骤和抽屉详情改为四级。打开两处内容检查标题顺序。 |
| `hover-preview-list-lab`、`pinned-horizontal-scroll-lab` | **已修**。原包裹标签的 `label.control` 指向先出现的 `output`。面板阻尼、场景停留、行程倍率三个滑杆分开使用 `label[for]`、`output[for]` 和 `input`，读数更新不改变名称。原生滚动模式继续禁用行程倍率。 |
| `liquid-orb` | 已有替代控件。`#quality-mode` 是不接收指针、退出 Tab 顺序并从可访问树隐藏的同步值。可见按钮由「画质」与当前值命名。用 Enter 打开，方向键切至节能，确认后原生值同步为 `eco`，再次打开聚焦已选项，Esc 归还焦点。 |
| `command-palette` | 已有键盘入口。`#q` 通过 `aria-controls` 和 `aria-activedescendant` 控制 `#list`。实测上下键、翻页、Ctrl+Home/End、首尾环绕，焦点留在输入框，活动项与选中项一致且完全在列表可见区域。保留单一 Tab 入口。 |

## 选中信号 · 74 个

按第 64 批入口顺序逐项核查。先读实际渲染与事件处理，再切换选项，核对文字、字形、几何以及联动区域。可持续识别当前选择的读数、标题、独立指示层或面板显隐均可作证。只有颜色差异、仅有 ARIA、需靠结果猜测、可以被下一次操作覆盖的提示均不足。同一页任一命中组有缺口即计一个真缺口。静态总览锚点另按固定页面身份复核。

第一组取前 20 个真缺口。文字选项用随文字颜色变化的 2px 下划线，保持原配色、焦点环和按压反馈。版本目录用侧标，树仅标记本行名称，两个点状切换器把当前圆点加宽。复扫仍有 59 个候选，含 49 个原有有效入口、5 个已修页面的其他有效信号和 5 个待修入口。已修页面中仍命中的是材质样片名称对应的预设、跑马灯播放键、主题定制台页签、心算限时键、独立滑块导航。它们的证据见各入口行。

### 组件 · `demos/components/<入口>/index.html`

| 入口 | 判定 | 切换证据或缺口 |
| --- | --- | --- |
| `adjustable-property-inspector` | 已修 | A/B 卡片可同名，切换布局会覆盖编辑提示。标出当前卡片键。 |
| `animated-breadcrumb` | 已修 | 返回上级后路径长度不再代表预设，操作提示也会改变。标出深、中、浅路径。 |
| `animated-pagination` | 已有 | `#pill` 随页码移动，标题同步显示页号。 |
| `border-beam-card` | 已修 | 三档速度只有颜色，静止时无法由光束判断。标出当前速度。 |
| `changelog-page` | 已修 | 版号目录与类别筛选分别加侧标、下划线。滚动侦测和筛选逻辑保持独立。 |
| `cylinder-carousel` | 已有 | `#readout small` 持续标明时光或唱片以及序号。 |
| `dashboard-overview-page` | 已有 | 一级标题「总览」对应唯一当前页。其他链接定位页内区块，页面身份保持不变。 |
| `directional-material-swatch` | 已修 | 材质已有 `#sample-name`。边缘光开关缺独立标记，补在 `#edge`。 |
| `draggable-event-timeline` | 已有 | 当前卡片居中放大，年份带横线，读数给出日期、名称与位置。 |
| `editor-selection-motion` | 已有 | 对象内的 `.state` 写入或移除「已选」，选框随选区变化。 |
| `editorial-composition-study` | 已有 | `#caption` 随模式显示理性网格、编辑排版或几何海报。 |
| `flow-allocation` | 已修 | 追踪节点会用流量覆盖 `#reading` 中的日型。给常规日、高峰日加当前标记，保留节点外框。 |
| `hierarchy-resource-tree` | 已修 | 摘要只列实际移动的根节点，父子同选会省略后代。本行加粗并在名称下划线，避开拖放线和焦点环。 |
| `linked-activity-timeline` | 已有 | 起止日期、区间长度及选区边界随 7、14、28 天联动。 |
| `magnetic-view-switcher` | 已有 | `#view-title` 明示列表、网格或画廊视图。 |
| `marquee-loop` | 已修 | 速度提示可被播放状态覆盖，给速度键加标记。另命中的播放键已有「开启滚动 / 暂停滚动」。 |
| `pricing-toggle` | 已有 | `#thumb` 移至月付或年付，账单文字同步变化。 |
| `refractive-glass-panel` | 已有 | 材质牌 `#lens-label` 和 `#sample-note` 同步区分折射、原位采样与实色。 |
| `split-flap-display` | 已修 | 标语内容未给出当前点序号。当前点由圆形改为短横条。 |
| `spring-detent-slider` | 已有 | 滑块停靠位置与 `#target-name` 的档位名称对应。 |
| `theme-studio-page` | 已修 | 浅深单选键加标记。另命中的页签由 `#tabInd` 独立定位。 |
| `typing-text` | 已修 | 暂停后状态文字不再显示句子序号。把当前点加宽，切句时同步。 |
| `wave-reveal` | 已修 | 横、纵方向在揭示结束后没有持续提示。给方向键加标记。 |
| `zone-planner` | 已有 | 选中城市的 SVG 内层路径显示勾号，取消后路径隐藏，城市行同步增减。 |

### 精选 · `demos/curated/<入口>/index.html`

| 入口 | 判定 | 切换证据或缺口 |
| --- | --- | --- |
| `activity-rings-lab` | 已有 | 日期和趋势柱共同选择同一天，环心显示对应星期。 |
| `anchor-nav-lab` | 已有 | 读数明确显示驱动模式，手动步进与滚动驱动同步切换。 |
| `avatar-group-lab` | 已有 | `#stat-sort` 明示加入顺序或在线优先。 |
| `breadcrumb-lab` | 已修 | 上级导航和短路径会让总级数、可见级数无法反推出两项设置。给路径预设和尾部保留数各加标记。 |
| `breakout-lab` | 已有 | `#level-info` 持续给出关卡号。 |
| `carousel-lab` | 已有 | 循环键文字在开、关之间变化。 |
| `checkbox-group-lab` | 已有 | 子项有勾号，父项有勾号或半选横杠和计数，减少动效键显示开关文字。 |
| `connect-four-lab` | 已有 | 对局信息写明难度名称，策略说明随之变化。 |
| `desktop-shell-lab` | 已有 | 侧栏与检查器分别实际展开或收起，框架布局同步变化。 |
| `diff-viewer-lab` | 已有 | 双栏对应新旧两栏，统一模式出现统一视图标题和合并表。 |
| `equal-height-lab` | 已有 | 等高键写明开关，读数显示列数及自动断点或手动锁定。 |
| `flip-grid-lab` | 已修 | 筛选结果与播报无法持续标明当前筛选，给类别键加标记。 |
| `frozen-panes-lab` | 已有 | 读数给出冻结列数和宽度，布局说明给出当前驱动模式。 |
| `gooey-nav-lab` | 已有 | 画布胶囊随导航项移动，`#readSelected` 同步写出名称。 |
| `guitar-practice-lab` | 已有 | 目标指法键包含开关文字，关闭时目标点变为问号。 |
| `hex-minesweeper-lab` | 已有 | 棋盘标题显示难度和六边形规格。 |
| `listbox-lab` | 已有 | `#stat-mode`、`#stat-route` 分别显示单多选和焦点路线。 |
| `masonry-lab` | 已有 | 画布标题给出列数，`#layout-info` 同时写明自动或手动、视觉或阅读顺序。 |
| `memory-match-lab` | 已有 | `#level-info` 明示难度及行列。 |
| `mental-math-lab` | 已修 | 限时键已有开关文字，题型有说明，难度切换缺读数。给题型和难度两组芯片加标记。 |
| `menu-button-lab` | 已修 | 首字母定位时限只在刚切换时提示，菜单操作会覆盖。给各时限键加标记。 |
| `message-motion-lab` | 已有 | `#chat-name` 同步显示当前会话标题。 |
| `minesweeper-lab` | 已有 | 棋盘标题显示所选难度和矩形规格。 |
| `moving-service-lab` | 已修 | 手选推荐车型和自动跟随可得到同一车型，给自动匹配键加独立标记。 |
| `nonogram-lab` | 已有 | `#level-info` 同时给出题目、规格及填涂或标叉。 |
| `nonogram-race-lab` | 已有 | 竞速读数同时给出题目、限时和操作模式。 |
| `one-stroke-lab` | 已有 | 关卡说明显示所选图名和关卡信息。 |
| `online-course-lab` | 已有 | 课程内容标题同步当前课时名称，完成标志另表进度。 |
| `parallax-lab` | 已有 | `#mode-note` 明示滚动驱动或手动步进。 |
| `pet-boarding-lab` | 已有 | `#stay-note` 同步显示入住日、结束日及晚数，可区分首日和其他入住夜。 |
| `rare-interactions` | 已修 | 路由有独立滑块。回答力度到提交后才显示，给快速、标准、深入三键加标记。 |
| `rating-lab` | 已有 | 再点清零和计入聚合两键各自显示开关文字。 |
| `rental-viewing-lab` | 已修 | 结果数量无法反推租金档。给筛选和日期芯片加标记，日期仍有带看提示。 |
| `rhythm-tap-lab` | 已有 | 对局读数始终给出难度名称。 |
| `segmented-control-lab` | 已有 | 减少动效键自带开关文字。 |
| `sliding-puzzle-lab` | 已有 | `#level-info` 显示档位名称和拼图规格。 |
| `sokoban-lab` | 已有 | 关卡读数给出关名、箱数及目标点数。 |
| `split-pane-lab` | 已有 | 吸附刻度键和读数均给出开关状态。 |
| `spotlight-lab` | 已修 | 曲线切换提示会被光斑反馈覆盖，给线性、平滑和陡峭三键加标记。 |
| `spreadsheet-formula-lab` | **待修** | 引用高亮键文字固定，无引用时无法从表格判断是否启用。 |
| `stepper-lab` | 已有 | 减少动效键自带开关文字。 |
| `sticky-footer-lab` | **待修** | 切换预设后操作提示会被覆盖，正文高度无法直接表示所选档位。 |
| `studio-project-workbench` | 已有 | 底部输出区与检查器分别显隐，布局同步变化。 |
| `sudoku-race-lab` | 已有 | `#level-info` 明示题目名及难度。 |
| `switch-group-lab` | **待修** | 开关本身有滑块位移与状态文字，诊断区的延迟秒数键仍缺持续标记。 |
| `telehealth-lab` | **待修** | 科室键只有颜色，医生列表或所选医生无法区分「全部」与单科筛选。 |
| `tooltip-lab` | 已有 | 气泡可悬停键和读数都显示开关状态。 |
| `two-way-stroke-lab` | 已有 | 关卡说明写出图名、难度与边数。 |
| `vocabulary-lab` | **待修** | 主题与难度均只改变颜色，词数不能标识两组筛选。 |
| `whack-mole-lab` | 已有 | 对局信息写出当前难度及网格规格。 |

## 验证记录

- 修复前后各扫描 364 个入口。表单、触控和媒体的目标标识及数量一致，五类候选均未出现新入口。触控共测 5,584 次，最小宽度和高度均为 44px。另复测第八组的 29 个入口，1,254 次目标检查、11,286 个采样点全部命中。
- 在 320px 深色、390px 浅色、768px 浅色、1280px 深色下对照修复前后的标题文字，字号、字重、颜色、宽高一致。另测时间线方向键居中、画质菜单、命令面板首尾、三个滑杆的标签聚焦和键盘读数。行程倍率在减少动效下按原设计禁用，切回常规动效后验证调节。两页开关分别验证常规和减少动效，开关组另验页内减少动效及六次 500ms 步进。
- [选中信号专项](../scripts/verify-demo-signals.py)逐页执行原有事件处理，在 320、390、768、1280px 的浅深主题分别检查 20 页、24 组，共 192 组次。切换前后同时核对 ARIA 状态和可见标记。目录锚点由点击和滚动侦测驱动，不假定窄屏加载后已有当前项。
- [选中态夹具](../tests/helpers/selected-fixtures.mjs)同步手风琴、事件卡、开关组标题和租金及日期样本。[对比度断言](../tests/curated-selected-contrast.test.mjs)保留通用按钮覆盖，增加速度、边缘光、日型与树节点名称。核对对象键、映射展开及分段键追加后，夹具 208 个唯一键，必测清单 226 个唯一入口、597 条选择器，同一入口无重复选择器。
- 两组相关 Node 测试共 540 项通过，零失败、跳过或取消。浅色测得选中态文字 1,212 项，深色 1,207 项，低于 4.5∶1 的均为 0。静态取色仍有浅色 1 项、深色 6 项未解析，分别由插画标签和动态主题专项复核。`git diff --check` 通过。未执行完整 `check:fast`，未截图，未做视觉验收。

### 复测命令

使用已安装 Playwright 和 Firefox 的 Python 环境。浏览器命令支持 `--executable` 指定本机 Firefox。复测基线时，可给全库扫描传入 `--demos` 指向 `04b63f76` 的 Demo 目录。

```bash
python3 scripts/audit-demo-accessibility.py --json /tmp/ui-vault-65.json
python3 scripts/verify-demo-signals.py
python3 scripts/audit-demo-accessibility.py --eighth-group
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{curated-selected-contrast,curated-demos,demo-fields,demo-links,curated-button-states,button-family-completion,motion-button-states,motion-demo-shells,endfield-nav-tab,theme-studio-colors,component-families,field-lab,interaction-mechanisms,rare-interactions,liquid-orb-performance,liquid-orb,liquid-orb-unified,layout-motion-assets,demo-parameters,glass-materials}.test.mjs
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{motion-playground,practical-resources,preview-source,related-navigation}.test.mjs
git diff --check
```

## 第 66 批选中信号收尾

基线 `b5549db8`。沿用各页现有选中态规则和文字颜色，用 2px 下划线与 3px 偏移补充标记，不改焦点环和按钮尺寸。

| 入口 | 本批处理 |
| --- | --- |
| `spreadsheet-formula-lab` | 引用高亮与显示公式键在开启时标出文字，即使当前没有引用也能识别。 |
| `sticky-footer-lab` | 正文段数预设的标记跟随实际选择。 |
| `switch-group-lab` | 诊断区的延迟秒数键增加选中标记。保留设备开关的滑块和状态文字。 |
| `telehealth-lab` | 科室筛选直接标出当前科室或全部。 |
| `vocabulary-lab` | 主题和难度分别标记，保留原有模式指示条。 |

第 65 批确认的 25 个真实缺口累计修复 20 + 5 个，剩余 **0**。这里按同一批候选复核，不推断全库原始筛查命中数为零。

Firefox 专项覆盖 25 页、30 组，320、390、768、1280px 的浅深主题共 240 组次通过。原扫描器在 390、1280px 浅深环境复测最后 5 页，仍命中的仅为开关组已有滑块和状态文字的 div.sw。触控无缺口。Node 专项通过 397 项，失败 0 项，跳过 0 项，取消 0 项。

## 第 66 批六类交互与可读性复核

在 `b5549db8` 加上本批五页选中标记之后取样。沿用[原入口过滤规则](../scripts/audit-demo-accessibility.py)，扫描 `demos/components` 与 `demos/curated` 的 364 个单文件入口。排除跳转页 `liquid-orb-thinking-dialog` 和多文件页 `interaction-examples`、`workbench-system`。同一入口在每类只计一次，不跨类相加。

[新增探针](../scripts/demo_interactions.py)使用本机 Playwright Firefox，阻断外部请求和 Service Worker，启用触控与减少动效。在 320、390、1280 × 850 CSS px 的浅深主题采集 2,184 份页面数据。实际按键遍历使用 320 深、390 浅、1280 浅，分别记录 4,924、4,962、4,981 个 Tab 落点。390 浅另跑仓库锁定的 axe-core 4.10.3 角色和 ARIA 规则，以及零结果查询。探针只筛候选，人工核对角色、用途、焦点落点和控件联动。空状态、加载和弹层结论仅覆盖下列路径。

| 家族 | 原始候选 | 确认真缺口 | 首组修复 | 剩余真缺口 | 复扫候选 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 焦点顺序与可见性 | 22 | 4 | 0 | 4 | 22 |
| ARIA 误用 | 122 | 113 | 25 | **88** | 99 |
| 文字可读性 | 93 | 54 | 0 | 54 | 93 |
| 窄屏横向溢出 | 14 | 2 | 0 | 2 | 14 |
| 空状态或加载状态 | 2 | 2 | 0 | 2 | 2 |
| 键盘陷阱 | 17 | 1 | 0 | 1 | 17 |

复扫列将 25 个修改入口的六模式新结果与同次扫描的 339 个未改入口合并。没有新增候选入口。焦点中心命中容易受浏览器滚动和过渡影响，表中保留初筛的瞬时命中，真缺口另看稳定后的几何与反馈。

### 选择依据与排除项

- **焦点**。检查大于零的 tabindex、隐藏控件、逆序、焦点样式不变和中心被遮挡。15 页自身没有明显样式变化，10 页出现几何疑点，交集 3 页。用实际 Tab、Shift+Tab、Esc 和多点命中复测。320px 的 `data-table-sortable` 最右排序按钮只有一部分露在内部滚动区，中心仍落在面板上。320、390px 的 `equal-height-lab` 卡片与 `stepper-lab` 数量框被粘性侧栏遮挡。1280px 的 `coupon-promo-lab` 运费、凑单提示框被粘性摘要遮挡。上述四页在键盘聚焦后持续复测仍能复现。
- **已有焦点反馈**。搜索、组合框、转移框、密码、数字、标签、公式和消息输入框由包裹层描边。树行、图块内部、滑块伪元素、曲线描边、主题单选相邻元素和玻璃球轨道手柄承担焦点反馈。`combobox-search` 离开输入框时折叠候选，方向键由输入框控制。`swipe-actions-list` 操作行在位移结束后露出按钮，`guitar-practice-lab` 时段键复测可见。
- **文字**。按渲染文本节点筛字号低于 12px（62 页）或跨行且行高不足 1.2 倍（38 页），重合 7 页。这是项目筛查阈值。仅行距命中的 31 页以短标题和展示字为主，未发现文字相叠。小字中排除圆环年份、排版海报、图标云、拖尾邮票、放大镜标本、加载器装饰编号、数据包图形简写和模拟截图内部样本共 8 页。其余 54 页包含实际操作提示、筛选计数、状态、读数、日期或数据标签，保留待修。没有按对比度或源码里出现的字号直接判定。
- **窄屏**。根滚动宽度超过可用宽度 1px 或顺序焦点控件伸出视口即筛出。`magic-bento-lab` 在 320px 实测整页 379px，多 59px。`popover-lab` 触发器初始横向范围为 278–410px，320、390px 下均越过舞台裁切边界。其余 12 页是局部滚动的表格、看板、时间尺、编辑区或选座区。排序按钮的键盘露出问题单列到焦点类。
- **空与加载**。全库找搜索、组合框、异步加载和忙碌分支，在 15 页实际输入无匹配词。`expandable-search` 与 `cascade-tree-lab` 分别播报零条和无匹配，但结果区留下空白，缺可见提示。组合框先显示本地加载再显示无匹配。另验成员骨架屏、五块加载看板、下拉刷新和进度队列，均能观察到忙碌、占位、进度或刷新文字。没有为无异步路径的页面要求加载态。
- **键盘陷阱**。17 页含 Tab 键处理，初始遍历实际阻止 Tab 的有 2 页。`coding-lab` 有退出说明，Esc 关闭缩进模式后能正反向离开。`multi-cursor-lab` 的 Tab 与 Shift+Tab 都插入空格，Esc 仅合并光标，之后两方向仍无法离开。其余分支检查菜单关闭、补全、表格提交与弹层退出，实测锚定面板、警告框、模态框、视频弹窗和两个工作台命令框可退出。可关闭的模态焦点循环按正常行为保留。

### ARIA 首组与剩余清单

122 个候选中，107 页在不支持命名的普通容器、段落或类似元素上写了名称。另有 6 页分别涉及表单冒充对话框、轮播条目角色冲突、缺行的 grid 和 3 页错误声明的菜单。axe 的 `incomplete` 逐项核对，不直接计作违规。

排除 9 页。`animated-breadcrumb` 展开时才创建菜单，实测 Enter 打开、Esc 返回。`breadcrumb-lab`、`dropdown-menu`、`liquid-orb`、`menu-button-lab`、`popover-lab`、`rare-interactions`、`select-lab` 的关联目标折叠时仍在 DOM。`cylinder-carousel` 已有基础角色，角色描述的读屏支持提示保留为人工项。

首组取原入口顺序中前 25 个已复核的命名或宿主角色冲突。保留独立配色、选中态、既有交互和播报通道，不给普通读数增加 Tab 停靠或自动播报。

| 入口 | 本批处理 |
| --- | --- |
| `animated-alert-banner`、`toast-stack` | 为通知容器提供命名分组，保留各条消息和关闭按钮。 |
| `animated-color-selector`、`color-picker-pro`、`glass-panel` | 色值复制键与当前材质的独立参数分别拥有组名。 |
| `animated-hero-section`、`file-tree`、`linked-activity-timeline` | 为客户示例、当前路径和图例提供分组。路径保留分隔和末段强调。 |
| `pull-to-refresh`、`spring-detent-slider`、`wave-reveal` | 刷新区、运动读数和晨光、星夜两套色板均使用原名称分组。 |
| `scroll-progress-indicator`、`theme-studio-page` | 文章与 CSS 令牌滚动区保留原焦点入口，增加命名 region。 |
| `mega-footer-section` | 把原尺寸与间距移到外层，footer 与 main 同级，保留原生页脚地标和 18 个链接。 |
| `morphing-modal` | 由外层承担 dialog、标题关联、显隐和焦点管理，内层保留原生 form 与提交事件。 |
| `angle-slider-lab`、`breakout-lab`、`cascade-tree-lab`、`collab-cursor-lab` | 分别命名角度步进键、挡板按钮、已选汇总和协作记录。 |
| `animated-beam-lab`、`compare-slider-lab` | 读数与舞台各自分组。原可聚焦舞台、内层 slider 与方向键保持独立。 |
| `character-mix-lab`、`chart-brush-lab`、`circular-text-lab` | 读数与选区统计保留文本子节点和原标签。 |
| `carousel-lab` | 六张幻灯片由 div 承载 group，保留标题、序号、角色描述与导航点状态。 |

复扫仍有两个已修入口触发提醒。`morphing-modal` 的 `aria-controls` 指向折叠对话框，已实测打开、取消、提交和返回触发器。`carousel-lab` 仍有角色描述兼容提示，已核对六个组的可访问名称和切换。两页原角色错误均已消除。由此原始候选减少 23 页，真缺口减少 25 页。未实测特定读屏软件发音。

剩余 **88** 页中，`floating-action-menu`、`hover-card-lab` 和 `navigation-menu-lab` 的 `aria-haspopup=true` 宣称菜单，实际对应普通动作按钮、group 和 region。`rhythm-tap-lab` 的 grid 缺少行。其余 84 页为命名误用，按入口名列出，均在 `demos/curated/` 下。

- `confetti-lab`、`connect-four-lab`、`count-up-lab`、`cursor-glow-lab`、`curved-loop-lab`、`electric-border-lab`、`email-thread-lab`、`evervault-card-lab`、`faceted-filter-lab`、`fitness-live-lab`、`flickering-grid-lab`、`flip-counter-lab`。
- `flow-graph-lab`、`fuzzy-text-lab`、`gantt-lab`、`glitch-text-lab`、`guided-tour-lab`、`guitar-practice-lab`、`hover-preview-list-lab`、`icon-cloud-lab`、`import-mapping-lab`、`interactive-grid-lab`、`kanban-drag-lab`、`lamp-glow-lab`。
- `lens-lab`、`link-preview-lab`、`logo-loop-lab`、`magnet-button-lab`、`magnetic-hover-lab`、`map-cluster-lab`、`masonry-lab`、`mental-math-lab`、`mention-completion-lab`、`merge-conflict-lab`、`message-motion-lab`、`moving-service-lab`。
- `neon-gradient-card-lab`、`noise-overlay-lab`、`number-merge-lab`、`packet-journey-lab`、`paddle-ball-lab`、`palette-context-lab`、`parallax-gallery-lab`、`particle-burst-lab`、`permission-matrix-lab`、`pinned-horizontal-scroll-lab`、`prescription-refill-lab`、`presence-lab`。
- `press-charge-lab`、`progress-bar-lab`、`pulse-rings-lab`、`rainbow-button-lab`、`retro-grid-lab`、`ripple-lab`、`scroll-velocity-lab`、`search-suggest-lab`、`seat-map-lab`、`shimmer-button-lab`、`skeleton-load-lab`、`snake-lab`。
- `sokoban-lab`、`sparkles-lab`、`split-text-lab`、`spotlight-lab`、`spreadsheet-formula-lab`、`spring-drawer-lab`、`star-border-lab`、`sticky-card-stack-lab`、`sticky-scrollytelling-lab`、`text-pressure-lab`、`tilt-lab`、`tracing-beam-lab`。
- `translation-lab`、`true-focus-lab`、`tweet-card-lab`、`undo-history-lab`、`video-dialog-lab`、`vocabulary-lab`、`vortex-lab`、`week-schedule-lab`、`whiteboard-freehand-lab`、`wizard-lab`、`wobble-card-lab`、`word-rotate-lab`。

### 第 66 批复测

- [ARIA 专项](../scripts/verify-demo-aria.py)在 320、390、768、1280px 浅深主题检查 25 页共 200 页次。另用原扫描器检查 25 页，390、1280px 浅深主题共 444 次非按钮触控测量，最小边 44px，零缺口。选中信号专项复跑 240 组次通过。
- [夹具](../tests/helpers/selected-fixtures.mjs)在原键内补轮播分组与导航点、告警角色与关闭名称、当前色与复制名称。合并前半批两个夹具的改动。检查对象字面量、展开项、`Object.fromEntries` 与 21 页分段按钮追加，仍为 208 个唯一夹具键、226 个唯一必测入口和 597 条选择器，同入口无重复。
- Node 两组专项分别通过 508 和 61 项，失败、跳过、取消均为 0。选中态浅色 1,212 项、深色 1,207 项，低于 4.5∶1 均为 0。静态未解析仍为浅色 1 项、深色 6 项，保留原插画与动态主题专项。`git diff --check` 通过。未跑完整 `check:fast`，未截图，未进行视觉验收。

使用已有 Playwright Firefox，可用 `--executable` 指定本机路径。全库复测当前工作区用下列命令，基线另用 `--demos` 指向首组修改前的 Demo 目录。

```bash
python3 scripts/audit-demo-accessibility.py --interactions --json /tmp/ui-vault-66.json
python3 scripts/verify-demo-aria.py
python3 scripts/verify-demo-signals.py
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{curated-selected-contrast,curated-demos,demo-fields,demo-links,curated-button-states,button-family-completion,motion-button-states,motion-demo-shells,endfield-nav-tab,theme-studio-colors,component-families,field-lab,interaction-mechanisms,rare-interactions,liquid-orb-performance,liquid-orb,liquid-orb-unified,layout-motion-assets,demo-parameters,glass-materials,modal-dialog-lab,magic-bento-lab,vocabulary-lab}.test.mjs
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{motion-playground,practical-resources,preview-source,related-navigation}.test.mjs
git diff --check
```
