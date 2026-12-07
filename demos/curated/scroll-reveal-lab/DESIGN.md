# 在线滚动显现 · 可见比例阈值、触发口径与错峰延迟

链式内嵌第 146 轮手工精选实验，状态 `draft`，待人工评审。仓库已有多个滚动相关实验（叙事、视差、scrollspy、骨架屏），但没有一个摊开「条目何时算看见、何时真正显现」这件事本身：可见比例怎么派生、阈值取多少、触发后保不保持、同一批达标的条目为什么要错峰、延迟走完之前处于什么状态。本实验把这套显现判定做成可断言的状态机。

## 来源与授权

- 来源：[MDN Web Docs · Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)，实施前实际打开官方文档页核实以下条目：intersectionRatio 是目标元素可见百分比（0.0–1.0）；threshold 指定回调被触发的可见比例，可为单值或数组，默认 0（刚接触边界即触发），1.0 表示目标全部像素可见才算通过；root 是作为视口的滚动祖先元素；rootMargin 在计算交叠前扩张或收缩 root 的边界（正值扩张、可让目标在真正可见前提前相交，常用于预加载），只接受 px 或 %。
  - 上游：MDN Web Docs（mdn/content），许可证 CC-BY-SA 2.5；复用已注册参考项目 `ref-mdn-web-docs`。
  - 方式：独立重实现，未复制 MDN 示例代码，未引入依赖（原生滚动事件 + 手写逻辑时钟与派生函数）；页面页脚保留显著署名与原链接。场景（云岭观测站月度简报 12 条）为自写虚构，状态只在页面内存，不联网、不保存。
  - 自觉差异（如实标注）：本实验**不用** IntersectionObserver 的异步回调，而以滚动位置纯函数派生每条的可见比例（为可断言、可复现，这正是与 IO 的最大取舍，见复用边界）；threshold 只取单值不取数组；margin 对应 rootMargin 的纵向简化——上下对称扩张视口区间、只改交叠分子不改条目高分母，且只取 0/60/120 三档；once/toggle 触发口径、错峰批次与拦截分类均为 MDN 未规定的自定口径。曾考虑 Motion whileInView 方向（MIT），最终取 MDN IO 作为判定语义的来源，因为阈值与边距的规范表述在 IO 文档里更完整。

## 状态模型

- 几何只存定义：条目只存 id / 标题 / 正文 / 高度 h，条目上边缘由高度与 16px 间隔累加派生（`topOf`），总高与最大滚动量同源派生；视口高固定 360px，与舞台滚动区定高一致。DOM 按同一组数值构建条目高度，偏移不靠实测回填——几何在逻辑层完全确定。
- 比例派生：`visibleRatio` = 条目区间 [top, top+h) 与有效视口区间 [scrollTop − margin, scrollTop + 360 + margin) 的交叠高 ÷ 条目高，钳制 [0,1]；达标判定 `meets` 为 ratio ≥ threshold（四档 0.25/0.5/0.75/1.0）。
- 滚动单入口：一切滚动只经 `setScroll`（原生滚动事件、按钮步进、键盘汇入），非数字记 bad-value，越界钳制并分别记 at-top / at-bottom，同值不重复计滚动次数；落位后由渲染层把 scroller.scrollTop 同步回状态值（带 syncing 守卫防回环）。
- 触发与批次：参数变化或滚动后统一经 `evaluateTriggers` 重新判定。新达标且未落位未待落位的条目按文档序组批，批内下标 i 派生 dueAt = 当前逻辑时刻 + i × staggerMs；pending 与 revealed 两张表分开存。once 口径下达标即锁定：待落位不因比例跌落取消、已落位不收起。toggle 口径下每次判定都对未达标者做减法：待落位取消计 cancels、已落位收起计 unreveals。
- 落位结算：逻辑时钟只经 `stepFrame` 推进（单步 dt 钳制 100ms，`advanceTime` 分片供手动步进），`settlePending` 把 dueAt 已到的 pending 按时刻序落位、每批落位后经 aria-live 播报一次结论（批条数与累计已显现），不逐条播报。改 stagger 只影响后续批次，在途 pending 的 dueAt 不变（口径写明，避免「改参数追溯改史」）。
- 读数同源派生：`summary` 现算已显现/待落位/未显现计数与六类计数明细；`itemReadout` 逐条派生比例（两位小数）、达标与否、状态与延迟余量。resetAll 复位全部参数与计数后按初始盘面重新判定。

## 键盘与减少动效口径

- 键盘：滚动区可聚焦（tabindex=0、role=region 带 aria-label），↑/↓ 步进 60px、PageUp/PageDown 步进 300px、Home/End 到顶/到底，全部汇入 setScroll；控制按钮为原生 button，Tab 顺序即视觉顺序。
- 减少动效：`prefers-reduced-motion` 时经 `setReduced` 让全部条目直接呈现（itemState 恒为 shown、pending 立即结算），rAF 时钟停转，比例与状态读数仍随滚动实时对照；CSS 同时关过渡。「推进 240ms」按钮在任意模式下都可手动步进同一状态机核对错峰落位。

## 近邻区别

- `sticky-scrollytelling-lab`（第 3 轮）：粘性舞台上随滚动进度切换叙事步，当前步是进度的函数；本实验没有「步」，每条简报独立判定显现与否。
- `parallax-lab`（第 106 轮）：滚动驱动多层连续位移；本实验滚动只改变判定输入，显现是离散的三态（未显现/待落位/已显现）。
- `anchor-nav-lab`（第 110 轮）：scrollspy 以一条判定线派生「当前章节」单值；本实验以区间交叠派生每条的比例多值。
- `skeleton-load-lab`（第 135 轮）：内容块状态由时间（就绪时刻与总时限）驱动；本实验落位由滚动位置达标 + 批次延迟共同决定，时间只是延迟的载体。
- 普通资产 `blur-fade-reveal`、`scroll-text-reveal` 等：写死时序的入场动效成品组件（非 curated），没有阈值、触发口径与错峰状态机，本实验不与其重复。

## 复用边界

- 派生替代回调：本实验的纯函数派生要求几何完全已知（定高条目、单滚动容器）；真实产品里条目高度多变、图片晚加载会改几何，应直接用 IntersectionObserver 的异步回调，不要把本实验的 `topOf` 累加当作生产实现。
- 阈值与性能：threshold=1.0 对高于视口的条目永远不可达（本实验条目最高 176px < 视口 360px 才成立）；生产中长条目应改用更低阈值或以像素量判定，IO 文档同样提示它不解决「精确像素重叠」的问题。
- once 的代价：once 口径下落位集合只增不减，长列表全程保留已显现节点的动画终态即可，但若显现伴随重资源挂载（如视频），应改 toggle 或加卸载策略，不要照搬。
- 边距口径：本实验 margin 上下对称；IO 的 rootMargin 可四边独立且支持 %，预加载场景通常只扩张下边，复用时按真实方向取舍。
