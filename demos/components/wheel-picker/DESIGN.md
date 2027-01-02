# 滚轮选择器

纵向滚轮列出 9 个提醒时间，滚动后自动吸附到中心选项并高亮；点按直达、方向键逐档调整，选中值实时播报。

交互形态参考 [beUI Motion 组件页](https://beui.dev/components/motion) 的同类组件，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/wheel-picker/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 滚动滚轮时选项流过中心带，松手停稳后吸附到最近一项并放大加粗。
- 点按任意选项平滑滚到该项；聚焦后 ↑/↓ 方向键逐档切换。
- 标题下只给一条操作提示。下方「当前选择」用一个 `output` 同时显示和播报提前量，示例只选值，不创建提醒。

## 关键实现要点

- 容器 scroll-snap-type:y mandatory + 每项 scroll-snap-align:center，吸附由浏览器原生完成，无需手算惯性。
- 原生滚动停稳 90ms 后按 `Math.round(scrollTop / 行高)` 取最近一项。点按和方向键取消待处理的滚动回调，立即提交目标并滚动跟随。初始化及三种操作共用 `commit`，统一约束索引并更新 aria-selected、aria-activedescendant 和读数。相同索引不重复播报。
- `--row:44px` 控制行高和中心带高度。上下内边距各两行（88px），五行可视高度 220px，含上下各 1px 边框外高 222px。脚本读取选项实际行高。边缘用背景内阴影，中心带用上下边线，文字始终在两者上方。

## 复用注意事项

- 适合时间、时长、数量等短列表单选；选项超过 20 个改用搜索选择或步进器。
- listbox 语义 + aria-activedescendant 管理选中项，容器本身可聚焦，不要给每个选项加 Tab 停靠。
- 触屏惯性来自原生滚动，不要用 transform 模拟滚动，会丢失无障碍与手感。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「滚轮选择器」，用于选择会前提前 5、10、15、20、30、45、60、90、120 分钟提醒，默认 15 分钟。
滚轮最大宽 280px，用一个 CSS 变量控制行高 44px 和中心带高度 44px。上下 padding 各 88px（两行），五行可视高度 220px，含上下各 1px 边框外高 222px。用 scroll-snap-type:y mandatory 和 scroll-snap-align:center 保留原生惯性，首尾均能居中。中心带画上下边线，选中项放大加粗。边缘内阴影在文字下层，浅深色下所有完整可选行的文字对比度都至少 4.5∶1。
滚动停稳约 90ms 后，用 Math.round(scrollTop / 实测行高) 找最近项。点按直达，↑/↓ 逐档调整，两者都取消旧回调并平滑滚到目标。所有入口用同一函数限制索引、设置唯一的 aria-selected="true"、更新 listbox 的 aria-activedescendant 和下方唯一的 output 读数。读数用 aria-live="polite" 播报，选值不变时不重复更新。标题下放一条静态操作说明。
使用单个中文 HTML 文件，内联 CSS 与 JavaScript，不使用外部依赖。用 CSS 变量与 light-dark() 支持浅色和深色，320px 宽不横向溢出。只有 listbox 进入 Tab 顺序，焦点清晰可见。prefers-reduced-motion 下立即定位并关闭样式过渡。如需 React 版，改用 JSX 和 useState，在 useEffect 中注册监听并清理监听和计时器。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
