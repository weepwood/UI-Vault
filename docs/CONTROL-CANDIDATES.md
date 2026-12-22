# UI Vault 现有滑块接入清单

基线 `4c88969`。以 2026-12-19 的目录为准，对本地预览中含字面量 `type="range"` 且当时没有主站字段的 134 个 ID 分类。117 项为精选草稿。这里统计的是资产，不是滑块数。动态生成的控件可能漏检。所有后续建议都需要打开具体示例再验证。

本轮 22 项已接入，另外 112 项保留原体验。其中先看 22 项相近的视觉与布局组件，再看 39 项其他动效。17 项要拆分业务和样式，34 项建议留在原示例。后两组不计入可直接接入的目标。

## 调参与导出约定

- 已接入表格列出可导出的主站字段，其他表格列出源码中的滑块 ID。名称含插值的行表示模板。主站搜索资产 ID 后可定位示例。
- 主站实时应用，原生滑块在提交更改时回读。已有未应用的主站编辑优先。下载保存面板编辑值。配色、种子、静态相位等显式字段随文件保存，滚动位置、指针、播放时钟和业务内容不随文件保存。
- 速度 100% 对应原生 1 倍，0% 保持静止。卡片缩放用千分比，涡流漂移用万分比。导出光流时保存选定相位，调整后暂停。Frame Lab 只接入自适应画布的间距和内边距。玻璃组件仍保留系统减少透明度和渲染失败时的降级。
- 每项验收先检查默认值、边界和单位，再切换预设，独立打开下载文件比对原生控件，最后重置并检查双向同步。接入不改变精选评审阶段。

## 已接入（22）

| 资产 ID | 示例 | 导出字段 | 分组 |
|---|---|---|---|
| `dither-background` | 抖动点阵背景 | 点阵格距、波纹流速 | 背景特效 |
| `heatwave-background` | 热浪背景 | 热环流速、指针热量 | 背景特效 |
| `luminous-flow-field` | 光流场 | 光色、流线数量、弯曲幅度、静态相位、沿线光点、显示内容层 | 背景特效 |
| `meteors-background` | 流星背景 | 流星密度 | 背景特效 |
| `flickering-grid-lab` | 在线闪烁网格 | 方格尺寸、网格间距、闪烁概率、最高不透明度、色相 | 背景特效 |
| `interactive-grid-lab` | 在线互动网格 | 网格尺寸、扩散半径、亮度保留率、色相 | 背景特效 |
| `vortex-lab` | 在线涡流背景 | 粒子数量、旋转速度、径向漂移、尾迹淡出、色相 | 背景特效 |
| `sparkles-lab` | 在线星光粒子 | 星点数量、闪烁速度、星点尺寸、色相 | 背景特效 |
| `parallax-gallery-lab` | 在线视差画廊 | 视差距离 | 滚动与视差 |
| `pinned-horizontal-scroll-lab` | 在线钉住横滚 | 滚动距离系数 | 滚动与视差 |
| `scroll-snap-lab` | 在线滚动吸附 | 衰减、吸附距离 | 滚动与视差 |
| `scroll-velocity-lab` | 在线速度感应字带 | 基准速度、滚动增益、字号 | 滚动与视差 |
| `scroll-velocity-marquee` | 滚动速度跑马灯 | 基准速度、滚动增益 | 滚动与视差 |
| `sticky-card-stack-lab` | 在线粘性堆叠卡片 | 缩小比例、暗化、上移 | 滚动与视差 |
| `sticky-scrollytelling-lab` | 粘性视觉 | 吸顶距离、段落高度 | 滚动与视差 |
| `directional-material-swatch` | 方向性材质 | 材质、粗糙度、各向异性、纹理方向、颗粒、光源 X、光源 Y、边缘光 | 材质效果 |
| `noise-overlay-lab` | 在线噪点覆层 | 颗粒、不透明度 | 材质效果 |
| `refractive-glass-panel` | 玻璃浮层 | 模式、折射强度、边缘、磨砂、染色、偏移 | 材质效果 |
| `animated-breadcrumb` | 动效面包屑 | 容器宽度 | 布局组件 |
| `editorial-composition-study` | 构图标本 | 构图、色板、种子、边距、密度、辅助线 | 布局组件 |
| `frame-design-lab` | Frame Lab | 布局间距、布局内边距 | 布局组件 |
| `text-generate-effect` | 文字生成揭示 | 逐词间隔 | 逐词揭示 |

