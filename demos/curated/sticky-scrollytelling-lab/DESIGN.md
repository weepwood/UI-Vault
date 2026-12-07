# 粘性视觉：滚动叙事布局

## 来源与授权边界

- 参考 [Scrollama](https://github.com/russellsamora/scrollama)（Russell Samora，MIT 许可证）以 IntersectionObserver 判定叙事步骤、CSS `position: sticky` 固定图形的 scrollytelling 交互方向。仓库原在 `russellgoldenberg/scrollama`，现规范地址为 `russellsamora/scrollama`；本次实施前已核实仓库与 MIT 许可证，并新注册参考项目 `ref-russellsamora-scrollama`。
- 本实验为独立重实现：判定带、步骤状态、进度、键盘导航与全部视觉场景均为本仓库原创，未复制或移植 Scrollama 源码，未引入其依赖。页面页脚保留显著署名与原链接。
- 完整自包含单文件、无外部运行依赖，因此可标记 `copyable: true`；复制时应保留页脚署名。
- 与已有布局实验的区别：`editor-shell`、`warm-workbench`、`desktop-shell-lab` 是应用壳 / 工作台分栏；本实验是编辑型内容叙事的粘性图文布局。仓库原有 `website-style-scrollytelling` 只是设计风格参考条目，不是可运行、可调参的布局实现。

## 视觉与布局

- 桌面双栏：左侧粘性视觉面板（`position: sticky`，偏移 `--sticky-top` 默认 24px，8–160px 可调），右侧五段叙事步骤，每步最小高度 `--step-height` 默认 82vh（62–112vh 可调）。
- 视觉面板内含五层场景（全景柱状图、峰值同心圆、双值对比、趋势折线、行动清单），当前层淡入上浮，其余层隐藏且 `aria-hidden`；面板底部固定进度条、粘性偏移 / 步高滑杆、减少动效开关与上一步 / 下一步 / 圆点导航，滚动时始终可见。
- 860px 以下改为单栏：视觉面板改为顶部粘性（高度受视口约束、内部可压缩），步骤在下方滚动；480px 以下进一步收缩场景字号与图形高度。页面数据为虚构演示数据并已标注。

## 判定与状态

- IntersectionObserver 以 `rootMargin: -42% 0px -52% 0px` 收窄判定带到视口中部；多步同时命中时取中心距视口中心最近的一步，避免相邻步骤来回抢占。
- `setActive` 同步切换场景层、步骤高亮与 `aria-current`、圆点导航、进度百分比、上下步按钮禁用态，并通过 aria-live 播报步骤标题（仅变化时播报）。
- 上一步 / 下一步 / 圆点点击用 `scrollIntoView({block:'center'})` 跳转并立即更新状态，滚动途中观察器会继续校正；聚焦演示区后可用 ↑ ↓ ← →、PageUp / PageDown、Home / End 切换，焦点在滑杆或按钮上时不拦截按键。

## 可访问性与复用边界

- 步骤正文始终在 DOM 中可被辅助技术读取，非当前步仅降低不透明度，不隐藏内容；所有控件键盘可达且有可见焦点。
- 系统 `prefers-reduced-motion` 或手动开关开启时：场景与步骤卡直接切换、无位移过渡，步骤跳转改用即时滚动。
- 迁移到真实产品时需自行处理：长文案下步高与粘性面板高度的比例、判定带在超高 / 超矮视口的命中稳定性、图片或图表资源的懒加载、以及移动端顶部粘性面板遮挡正文的上限。全部状态只在本页内存中，无网络请求与持久化。
