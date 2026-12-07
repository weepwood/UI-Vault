# 在线逐词渐显 · 滚动进度映射、分词边界与显现口径

链式内嵌第 150 轮手工精选实验，状态 `draft`，待人工评审。仓库已有多个滚动相关实验（阈值显现、视差、scrollspy、叙事），但没有一个摊开「滚动进度如何连续映射为文本显现度」这件事本身：进度怎么派生、每词的显现阈值由什么决定、逐词与逐句两种映射口径差在哪、整句读完的播报口径如何收口。本实验把这套映射做成可断言的纯函数状态机。

## 来源与授权

- 来源：[Motion · React scroll animation](https://motion.dev/docs/react-scroll-animations)，实施前实际打开官方文档页核实以下条目：滚动动画分 scroll-triggered（进入/离开视口触发）与 scroll-linked（数值直接绑定滚动位置）两类；`useScroll` 返回像素位置 `scrollX/scrollY` 与 0→1 的进度 `scrollXProgress/scrollYProgress`，默认取整体（或元素）滚动，以 `target` 指定被跟踪元素、`offset` 指定进度起止点；`useTransform` 把进度按输入/输出区间映射为颜色、位置或任意 CSS 值，默认钳制在输出区间内；阅读进度指示正是把 `scrollYProgress` 链到 `scaleX` 的用法。
  - 上游：Motion（motiondivision/motion），许可证 MIT；复用已注册参考项目 `ref-motiondivision-motion`。
  - 方式：独立重实现，未复制 Motion 源码，未引入依赖（原生滚动事件 + 手写派生函数）；页面页脚保留显著署名与原链接。场景（云岭观测站十一月夜间观测简报）为自写虚构，状态只在页面内存，不联网、不保存。
  - 自觉差异（如实标注）：本实验**不用** Motion 的运行时 MotionValue 绑定与 ScrollTimeline，而以滚动位置纯函数派生进度与每词显现度（为可断言、可复现）；进度分母取定高滚动区的可滚动距离（由 DOM 实测回填），对应 `useScroll` 的容器滚动口径而非页面整体滚动；映射口径两档（逐词线性 / 逐句分段）、分词边界、DIM 底显现度与整句播报均为 Motion 未规定的自定口径。

## 状态模型

- 数据与分词：简报文案在数据源里预先按词组切分——`SENTENCES` 逐句存词组数组（8 句、共 168 词），`WORDS` 由其展平派生并记录每词所属句；分词边界即数据边界，不做运行时分词，标点附在每句末词上不单独计数。词下标占比 i/N 即该词在全文进度轴上的位置。
- 进度派生：`progressOf` = scrollTop / maxScroll 钳制 [0,1]；maxScroll 由渲染层实测滚动区 `scrollHeight − clientHeight` 后经 `setMaxScroll` 回填（同 marquee-lab 的实测回填口径），逻辑层默认 900 仅供无 DOM 环境派生；窗口尺寸变化时重新实测。
- 映射派生：`fadeOf(i)` 两档——逐词线性为 clamp01(p×N − i)，第 i 词在进度越过其占比后、用 1 个词的进度跨度走完淡入；逐句分段为 clamp01((p×N − 句首下标) / 句长)，同句所有词共享同一 fade、整句在其进度分段内均匀变亮。实际 `wordOpacity` = DIM + (1−DIM)×fade，未达词以 0.18 底显现度留影，不完全消失（便于预读上下文，口径写明）。
- 当前词与当前句：`currentWordIndex` 取第一个 fade < 1 的词（全文完整时为 −1），当前句由其所属句派生，两者同源、渲染层据此给当前词加下划线高亮、当前句加底纹；逐句读数 `sentenceReadout` 派生每句的全显词数与平均显现度。
- 滚动单入口：一切滚动只经 `setScroll`（原生滚动事件、按钮步进、键盘汇入），非数字记 bad-value，越界钳制并分别记 at-top / at-bottom，同值不重复计滚动次数；渲染层以 syncing 守卫把 scroller.scrollTop 同步回状态值防回环。显现是进度的连续函数：滑回顶部显现度随之回退，没有 once 锁定（与 scroll-reveal-lab 的关键分野）。
- 整句播报：`scanSentences` 在每次滚动后结算——句子首次全部词 fade = 1 时标记 announced；一次滚动使多句完整只经 aria-live 播报一次（列出句序与累计完成数）并计 announcements，不逐词播报。切映射口径时已完整句只静默标记、不补播报（口径写明，避免切换即刷屏）。舞台逐词文本 aria-hidden，另置 sr-only 全文副本供读屏按原文顺序读取。

## 键盘与减少动效口径

- 键盘：滚动区可聚焦（tabindex=0、role=region 带 aria-label），↑/↓ 步进 40px、PageUp/PageDown 步进 240px、Home/End 到顶/到底，全部汇入 setScroll；控制按钮为原生 button，Tab 顺序即视觉顺序。
- 减少动效：`prefers-reduced-motion` 时经 `setReduced` 让全文直接全显（wordOpacity 恒为 1），整句不再播报；进度、当前词与逐句读数仍随滚动实时对照派生（fadeOf 不受 reduced 影响），CSS 同时关掉词的 opacity 过渡。

## 近邻区别

- `scroll-reveal-lab`（第 146 轮）：条目可见比例的**阈值触发**——达标/未达标离散判定、once/toggle 两档、达标后错峰延迟落位；本实验是**连续映射**——每词显现度是进度的连续函数，没有阈值、没有 pending 落位，滑回即回退。
- `parallax-lab`（第 106 轮）：滚动驱动多层连续位移；本实验滚动驱动的是文本显现度，元素位置不动。
- `sticky-scrollytelling-lab`（第 3 轮）：粘性舞台按进度分步切换叙事内容（离散步进、内容替换）；本实验同一文本原地渐显、不切换内容。
- `typewriter-lab`（第 138 轮）：时间驱动的逐字阶段机（打字/停留/删除/间隔）；本实验由滚动位置驱动、无时间阶段、文字不删改。
- 普通资产 `scroll-text-reveal` 等：写死时序的文本入场动效成品（非 curated），没有进度映射与口径状态机，本实验不与其重复。

## 复用边界

- 纯函数替代绑定：本实验的派生要求滚动几何可测（单容器、内容高稳定）；真实产品里长文常伴随图片晚加载与字体切换导致高度漂移，应直接用 Motion 的 `useScroll` + `useTransform` 运行时绑定（或原生 ScrollTimeline），不要把本实验的回填口径当作生产实现。
- 分词边界：中文没有天然词界，本实验靠数据源预切分；生产中英文可按空格切分，中文需接分词库或按句/按字粒度取舍，逐字粒度会显著增加节点数与重排成本。
- 显现与可读性：底显现度 0.18 只适合演示与预读提示；正文阅读场景应保证未显现文本仍可被选中、复制与读屏读取（本实验以 sr-only 全文兜底），不要用显现度掩盖内容可达性。
- 性能：168 个词节点逐帧更新 opacity 在本量级无碍；词数上千时应改用 CSS 变量驱动或只更新当前词附近的窗口，不要全量逐词写样式。