## 下一批（22）

| 资产 ID | 示例 | 原生滑块 | 处理依据 |
|---|---|---|---|
| `retro-grid-lab` | 在线复古网格 | speed、tilt、cell、horizon、hue | 修正色相 315 与 260 起步、步长 2 的冲突，验证地平线 |
| `lamp-glow-lab` | 在线台灯光晕 | angle、width、glow、hue、rise、intro | 分离光锥形状与入场回放，兼顾减少动效 |
| `electric-border-lab` | 在线电光边框 | chaos、speed、strokeW、radius、hue | 边框宽度与圆角联调，测试极值裁切和暂停 |
| `neon-gradient-card-lab` | 在线霓虹渐变卡 | rotate、hueA、hueB、bw、radius | 边框宽度与圆角联调，测试极值裁切和暂停 |
| `star-border-lab` | 在线星光边框 | travel、starLen、thick、hue | 边框宽度与圆角联调，测试极值裁切和暂停 |
| `evervault-card-lab` | 在线加密卡 | tick、glowR、cell | 光斑尺寸可保存，指针坐标保持临时 |
| `spotlight-lab` | 在线指针光斑 | radius-slider、strength-slider | 光斑尺寸可保存，指针坐标保持临时 |
| `logo-loop-lab` | 在线 Logo 轮播 | speed、gap、size | 保持循环相位，间距与字号变化后重新测量轨道 |
| `marquee-lab` | 在线走马灯 | speed-slider | 保持循环相位，间距与字号变化后重新测量轨道 |
| `parallax-lab` | 在线分层视差 | progress-slider、scale-slider | 只保存缩放或吸顶偏移，排除滚动位置 |
| `sticky-sidebar-lab` | 在线粘性侧栏 | scroll-slider、offset-slider | 只保存缩放或吸顶偏移，排除滚动位置 |
| `scroll-area-lab` | 在线自定义滚动区域 | minThumbRange、hideDelayRange | 拆开滚动进度与视觉参数，验证键盘滚动 |
| `tracing-beam-lab` | 在线追踪光束 | beamW、hue、trigger | 拆开滚动进度与视觉参数，验证键盘滚动 |
| `adjustable-property-inspector` | 属性检查器 | radius、padding | 单独限定样例的间距或圆角作用域 |
| `desktop-shell-lab` | Desktop Shell | roundness | 单独限定样例的间距或圆角作用域 |
| `gr8r-task-workbench` | 任务工作台 | radius | 单独限定样例的间距或圆角作用域 |
| `avatar-group-lab` | 在线头像组 | max-range | 校验窄屏折叠和溢出计数 |
| `month-calendar-lab` | 日历月视图 | maxLanes | 校验窄屏折叠和溢出计数 |
| `flip-grid-lab` | FLIP 网格重排 | duration、stagger | 动画期间重排需能中断 |
| `gantt-lab` | 甘特图 | dayWidth | 刻度变化后保持拖拽位置与时间映射 |
| `week-schedule-lab` | 周视图日程 | hourHeightRange | 刻度变化后保持拖拽位置与时间映射 |
| `virtual-scroll-lab` | 虚拟滚动长列表 | rowHeight、overscan | 行高变化时固定可视区首行，限制预渲染数量 |

## 后续动效（39）

