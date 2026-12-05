# 动效组件库（Motion Components）

「动效组件库」资产（已收录四批，共 44 个）：把在网上看到并喜欢的交互组件，用原生 HTML/CSS/JavaScript **原创实现**收进 UI-Vault，
用于个人展示与跨项目复用。每个组件都是自包含单文件 Demo，可在工作台直接预览、复制源码，
并附一段可粘贴给 AI 的复刻提示词——凭提示词就能让 AI 在任何项目里重新生成等效组件。

交互形态的灵感来源：第一、二批是 [beUI Motion 组件页](https://beui.dev/components/motion)，
第三批是 Magic UI、React Bits、Cult UI 等来源，第四批是 Aceternity、shadcn/ui、Magic UI、Uiverse 与 GitHub 贡献图（见 [设计来源索引](DESIGN-SOURCES.md)）；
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

下一批候选（beUI 其余组件中值得收的）：弧形选择器（arc picker）、彩色选择器、圆柱轮播、
波浪揭示（wave reveal）、滚动驱动动画、弹性滑杆、加载指示（loader）等——收之前同样先做目录去重。
