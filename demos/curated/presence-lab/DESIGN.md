# 进退场状态机 · Presence 挂载、卸载与打断口径

手工精选实验，状态 `draft`，待人工评审。2026-12-10 人工选定 Ark UI 的 Presence 工具精调（设计灵感收藏学习批），不做批量仓库扫描。

## 来源与授权

- 来源：[Ark UI · Presence](https://ark-ui.com/docs/utilities/presence) 的 present / lazyMount / unmountOnExit / skipAnimationOnMount / onEnterComplete / onExitComplete 交互方向；上游 [chakra-ui/ark](https://github.com/chakra-ui/ark)（Chakra Systems Inc.）为 MIT 许可证，登记为参考项目 `ref-chakra-ui-ark`，页脚保留署名与原链接。
- 方式：独立重实现，未复制上游源码、未引入依赖；phase 状态机、打断计数与完成判定口径为本实验自定。面板文案为本地虚构占位，状态只在页面内存，不联网、不保存。

## 状态模型

- `present` 是唯一输入；`phase` 由状态机派生：unmounted / entering / present / exiting / hidden（已挂载但隐藏）。面板 `data-state` 只写 open / closed 供 CSS 动画消费——挂没挂载是状态机的事，动画长什么样是样式层的事。
- lazyMount 只推迟**首次**挂载，本身不负责退场移除；unmountOnExit 决定退场后真卸载还是留节点加 hidden。两者是正交开关，混为一谈是这类组件最常见的误用。
- 完成判定双路：animationend 与 duration+80ms 兜底定时器任一先到即结算；generation 代次令牌让打断前的旧回调自动作废，避免「退场动画的 animationend 在重新进场后误触发卸载」。
- 打断口径：动画中途反转 present 记 interruptCount 并直接转向，不等播完、不卸载重建；面板内计数不归零是同一节点的证据。
- skipAnimationOnMount 只跳过首次挂载那一次进场，之后每次切换正常播。

## 键盘与减少动效口径

- 键盘：开关均为原生按钮；面板内按钮只在挂载期间进入焦点序，卸载即离开——这是 unmountOnExit 对可达性的真实影响，选型时要知情。
- 减少动效：进退场瞬时结算，但 onEnterComplete / onExitComplete 与计数照常触发——减少的是动画，不是生命周期语义。

## 近邻区别

- toast / dialog 类实验：研究具体组件的业务状态；本实验只研究节点进出 DOM 的生命周期层，内容可替换。
- skeleton / 显隐切换类：只管可见性；Presence 多了「动画播完才卸载」与打断两条口径。

## 复用边界

- 退场动画时长就是内容多留在 DOM 里的时间：含敏感信息或重资源的面板应缩短退场或关动画，别让「好看」拖住卸载。
- hidden 保留节点适合频繁开关且状态贵的内容（表单草稿、播放进度）；一次性内容用 unmountOnExit 保持 DOM 干净。
- 生产实现应监听真实 animationend/transitionend 并保留兜底超时；只靠 setTimeout 猜时长会在改 CSS 时悄悄错位。