| 资产 ID | 示例 | 原生滑块 | 处理依据 |
|---|---|---|---|
| `animated-beam-lab` | 在线连线光束 | speed、curvature、pulse、strokeW | 限制绘制数量与帧开销，排除粒子瞬态 |
| `icon-cloud-lab` | 在线图标云 | count、radius、speed、chipSize | 限制绘制数量与帧开销，排除粒子瞬态 |
| `particle-burst-lab` | 在线粒子迸溅 | count-slider、gravity-slider、speed-slider、max-slider | 限制绘制数量与帧开销，排除粒子瞬态 |
| `confetti-lab` | 在线撒花按钮 | count、velocity、gravity、spread、life | 限制绘制数量与帧开销，排除粒子瞬态 |
| `carousel-lab` | 在线轮播 | interval-slider、resume-slider | 检查重播、定时器清理和暂停 |
| `count-up-lab` | 在线数字滚动 | duration-slider | 检查重播、定时器清理和暂停 |
| `message-motion-lab` | 消息动效 | duration | 检查重播、定时器清理和暂停 |
| `presence-lab` | 在线进退场状态机 | dur | 检查重播、定时器清理和暂停 |
| `skeleton-load-lab` | 在线骨架屏 | timeout-slider、stagger-slider | 检查重播、定时器清理和暂停 |
| `circular-text-lab` | 在线圆环文字 | rotate、radius、fontSize、gap | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `curved-loop-lab` | 在线曲线字带 | bend、speed、fontSize | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `fuzzy-text-lab` | 在线毛边文字 | base、hoverMax、update、fontSize | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `glitch-text-lab` | 在线故障文字 | intensity、slices、interval | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `split-text-lab` | 在线拆字入场 | staggerRange、durationRange、blurRange、riseRange | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `text-pressure-lab` | 在线文字压力 | radius、maxW、gain | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `true-focus-lab` | 在线焦点框 | interval、blur、hue | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `typewriter-lab` | 在线打字机 | type-slider、delete-slider、hold-slider、gap-slider、cursor-slider | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `word-rotate-lab` | 在线词语轮换 | interval | 字形尺寸与动画时间分开，检查长文案和减少动效 |
| `cursor-glow-lab` | 在线光标光晕 | haloEase、glowR、hue | 悬停参数与指针状态分离，补键盘路径 |
| `hover-preview-list-lab` | 在线悬停预览列表 | damping、sceneDelay | 悬停参数与指针状态分离，补键盘路径 |
| `lens-lab` | 在线放大镜 | zoom、size | 悬停参数与指针状态分离，补键盘路径 |
| `magnet-button-lab` | 在线磁吸按钮 | strength、ease、zoneR、parallax | 悬停参数与指针状态分离，补键盘路径 |
| `magnetic-hover-lab` | 在线磁吸悬停 | strength-slider、radius-slider | 悬停参数与指针状态分离，补键盘路径 |
| `magnetic-view-switcher` | 磁吸切换 | strength | 悬停参数与指针状态分离，补键盘路径 |
| `tilt-lab` | 在线指针倾斜 | angle-slider、depth-slider | 悬停参数与指针状态分离，补键盘路径 |
| `inertia-throw-lab` | 惯性抛掷 | friction、bounce、elastic | 阻尼与惯性需限定稳定区间并支持中断 |
| `spring-bounce-lab` | 在线弹性回弹 | stiffness-slider、damping-slider | 阻尼与惯性需限定稳定区间并支持中断 |
| `spring-cursor-lab` | 弹簧光标跟随 | stiffness、damping、ring-size | 阻尼与惯性需限定稳定区间并支持中断 |
| `spring-drawer-lab` | 在线弹性抽屉 | fling | 阻尼与惯性需限定稳定区间并支持中断 |
| `wobble-card-lab` | 在线波动卡 | stiff、damp、tilt、depth | 阻尼与惯性需限定稳定区间并支持中断 |
| `press-charge-lab` | 在线长按蓄力 | charge-slider、threshold-slider、decay-slider | 分离时长和触发状态，恢复参数不触发操作 |
| `pulse-rings-lab` | 在线脉冲光环 | interval、speed、width、hue | 分离时长和触发状态，恢复参数不触发操作 |
| `rainbow-button-lab` | 在线彩虹按钮 | rotate、bw | 分离时长和触发状态，恢复参数不触发操作 |
| `ripple-lab` | 在线指针涟漪 | expand-slider、fade-slider、max-slider | 分离时长和触发状态，恢复参数不触发操作 |
| `shimmer-button-lab` | 在线流光按钮 | sweep、band、hue | 分离时长和触发状态，恢复参数不触发操作 |
| `isometric-icon-lab` | 在线等距图标 | strokeRange | 核对线宽单位、缩放与图标边界 |
| `link-preview-lab` | 在线链接预览 | openDelay、closeDelay、cardWidth | 浮层偏移或延迟需覆盖翻转、焦点和关闭 |
| `popover-lab` | 在线浮层面板 | offsetRange | 浮层偏移或延迟需覆盖翻转、焦点和关闭 |
| `tooltip-lab` | 在线工具提示 | show-delay、hide-delay | 浮层偏移或延迟需覆盖翻转、焦点和关闭 |

