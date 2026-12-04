# 磁吸切换 · 稳定命中区

## 视觉结构
780px 工作台、16px 外壳、56px 高原生按钮，桌面命中宽76px，430px以下等分。装饰面向内留7px，独立移动且 pointer-events:none。三种真实资源布局（列表、网格、画廊），同一DOM资源，不改变数据或顺序。使用语义深浅色、矢量图标、文字与选中边界；命中区可视化开关仅供观察。

## 可复用方法
- 鼠标位置相对于固定按钮矩形归一化，径向限制目标幅度；强度0–100%，最大目标偏移5px，默认3px。视觉层与原生button命中区分离，避免移动按钮边界引发进出抖动；不在按钮外捕获指针。
- 临界阻尼解析解，角频率22/s；更改目标前推进已有状态，保留每轴位置与速度。指针离开/按下使目标回中心，反向目标不重置速度。临界阻尼不保证任意初速度无超调，5px是目标上限而非严格瞬时位移上限；装饰层仍在固定按钮裁切范围内。
- 仅鼠标主指针、无按键悬停时跟随；触屏/笔/键盘保留原生点击语义。pointercancel、键盘、失焦、resize、页面可见性、强度或减少动效变化立即清零。关闭磁吸仍可操作全部布局；不拦截滚动或合成点击，不模拟真实拖拽。
- 只在运动时申请RAF，达到位置和速度阈值精确归位。使用真实时差解析步进；不把磁吸作为主任务必需反馈。适合局部工具按钮，不建议在表单、大量列表或危险操作上移动目标。

参考 [MDN Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)、[W3C Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)、[MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)。原创单文件，无依赖、外部素材或网络请求。非物理磁场、非触屏拖动引擎。
