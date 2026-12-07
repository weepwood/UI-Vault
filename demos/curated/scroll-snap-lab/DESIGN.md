# 在线滚动吸附 · 惯性滑行、吸附落点与静止判定

虚构演示（effect 类）：云岭观测站图版横滚带，7 张定宽图版。独立重实现，未复制 MDN 示例代码，未引入依赖；状态只在页面内存，不联网、不保存。

## 来源与授权

- 来源：[MDN Web Docs · Basic concepts of scroll snap](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap/Basic_concepts)，实施前实际打开官方文档页核实：`scroll-snap-type` 在滚动容器上声明吸附的轴向与严格程度，取 `mandatory`（滚动结束时内容必须吸附到某个吸附点）或 `proximity`（只在接近吸附点时才吸附，确切距离由浏览器决定）；`scroll-snap-align` 在子元素上声明对齐点（start / end / center / none）；另有 `scroll-snap-stop`（滑过时是否必须停靠）、`scroll-margin`（子元素外扩）与 `scroll-padding`（容器偏移）。
- 上游：MDN Web Docs（mdn/content），许可证 CC-BY-SA 2.5；复用已注册参考项目 `ref-mdn-web-docs`。页面页脚保留显著署名与原链接。
- 落实：两档严格程度对应本实验的 mandatory / proximity 口径对照；吸附点对应各图版起点（相当于 `scroll-snap-align: start`）；末点合并对应真实容器「滚不到最后一个起点时以最大滚动量为末点」的行为。
- 自觉差异（如实标注）：本实验以逻辑时钟 + 纯函数派生替代浏览器原生吸附行为——原生吸附由浏览器在手势结束后内部完成、过程不可断言，本实验把惯性滑行、静止判定与落点裁决摊开为可调可读数的状态机；proximity 的确切距离在 MDN 口径下由浏览器决定，本实验改为可调数值阈值（40–200px）；惯性速度衰减曲线、静止速度阈值、吸附补间时长均为自定口径，MDN 文档未规定这些数值。

## 状态模型

- 几何全部派生：图版定宽 304px、间隔 16px、步距 320px、初始视口宽 624px（运行时按 clientWidth 更新），内容宽 2224px、`MAX_SCROLL` 1600px；`SNAP_POINTS` 由各图版起点钳制到 `MAX_SCROLL` 后去重得到 [0, 320, 640, 960, 1280, 1600]——第 7 张起点 1920 被钳到 1600，与第 6 张共用末点，页号 = 吸附点下标 + 1，共 6 页。
- 唯一滚动状态是 `offset` 与 `velocity`，相位 `phase` 三态（idle / glide / snap）。一切直接定位只经单入口 `setScroll`（拖动汇入，非有限值记 bad-value、超界钳制、定位即取消进行中的滑行/补间）；甩动只经 `fling` / `releaseScroll`（松手速度低于静止阈值直接结算、不计甩动）。
- 惯性：`stepFrame` 逻辑时钟推进（单步 dt 钳制 100ms，`advanceTime` 分片），glide 相位每步对指数摩擦积分得到位移，并按 `decay`（每秒保留率，默认 0.22）指数衰减；撞界或 |velocity| 低于 `REST_V`（15px/s）即速度归零并进入结算——静止判定只发生在这里，不另设定时器。
- 落点裁决：结算经 `snapTargetFor` 按口径裁决——mandatory 取最近吸附点；proximity 仅当距最近吸附点 ≤ `proxPx` 才取该点，否则返回原 offset 就地停住并计 stays。snap 相位以 260ms 三次 easeOut 补间到目标，`finishSettle` 落位。
- 播报：落点页号由 `nearestSnap` 派生，`finishSettle` 只在页号变化时经 aria-live 播报一次并计 snaps；同页停稳、滑行与补间途中均不播报。改口径/衰减/阈值只影响下一次结算，不追溯已落位结果（`setSnapMode` / `setDecay` / `setProxPx` 均不触碰 offset）。
- 步进：`stepScroll` 按方向找严格大于/小于当前 offset 的最近吸附点（非吸附位起步也能逐页走），到首末点分别记 at-start / at-end 拦截；坏口径记 bad-mode，四类拦截分别计数。

## 键盘与减少动效口径

- 舞台可聚焦：← / → 经 `stepScroll` 逐页、Home / End 直达首末吸附点；拖动走指针事件（按下抓取、移动经 `setScroll`、松手按最近位移速度经 `releaseScroll` 甩出）；按钮与滑杆均为原生控件。
- `prefers-reduced-motion`：无惯性、无补间——`fling` 退化为逐页步进、`stepScroll` 直接跳到相邻吸附点、`stepFrame` 不推进位移；吸附口径、几何派生与全部读数完整保留。

## 近邻区别

- marquee-lab：整轨位移对总宽取模的无限循环，没有行程终点、没有落点裁决；本实验是有限行程 + 吸附点集合。
- scroll-reveal-lab：滚动位置是输入、条目可见比例的阈值触发是输出；本实验滚动位置本身是被裁决对象，滚动结束后还有惯性与吸附两段后续状态机。
- word-reveal-lab：把滚动进度连续映射到每词显现度，位置无惯性；本实验的显现只是图版随位移平移，重点在停下之后落在哪里。
- carousel-lab：离散索引切换、无中间像素位置；本实验页号只是吸附点的派生读数，proximity 口径下可停在任意非吸附像素。

## 复用边界

- 几何取定宽等距图版；不等宽图版时吸附点改为逐版起点累加派生，`nearestSnap` 与 `snapTargetFor` 不需改口径。
- 舞台以 transform 虚拟滚动实现，视口宽由 ResizeObserver 实测，吸附点及可见宽随之重新计算。
- 惯性手感（保留率、静止阈值、补间时长）是实验参数而非平台手感复刻；真实手势的速度采样窗口、橡皮筋越界与原生吸附的浏览器差异需在目标设备实测。
- proximity 阈值在原生实现中由浏览器决定且不可读，本实验的数值阈值只用于对照两档口径的落点差异，不承诺与任一浏览器一致。

## 2026-12-08 精调

真实视口派生末点；快速导航从进行中的目标推进而非当前插值位置。精确指数衰减、静止停止帧循环、独立手动时钟。取消拖拽恢复起点，过期速度不产生惯性，系统减少动画动态生效。

展示区优先：吸附口径与导航按钮常驻，手动时钟及诊断读数按需展开，支持深色主题。