## 需拆分（17）

| 资产 ID | 示例 | 原生滑块 | 处理依据 |
|---|---|---|---|
| `anchor-nav-lab` | 在线锚点导航 | pos-slider、act-slider | 锚点阈值与滚动位置分离 |
| `chart-brush-lab` | 图表框选刷选 | start-range、end-range、handle-width、brush-opacity | 只考虑遮罩、手柄或热度透明度，排除选区及内容 |
| `image-crop-lab` | 图片裁剪 | dimRange | 只考虑遮罩、手柄或热度透明度，排除选区及内容 |
| `pivot-table-lab` | 数据透视表 | heatAlpha | 只考虑遮罩、手柄或热度透明度，排除选区及内容 |
| `day-night-lab` | 在线昼夜交替 | time-slider | 昼夜时刻与自动播放时钟分离 |
| `design-recipe-lab` | 设计配方实验室 | value、material-opacity、material-radius | 拆分主题参数、示例值和各自的导出格式 |
| `theme-studio-page` | 主题定制台 | hueRange、volRange | 拆分主题参数、示例值和各自的导出格式 |
| `drop-upload-lab` | 拖放上传 | max-size、concurrency、speed | 排除业务限制，单独评估模拟速度或拖拽反馈 |
| `kanban-drag-lab` | 看板拖拽 | wipRange、ghostRange、scrollRange | 排除业务限制，单独评估模拟速度或拖拽反馈 |
| `flip-counter-lab` | 在线计数翻牌 | step | 确认步进对计数值和翻牌动画的作用 |
| `flow-graph-lab` | 流程图节点连线 | snapRadius | 吸附与聚类改变结果，需验证场景一致性 |
| `map-cluster-lab` | 地图标记聚类 | clusterRadius | 吸附与聚类改变结果，需验证场景一致性 |
| `multi-cursor-lab` | 代码编辑多光标 | fontSize | 保留字体样式，排除编辑内容与历史 |
| `rich-text-toolbar-lab` | 富文本工具栏 | historyRange、fontRange | 保留字体样式，排除编辑内容与历史 |
| `prize-wheel-lab` | 抽奖转盘 | pityRange、durRange | 时长可以独立配置，抽奖规则不纳入 |
| `screenshot-beautify-lab` | 在线截图美化 | paddingRange、radiusRange、shadowRange | 只评估外观与笔刷参数，排除图片及笔迹 |
| `whiteboard-freehand-lab` | 白板手绘 | sizeRange、smoothRange | 只评估外观与笔刷参数，排除图片及笔迹 |

## 保留原控件（34）

