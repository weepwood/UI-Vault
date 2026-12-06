# 滚轮选择器

纵向滚轮列出 9 个提醒时间，滚动后自动吸附到中心选项并高亮；点按直达、方向键逐档调整，选中值实时播报。

交互形态参考 [beUI Motion 组件页](https://beui.dev/components/motion) 的同类组件，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/wheel-picker/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 滚动滚轮时选项流过中心带，松手停稳后吸附到最近一项并放大加粗。
- 点按任意选项平滑滚到该项；聚焦后 ↑/↓ 方向键逐档切换。
- 当前值在下方读出区与状态行同步更新。

## 关键实现要点

- 容器 scroll-snap-type:y mandatory + 每项 scroll-snap-align:center，吸附由浏览器原生完成，无需手算惯性。
- 滚动事件防抖 90ms 后用 scrollTop/行高取整得到选中索引，再回写 aria-selected 与 activedescendant。
- 上下各留 2 倍行高的 padding，使首尾选项也能滚到中心；中心带用绝对定位的上下边线标示。

## 复用注意事项

- 适合时间、时长、数量等短列表单选；选项超过 20 个改用搜索选择或步进器。
- listbox 语义 + aria-activedescendant 管理选中项，容器本身可聚焦，不要给每个选项加 Tab 停靠。
- 触屏惯性来自原生滚动，不要用 transform 模拟滚动，会丢失无障碍与手感。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「滚轮选择器」组件：一个高 200px 的纵向滚轮，列出 9 个选项（如 5–120 分钟），每项高 40px。用 CSS scroll-snap 实现吸附：容器 scroll-snap-type:y mandatory、每项 scroll-snap-align:center、上下 padding 各 80px 让首尾项能到中心；中心有一条 40px 高的选中带（上下边线标示），上下边缘用渐变淡化。滚动停稳（防抖约 90ms）后按 scrollTop/40 取整更新选中项：选中项放大加粗，其余灰色。点按选项平滑滚动到该项；容器可聚焦（role="listbox"，aria-activedescendant 指向选中项），↑/↓ 方向键逐档切换并滚动跟随。选中值同步显示在下方读出区并用状态行播报。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用任何外部库、CDN、字体或图片；中文文案；用 CSS 变量与 light-dark() 同时支持浅色和深色；布局在 320px 宽度下可用、不横向溢出；所有交互必须键盘可达、有可见焦点样式，状态变化用 aria-live 或相应 ARIA 属性播报；检测到 prefers-reduced-motion 时取消位移、缩放与弹性动画，但保留全部功能。如需 React 版：把结构改写为 JSX，状态用 useState 管理，指针/滚动监听在 useEffect 中注册并在清理函数中移除，样式沿用同一套视觉参数。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
