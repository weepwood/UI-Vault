# 动效组件库（Motion Components）

「动效组件库」资产（已收录十八批，共 80 个；另有「整页模式」资产单列于文末，不计入此数）：把在网上看到并喜欢的交互组件，用原生 HTML/CSS/JavaScript **原创实现**收进 UI-Vault，
用于个人展示与跨项目复用。每个组件都是自包含单文件 Demo，可在工作台直接预览、复制源码，
并附一段可粘贴给 AI 的复刻提示词——凭提示词就能让 AI 在任何项目里重新生成等效组件。

交互形态的灵感来源：第一、二批是 [beUI Motion 组件页](https://beui.dev/components/motion)，
第三批是 Magic UI、React Bits、Cult UI 等来源，第四批是 Aceternity、shadcn/ui、Magic UI、Uiverse 与 GitHub 贡献图，第五批是 beUI 免费核心库的剩余组件与 shadcn/ui 数据表格/日历形态（见 [设计来源索引](DESIGN-SOURCES.md)）；
**只参考交互形态，不复制其源码**。全部代码、文案与样例数据为本仓原创，资产许可标注「原创示例」。

## 第一批组件（2026-12-06，共 12 个）

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 磁吸按钮 | `demos/components/magnetic-button/index.html` | 指针靠近被吸附，离开后欠阻尼弹簧回位 |
| 图标坞放大 | `demos/components/dock-magnifier/index.html` | macOS 式邻近放大，距离越近图标越大 |
| 无限跑马灯 | `demos/components/marquee-loop/index.html` | 两组内容首尾相接无缝滚动，悬停暂停、三档调速 |
| 3D 倾斜卡片 | `demos/components/tilt-card/index.html` | 指针驱动透视倾斜与跟随高光，方向键可调 |
| 形变弹窗 | `demos/components/morphing-modal/index.html` | 按钮原地展开为弹窗面板，焦点自动进入并归还 |
| 通知堆叠 | `demos/components/toast-stack/index.html` | 多条通知收起成一摞，悬停/聚焦展开逐条处理 |
| 数字计数动画 | `demos/components/animated-counter/index.html` | 进入视口才滚动计数，easeOutExpo 缓动收尾 |
| 文字分段揭示 | `demos/components/split-text-reveal/index.html` | 标题逐字从遮罩上浮，副文案逐段淡入 |
| 滚轮选择器 | `demos/components/wheel-picker/index.html` | iOS 式惯性滚轮，scroll-snap 原生吸附 |
| 弹性手风琴 | `demos/components/bouncy-accordion/index.html` | grid 行高 + 过冲曲线展开，一次只开一项 |
| 头像组 | `demos/components/avatar-group-motion/index.html` | 重叠头像悬停展开，溢出人数收进计数徽章 |
| 主题切换开关 | `demos/components/theme-toggle-motion/index.html` | 日月图标形变切换，预览区配色同步过渡 |

## 第二批组件（2026-12-06，共 12 个）

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 底部抽屉 | `demos/components/bottom-sheet/index.html` | 拖拽把手多档吸附，遮罩同步淡入 |
| 动效分页 | `demos/components/animated-pagination/index.html` | 当前页指示胶囊滑动，内容滑入替换 |
| 下拉刷新 | `demos/components/pull-to-refresh/index.html` | 拉动阻尼、释放触发、加载完成反馈 |
| 点赞粒子按钮 | `demos/components/like-particle-button/index.html` | 点按粒子迸发、计数弹跳 |
| 拖拽排序列表 | `demos/components/sortable-drag-list/index.html` | 指针拖拽让位，键盘可逐位排序 |
| 滑动操作列表 | `demos/components/swipe-actions-list/index.html` | 横滑露出归档/删除，删除两步确认 |
| 长按确认按钮 | `demos/components/hold-to-confirm-button/index.html` | 长按进度填充，松手回退防误触 |
| 状态切换按钮 | `demos/components/action-swap-button/index.html` | 图标文字形变互换，一键两态 |
| 自适应步骤器 | `demos/components/adaptive-stepper/index.html` | 步骤推进，连接线按比例生长 |
| 展开搜索框 | `demos/components/expandable-search/index.html` | 图标点击展开输入，失焦自动收起 |
| 悬浮动作菜单 | `demos/components/floating-action-menu/index.html` | FAB 展开子动作，交错入场 |
| 通知徽章 | `demos/components/notification-badge-pop/index.html` | 数字变化弹跳，99+ 与点状两形态 |

## 第三批组件（2026-12-06，共 10 个）

灵感来自 Magic UI、React Bits、Cult UI 的代表组件（许可证分级见 [设计来源索引](DESIGN-SOURCES.md)），全部原创实现。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 流光边框卡片 | `demos/components/border-beam-card/index.html` | 光束沿边框巡游，速度三档可调、可暂停 |
| 流星背景 | `demos/components/meteors-background/index.html` | 流星随机斜划深色横幅，密度可调 |
| 聚光灯卡片 | `demos/components/spotlight-card/index.html` | 光斑跟随指针照亮特性卡，焦点时回中心 |
| 灵动岛通知 | `demos/components/dynamic-island/index.html` | 顶部胶囊按事件弹性展开，自动收回 |
| 文字解码揭示 | `demos/components/decrypted-text/index.html` | 标题从乱码逐字锁定成真文 |
| 轨道环绕 | `demos/components/orbiting-circles/index.html` | 图标沿双层轨道反向环绕并保持正立 |
| 列表逐项入场 | `demos/components/animated-list-feed/index.html` | 条目交错浮现，新项从顶部滑入 |
| 文字流光 | `demos/components/shine-text/index.html` | 高光周期性扫过标题文字，可暂停/调速 |
| 便当网格 | `demos/components/bento-grid-layout/index.html` | 大小功能格拼成信息墙，面积即主次 |
| 模糊淡入揭示 | `demos/components/blur-fade-reveal/index.html` | 内容滚入视口时从模糊中浮现，只播一次 |

## 第四批组件（2026-12-06，共 10 个）

灵感来自 Aceternity、shadcn/ui、Magic UI、Uiverse 的代表组件与 GitHub 贡献图，全部原创实现；同轮还对已有组件做了一次证据驱动的审计修复（流星隐藏暂停、三处进度填充改 scaleX、滑动列表补逐行 aria-label 等，详见仓库外报告 ROUND4-REPORT）。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 光束背景 | `demos/components/background-beams/index.html` | 光段沿 SVG 曲线错峰流动，可暂停 |
| 眩光悬停卡片 | `demos/components/glare-hover/index.html` | 斜向高光随指针角度扫过，卡片不倾斜 |
| 文字生成揭示 | `demos/components/text-generate-effect/index.html` | 整段文案逐词从模糊中浮现 |
| 人物头像悬停提示 | `demos/components/animated-tooltip-people/index.html` | 姓名卡带弹性跟随一排头像 |
| 验证码输入 | `demos/components/otp-input/index.html` | 分格输入、粘贴分发、自动跳格 |
| 骨架屏 | `demos/components/skeleton-shimmer/index.html` | 微光扫过占位，内容淡入替换 |
| 贡献热力图 | `demos/components/calendar-heatmap/index.html` | 52 周活跃度五级色阶，方向键逐格 |
| 滚动进度指示 | `demos/components/scroll-progress-indicator/index.html` | 顶部进度条与百分比圆环同步 |
| 定价切换 | `demos/components/pricing-toggle/index.html` | 月/年切换，价格滚动、省额明示 |
| 评分星级 | `demos/components/rating-stars-motion/index.html` | 逐星弹性点亮，支持半星与键盘打分 |

## 第五批组件（2026-12-06，共 8 个）

灵感来自 beUI 免费核心库（MIT，仅作形态参考）的圆弧选择器、圆柱轮播、波浪揭示、文件树、预览轨道，shadcn/ui（MIT）数据表格与日历形态，以及 Magic UI 的网格渐变背景，全部原创实现；同轮还登记了 CalendarCN 与 Full Calendar 两个 MIT 外部参考（见 [设计来源索引](DESIGN-SOURCES.md)），并对 demos/effects 分区做了内容审查（aurora-field「42 种」说法核实准确：FX 22 + ENGINE_FX 20，无重复 id；continuous-progress-panel 的页面标题后缀为双语变体，按先例不改）。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 圆弧选择器 | `demos/components/arc-picker/index.html` | 选项沿弧线排布，拖拽/滚轮/方向键切换，括号框罩住当前项 |
| 圆柱轮播 | `demos/components/cylinder-carousel/index.html` | 卡片围成 3D 圆柱内壁，旋转吸附，居中卡片最亮 |
| 波浪揭示 | `demos/components/wave-reveal/index.html` | 彩色波浪从按钮处扩散扫过，两屏配色方案切换 |
| 文件树 | `demos/components/file-tree/index.html` | 文件夹弹性展开折叠，面包屑实时路径，完整键盘树导航 |
| 可排序数据表格 | `demos/components/data-table-sortable/index.html` | 列头升降序、搜索过滤、分页，行悬停读出汇总 |
| 日历选择器 | `demos/components/calendar-picker/index.html` | 月视图选日，今天高亮、过去置灰，方向键逐格移动 |
| 预览轨道 | `demos/components/preview-rail/index.html` | 缩略图轨道选中放大，大图交叉淡入，方向键与自动滚入 |
| 网格渐变背景 | `demos/components/gradient-mesh-background/index.html` | 四色光斑缓慢漂移融合，三套色板切换，可暂停 |

## 第六批组件（2026-12-06，共 3 个）

灵感来自 beUI 免费核心库（MIT，仅作形态参考）的共享布局背景、弹跳侧边栏与着色器背景，全部原创实现；同轮开启「整页模式」资产（见文末单列章节），并对 demos/layouts 分区做了内容审查（editor-shell 的四种设计语言、键盘与窄屏行为经代码核实与说明一致，全分区无过渡动画故 reduced-motion 无对象；warm-workbench 的色值/尺寸与 DESIGN 逐项对得上，过渡均有减少动效覆盖；其 href="#" 示例导航属已知的镜像/示例页占位导航待决策项，本轮备案不改）。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 共享布局背景 | `demos/components/shared-layout-background/index.html` | 一个高亮背景在选项之间滑动，段控与菜单共用同一机制 |
| 弹跳侧边栏 | `demos/components/bounce-sidebar/index.html` | 弹性展开收起的图标侧边栏，菜单项交错入场 |
| 着色器背景 | `demos/components/shader-background/index.html` | WebGL 流动光场背景，带 WebGL/动效/可见性四级降级链 |

## 第七批组件（2026-12-06，共 4 个）

灵感来自 beUI 免费核心库（MIT，仅作形态参考）的颜色选择、日期范围、范围滑杆与图片查看组件，全部原创实现；同轮整页模式第二弹上线（定价页区块，见文末单列章节），并对 demos/experiments 分区做了内容审查（结论见第九轮报告：63 个资产的文案与登记一致性全量核对，重点代码抽查了 WebGL/Canvas 类实验的暂停与降级）。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 动效颜色选择器 | `demos/components/animated-color-selector/index.html` | 色板展开逐个入场，弹性标记滑向选中色，三种色值点按复制 |
| 日期范围选择 | `demos/components/date-range-picker/index.html` | 双月点选起止、悬停预览高亮带、快捷预设整周整月 |
| 弹性范围滑杆 | `demos/components/elastic-range-slider/index.html` | 拖拽拇指按速度弹性拉伸，气泡滞后跟随，松手吸附刻度 |
| 图片查看器 | `demos/components/image-viewer-lightbox/index.html` | 缩略图开大图，滚轮缩放、拖拽平移，方向性切换入场（图为生成 SVG） |

## 第八批组件（2026-12-06，共 3 个）

灵感来自 beUI 免费核心库（MIT，仅作形态参考）的取色器、多选与可搜索下拉组件，全部原创实现；同轮整页模式第三弹上线（仪表盘总览页，见文末单列章节），并对 demos/curated 分区做了内容审查（6 个手工精选实验的登记、TUNING 注释、来源标注与 tuningPoints 落点逐项核对，零缺陷需修复；curationStage 维持 draft 不动，见第十轮报告）。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 自定义取色器 | `demos/components/color-picker-pro/index.html` | 饱和度面板拖拽取色、色相/透明度滑杆、屏幕吸管，四格式点按复制（与动效颜色选择器分工：自由取色 vs 预设色板） |
| 多选标签输入 | `demos/components/multi-select-tags/index.html` | 输入过滤成标签，增删动效、超量折叠计数，键盘全程可达 |
| 可搜索下拉选择 | `demos/components/combobox-search/index.html` | 单选 combobox：输入过滤、匹配高亮、键盘导航与空态（与展开搜索框分工：选值 vs 搜索入口） |

## 第九批组件（2026-12-06，共 3 个）

灵感来自 beUI 免费核心库（MIT，仅作形态参考）的范围滑杆、加载器与警告横幅组件，全部原创实现；同轮整页模式第四弹上线（大型页脚区块，见文末单列章节），并对子项目分区（catalog/projects 全部 45 个 Project 与其 526 条资产）做了内容审查（登记完整性、本地预览文件存在性、来源/许可字段、标题一致性抽查全量核对，零缺陷需修复；3 条「缺 sourceUrl」命中经核实为 url/originRepo 字段变体、非缺失，见第十一轮报告）。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 波形滑杆 | `demos/components/range-slider-wave/index.html` | 拖拽时轨道隆起高斯波峰（拖速越快峰越高），气泡随波起伏，松手衰减落平（与弹性形变/离散停靠/滚轮选择共四种滑杆，DESIGN 有分工表） |
| 加载指示器集合 | `demos/components/loaders-collection/index.html` | 九种加载动效一页陈列选型，逐款标注适用场景并可单独复制片段（整页骨架占位去看骨架屏） |
| 动效警告横幅 | `demos/components/animated-alert-banner/index.html` | 页面内嵌四色横幅：入场收起动效、最多三条加队列补位、剩余时间计时冻结（与浮层 Toast 分工：同页强相关 vs 全局轻回执） |

## 第十批组件（2026-12-06，共 1 个）

第十二轮工作台 UX 专项的附带收录。同轮对 beUI 的 before-after-slider 做了去重裁决：其形态（双层对齐画面 + clip-path 裁切 + 可拖拽分隔线）与已有「前后对照滑杆」（visual-comparison-slider，原生 range 语义、含 0/50/100% 预设按钮）实质相同，**不重复收录**；Animated Collapsible 与已有高级设置披露、弹性手风琴同属 disclosure 类，亦不收。改收差异明确的书架组件：

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 书架 | `demos/components/bookshelf/index.html` | 八本书脊立在隔板上，悬停探头、点选抽出立起并同步下方简介，末本斜靠收尾（书单/收藏陈列形态，库内无同类） |

## 第十一批组件（2026-12-06，共 3 个）

第十四轮来源扫描（beUI 2026-12 月度更新、Magic UI 首页新推）新增的三个候选，本批全部实现：

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 卡片滑动牌堆 | `demos/components/swipe-deck/index.html` | 顶卡拖拽左右甩出做收藏/跳过裁决，底层卡放大补位，按钮与方向键等价，撤销可恢复（与列表横滑操作形态不同） |
| 航班座位图 | `demos/components/flight-seat-map/index.html` | 座舱 10 排 6 座分区定价选座，出口排与腿部空间标注，已选座位与选座费实时汇总（数据选择型，库内此前空白） |
| 抖动点阵背景 | `demos/components/dither-background/index.html` | Canvas 2D 逐格采样波纹场把渐变抖成颗粒点阵，密度/流速可调，离场自动暂停（与 WebGL 着色器背景分工：离散颗粒 vs 连续色场） |

## 第十二批组件（2026-12-06，共 1 个）

第十七轮 Heatwave 候选裁决：与既有四个背景类资产逐项比形态后差异成立（同心热环 + 热力分带 + 指针热痕/点击热波的热语义交互，库内无同形态），且可由 Canvas 2D 以与抖动点阵同级的成本原创实现，故收录（原版 React Bits 为 WebGL 实现，本仓未复制其源码）：

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 热浪背景 | `demos/components/heatwave-background/index.html` | 底部单点热源升起同心热环、热值量化 16 级走热力色带着色，指针移动留热痕、点击发出扩散热波（与着色器背景分工：专用热语义场 vs 通用光场；与抖动点阵分工：全幅色带 vs 单色颗粒） |

## 第十三批组件（2026-12-06，共 1 个）

第十八轮 Magic UI 文字效果候选裁决：Hyper Text 与文字解码揭示同形态、Blur In 与模糊淡入揭示同形态、Dia Text Reveal 与文字流光同属色带扫掠，均不收；Text Reveal 的「滚动进度连续擦洗、逐词点亮且可逆」在库内无同形态（模糊淡入是一次性触发、文字生成是时间轴播放），差异成立，故以原创实现收录：

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 滚动逐词揭示 | `demos/components/scroll-text-reveal/index.html` | 260vh 轨道 + sticky 钉住段落，滚动进度逐词组把文本从幽灵灰点亮到全文亮度，回滚反向熄灭（与模糊淡入分工：连续可逆擦洗 vs 一次性整块触发） |

## 第十四批组件（2026-12-06，共 1 个）

第十八轮裁决时已论证差异成立的 Magic UI Typing Animation（逐字打字 + 光标形态，库内无同类），第十九轮以原创实现收录：单 setTimeout 链 + 四态状态机驱动，标点处自动加停的变速节奏是与原版匀速打字的区别点：

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 打字机文本 | `demos/components/typing-text/index.html` | 3 句短语逐字打出（标点多停 360ms）、停留后快速删掉换下一句，竖条光标闪烁跟随（与文字生成分工：逐字输入过程 vs 逐词浮现终局；与文字解码分工：直接落字 vs 乱码锁定） |

## 第十五批组件（2026-12-06，共 1 个）

第二十轮完成 Text Highlighter 论证：Magic UI Highlighter（官方名 Text Highlighter，「模拟真人记号笔笔触的文字荧光笔」）与库内文字类资产逐项比形态——文字流光是光带扫过字形填充、扫完不留痕，滚动逐词揭示是透明度点亮的「揭示」，文字生成/解码/打字机动的都是文本出现过程；本组件文本一开始就在场，动的是文字背后一层独立的手绘标注且画完留存，库内无同形态，差异成立，以原创实现收录（未用其 rough-notation 依赖，路径生成与描画均为本仓实现）：

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 荧光笔标亮 | `demos/components/text-highlighter/index.html` | 文案入场后四处短语被逐个画出批注：涂抹/下划线/圈选/删除线，固定种子抖动的 SVG 笔触画在文字背后并留存（与文字流光分工：字形填充扫光 vs 背后标注层；与滚动逐词揭示分工：揭示文本 vs 标注文本） |

## 第十六批组件（2026-12-06，共 3 个）

第二十七轮来源扫描（beUI / Magic UI / React Bits / shadcn/ui / Uiverse / GitHub）后收录：React Bits 的 Split Flap Text 与 Circular Text、Magic UI 的 Scroll Based Velocity 三个形态与库内逐项比对差异成立（论证见各 DESIGN.md），全部原创实现；同轮 beUI 本体补登记为外部参考资产（此前只有分组件 sourceUrl 引用、未建参考登记）。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 翻牌字幕牌 | `demos/components/split-flap-display/index.html` | 8 个带中缝的字格沿固定字轮单向前翻换标语，上片倒下、下片立起，落定读出标语与总翻片数（与文字解码分工：有序字轮的机械翻片 vs 随机字形滚动锁定；与打字机分工：整牌并行翻动 vs 逐字输入删除） |
| 环形旋转文字 | `demos/components/circular-text/index.html` | 文案用 SVG textPath 逐字排成闭合圆环缓转，角速度缓动模型让调速/改向/悬停减速（降到 12%）都平滑过渡（与轨道环绕分工：文字排版本身旋转 vs 图标物件公转） |
| 滚动速度跑马灯 | `demos/components/scroll-velocity-marquee/index.html` | 两行横幅的合成速度 = 基准 + 平滑滚动速度 × 增益：滚得越急跑得越快并倾斜（±14° 钳制），向上快滚反向流动（与无限跑马灯分工：滚动驱动 vs 时间驱动的自主匀速） |

## 第十七批组件（2026-12-06，共 3 个）

第二十八轮 beUI 菜单族与 Timeline 差异论证后收录：菜单族四形态逐项与 anchored-overlays / contextual-floating-toolbar / command-palette 等近邻比对——下拉菜单与右键菜单补库内真空（论证见各 DESIGN.md）；Animated Breadcrumb 与 adaptive-stepper 的语义差异虽成立，但其溢出折叠子形态与本批下拉菜单重叠、本轮暂缓入欠账池；Gooey/Morph Popover 与 anchored-overlays 的锚定面板同形态（仅 goo 入场材质不同）裁决不收。Timeline 与活动时间轴的数据刷选、贡献热力图的密度网格逐项比对差异成立，同批收录。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 下拉菜单 · 滑动高亮与子菜单 | `demos/components/dropdown-menu/index.html` | 触发按钮展开动作菜单：高亮块在行间滑动，「分享到」子菜单带对角线宽限不误关，复选/单选行选中不关菜单，打字定位与逐层 Esc 齐全（与锚点浮层分工：菜单语义 vs 非模态表单；与命令面板分工：锚定列表 vs 模态搜索） |
| 右键菜单 · 光标原点展开 | `demos/components/context-menu/index.html` | 在文件行上右键，菜单从光标落点以圆形裁剪形变展开并标注目标，长按与 Shift+F10 等价唤出，再次右键直接重定位（与下拉菜单分工：光标坐标定位 vs 触发器锚定定位） |
| 事件时间线 · 可拖拽聚焦 | `demos/components/draggable-event-timeline/index.html` | 日期事件卡轨道拖拽带惯性与速度投影，松手后最近事件被弹簧吸到中央放大，年份大字 0.35 倍速视差、卡间标尺刻度（与活动时间轴分工：事件浏览 vs 数据刷选联动；与圆柱轮播分工：日期轴聚焦 vs 3D 旋转） |

## 第十八批组件（2026-12-06，共 1 个）

第三十轮单独立项收录：beUI Animated Breadcrumb 在第二十八轮菜单族论证时与 adaptive-stepper 的语义差异已经成立（层级路径导航 vs 线性流程推进），仅因配额优先补菜单真空暂缓；本轮补收，折叠菜单交互口径与第十七批下拉菜单对齐（Esc 归还焦点、方向键循环），代码独立原创。

| 组件 | 预览路径 | 一句话交互 |
| --- | --- | --- |
| 动效面包屑 · 溢出折叠与当前项高亮 | `demos/components/animated-breadcrumb/index.html` | 路径放不下时保留首项与末两项、中间层级按实测宽度折叠进「…」菜单，当前项高亮块滑动跟随，点任意层级截断路径回到该层（与自适应步骤器分工：层级路径 vs 线性流程；与下拉菜单分工：路径收纳 vs 动作列表） |

## 整页模式（Page Patterns）

不止于单个控件：把喜欢的整页/整区块设计按「可整体复制的页面区块」粒度收录。每个整页资产同样是自包含单文件 + DESIGN.md（含 AI 复刻提示词），但**不计入动效组件批次数**。

| 资产 | 预览路径 | 一句话说明 |
| --- | --- | --- |
| 落地页主视觉区块 | `demos/components/animated-hero-section/index.html` | 导航、标题揭示、双 CTA、产品图与客户墙的完整首屏组合（整页模式第一弹） |
| 定价页区块 | `demos/components/pricing-page-section/index.html` | 导航、计费切换、三档定价卡、对比表与 FAQ 的完整定价页组合（整页模式第二弹） |
| 仪表盘总览页 | `demos/components/dashboard-overview-page/index.html` | 侧栏导航、顶栏、统计卡、SVG 图表、订单表格与活动流的通用总览页骨架（整页模式第三弹，数据虚构） |
| 大型页脚区块 | `demos/components/mega-footer-section/index.html` | 品牌区、三列链接、订阅表单（校验与成功反馈）、法律底栏与回到顶部的完整页脚组合（整页模式第四弹，品牌虚构） |
| 主题定制台 | `demos/components/theme-studio-page/index.html` | 主色、基础灰阶、风格预设与明暗四轴令牌驱动整页样本组件实时换肤并生成可复制 CSS 令牌的工具型页面（整页模式第五弹，品牌虚构） |
| 更新日志页 | `demos/components/changelog-page/index.html` | 吸顶页头、类别筛选胶囊、版本目录滚动侦测与按版本分组的变更清单（类别徽标与破坏性变更升级警示）的文档型页面（整页模式第六弹，产品与内容虚构） |

每个组件的目录构成：

- `index.html`——自包含单文件（内联 CSS/JS、无外部依赖、无 CDN），支持深浅色、键盘操作与 `prefers-reduced-motion` 降级。
- `DESIGN.md`——交互说明、关键实现要点、复用注意事项，以及 **「AI 复刻提示词」** 章节（一段可整段复制的提示词）。
- 元数据在 `catalog/assets/<slug>.json`（事实来源），聚合清单 `content/assets.json` 由 `npm run catalog:sync` 生成，不要手改。

## 怎么复用

1. **直接复制源码**：在工作台打开组件 →「源码」弹窗复制整份 HTML，粘贴到目标项目即可独立运行（`copyable: true`）。
2. **用 AI 复刻**：打开该组件的 `DESIGN.md`，复制「AI 复刻提示词」整段粘贴给 AI；
   需要 React/Vue 版本时在段末追加一句框架要求，提示词里已写明迁移方式（状态管理、监听注册与清理、样式参数保持一致）。
3. **只借鉴方法**：看 DESIGN.md 的「关键实现要点 / 复用注意事项」，把参数（时长、曲线、阈值）带回宿主自己的组件实现。

## 后续批次如何继续收集

按仓库既有流程，一次收一个、原创实现、不批量抓取：

1. **发现**：在 beUI、设计系统官网或产品里看到喜欢的组件，先写清「什么场景、什么动作、为什么喜欢」。
2. **去重**：在 `catalog/assets/` 检索同类行为（标题、标签、描述），已有实质相同的资产就精修旧的，不新建近似的。
3. **原创实现**：`npm run new:demo -- components <slug> <中文标题>` 起脚手架，或直接新建
   `demos/components/<slug>/index.html` + `DESIGN.md`；只借鉴交互形态与参数手感，代码与文案全部原创，
   灵感来源写进资产的 `sourceUrl` 与 DESIGN.md 首段。
4. **补元数据**：以现有样板资产（如 `applied-filter-chips`）的完整字段为准：
   `type=component`、`source=local`、`license=原创示例`、`copyable=true`（仅限完全自包含单文件）、
   `projectId=ui-vault`、`designGuidePath`、`reuseNotes`（2–3 条）。
   DESIGN.md 必须包含「AI 复刻提示词」章节。
5. **登记与验收**：`npm run catalog:sync` → `npm run check:fast`（正式收口跑 `npm run check`）；
   抽查 Demo 能独立打开、键盘可达、移动端不溢出、减少动效时功能保留，再用中文信息提交。

下一批候选：第十四轮候选池（swipe-deck / flight-seat-map / dither-background）已于第十一批收完；React Bits Heatwave 已于第十二批以「热浪背景」收录（第十七轮裁决：差异成立，Canvas 2D 轻量化实现）；Magic UI Text Reveal 已于第十三批以「滚动逐词揭示」收录（第十八轮裁决：滚动擦洗形态差异成立；同轮 Hyper Text / Blur In / Dia Text Reveal 分别与文字解码、模糊淡入、文字流光同形态，不收）；Typing Animation 已于第十四批以「打字机文本」收录（第十九轮实现：逐字打字 + 标点变速 + 删除循环 + 闪烁光标，与文字生成的逐词时间轴浮现不同形态）；Text Highlighter 已于第十五批以「荧光笔标亮」收录（第二十轮论证：手绘标注层画在文字背后并留存，与文字流光的字形填充扫光、滚动逐词揭示的透明度点亮均不同形态）；第十六批已于第二十七轮收录（翻牌字幕牌 / 环形旋转文字 / 滚动速度跑马灯，来源扫描与差异论证见仓库外报告 ROUND27-REPORT）；beUI 的 Voice Note / Context Meter（AI 代理类形态，与本仓定位弱相关，暂缓），同类暂缓还有 shadcn/ui 2026-12 的 Trace / Code Block（AI 代理界面件）。第二十七轮新入池候选：beUI 菜单族与 Timeline 已于第二十八轮论证收录为第十七批（下拉菜单 / 右键菜单 / 事件时间线；Gooey/Morph Popover 与 anchored-overlays 锚定面板同形态、仅 goo 入场材质不同，裁决不收）；Animated Breadcrumb 已于第三十轮单独立项收录为第十八批（溢出折叠与当前项滑动高亮，论证见其 DESIGN.md）。整页模式第六弹已于第三十轮收录更新日志页（与评价墙、作品集三选一论证：评价墙的引言卡墙与便当网格/客户墙跑马灯版式重叠最多、作品集的图卡网格与预览轨道/图鉴类资产交叠面大且与主站目录形态近似，两者本轮落选保留欠账池；更新日志与事件时间线的空间浏览、贡献热力图的密度网格差异四项全成立）、beUI 动效二维码（需真实 QR 编码器，保真成本待评估）、Magic UI Morphing Text（整词虚化形变，与打字机的差异待论证）、Magic UI Lens（图片放大镜，与图片查看器分工待论证）、React Bits Text Pressure（需可变字体，与无外部字体约束冲突，暂缓）。彩色选择器（color-selector）已于第十三轮裁决不收（即已收录的动效颜色选择器本身），beUI 缺口池清零；前后对比滑杆（before-after-slider）已于第十批裁决不收（与 visual-comparison-slider 实质同形态）。