| 资产 ID | 示例 | 原生滑块 | 处理依据 |
|---|---|---|---|
| `activity-rings-lab` | 健身活动环 | goal-${metric.id} | 用户目标、成本或业务试算输入 |
| `car-maintenance-lab` | 汽车保养 | mileageRange | 用户目标、成本或业务试算输入 |
| `eyewear-lab` | 在线配镜 | faceWidth | 用户目标、成本或业务试算输入 |
| `housekeeping-lab` | 家政保洁 | areaRange | 用户目标、成本或业务试算输入 |
| `moving-service-lab` | 搬家服务 | distRange | 用户目标、成本或业务试算输入 |
| `renovation-lab` | 装修报价 | areaRange | 用户目标、成本或业务试算输入 |
| `secondhand-inspection-lab` | 二手验机 | concessionRange | 用户目标、成本或业务试算输入 |
| `smart-home-lab` | 智能家居场景 | simspeed、tariff | 用户目标、成本或业务试算输入 |
| `wedding-planning-lab` | 婚礼策划 | totalBudget | 用户目标、成本或业务试算输入 |
| `audio-waveform-lab` | 音频波形选区 | viewScroll、zoomRange | 视口位置、播放进度或对比位置 |
| `frozen-panes-lab` | 在线冻结窗格 | pos-x、pos-y | 视口位置、播放进度或对比位置 |
| `packet-journey-lab` | 在线请求旅程 | timeline | 视口位置、播放进度或对比位置 |
| `podcast-queue-lab` | 播客播放队列 | seek、simspeed | 视口位置、播放进度或对比位置 |
| `sticky-footer-lab` | 在线粘性页脚 | scroll-slider | 视口位置、播放进度或对比位置 |
| `video-dialog-lab` | 在线视频弹窗 | seek | 视口位置、播放进度或对比位置 |
| `video-timeline-lab` | 视频时间轴 | zoomRange | 视口位置、播放进度或对比位置 |
| `visual-comparison-slider` | 前后对照滑杆 | reveal | 视口位置、播放进度或对比位置 |
| `collab-cursor-lab` | 协作文档光标 | latency、speed | 模拟延迟、加载策略或业务响应 |
| `combobox-lab` | 在线组合框 | latencyRange | 模拟延迟、加载策略或业务响应 |
| `inline-edit-lab` | 内联编辑 | save-delay、undo-window | 模拟延迟、加载策略或业务响应 |
| `multi-step-form-lab` | 分步表单 | ctlDelay | 模拟延迟、加载策略或业务响应 |
| `order-timeline-lab` | 订单状态时间线 | delay-range | 模拟延迟、加载策略或业务响应 |
| `permission-matrix-lab` | 权限矩阵 | save-delay | 模拟延迟、加载策略或业务响应 |
| `progress-bar-lab` | 在线进度条 | throttle-slider | 模拟延迟、加载策略或业务响应 |
| `search-suggest-lab` | 搜索建议 | debounce、latency、limit | 模拟延迟、加载策略或业务响应 |
| `select-lab` | 在线选择器 | timeoutRange | 模拟延迟、加载策略或业务响应 |
| `color-picker-lab` | 在线颜色选择 | slider-'+ch.key+' | 选取的颜色本身是工具输出 |
| `color-picker-pro` | 自定义取色器 | hue、alpha | 选取的颜色本身是工具输出 |
| `diff-viewer-lab` | 双栏差异对比 | ctxRange | 查询范围、输入约束或历史策略 |
| `faceted-filter-lab` | 组合筛选 | heat-range、opt-debounce | 查询范围、输入约束或历史策略 |
| `mention-completion-lab` | 提及补全 | maxRange | 查询范围、输入约束或历史策略 |
| `price-range-lab` | 价格区间双滑杆 | gapRange | 查询范围、输入约束或历史策略 |
| `tag-input-lab` | 在线标签输入 | maxlen-range、maxcount-range | 查询范围、输入约束或历史策略 |
| `undo-history-lab` | 撤销历史面板 | mergeWindow、historyLimit | 查询范围、输入约束或历史策略 |
